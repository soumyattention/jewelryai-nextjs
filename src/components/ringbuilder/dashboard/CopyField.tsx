'use client';

import { useState } from 'react';

/** A read-only value with the one action anyone actually wants: copy it. */
export function CopyField({
  label,
  value,
  multiline = false,
}: {
  label: string;
  value: string;
  multiline?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(label, value);
    }
  }

  return (
    <div>
      <p className="rb-caps mb-2 text-rb-taupe">{label}</p>
      <div className="flex items-stretch gap-2">
        {multiline ? (
          <textarea
            readOnly
            value={value}
            rows={3}
            onFocus={(event) => event.currentTarget.select()}
            className="min-w-0 flex-1 resize-none border border-rb-line bg-white px-3 py-2.5 font-mono text-xs text-rb-charcoal focus:border-rb-gold focus:outline-none"
          />
        ) : (
          <input
            readOnly
            value={value}
            onFocus={(event) => event.currentTarget.select()}
            className="min-w-0 flex-1 border border-rb-line bg-white px-3 py-2.5 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
          />
        )}
        <button
          type="button"
          onClick={copy}
          className="shrink-0 border border-rb-line bg-white px-4 text-sm text-rb-charcoal transition-colors hover:border-rb-gold"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
