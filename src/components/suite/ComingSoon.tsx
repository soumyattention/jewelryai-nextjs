import type { LucideIcon } from 'lucide-react';
import { SuiteCard } from './SuiteCard';

interface ComingSoonProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function ComingSoon({ icon: Icon, title, description }: ComingSoonProps) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center py-16 text-center">
      <div
        className="mb-5 flex h-14 w-14 items-center justify-center rounded-full"
        style={{ background: 'var(--suite-accent-soft)' }}
      >
        <Icon className="h-7 w-7" style={{ color: 'var(--suite-accent)' }} />
      </div>
      <h1 className="text-[22px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
        {title}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed" style={{ color: 'var(--suite-text-secondary)' }}>
        {description}
      </p>
      <SuiteCard className="mt-8 w-full text-sm" style={{ color: 'var(--suite-text-tertiary)' }}>
        Coming soon — this section is being built next.
      </SuiteCard>
    </div>
  );
}
