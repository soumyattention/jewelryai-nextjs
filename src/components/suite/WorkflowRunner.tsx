'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Loader2, CheckCircle2, XCircle, Circle } from 'lucide-react';
import { Button } from '../ui/button';
import { SuiteCard } from './SuiteCard';
import type { WorkflowDefinition } from '../../lib/workflows/types';

interface RunStep {
  step_id: string;
  step_type: string;
  status: 'pending' | 'running' | 'awaiting_confirmation' | 'completed' | 'failed';
  output_json: { text?: string; urls?: string[] } | null;
}

interface Run {
  id: number;
  status: 'running' | 'completed' | 'failed';
  output_urls: string[] | null;
  error: string | null;
}

const STEP_LABELS: Record<string, string> = {
  write_prompt: 'Writing prompt',
  generate_images: 'Generating images',
  generate_video: 'Generating video',
  confirm: 'Review',
};

export function WorkflowRunner({ workflow }: { workflow: WorkflowDefinition }) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [steps, setSteps] = useState<RunStep[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const pollRun = (runId: number) => {
    pollRef.current = setInterval(async () => {
      const res = await fetch(`/api/suite/workflows/runs/${runId}`);
      const data = await res.json();
      setRun(data.run);
      setSteps(data.steps);
      if (data.run.status !== 'running' && pollRef.current) {
        clearInterval(pollRef.current);
      }
    }, 2500);
  };

  const handleGenerate = async () => {
    if (files.length === 0) return;
    setUploading(true);

    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));
    const uploadRes = await fetch('/api/suite/uploads', { method: 'POST', body: formData });
    const { urls } = await uploadRes.json();

    const runRes = await fetch(`/api/suite/workflows/${workflow.id}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageUrls: urls }),
    });
    const { runId } = await runRes.json();

    setUploading(false);
    setRun({ id: runId, status: 'running', output_urls: null, error: null });
    pollRun(runId);
  };

  const handleConfirm = async (stepId: string) => {
    if (!run) return;
    await fetch(`/api/suite/workflows/runs/${run.id}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stepId }),
    });
    pollRun(run.id);
  };

  const awaitingConfirmStep = steps.find((s) => s.status === 'awaiting_confirmation');

  return (
    <div className="mt-6 space-y-5">
      {!run && (
        <SuiteCard>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[calc(var(--suite-radius-lg)-1px)] border border-dashed py-10 text-center"
            style={{ borderColor: 'var(--suite-border-strong)' }}
          >
            <Upload className="h-6 w-6" style={{ color: 'var(--suite-text-tertiary)' }} />
            <span className="text-[14px] font-medium" style={{ color: 'var(--suite-text-primary)' }}>
              {files.length > 0 ? `${files.length} image(s) selected` : 'Upload your jewelry photos'}
            </span>
            <span className="text-[12px]" style={{ color: 'var(--suite-text-tertiary)' }}>
              JPG or PNG, multiple images supported
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            />
          </label>

          <Button
            variant="suite"
            className="mt-4 w-full"
            disabled={files.length === 0 || uploading}
            onClick={handleGenerate}
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : `Generate — ~${workflow.estimatedCredits} credits`}
          </Button>
        </SuiteCard>
      )}

      {run && (
        <SuiteCard>
          <div className="space-y-3">
            {steps.map((step) => (
              <div key={step.step_id} className="flex items-center gap-3">
                <StepStatusIcon status={step.status} />
                <span
                  className="text-[14px]"
                  style={{ color: step.status === 'pending' ? 'var(--suite-text-tertiary)' : 'var(--suite-text-primary)' }}
                >
                  {STEP_LABELS[step.step_type] ?? step.step_type}
                </span>
              </div>
            ))}
          </div>

          <AnimatePresence>
            {awaitingConfirmStep && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mt-4"
              >
                {awaitingConfirmStep.output_json?.urls && (
                  <div className="mb-3 grid grid-cols-2 gap-2">
                    {awaitingConfirmStep.output_json.urls.map((url) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={url} src={url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                    ))}
                  </div>
                )}
                <Button variant="suite" className="w-full" onClick={() => handleConfirm(awaitingConfirmStep.step_id)}>
                  Continue
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {run.status === 'failed' && (
            <p className="mt-4 text-[13px]" style={{ color: 'var(--suite-danger)' }}>
              {run.error ?? 'Something went wrong.'}
            </p>
          )}

          {run.status === 'completed' && run.output_urls && (
            <div className="mt-4 space-y-3">
              {run.output_urls.map((url) =>
                url.match(/\.(mp4|webm|mov)$/i) ? (
                  <video key={url} src={url} controls className="w-full rounded-lg" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={url} src={url} alt="" className="w-full rounded-lg object-cover" />
                )
              )}
            </div>
          )}
        </SuiteCard>
      )}
    </div>
  );
}

function StepStatusIcon({ status }: { status: RunStep['status'] }) {
  if (status === 'completed') return <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--suite-success)' }} />;
  if (status === 'failed') return <XCircle className="h-4 w-4" style={{ color: 'var(--suite-danger)' }} />;
  if (status === 'running' || status === 'awaiting_confirmation')
    return <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--suite-accent)' }} />;
  return <Circle className="h-4 w-4" style={{ color: 'var(--suite-text-tertiary)' }} />;
}
