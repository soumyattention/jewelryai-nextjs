'use client';

import { useId, useState } from 'react';

/** "More options ▾" disclosure used by the setting and shank steps. */
export function Expander({
  label = 'More options',
  children,
  defaultOpen = false,
}: {
  label?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();

  return (
    <div className="border-t border-rb-line pt-4">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={id}
        className="rb-caps inline-flex items-center gap-2 text-rb-taupe transition-colors hover:text-rb-charcoal"
      >
        {label}
        <span aria-hidden="true" className="text-[0.6rem]">
          {open ? '▴' : '▾'}
        </span>
      </button>
      {open && (
        <div id={id} className="rb-fade-in mt-4">
          {children}
        </div>
      )}
    </div>
  );
}
