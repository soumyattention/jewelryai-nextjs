'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { DiamondMark } from '../ShapeGlyph';

const LINKS = [
  { href: '/app', label: 'Overview' },
  { href: '/app/leads', label: 'Leads' },
  { href: '/app/builder', label: 'Form' },
  { href: '/app/settings', label: 'Settings' },
];

export function DashboardNav({
  businessName,
  slug,
  appName,
}: {
  businessName: string;
  slug: string;
  appName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await createClient().auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="border-b border-rb-line bg-white">
      <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="flex items-center justify-between gap-4 py-4">
          <Link href="/app" className="flex min-w-0 items-center gap-2.5">
            <DiamondMark filled className="h-2.5 w-2.5 shrink-0 text-rb-gold" />
            <span className="rb-display truncate text-lg leading-none text-rb-charcoal">{businessName}</span>
          </Link>

          <div className="flex shrink-0 items-center gap-4">
            <a
              href={`/d/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rb-caps hidden text-rb-taupe transition-colors hover:text-rb-charcoal sm:block"
            >
              View my form
            </a>
            <button
              type="button"
              onClick={signOut}
              className="rb-caps text-rb-taupe transition-colors hover:text-rb-charcoal"
            >
              Sign out
            </button>
          </div>
        </div>

        <nav className="-mb-px flex gap-6 overflow-x-auto" aria-label={`${appName} dashboard`}>
          {LINKS.map((link) => {
            const active = link.href === '/app' ? pathname === '/app' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`rb-caps whitespace-nowrap border-b-2 pb-3 pt-1 transition-colors ${
                  active
                    ? 'border-rb-gold text-rb-charcoal'
                    : 'border-transparent text-rb-taupe hover:text-rb-charcoal'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
