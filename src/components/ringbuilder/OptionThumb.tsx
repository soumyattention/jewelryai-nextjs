'use client';

import { useState } from 'react';
import { ShapeGlyph, isStoneShape } from './ShapeGlyph';

/**
 * Option thumbnail with a graceful fallback: until the real .webp files are
 * generated, every card still shows something intentional — line art for the
 * stone shapes, a typeset tile everywhere else.
 */
export function OptionThumb({
  src,
  label,
  optionId,
  className = '',
}: {
  src: string;
  label: string;
  optionId: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#FBFAF6] ${className}`}
        aria-hidden="true"
      >
        {isStoneShape(optionId) ? (
          <ShapeGlyph shape={optionId} className="h-2/3 w-2/3 text-rb-gold opacity-70" />
        ) : (
          <span className="rb-caps px-3 text-center text-rb-taupe">{label}</span>
        )}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- thumbnails are local, fixed-size, and may legitimately be absent
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
