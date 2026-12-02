'use client';

import { useEffect, useRef, useState } from 'react';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

/** Private notes, autosaved. Nobody wants a save button on a scratchpad. */
export function LeadNotes({ leadId, initialNotes }: { leadId: string; initialNotes: string }) {
  const [notes, setNotes] = useState(initialNotes);
  const [state, setState] = useState<SaveState>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSaved = useRef(initialNotes);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  function onChange(value: string) {
    setNotes(value);
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(async () => {
      if (value === lastSaved.current) return;
      setState('saving');
      try {
        const response = await fetch(`/api/leads/${leadId}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notes: value }),
        });
        if (!response.ok) throw new Error('failed');
        lastSaved.current = value;
        setState('saved');
        setTimeout(() => setState('idle'), 1800);
      } catch {
        setState('error');
      }
    }, 800);
  }

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor="lead-notes" className="rb-caps text-rb-taupe">
          Private notes
        </label>
        <span className="text-xs text-rb-taupe" aria-live="polite">
          {state === 'saving' && 'Saving…'}
          {state === 'saved' && 'Saved'}
          {state === 'error' && <span className="text-[#9B4A3C]">Could not save</span>}
        </span>
      </div>
      <textarea
        id="lead-notes"
        rows={5}
        value={notes}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Quoted 82,000 on the 14th. Wants to see the setting in person."
        className="w-full resize-y border border-rb-line bg-white px-3 py-2.5 text-sm text-rb-charcoal placeholder:text-rb-taupe/70 focus:border-rb-gold focus:outline-none"
      />
      <p className="mt-1.5 text-xs text-rb-taupe">Only you can see this.</p>
    </div>
  );
}
