import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { OnboardingFlow } from '@/components/ringbuilder/auth/OnboardingFlow';
import { APP_NAME } from '@/lib/ringbuilder/constants';
import { DiamondMark } from '@/components/ringbuilder/ShapeGlyph';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Set up your link', robots: { index: false, follow: false } };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login?next=/onboarding');

  const { data: existing } = await supabase
    .from('jewelers')
    .select('slug')
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) redirect('/app');

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12 sm:px-8">
      <div className="mb-10 flex items-center gap-2.5">
        <DiamondMark filled className="h-2.5 w-2.5 text-rb-gold" />
        <span className="rb-display text-2xl leading-none text-rb-charcoal">{APP_NAME}</span>
      </div>

      <OnboardingFlow defaultEmail={user.email ?? ''} />
    </main>
  );
}
