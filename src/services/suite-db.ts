import { neon } from '@neondatabase/serverless';

const DATABASE_URL = process.env.NEXT_PUBLIC_DATABASE_URL;
const sql = DATABASE_URL && DATABASE_URL !== 'your_neon_database_url_here' ? neon(DATABASE_URL) : null;

const isDatabaseAvailable = () => sql !== null;

export interface SuiteUser {
  id: number;
  clerk_user_id: string;
  dodo_customer_id: string | null;
  email: string | null;
  credits_balance: number;
  created_at: string;
}

export interface SuiteCreditLedgerEntry {
  id: number;
  user_id: number;
  delta: number;
  reason: string;
  dodo_event_id: string | null;
  created_at: string;
}

// Creates the suite tables if they don't exist yet. Memoized per server
// instance so every query helper below can safely await it first without
// re-running CREATE TABLE on every request — no manual setup step required.
let schemaReady: Promise<void> | null = null;

export function ensureSuiteSchema(): Promise<void> {
  if (!isDatabaseAvailable()) {
    return Promise.reject(new Error('Database not available - please configure NEXT_PUBLIC_DATABASE_URL'));
  }

  if (!schemaReady) {
    schemaReady = (async () => {
      await sql!`
        CREATE TABLE IF NOT EXISTS suite_users (
          id SERIAL PRIMARY KEY,
          clerk_user_id VARCHAR(255) UNIQUE NOT NULL,
          dodo_customer_id VARCHAR(255),
          email VARCHAR(255),
          credits_balance INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )
      `;

      await sql!`
        CREATE TABLE IF NOT EXISTS suite_credit_ledger (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES suite_users(id) NOT NULL,
          delta INTEGER NOT NULL,
          reason VARCHAR(255) NOT NULL,
          dodo_event_id VARCHAR(255) UNIQUE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )
      `;
    })().catch((error) => {
      schemaReady = null; // allow retry on the next call instead of caching a failure forever
      throw error;
    });
  }

  return schemaReady;
}

// Upsert the suite_users row for a Clerk-authenticated user
export async function getOrCreateSuiteUser(clerkUserId: string, email: string | null): Promise<SuiteUser> {
  await ensureSuiteSchema();

  try {
    const result = await sql!`
      INSERT INTO suite_users (clerk_user_id, email)
      VALUES (${clerkUserId}, ${email})
      ON CONFLICT (clerk_user_id) DO UPDATE SET email = EXCLUDED.email
      RETURNING *
    `;

    return result[0] as SuiteUser;
  } catch (error) {
    console.error('Error upserting suite user:', error);
    throw error;
  }
}

export async function getSuiteUserByClerkId(clerkUserId: string): Promise<SuiteUser | null> {
  if (!isDatabaseAvailable()) {
    return null;
  }
  await ensureSuiteSchema();

  try {
    const result = await sql!`
      SELECT * FROM suite_users WHERE clerk_user_id = ${clerkUserId}
    `;

    return (result[0] as SuiteUser) || null;
  } catch (error) {
    console.error('Error fetching suite user:', error);
    throw error;
  }
}

export async function setDodoCustomerId(clerkUserId: string, dodoCustomerId: string): Promise<void> {
  await ensureSuiteSchema();

  try {
    await sql!`
      UPDATE suite_users
      SET dodo_customer_id = ${dodoCustomerId}
      WHERE clerk_user_id = ${clerkUserId}
    `;
  } catch (error) {
    console.error('Error setting dodo customer id:', error);
    throw error;
  }
}

// Idempotently grant/deduct credits for a user, keyed by a unique event id
// (e.g. `${webhookType}:${dodoPaymentOrSubscriptionId}`) so retried webhooks
// never double-apply. Returns the resulting balance, or the current balance
// unchanged if this event was already applied.
export async function applyCreditDelta(
  clerkUserId: string,
  delta: number,
  reason: string,
  dodoEventId: string
): Promise<number> {
  if (!isDatabaseAvailable()) {
    throw new Error('Database not available - please configure NEXT_PUBLIC_DATABASE_URL');
  }

  try {
    const user = await getOrCreateSuiteUser(clerkUserId, null);

    const inserted = await sql!`
      INSERT INTO suite_credit_ledger (user_id, delta, reason, dodo_event_id)
      VALUES (${user.id}, ${delta}, ${reason}, ${dodoEventId})
      ON CONFLICT (dodo_event_id) DO NOTHING
      RETURNING id
    `;

    if (inserted.length === 0) {
      // Already applied this event — return current balance untouched.
      return user.credits_balance;
    }

    const updated = await sql!`
      UPDATE suite_users
      SET credits_balance = credits_balance + ${delta}
      WHERE id = ${user.id}
      RETURNING credits_balance
    `;

    return (updated[0] as { credits_balance: number }).credits_balance;
  } catch (error) {
    console.error('Error applying credit delta:', error);
    throw error;
  }
}

export async function getCreditsBalance(clerkUserId: string): Promise<number> {
  const user = await getSuiteUserByClerkId(clerkUserId);
  return user?.credits_balance ?? 0;
}
