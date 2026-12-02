import 'server-only';

import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

/**
 * Service-role client. Bypasses RLS entirely.
 *
 * Legitimate uses, all of them requests that have no signed-in user:
 *   - the public configurator reading a jeweler's live form by slug
 *   - /api/generate writing a lead, render and usage counter for an anonymous visitor
 *   - the digest cron, which acts for every jeweler at once
 *
 * Never import this from a client component. The `server-only` import above
 * turns a mistake into a build error rather than a leaked key.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error('Supabase service credentials are not configured.');
  }

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
