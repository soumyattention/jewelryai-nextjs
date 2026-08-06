'use client';

import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

interface CreditsBadgeProps {
  balance: number;
}

export function CreditsBadge({ balance }: CreditsBadgeProps) {
  return (
    <Link href="/suite/billing">
      <motion.div
        className="flex items-center gap-1.5 rounded-full border pl-2.5 pr-3 py-1.5 text-sm font-medium"
        style={{
          background: 'var(--suite-accent-soft)',
          borderColor: 'var(--suite-border)',
          color: 'var(--suite-text-primary)',
        }}
        whileTap={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--suite-accent)' }} />
        <span>{balance.toLocaleString()}</span>
      </motion.div>
    </Link>
  );
}
