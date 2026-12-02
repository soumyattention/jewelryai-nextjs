'use client';

import type { CustomQuestion } from '@/lib/ringbuilder/config/form-schema';

/**
 * The jeweler's own questions — up to three, asked once, just before contact
 * details. Budget is a range slider rather than a free-text box because a
 * number typed into a box is the question customers most often abandon.
 */
export function CustomQuestionsStep({
  questions,
  answers,
  errors,
  onChange,
}: {
  questions: CustomQuestion[];
  answers: Record<string, string>;
  errors: Record<string, string>;
  onChange: (id: string, value: string) => void;
}) {
  return (
    <div className="max-w-lg space-y-6">
      {questions.map((question) => {
        const id = `rb-q-${question.id}`;
        const value = answers[question.id] ?? '';
        const error = errors[question.id];

        return (
          <div key={question.id}>
            <label htmlFor={id} className="rb-caps mb-2 block text-rb-taupe">
              {question.label}
              {!question.required && <span className="normal-case tracking-normal"> (optional)</span>}
            </label>

            {question.type === 'text' && (
              <input
                id={id}
                type="text"
                maxLength={200}
                value={value}
                onChange={(event) => onChange(question.id, event.target.value)}
                className={inputClass(!!error)}
              />
            )}

            {question.type === 'select' && (
              <select
                id={id}
                value={value}
                onChange={(event) => onChange(question.id, event.target.value)}
                className={inputClass(!!error)}
              >
                <option value="">Select an option</option>
                {(question.options ?? []).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            )}

            {question.type === 'budget_range' && (
              <BudgetRange
                id={id}
                value={value}
                min={question.min ?? 0}
                max={question.max ?? 100000}
                currency={question.currency ?? '₹'}
                onChange={(next) => onChange(question.id, next)}
              />
            )}

            {error && (
              <p role="alert" className="mt-1.5 text-xs text-[#9B4A3C]">
                {error}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function BudgetRange({
  id,
  value,
  min,
  max,
  currency,
  onChange,
}: {
  id: string;
  value: string;
  min: number;
  max: number;
  currency: string;
  onChange: (value: string) => void;
}) {
  const step = Math.max(1000, Math.round((max - min) / 20));
  const current = Number(value) || Math.round((min + max) / 2);

  return (
    <div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        onChange={(event) => onChange(event.target.value)}
        className="w-full accent-[#B99860]"
      />
      <div className="mt-1 flex justify-between text-xs text-rb-taupe">
        <span>
          {currency}
          {min.toLocaleString()}
        </span>
        <span className="text-sm font-medium text-rb-charcoal">
          {currency}
          {current.toLocaleString()}
        </span>
        <span>
          {currency}
          {max.toLocaleString()}+
        </span>
      </div>
    </div>
  );
}

function inputClass(hasError: boolean): string {
  return `w-full border bg-white px-3 py-2.5 text-sm text-rb-charcoal focus:outline-none ${
    hasError ? 'border-[#9B4A3C]' : 'border-rb-line focus:border-rb-gold'
  }`;
}
