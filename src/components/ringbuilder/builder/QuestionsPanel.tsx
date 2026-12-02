'use client';

import type { CustomQuestion } from '@/lib/ringbuilder/config/form-schema';

/**
 * Up to three extra questions. Kept deliberately few: each one is a place a
 * customer can decide the form is too much work.
 */
export function QuestionsPanel({
  questions,
  max,
  onChange,
}: {
  questions: CustomQuestion[];
  max: number;
  onChange: (questions: CustomQuestion[]) => void;
}) {
  function add() {
    if (questions.length >= max) return;
    onChange([
      ...questions,
      {
        id: `q${Date.now().toString(36)}`,
        label: 'When is the occasion?',
        type: 'text',
        required: false,
      },
    ]);
  }

  function update(index: number, patch: Partial<CustomQuestion>) {
    onChange(questions.map((question, i) => (i === index ? ({ ...question, ...patch } as CustomQuestion) : question)));
  }

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="rb-caps text-rb-taupe">Your questions</h2>
        <span className="text-xs text-rb-taupe">
          {questions.length} of {max}
        </span>
      </div>

      <div className="space-y-3">
        {questions.map((question, index) => (
          <div key={question.id} className="space-y-3 border border-rb-line bg-white p-4">
            <div className="flex gap-3">
              <label className="min-w-0 flex-1">
                <span className="rb-caps mb-1.5 block text-rb-taupe">Question</span>
                <input
                  type="text"
                  value={question.label}
                  maxLength={80}
                  onChange={(event) => update(index, { label: event.target.value })}
                  className="w-full border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
                />
              </label>

              <label className="w-36 shrink-0">
                <span className="rb-caps mb-1.5 block text-rb-taupe">Type</span>
                <select
                  value={question.type}
                  onChange={(event) =>
                    update(index, {
                      type: event.target.value as CustomQuestion['type'],
                      options: event.target.value === 'select' ? question.options ?? ['Yes', 'No'] : undefined,
                      min: event.target.value === 'budget_range' ? question.min ?? 25000 : undefined,
                      max: event.target.value === 'budget_range' ? question.max ?? 500000 : undefined,
                      currency: event.target.value === 'budget_range' ? question.currency ?? '₹' : undefined,
                    })
                  }
                  className="w-full border border-rb-line bg-white px-2 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
                >
                  <option value="text">Short text</option>
                  <option value="select">Choice</option>
                  <option value="budget_range">Budget</option>
                </select>
              </label>
            </div>

            {question.type === 'select' && (
              <label className="block">
                <span className="rb-caps mb-1.5 block text-rb-taupe">Choices (one per line)</span>
                <textarea
                  rows={3}
                  value={(question.options ?? []).join('\n')}
                  onChange={(event) =>
                    update(index, {
                      options: event.target.value
                        .split('\n')
                        .map((line) => line.trim())
                        .filter(Boolean)
                        .slice(0, 12),
                    })
                  }
                  className="w-full resize-y border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
                />
              </label>
            )}

            {question.type === 'budget_range' && (
              <div className="grid grid-cols-3 gap-2">
                <label>
                  <span className="rb-caps mb-1.5 block text-rb-taupe">Currency</span>
                  <input
                    type="text"
                    maxLength={6}
                    value={question.currency ?? '₹'}
                    onChange={(event) => update(index, { currency: event.target.value })}
                    className="w-full border border-rb-line bg-white px-2 py-2 text-sm focus:border-rb-gold focus:outline-none"
                  />
                </label>
                <label>
                  <span className="rb-caps mb-1.5 block text-rb-taupe">From</span>
                  <input
                    type="number"
                    value={question.min ?? 0}
                    onChange={(event) => update(index, { min: Number(event.target.value) })}
                    className="w-full border border-rb-line bg-white px-2 py-2 text-sm focus:border-rb-gold focus:outline-none"
                  />
                </label>
                <label>
                  <span className="rb-caps mb-1.5 block text-rb-taupe">To</span>
                  <input
                    type="number"
                    value={question.max ?? 0}
                    onChange={(event) => update(index, { max: Number(event.target.value) })}
                    className="w-full border border-rb-line bg-white px-2 py-2 text-sm focus:border-rb-gold focus:outline-none"
                  />
                </label>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-rb-taupe">
                <input
                  type="checkbox"
                  checked={question.required}
                  onChange={(event) => update(index, { required: event.target.checked })}
                  className="h-4 w-4 accent-[#B99860]"
                />
                Required
              </label>

              <button
                type="button"
                onClick={() => onChange(questions.filter((_, i) => i !== index))}
                className="text-xs text-rb-taupe underline underline-offset-4 hover:text-[#9B4A3C]"
              >
                Remove
              </button>
            </div>
          </div>
        ))}

        {questions.length < max && (
          <button
            type="button"
            onClick={add}
            className="w-full border border-dashed border-rb-line bg-white px-4 py-3 text-sm text-rb-taupe transition-colors hover:border-rb-gold hover:text-rb-charcoal"
          >
            Add a question
          </button>
        )}
      </div>
    </section>
  );
}
