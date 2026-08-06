'use client';

import { UserButton } from '@clerk/nextjs';
import { CreditsBadge } from './CreditsBadge';

interface SuiteTopbarProps {
  creditsBalance: number;
}

export function SuiteTopbar({ creditsBalance }: SuiteTopbarProps) {
  return (
    <header
      className="suite-material sticky top-0 z-30 flex items-center justify-end gap-3 px-4 pt-safe-top pb-2.5 md:px-8 md:py-3"
      style={{ borderTop: 'none' }}
    >
      <CreditsBadge balance={creditsBalance} />
      <UserButton />
    </header>
  );
}
