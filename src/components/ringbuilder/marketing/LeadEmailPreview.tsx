import { DiamondMark } from '../ShapeGlyph';

const ROWS = [
  ['Shape', 'Oval'],
  ['Stone', 'Lab-grown diamond'],
  ['Carat', '1.50 ct'],
  ['Setting', 'Cathedral · Claw'],
  ['Halo', 'Hidden halo'],
  ['Metal', 'Rose 18k gold'],
];

/**
 * A rendering of the real lead email, built from the same tokens rather than a
 * screenshot — so it stays honest when the email changes.
 */
export function LeadEmailPreview() {
  return (
    <div className="overflow-hidden border border-rb-line bg-white shadow-[0_20px_50px_-30px_rgba(26,26,28,0.5)]">
      <div className="bg-rb-charcoal px-5 py-3">
        <span className="rb-caps text-rb-ivory">New ring design</span>
      </div>

      <div className="px-5 pt-5">
        <p className="text-lg font-semibold text-rb-charcoal">Priya Nair designed a ring</p>
        <p className="mt-1 text-xs text-rb-taupe">Through your Almas Fine Jewellery design link.</p>
      </div>

      <div className="mt-4 flex aspect-square items-center justify-center border-y border-rb-line bg-[#FBFAF6]">
        <div className="text-center">
          <DiamondMark filled className="mx-auto mb-2 h-6 w-6 text-rb-gold" />
          <span className="rb-caps text-rb-taupe">Their render</span>
        </div>
      </div>

      <dl className="px-5 pt-4">
        {ROWS.map(([label, value]) => (
          <div key={label} className="flex items-baseline gap-3 border-b border-rb-line py-1.5 last:border-0">
            <dt className="rb-caps w-16 shrink-0 text-rb-taupe">{label}</dt>
            <dd className="text-xs text-rb-charcoal">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="px-5 pb-5 pt-4">
        <span className="block bg-rb-gold px-4 py-3 text-center text-sm font-semibold text-white">
          Message on WhatsApp
        </span>
        <span className="mt-2 block border border-rb-line px-4 py-2.5 text-center text-xs text-rb-charcoal">
          Open in dashboard
        </span>
      </div>
    </div>
  );
}
