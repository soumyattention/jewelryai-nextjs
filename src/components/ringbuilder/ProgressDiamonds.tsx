'use client';

import { DiamondMark } from './ShapeGlyph';

/**
 * The signature element: eight ◇ markers on a hairline that fill to ◆ in
 * champagne gold as steps complete.
 */
export function ProgressDiamonds({
  total,
  current,
  completed,
  labels,
  onJump,
}: {
  total: number;
  /** 1-based index of the step being shown. */
  current: number;
  /** 1-based indices already answered. */
  completed: number[];
  labels: string[];
  onJump: (step: number) => void;
}) {
  return (
    <ol className="flex items-center gap-0" aria-label="Progress">
      {Array.from({ length: total }, (_, index) => {
        const step = index + 1;
        const isDone = completed.includes(step);
        const isCurrent = step === current;
        const reachable = isDone || isCurrent;

        return (
          <li key={step} className="flex flex-1 items-center last:flex-none">
            <button
              type="button"
              disabled={!reachable}
              onClick={() => reachable && onJump(step)}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Step ${step}: ${labels[index]}`}
              className={`shrink-0 p-1 transition-colors ${
                isDone || isCurrent ? 'text-rb-gold' : 'text-rb-line'
              } ${reachable ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <DiamondMark filled={isDone} className="h-2.5 w-2.5" />
            </button>
            {step < total && (
              <span
                aria-hidden="true"
                className={`h-px flex-1 transition-colors ${isDone ? 'bg-rb-gold opacity-50' : 'bg-rb-line'}`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
