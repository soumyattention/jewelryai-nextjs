'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { LayoutGrid, Clapperboard, Copy, Megaphone, Settings } from 'lucide-react';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { href: '/suite', label: 'Home', icon: LayoutGrid, exact: true },
  { href: '/suite/workflows', label: 'Workflows', icon: Clapperboard },
  { href: '/suite/copy-shots', label: 'Copy Shots', icon: Copy },
  { href: '/suite/ads-maker', label: 'Ads Maker', icon: Megaphone },
  { href: '/suite/settings', label: 'Settings', icon: Settings },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname.startsWith(href);
}

export function SuiteNav() {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile: fixed bottom tab bar, iOS-style */}
      <nav
        className="suite-material fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around pb-safe-bottom md:hidden"
        style={{ borderTop: '1px solid var(--suite-border)', borderBottom: 'none' }}
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href, item.exact);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium"
              style={{ color: active ? 'var(--suite-accent)' : 'var(--suite-text-tertiary)' }}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Desktop: left sidebar */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col gap-1 p-4 pt-6 md:flex"
        style={{ borderRight: '1px solid var(--suite-border)', background: 'var(--suite-surface)' }}
      >
        <div className="mb-6 px-2 text-lg font-semibold tracking-tight" style={{ color: 'var(--suite-text-primary)' }}>
          Jewelry AI <span style={{ color: 'var(--suite-accent)' }}>Suite</span>
        </div>

        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href, item.exact);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="relative">
              {active && (
                <motion.div
                  layoutId="suite-nav-active"
                  className="absolute inset-0 rounded-xl"
                  style={{ background: 'var(--suite-accent-soft)' }}
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <div
                className="relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium"
                style={{ color: active ? 'var(--suite-accent)' : 'var(--suite-text-secondary)' }}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.4 : 2} />
                {item.label}
              </div>
            </Link>
          );
        })}
      </aside>
    </>
  );
}
