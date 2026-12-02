import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/ringbuilder/auth/LoginForm';
import { APP_NAME } from '@/lib/ringbuilder/constants';
import { createClient } from '@/lib/supabase/server';
import { DiamondMark } from '@/components/ringbuilder/ShapeGlyph';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in',
  description: `Sign in to ${process.env.NEXT_PUBLIC_APP_NAME || 'JewelryAI'}.`,
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect('/app');

  const query = await searchParams;
  const next = typeof query.next === 'string' ? query.next : '/app';

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-2.5">
          <DiamondMark filled className="h-2.5 w-2.5 text-rb-gold" />
          <span className="rb-display text-2xl leading-none text-rb-charcoal">{APP_NAME}</span>
        </div>

        <h1 className="rb-display mb-2 text-3xl text-rb-charcoal">Sign in</h1>
        <p className="mb-8 text-sm text-rb-taupe">
          One account for everything you build with {APP_NAME}. No password to remember.
        </p>

        <LoginForm next={next} />
      </div>
    </main>
  );
}
