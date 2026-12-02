'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './database.types';

/**
 * Browser client. Carries the anon key and the signed-in user's JWT, so every
 * query it makes is subject to RLS — this is the client that can never see
 * another jeweler's data no matter what it asks for.
 */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
