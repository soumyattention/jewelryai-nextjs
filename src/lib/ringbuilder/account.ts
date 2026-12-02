import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { JewelerRow } from '@/lib/supabase/database.types';

/**
 * The signed-in JewelryAI account. `jewelers` is the account row: one business
 * per login, and the tenant every other table hangs off. Later products can
 * read this same row rather than inventing their own account model.
 */

export async function getUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** The caller's jeweler, or null if signed out or not yet onboarded. */
export async function getJeweler(): Promise<JewelerRow | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // RLS means this can only ever return the caller's own row.
  const { data } = await supabase.from('jewelers').select('*').eq('user_id', user.id).maybeSingle();
  return (data as JewelerRow | null) ?? null;
}

/**
 * For pages under /app: sends the user to login if signed out, and to
 * onboarding if they have an account but no business yet.
 */
export async function requireJeweler(): Promise<JewelerRow> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data } = await supabase.from('jewelers').select('*').eq('user_id', user.id).maybeSingle();
  if (!data) redirect('/onboarding');

  return data as JewelerRow;
}
