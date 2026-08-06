'use client';

import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '../../lib/utils';

interface SuiteCardProps extends HTMLMotionProps<'div'> {
  interactive?: boolean;
}

export const SuiteCard = React.forwardRef<HTMLDivElement, SuiteCardProps>(
  ({ className, interactive = false, children, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={cn('suite-card p-5', interactive && 'cursor-pointer', className)}
        whileHover={interactive ? { y: -2, boxShadow: 'var(--suite-shadow-md)' } : undefined}
        whileTap={interactive ? { scale: 0.98 } : undefined}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);
SuiteCard.displayName = 'SuiteCard';
