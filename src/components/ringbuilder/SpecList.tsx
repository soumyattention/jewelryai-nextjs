import { DISCLAIMER } from '@/lib/ringbuilder/constants';
import type { SummaryRow } from '@/lib/ringbuilder/summary';
import { DiamondMark } from './ShapeGlyph';

/** The ◆ motif from the progress line returns here as the list bullet. */
export function SpecList({ rows }: { rows: SummaryRow[] }) {
  return (
    <dl className="divide-y divide-rb-line border-y border-rb-line">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline gap-3 py-2.5">
          <DiamondMark filled className="h-2 w-2 shrink-0 translate-y-[-1px] text-rb-gold" />
          <dt className="rb-caps w-20 shrink-0 text-rb-taupe">{row.label}</dt>
          <dd className="text-sm text-rb-charcoal">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RenderDisclaimer({ className = '' }: { className?: string }) {
  return <p className={`text-[0.6875rem] leading-relaxed text-rb-taupe ${className}`}>{DISCLAIMER}</p>;
}
