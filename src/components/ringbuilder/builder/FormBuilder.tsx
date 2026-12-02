'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  FORM_STEP_IDS,
  MAX_CUSTOM_QUESTIONS,
  STEP_TITLES,
  masterOptions,
  thumbnailFolderFor,
  validateFormConfig,
  type CustomQuestion,
  type FormConfig,
  type FormStepId,
} from '@/lib/ringbuilder/config/form-schema';
import { thumbnailPath } from '@/lib/ringbuilder/config/options';
import { assetKey, resolveForm } from '@/lib/ringbuilder/config/resolve';
import { publicFormUrl } from '@/lib/ringbuilder/constants';
import { publishFormConfig } from '@/app/(rc)/app/builder/actions';
import { RingBuilder } from '../RingBuilder';
import { StepPanel } from './StepPanel';
import { BrandingPanel } from './BrandingPanel';
import { QuestionsPanel } from './QuestionsPanel';
import { ContactPanel } from './ContactPanel';

type Tab = 'edit' | 'preview';

/**
 * Curation, not a form builder. Every control here narrows the master option
 * tree, so whatever the jeweler publishes is something the render prompt
 * already knows how to draw.
 */
export function FormBuilder({
  initialConfig,
  initialAssets,
  slug,
  businessName,
  version,
}: {
  initialConfig: FormConfig;
  initialAssets: Record<string, string>;
  slug: string;
  businessName: string;
  version: number;
}) {
  const [config, setConfig] = useState<FormConfig>(initialConfig);
  const [assets, setAssets] = useState(initialAssets);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('edit');
  const [openStep, setOpenStep] = useState<FormStepId | null>('stone_shape');

  const issues = useMemo(() => validateFormConfig(config), [config]);

  // Preview is the real configurator, driven by the config being edited.
  const preview = useMemo(
    () =>
      resolveForm({
        formConfig: config,
        assets,
        version,
        jeweler: { slug, businessName, whatsapp: null, logoUrl: config.branding.logoUrl ?? null },
      }),
    [config, assets, slug, businessName, version]
  );

  // Leaving with unsaved edits loses them, so ask first.
  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function update(next: FormConfig) {
    setConfig(next);
    setDirty(true);
    setMessage(null);
    setError(null);
  }

  function updateStep(id: FormStepId, patch: Partial<FormConfig['steps'][FormStepId]>) {
    update({
      ...config,
      steps: { ...config.steps, [id]: { ...config.steps[id]!, ...patch } },
    });
  }

  async function publish() {
    setSaving(true);
    setError(null);
    setMessage(null);

    const result = await publishFormConfig(config);
    setSaving(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setDirty(false);
    setMessage(`Published. Your link now shows version ${result.version}.`);
  }

  const enabledCount = FORM_STEP_IDS.filter((id) => config.steps[id]?.enabled).length;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-32 pt-8 sm:px-8">
      <div className="mb-6">
        <p className="rb-caps mb-2 text-rb-gold">Your form</p>
        <h1 className="rb-display text-3xl text-rb-charcoal sm:text-4xl">What customers see</h1>
        <p className="mt-2 max-w-xl text-sm text-rb-taupe">
          Switch off anything you do not offer. Whatever is left is what customers choose from — and exactly what we
          render.
        </p>
      </div>

      {/* Mobile tabs; desktop shows both panes at once. */}
      <div className="mb-4 flex gap-2 lg:hidden">
        {(['edit', 'preview'] as Tab[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
            className={`rb-caps flex-1 border px-4 py-2.5 transition-colors ${
              tab === value ? 'border-rb-gold bg-white text-rb-charcoal' : 'border-rb-line bg-white text-rb-taupe'
            }`}
          >
            {value === 'edit' ? 'Edit' : 'Preview'}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={`space-y-8 ${tab === 'preview' ? 'hidden lg:block' : ''}`}>
          <section>
            <h2 className="rb-caps mb-3 text-rb-taupe">Steps ({enabledCount} on)</h2>
            <div className="divide-y divide-rb-line border border-rb-line bg-white">
              {FORM_STEP_IDS.map((id) => (
                <StepPanel
                  key={id}
                  stepId={id}
                  title={STEP_TITLES[id].eyebrow}
                  step={config.steps[id]!}
                  options={masterOptions(id)}
                  assets={assets}
                  open={openStep === id}
                  onToggleOpen={() => setOpenStep(openStep === id ? null : id)}
                  onChange={(patch) => updateStep(id, patch)}
                  thumbnailFor={(optionId) =>
                    assets[assetKey(id, optionId)] ?? thumbnailPath(thumbnailFolderFor(id), optionId)
                  }
                  onAssetChange={(optionId, url) =>
                    setAssets((current) => {
                      const next = { ...current };
                      if (url) next[assetKey(id, optionId)] = url;
                      else delete next[assetKey(id, optionId)];
                      return next;
                    })
                  }
                />
              ))}
            </div>
          </section>

          <BrandingPanel
            branding={config.branding}
            onChange={(branding) => update({ ...config, branding })}
          />

          <QuestionsPanel
            questions={config.customQuestions}
            max={MAX_CUSTOM_QUESTIONS}
            onChange={(customQuestions: CustomQuestion[]) => update({ ...config, customQuestions })}
          />

          <ContactPanel
            contactFields={config.contactFields}
            onChange={(contactFields) => update({ ...config, contactFields })}
          />
        </div>

        <aside className={`${tab === 'edit' ? 'hidden lg:block' : ''}`}>
          <div className="lg:sticky lg:top-6">
            <p className="rb-caps mb-3 text-rb-taupe">Live preview</p>
            <div
              className="overflow-hidden rounded-[2rem] border-[10px] border-rb-charcoal bg-rb-ivory"
              style={{ '--rb-gold': config.branding.accentColor } as React.CSSProperties}
            >
              <div className="max-h-[36rem] overflow-y-auto">
                <div className="px-1 pt-4">
                  <p className="rb-display px-4 text-lg text-rb-charcoal">{config.branding.headline}</p>
                  {config.branding.subtext && (
                    <p className="px-4 pt-1 text-xs text-rb-taupe">{config.branding.subtext}</p>
                  )}
                </div>
                {/* The real wizard, in preview mode: no lead is ever submitted. */}
                <RingBuilder key={previewKey(config)} form={preview} preview />
              </div>
            </div>
            <p className="mt-3 text-xs text-rb-taupe">
              This is the actual configurator. Publish to make it live at{' '}
              <a href={`/d/${slug}`} target="_blank" rel="noopener noreferrer" className="text-rb-gold underline underline-offset-4">
                /d/{slug}
              </a>
              .
            </p>
          </div>
        </aside>
      </div>

      {/* Sticky publish bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-rb-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="min-w-0 text-xs">
            {error && <span className="text-[#9B4A3C]">{error}</span>}
            {!error && issues.length > 0 && <span className="text-[#9B4A3C]">{issues[0]!.message}</span>}
            {!error && issues.length === 0 && message && <span className="text-rb-taupe">{message}</span>}
            {!error && issues.length === 0 && !message && (
              <span className="text-rb-taupe">
                {dirty ? 'Unsaved changes' : `Live: ${publicFormUrl(slug)}`}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={`/d/${slug}?preview=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-rb-line bg-white px-4 py-2.5 text-sm text-rb-charcoal transition-colors hover:border-rb-gold"
            >
              Preview full page
            </a>
            <button
              type="button"
              onClick={publish}
              disabled={saving || issues.length > 0}
              className="bg-rb-charcoal px-6 py-2.5 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? 'Publishing…' : 'Save and publish'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Remounts the preview when the step shape changes, so it never shows a stale step. */
function previewKey(config: FormConfig): string {
  return FORM_STEP_IDS.filter((id) => config.steps[id]?.enabled).join(',') + `:${config.customQuestions.length}`;
}
