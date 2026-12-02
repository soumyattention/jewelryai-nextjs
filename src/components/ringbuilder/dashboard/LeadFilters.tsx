'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import type { LeadStatus } from '@/lib/supabase/database.types';

/** Filters write to the URL, so a filtered view can be bookmarked and shared. */
export function LeadFilters({
  statuses,
  current,
}: {
  statuses: { id: LeadStatus; label: string }[];
  current: { status?: string; q?: string; from?: string; to?: string };
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(current.q ?? '');

  function apply(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(params.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    router.push(`/app/leads?${next.toString()}`);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        apply({ q: q || undefined });
      }}
      className="flex flex-wrap items-end gap-3"
    >
      <div className="min-w-[12rem] flex-1">
        <label htmlFor="lead-q" className="rb-caps mb-1.5 block text-rb-taupe">
          Search
        </label>
        <input
          id="lead-q"
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Name, email or note"
          className="w-full border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="lead-status" className="rb-caps mb-1.5 block text-rb-taupe">
          Status
        </label>
        <select
          id="lead-status"
          value={current.status ?? ''}
          onChange={(event) => apply({ status: event.target.value || undefined })}
          className="border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
        >
          <option value="">All</option>
          {statuses.map((status) => (
            <option key={status.id} value={status.id}>
              {status.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="lead-from" className="rb-caps mb-1.5 block text-rb-taupe">
          From
        </label>
        <input
          id="lead-from"
          type="date"
          value={current.from ?? ''}
          onChange={(event) => apply({ from: event.target.value || undefined })}
          className="border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="lead-to" className="rb-caps mb-1.5 block text-rb-taupe">
          To
        </label>
        <input
          id="lead-to"
          type="date"
          value={current.to ?? ''}
          onChange={(event) => apply({ to: event.target.value || undefined })}
          className="border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
        />
      </div>

      <button
        type="submit"
        className="border border-rb-line bg-white px-4 py-2 text-sm text-rb-charcoal transition-colors hover:border-rb-gold"
      >
        Apply
      </button>

      {(current.status || current.q || current.from || current.to) && (
        <button
          type="button"
          onClick={() => {
            setQ('');
            router.push('/app/leads');
          }}
          className="px-2 py-2 text-sm text-rb-taupe underline underline-offset-4 hover:text-rb-charcoal"
        >
          Clear
        </button>
      )}
    </form>
  );
}
