import { currentUser } from '@clerk/nextjs/server';
import Link from 'next/link';
import { Clapperboard, Copy, Megaphone, ArrowUpRight } from 'lucide-react';
import { SuiteCard } from '../../../components/suite/SuiteCard';

const SECTIONS = [
  {
    href: '/suite/workflows',
    icon: Clapperboard,
    title: 'AI Workflows',
    description: 'One-click template videos — ~50 preset workflows.',
  },
  {
    href: '/suite/copy-shots',
    icon: Copy,
    title: 'Copy Shots',
    description: '200+ viral editorial shots, replicated with your jewelry.',
  },
  {
    href: '/suite/ads-maker',
    icon: Megaphone,
    title: 'Ads Maker',
    description: 'Turn your logo, jewelry, and offer into ad graphics.',
  },
];

export default async function SuiteDashboardPage() {
  const user = await currentUser();
  const firstName = user?.firstName ?? 'there';

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-[28px] font-semibold tracking-tight" style={{ color: 'var(--suite-text-primary)' }}>
        Welcome back, {firstName}
      </h1>
      <p className="mt-1 text-[15px]" style={{ color: 'var(--suite-text-secondary)' }}>
        Pick up where you left off, or start something new.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECTIONS.map((section) => (
          <Link key={section.href} href={section.href}>
            <SuiteCard interactive className="h-full">
              <div
                className="mb-4 flex h-10 w-10 items-center justify-center rounded-full"
                style={{ background: 'var(--suite-accent-soft)' }}
              >
                <section.icon className="h-5 w-5" style={{ color: 'var(--suite-accent)' }} />
              </div>
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
                  {section.title}
                </h2>
                <ArrowUpRight className="h-4 w-4" style={{ color: 'var(--suite-text-tertiary)' }} />
              </div>
              <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: 'var(--suite-text-secondary)' }}>
                {section.description}
              </p>
            </SuiteCard>
          </Link>
        ))}
      </div>
    </div>
  );
}
