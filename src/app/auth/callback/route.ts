import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Where magic links and Google land. Exchanges the code for a session, then
 * sends a brand-new account to onboarding and everyone else where they asked
 * to go.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') || '/app';
  const origin = url.origin;

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error('[auth] code exchange failed', error.message);
    return NextResponse.redirect(`${origin}/login?error=expired`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login?error=no_session`);
  }

  const { data: jeweler } = await supabase
    .from('jewelers')
    .select('id, onboarded')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!jeweler) {
    return NextResponse.redirect(`${origin}/onboarding`);
  }

  // Only allow relative destinations, so a crafted ?next= cannot bounce someone
  // off the site with a valid session in hand.
  const destination = next.startsWith('/') && !next.startsWith('//') ? next : '/app';
  return NextResponse.redirect(`${origin}${destination}`);
}
