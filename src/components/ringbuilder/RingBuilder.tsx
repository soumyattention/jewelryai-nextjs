'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DISPLAY, PRONG_STYLES, SHANK_WIDTHS } from '@/lib/ringbuilder/config/options';
import {
  applyOption,
  selectedOptionFor,
  type ResolvedForm,
  type ResolvedStep,
} from '@/lib/ringbuilder/config/resolve';
import {
  RingConfigSchema,
  reconcileConfig,
  type Finish,
  type PartialRingConfig,
  type ProngStyle,
  type RingConfig,
  type ShankWidth,
} from '@/lib/ringbuilder/config/schema';
import { SESSION_COOKIE, STORAGE_KEY } from '@/lib/ringbuilder/constants';
import type { LeadInput } from '@/lib/ringbuilder/lead';
import { ChipTrail, type Chip } from './ChipTrail';
import { Expander } from './Expander';
import { ProgressDiamonds } from './ProgressDiamonds';
import { ChoiceGrid, columnsFor } from './steps/ChoiceGrid';
import { ContactStep } from './steps/ContactStep';
import { CustomQuestionsStep } from './steps/CustomQuestionsStep';
import { MetalStep } from './steps/MetalStep';
import { PillGroup } from './steps/PillGroup';
import { ResultStep, type ResultStatus } from './steps/ResultStep';

const CONFIRM_MS = 250;

interface PersistedState {
  config: PartialRingConfig;
  step: number;
  answers: Record<string, string>;
  result: { imageUrl: string | null; shareId: string | null; rendered: boolean } | null;
}

export function RingBuilder({
  form,
  initialStep = 1,
  preview = false,
  embed = false,
}: {
  form: ResolvedForm;
  initialStep?: number;
  /** Builder preview: everything works except actually submitting a lead. */
  preview?: boolean;
  embed?: boolean;
}) {
  /* --------------------------------------------------------------- layout */

  const designSteps = form.steps;
  const hasQuestions = form.customQuestions.length > 0;
  const questionStep = hasQuestions ? designSteps.length + 1 : null;
  const contactStep = designSteps.length + (hasQuestions ? 1 : 0) + 1;
  const resultStep = contactStep + 1;
  const totalSteps = contactStep;

  /* ---------------------------------------------------------------- state */

  const [config, setConfig] = useState<PartialRingConfig>(form.fixed);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(() => clamp(initialStep, resultStep));
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [result, setResult] = useState<PersistedState['result']>(null);
  const [status, setStatus] = useState<ResultStatus>('generating');
  const [generationStarted, setGenerationStarted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const sessionIdRef = useRef<string>('');
  const seenStepsRef = useRef<Set<string>>(new Set());
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Contact details live in memory only — never in localStorage.
  const leadRef = useRef<LeadInput | null>(null);

  const storageKey = `${STORAGE_KEY}:${form.jeweler?.slug ?? 'house'}`;

  /* --------------------------------------------------------------- events */

  const track = useCallback(
    (type: string, stepKey?: string, meta?: Record<string, unknown>) => {
      if (!sessionIdRef.current || preview) return;
      const body = JSON.stringify({
        type,
        step: stepKey,
        sessionId: sessionIdRef.current,
        slug: form.jeweler?.slug ?? null,
        meta,
      });
      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/events', new Blob([body], { type: 'application/json' }));
          return;
        }
      } catch {
        // falls through to fetch
      }
      void fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => undefined);
    },
    [form.jeweler?.slug, preview]
  );

  /* ---------------------------------------------------------- persistence */

  useEffect(() => {
    sessionIdRef.current = readOrCreateSessionId();
    if (preview) {
      setHydrated(true);
      return;
    }

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const stored = JSON.parse(raw) as Partial<PersistedState>;
        if (stored.config) setConfig(reconcileConfig({ ...form.fixed, ...stored.config }));
        if (stored.answers) setAnswers(stored.answers);
        if (stored.result) {
          setResult(stored.result);
          setStatus(stored.result.rendered ? 'ready' : 'no_render');
          setGenerationStarted(true);
        }
        if (!hasStepInUrl() && typeof stored.step === 'number') setStep(clamp(stored.step, resultStep));
      }
    } catch {
      // A corrupt entry should never block the wizard.
    }

    setHydrated(true);
    // form.fixed is stable per render of a given form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey, preview]);

  useEffect(() => {
    if (!hydrated || preview) return;
    try {
      const payload: PersistedState = { config, step, answers, result };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Private mode and full quotas are not worth surfacing to the user.
    }
  }, [config, step, answers, result, hydrated, storageKey, preview]);

  /* -------------------------------------------------------------- history */

  useEffect(() => {
    if (preview) return;
    function onPopState() {
      setStep(clamp(stepFromUrl() ?? 1, resultStep));
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [resultStep, preview]);

  const goToStep = useCallback(
    (next: number, mode: 'push' | 'replace' = 'push') => {
      const clamped = clamp(next, resultStep);
      setStep(clamped);

      if (!preview) {
        const url = new URL(window.location.href);
        url.searchParams.set('step', String(clamped));
        window.history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', url.toString());
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [resultStep, preview]
  );

  useEffect(() => {
    if (!hydrated) return;
    const key = stepKeyFor(step, designSteps, questionStep, contactStep);
    if (seenStepsRef.current.has(key)) return;
    seenStepsRef.current.add(key);
    track('step_viewed', key);
  }, [step, hydrated, track, designSteps, questionStep, contactStep]);

  useEffect(
    () => () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    },
    []
  );

  /* ------------------------------------------------------------ selection */

  const selectOption = useCallback(
    (design: ResolvedStep, index: number, optionId: string) => {
      setConfig((current) => applyOption(current, design.id, optionId));
      track('step_completed', design.id, { option: optionId });

      if (!design.autoAdvance) return;

      setConfirmingId(optionId);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        setConfirmingId(null);
        goToStep(index + 2);
      }, CONFIRM_MS);
    },
    [goToStep, track]
  );

  /* ----------------------------------------------------------- generation */

  const runGeneration = useCallback(
    async (lead: LeadInput) => {
      const parsed = RingConfigSchema.safeParse(config);
      if (!parsed.success) {
        setStatus('error');
        setErrorMessage('Some choices are still missing. Step back and complete them, then try again.');
        goToStep(resultStep);
        return;
      }

      leadRef.current = lead;
      setGenerationStarted(true);
      setStatus('generating');
      setErrorMessage(null);
      goToStep(resultStep);

      if (preview) {
        setStatus('error');
        setErrorMessage('This is a preview of your form. Publish it, then try the live link to generate a ring.');
        return;
      }

      try {
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: form.jeweler?.slug ?? null,
            config: parsed.data,
            lead,
            customAnswers: answers,
            sessionId: sessionIdRef.current,
          }),
        });

        const payload = (await response.json()) as {
          imageUrl?: string | null;
          shareId?: string | null;
          rendered?: boolean;
          error?: string;
          fieldErrors?: Record<string, string>;
        };

        if (!response.ok) {
          if (payload.fieldErrors) setAnswerErrors(payload.fieldErrors);
          setStatus('error');
          setErrorMessage(payload.error ?? 'Something went wrong on our side — your design is saved, try again.');
          return;
        }

        setResult({
          imageUrl: payload.imageUrl ?? null,
          shareId: payload.shareId ?? null,
          rendered: payload.rendered !== false,
        });
        setStatus(payload.rendered === false ? 'no_render' : 'ready');
      } catch {
        setStatus('error');
        setErrorMessage('Something went wrong on our side — your design is saved, try again.');
      }
    },
    [config, answers, form.jeweler?.slug, goToStep, resultStep, preview]
  );

  /* ------------------------------------------------------------------ view */

  const completed = useMemo(
    () => completedStepNumbers(config, designSteps, answers, form.customQuestions, questionStep),
    [config, designSteps, answers, form.customQuestions, questionStep]
  );
  const chips = useMemo(() => chipsFor(config, designSteps), [config, designSteps]);

  const isResult = step === resultStep;
  const design = step <= designSteps.length ? designSteps[step - 1] : undefined;
  const completeConfig = useMemo(() => {
    const parsed = RingConfigSchema.safeParse(config);
    return parsed.success ? (parsed.data as RingConfig) : null;
  }, [config]);

  const canContinue = completed.includes(step);

  return (
    <div className={`mx-auto w-full max-w-5xl px-5 pb-16 sm:px-8 ${embed ? 'pt-4' : 'pt-6'}`}>
      <div className="mb-8 space-y-4">
        {!isResult && (
          <ProgressDiamonds
            total={totalSteps}
            current={step}
            completed={completed}
            labels={[...designSteps.map((s) => s.eyebrow), ...(hasQuestions ? ['Details'] : []), 'Contact']}
            onJump={goToStep}
          />
        )}
        {!isResult && chips.length > 0 && <ChipTrail chips={chips} onJump={goToStep} />}
      </div>

      <div key={step} className="rb-step-enter">
        <header className="mb-6">
          <p className="rb-caps mb-2 text-rb-gold">
            {isResult ? 'Your ring' : `Step ${step} of ${totalSteps} · ${headerEyebrow(step, designSteps, questionStep, contactStep)}`}
          </p>
          <h1 className="rb-display text-3xl text-rb-charcoal sm:text-4xl md:text-5xl">
            {isResult
              ? 'Your ring, visualized'
              : headerTitle(step, designSteps, questionStep, contactStep, form)}
          </h1>
        </header>

        {design && design.id !== 'metal_finish' && (
          <div className="space-y-6">
            {design.id === 'carat' && (
              <p className="text-sm text-rb-taupe">
                Every photograph uses the same hand and framing, so the sizes are directly comparable.
              </p>
            )}

            {design.id === 'halo' && config.setting.style === 'tension' ? (
              <p className="max-w-md text-sm text-rb-taupe">
                A tension setting holds the stone between the two ends of the band, so it cannot carry a halo. Continue
                to the band.
              </p>
            ) : (
              <ChoiceGrid
                options={design.options}
                value={selectedOptionFor(config, design.id)}
                confirmingId={confirmingId}
                columns={columnsFor(design.options.length)}
                onSelect={(optionId) => selectOption(design, step - 1, optionId)}
              />
            )}

            {design.id === 'setting' &&
              config.setting.style !== 'bezel' &&
              config.setting.style !== 'half_bezel' && (
                <Expander>
                  <PillGroup
                    legend="Prong style"
                    options={PRONG_STYLES}
                    value={config.setting.prongStyle}
                    onSelect={(id: ProngStyle) =>
                      setConfig((current) =>
                        reconcileConfig({ ...current, setting: { ...current.setting, prongStyle: id } })
                      )
                    }
                  />
                </Expander>
              )}

            {design.id === 'shank' && (
              <Expander>
                <PillGroup
                  legend="Band width"
                  options={SHANK_WIDTHS}
                  value={config.shank.widthBand}
                  onSelect={(id: ShankWidth) =>
                    setConfig((current) =>
                      reconcileConfig({ ...current, shank: { ...current.shank, widthBand: id } })
                    )
                  }
                />
              </Expander>
            )}
          </div>
        )}

        {design && design.id === 'metal_finish' && (
          <MetalStep
            options={design.options}
            selectedId={selectedOptionFor(config, 'metal_finish')}
            finish={config.finish}
            engraving={config.engraving ?? ''}
            onMetal={(optionId) => selectOption(design, step - 1, optionId)}
            onFinish={(finish: Finish) => {
              setConfig((current) => reconcileConfig({ ...current, finish }));
              track('step_completed', 'metal_finish', { finish });
            }}
            onEngraving={(value) =>
              setConfig((current) => ({ ...current, engraving: value.slice(0, 20) || undefined }))
            }
          />
        )}

        {questionStep !== null && step === questionStep && (
          <CustomQuestionsStep
            questions={form.customQuestions}
            answers={answers}
            errors={answerErrors}
            onChange={(id, value) => {
              setAnswers((current) => ({ ...current, [id]: value }));
              setAnswerErrors((current) => ({ ...current, [id]: '' }));
            }}
          />
        )}

        {step === contactStep && (
          <ContactStep
            submitting={status === 'generating' && generationStarted}
            contactFields={form.contactFields}
            businessName={form.jeweler?.businessName ?? null}
            initialValue={leadRef.current}
            onSubmit={runGeneration}
          />
        )}

        {isResult && completeConfig && generationStarted && (
          <ResultStep
            status={status}
            config={completeConfig}
            imageUrl={result?.imageUrl ?? null}
            shareId={result?.shareId ?? null}
            errorMessage={errorMessage}
            jeweler={form.jeweler}
            onRetry={() => leadRef.current && runGeneration(leadRef.current)}
            onRefine={() => {
              setResult(null);
              setGenerationStarted(false);
              goToStep(1);
            }}
            onWhatsAppClick={() => track('whatsapp_clicked', 'result', { shareId: result?.shareId })}
          />
        )}

        {isResult && !generationStarted && (
          <div className="max-w-md space-y-4">
            <p className="text-sm text-rb-taupe">
              Your design is ready. Leave your details and we will send it to you.
            </p>
            <button
              type="button"
              onClick={() => goToStep(contactStep)}
              className="bg-rb-charcoal px-6 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e]"
            >
              Continue
            </button>
          </div>
        )}
      </div>

      {!isResult && (
        <nav className="mt-10 flex items-center justify-between gap-4 border-t border-rb-line pt-5">
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            disabled={step === 1}
            className="rb-caps text-rb-taupe transition-colors hover:text-rb-charcoal disabled:invisible"
          >
            Back
          </button>

          {step < contactStep && (
            <button
              type="button"
              onClick={() => goToStep(step + 1)}
              disabled={!canContinue}
              className="bg-rb-charcoal px-8 py-3 text-sm font-medium text-rb-ivory transition-colors hover:bg-[#2a2a2e] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continue
            </button>
          )}
        </nav>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function clamp(step: number, max: number): number {
  if (!Number.isFinite(step)) return 1;
  return Math.min(Math.max(Math.trunc(step), 1), max);
}

function stepFromUrl(): number | null {
  const value = new URL(window.location.href).searchParams.get('step');
  return value ? Number(value) : null;
}

function hasStepInUrl(): boolean {
  return stepFromUrl() !== null;
}

function stepKeyFor(
  step: number,
  designSteps: ResolvedStep[],
  questionStep: number | null,
  contactStep: number
): string {
  if (step <= designSteps.length) return designSteps[step - 1]?.id ?? 'unknown';
  if (questionStep !== null && step === questionStep) return 'questions';
  if (step === contactStep) return 'contact';
  return 'result';
}

function headerEyebrow(
  step: number,
  designSteps: ResolvedStep[],
  questionStep: number | null,
  contactStep: number
): string {
  if (step <= designSteps.length) return designSteps[step - 1]?.eyebrow ?? '';
  if (questionStep !== null && step === questionStep) return 'A few details';
  if (step === contactStep) return 'Almost there';
  return '';
}

function headerTitle(
  step: number,
  designSteps: ResolvedStep[],
  questionStep: number | null,
  contactStep: number,
  form: ResolvedForm
): string {
  if (step <= designSteps.length) return designSteps[step - 1]?.title ?? '';
  if (questionStep !== null && step === questionStep) return 'A few details about your piece';
  if (step === contactStep) {
    return form.jeweler ? `Where should ${form.jeweler.businessName} reach you` : 'Where should we send it';
  }
  return '';
}

function readOrCreateSessionId(): string {
  const key = 'ringbuilder.sid';
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
  } catch {
    // ignore
  }

  const created =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `s_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

  try {
    window.localStorage.setItem(key, created);
  } catch {
    // ignore
  }
  document.cookie = `${SESSION_COOKIE}=${created}; path=/; max-age=${60 * 60 * 24 * 90}; SameSite=Lax`;
  return created;
}

/** Steps whose answer is present, so the progress line and Continue unlock. */
function completedStepNumbers(
  config: PartialRingConfig,
  designSteps: ResolvedStep[],
  answers: Record<string, string>,
  questions: ResolvedForm['customQuestions'],
  questionStep: number | null
): number[] {
  const done: number[] = [];

  designSteps.forEach((design, index) => {
    const chosen = selectedOptionFor(config, design.id);
    // A tension setting answers the halo question by itself.
    const answered =
      design.id === 'halo' ? Boolean(chosen) || config.setting.style === 'tension' : Boolean(chosen);
    const finished = design.id === 'metal_finish' ? answered && Boolean(config.finish) : answered;
    if (finished) done.push(index + 1);
  });

  if (questionStep !== null) {
    const required = questions.filter((question) => question.required);
    if (required.every((question) => (answers[question.id] ?? '').trim().length > 0)) {
      done.push(questionStep);
    }
  }

  return done;
}

function chipsFor(config: PartialRingConfig, designSteps: ResolvedStep[]): Chip[] {
  const chips: Chip[] = [];

  designSteps.forEach((design, index) => {
    const chosen = selectedOptionFor(config, design.id);
    if (!chosen) return;
    if (design.id === 'halo' && chosen === 'none') return;

    const label = design.options.find((option) => option.id === chosen)?.label ?? DISPLAY.shape[chosen as never];
    if (label) chips.push({ step: index + 1, label });
  });

  return chips;
}
