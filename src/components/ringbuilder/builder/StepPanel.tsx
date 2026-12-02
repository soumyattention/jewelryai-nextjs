'use client';

import { useState } from 'react';
import type { FormStep, FormStepId, MasterOption } from '@/lib/ringbuilder/config/form-schema';
import { STEP_TITLES } from '@/lib/ringbuilder/config/form-schema';
import { ThumbnailUpload } from './ThumbnailUpload';

/**
 * One step of the form: on or off, renamed, and its options curated. An empty
 * enabledOptions array means "all of them" — that way a jeweler who never opens
 * this panel automatically picks up any option we add later.
 */
export function StepPanel({
  stepId,
  title,
  step,
  options,
  open,
  onToggleOpen,
  onChange,
  thumbnailFor,
  onAssetChange,
  assets,
}: {
  stepId: FormStepId;
  title: string;
  step: FormStep;
  options: MasterOption[];
  open: boolean;
  onToggleOpen: () => void;
  onChange: (patch: Partial<FormStep>) => void;
  thumbnailFor: (optionId: string) => string;
  onAssetChange: (optionId: string, url: string | null) => void;
  assets: Record<string, string>;
}) {
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);
  const selected = step.enabledOptions.length === 0 ? options.map((o) => o.id) : step.enabledOptions;

  function toggleOption(optionId: string) {
    const next = selected.includes(optionId)
      ? selected.filter((id) => id !== optionId)
      : [...selected, optionId];

    // Never let a step end up with nothing to show.
    if (next.length === 0) return;

    // Back to "all selected" collapses to the empty array, which stays
    // future-proof as the master list grows.
    onChange({ enabledOptions: next.length === options.length ? [] : next });
  }

  return (
    <div>
      <div className="flex items-center gap-3 px-4 py-3">
        <label className="flex cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            checked={step.enabled}
            onChange={(event) => onChange({ enabled: event.target.checked })}
            className="h-4 w-4 accent-[#B99860]"
            aria-label={`Show the ${title} step`}
          />
          <span className="rb-caps text-rb-charcoal">{step.label?.trim() || title}</span>
        </label>

        <span className="ml-auto text-xs text-rb-taupe">
          {step.enabled
            ? `${selected.length} of ${options.length}`
            : `fixed: ${optionLabel(options, step.defaultOption)}`}
        </span>

        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="rb-caps text-rb-taupe transition-colors hover:text-rb-charcoal"
        >
          {open ? 'Close' : 'Edit'}
        </button>
      </div>

      {open && (
        <div className="rb-fade-in space-y-5 border-t border-rb-line bg-[#FBFAF6] px-4 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="rb-caps mb-1.5 block text-rb-taupe">Step name</span>
              <input
                type="text"
                value={step.label ?? ''}
                onChange={(event) => onChange({ label: event.target.value || undefined })}
                placeholder={STEP_TITLES[stepId].eyebrow}
                className="w-full border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
              />
            </label>

            {!step.enabled && (
              <label className="block">
                <span className="rb-caps mb-1.5 block text-rb-taupe">Always use</span>
                <select
                  value={step.defaultOption ?? options[0]?.id}
                  onChange={(event) => onChange({ defaultOption: event.target.value })}
                  className="w-full border border-rb-line bg-white px-3 py-2 text-sm text-rb-charcoal focus:border-rb-gold focus:outline-none"
                >
                  {options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {step.enabled && (
            <div>
              <p className="rb-caps mb-2 text-rb-taupe">Options you offer</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {options.map((option) => {
                  const on = selected.includes(option.id);
                  const custom = Boolean(assets[`${stepId}:${option.id}`]);

                  return (
                    <div
                      key={option.id}
                      className={`border bg-white p-2 transition-colors ${on ? 'border-rb-gold' : 'border-rb-line'}`}
                    >
                      <label className="flex cursor-pointer items-start gap-2">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggleOption(option.id)}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#B99860]"
                        />
                        <span className="min-w-0">
                          {/* eslint-disable-next-line @next/next/no-img-element -- may be absent or remote */}
                          <img
                            src={thumbnailFor(option.id)}
                            alt=""
                            className="mb-1.5 aspect-square w-full bg-[#F4F1EA] object-cover"
                            onError={(event) => {
                              event.currentTarget.style.visibility = 'hidden';
                            }}
                          />
                          <span className="block truncate text-xs text-rb-charcoal">{option.label}</span>
                        </span>
                      </label>

                      <input
                        type="text"
                        value={step.optionLabels?.[option.id] ?? ''}
                        onChange={(event) =>
                          onChange({
                            optionLabels: {
                              ...(step.optionLabels ?? {}),
                              [option.id]: event.target.value,
                            },
                          })
                        }
                        placeholder="Rename"
                        className="mt-1.5 w-full border border-rb-line bg-white px-2 py-1 text-[0.6875rem] text-rb-charcoal focus:border-rb-gold focus:outline-none"
                      />

                      <ThumbnailUpload
                        stepId={stepId}
                        optionId={option.id}
                        hasCustom={custom}
                        busy={uploadingFor === option.id}
                        onBusyChange={(busy) => setUploadingFor(busy ? option.id : null)}
                        onUploaded={(url) => onAssetChange(option.id, url)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function optionLabel(options: MasterOption[], id: string | undefined): string {
  return options.find((option) => option.id === id)?.label ?? options[0]?.label ?? '—';
}
