'use client';

import { useState } from 'react';
import { LEAD_STATUSES } from '@/lib/ringbuilder/leads';
import type { LeadStatus } from '@/lib/supabase/database.types';
import { DiamondMark } from '../ShapeGlyph';

/** The pipeline as a column of ◇ markers — one tap, saved immediately. */
export function LeadStatusControl({
  leadId,
  initialStatus,
}: {
  leadId: string;
  initialStatus: LeadStatus;
}) {
  const [status, setStatus] = useState<LeadStatus>(initialStatus);
  const [error, setError] = useState(false);

  async function change(next: LeadStatus) {
    const previous = status;
    setStatus(next);
    setError(false);

    try {
      const response = await fetch(`/api/leads/${leadId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      if (!response.ok) throw new Error('failed');
    } catch {
      setStatus(previous);
      setError(true);
    }
  }

  return (
    <div>
      <ul className="space-y-1">
        {LEAD_STATUSES.map((entry) => {
          const active = entry.id === status;
          return (
            <li key={entry.id}>
              <button
                type="button"
                onClick={() => change(entry.id)}
                aria-pressed={active}
                className={`flex w-full items-center gap-2.5 px-2 py-1.5 text-left text-sm transition-colors ${
                  active ? 'bg-[#FBFAF6] text-rb-charcoal' : 'text-rb-taupe hover:text-rb-charcoal'
                }`}
              >
                <DiamondMark filled={active} className="h-2.5 w-2.5 shrink-0 text-rb-gold" />
                {entry.label}
              </button>
            </li>
          );
        })}
      </ul>
      {error && <p className="mt-2 text-xs text-[#9B4A3C]">Could not save — try again.</p>}
    </div>
  );
}
