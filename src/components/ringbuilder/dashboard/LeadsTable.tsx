'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LEAD_STATUSES } from '@/lib/ringbuilder/leads';
import type { LeadStatus } from '@/lib/supabase/database.types';
import { waLink } from '@/lib/ringbuilder/delivery/whatsapp';

export interface LeadRowView {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  status: LeadStatus;
  createdAt: string;
  summary: string;
  imageUrl: string | null;
}

/** Table on desktop, cards on mobile — the same rows, laid out for the hand. */
export function LeadsTable({ rows }: { rows: LeadRowView[] }) {
  const [statuses, setStatuses] = useState<Record<string, LeadStatus>>(
    Object.fromEntries(rows.map((row) => [row.id, row.status]))
  );
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  async function updateStatus(id: string, status: LeadStatus) {
    const previous = statuses[id]!;
    // Optimistic: the dropdown is the whole interaction, so it must feel instant.
    setStatuses((current) => ({ ...current, [id]: status }));
    setFailed((current) => ({ ...current, [id]: false }));

    try {
      const response = await fetch(`/api/leads/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error('failed');
    } catch {
      setStatuses((current) => ({ ...current, [id]: previous }));
      setFailed((current) => ({ ...current, [id]: true }));
    }
  }

  return (
    <div className="border border-rb-line bg-white">
      {/* Desktop */}
      <table className="hidden w-full text-sm md:table">
        <thead>
          <tr className="border-b border-rb-line text-left">
            <Th>Date</Th>
            <Th>Customer</Th>
            <Th>Design</Th>
            <Th>Contact</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-rb-line last:border-0 hover:bg-[#FBFAF6]">
              <td className="px-4 py-3 align-top text-xs text-rb-taupe">
                {new Date(row.createdAt).toLocaleDateString()}
              </td>
              <td className="px-4 py-3 align-top">
                <Link href={`/app/leads/${row.id}`} className="font-medium text-rb-charcoal hover:text-rb-gold">
                  {row.name}
                </Link>
                <p className="text-xs text-rb-taupe">{row.email}</p>
              </td>
              <td className="px-4 py-3 align-top">
                <div className="flex items-start gap-3">
                  <Thumb url={row.imageUrl} />
                  <span className="text-xs leading-relaxed text-rb-taupe">{row.summary}</span>
                </div>
              </td>
              <td className="px-4 py-3 align-top">
                <ContactLinks row={row} />
              </td>
              <td className="px-4 py-3 align-top">
                <StatusSelect
                  value={statuses[row.id]!}
                  failed={failed[row.id]}
                  onChange={(status) => updateStatus(row.id, status)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile */}
      <ul className="divide-y divide-rb-line md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="p-4">
            <div className="flex items-start gap-3">
              <Thumb url={row.imageUrl} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <Link href={`/app/leads/${row.id}`} className="font-medium text-rb-charcoal">
                    {row.name}
                  </Link>
                  <span className="rb-caps shrink-0 text-rb-taupe">
                    {new Date(row.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-rb-taupe">{row.summary}</p>
                <div className="mt-2">
                  <ContactLinks row={row} />
                </div>
              </div>
            </div>
            <div className="mt-3">
              <StatusSelect
                value={statuses[row.id]!}
                failed={failed[row.id]}
                onChange={(status) => updateStatus(row.id, status)}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Thumb({ url }: { url: string | null }) {
  if (!url) {
    return <span className="block h-11 w-11 shrink-0 border border-rb-line bg-[#FBFAF6]" aria-hidden="true" />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- remote CDN object
    <img src={url} alt="" className="h-11 w-11 shrink-0 border border-rb-line object-cover" />
  );
}

function ContactLinks({ row }: { row: LeadRowView }) {
  return (
    <div className="flex items-center gap-3">
      <a
        href={waLink(row.whatsapp, `Hello ${row.name}, about the ring you designed`)}
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-rb-gold underline underline-offset-4"
      >
        WhatsApp
      </a>
      <a href={`mailto:${row.email}`} className="text-xs text-rb-taupe underline underline-offset-4">
        Email
      </a>
    </div>
  );
}

function StatusSelect({
  value,
  failed,
  onChange,
}: {
  value: LeadStatus;
  failed?: boolean;
  onChange: (status: LeadStatus) => void;
}) {
  return (
    <div>
      <select
        aria-label="Lead status"
        value={value}
        onChange={(event) => onChange(event.target.value as LeadStatus)}
        className={`w-full max-w-[10.5rem] border bg-white px-2 py-1.5 text-xs text-rb-charcoal focus:outline-none ${
          failed ? 'border-[#9B4A3C]' : 'border-rb-line focus:border-rb-gold'
        }`}
      >
        {LEAD_STATUSES.map((status) => (
          <option key={status.id} value={status.id}>
            {status.label}
          </option>
        ))}
      </select>
      {failed && <p className="mt-1 text-[0.6875rem] text-[#9B4A3C]">Could not save — try again.</p>}
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="rb-caps px-4 py-2.5 font-medium text-rb-taupe">{children}</th>;
}
