import type { StoneShape } from '@/lib/ringbuilder/config/schema';

/**
 * Line-art outlines used whenever a real thumbnail has not been generated yet.
 * Drawn on a 100x100 canvas, stroke only, so they inherit the champagne accent.
 */
const OUTLINES: Record<StoneShape, React.ReactNode> = {
  round: (
    <>
      <circle cx="50" cy="50" r="34" />
      <circle cx="50" cy="50" r="18" />
      <path d="M50 16v14M50 70v14M16 50h14M70 50h14M26 26l10 10M74 26L64 36M26 74l10-10M74 74L64 64" />
    </>
  ),
  oval: (
    <>
      <ellipse cx="50" cy="50" rx="24" ry="36" />
      <ellipse cx="50" cy="50" rx="12" ry="19" />
      <path d="M50 14v17M50 69v17M26 50h12M62 50h12" />
    </>
  ),
  cushion: (
    <>
      <path d="M32 18h36a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14H32a14 14 0 0 1-14-14V32a14 14 0 0 1 14-14z" />
      <path d="M40 36h20a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4V40a4 4 0 0 1 4-4z" />
      <path d="M22 22l14 14M78 22L64 36M22 78l14-14M78 78L64 64" />
    </>
  ),
  princess: (
    <>
      <rect x="18" y="18" width="64" height="64" />
      <rect x="36" y="36" width="28" height="28" />
      <path d="M18 18l18 18M82 18L64 36M18 82l18-18M82 82L64 64" />
    </>
  ),
  emerald: (
    <>
      <path d="M34 14h32l14 14v44L66 86H34L20 72V28z" />
      <path d="M38 28h24v44H38z" />
      <path d="M38 40h24M38 52h24M38 64h24" />
    </>
  ),
  pear: (
    <>
      <path d="M50 12c8 14 24 24 24 42a24 24 0 0 1-48 0c0-18 16-28 24-42z" />
      <ellipse cx="50" cy="56" rx="12" ry="14" />
      <path d="M50 12v30M26 54h12M62 54h12" />
    </>
  ),
  marquise: (
    <>
      <path d="M50 10c14 16 20 28 20 40s-6 24-20 40c-14-16-20-28-20-40s6-24 20-40z" />
      <ellipse cx="50" cy="50" rx="10" ry="20" />
      <path d="M50 10v20M50 70v20M30 50h10M60 50h10" />
    </>
  ),
  radiant: (
    <>
      <path d="M32 16h36l14 14v40l-14 14H32L18 70V30z" />
      <path d="M40 34h20l8 8v16l-8 8H40l-8-8V42z" />
      <path d="M18 30l14 12M82 30L68 42M18 70l14-12M82 70L68 58" />
    </>
  ),
  asscher: (
    <>
      <path d="M34 18h32l16 16v32L66 82H34L18 66V34z" />
      <path d="M40 32h20l8 8v20l-8 8H40l-8-8V40z" />
      <path d="M46 44h8v12h-8z" />
    </>
  ),
  heart: (
    <>
      <path d="M50 84C28 68 16 56 16 42a18 18 0 0 1 34-8 18 18 0 0 1 34 8c0 14-12 26-34 42z" />
      <path d="M50 34v34M32 40l18 14M68 40L50 54" />
    </>
  ),
};

export function ShapeGlyph({ shape, className }: { shape: StoneShape; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {OUTLINES[shape]}
    </svg>
  );
}

export function isStoneShape(value: string): value is StoneShape {
  return value in OUTLINES;
}

/** The ◇/◆ marker that carries the whole visual identity. */
export function DiamondMark({ filled, className }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} aria-hidden="true">
      <rect
        x="1.4"
        y="1.4"
        width="7.2"
        height="7.2"
        transform="rotate(45 5 5)"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}
