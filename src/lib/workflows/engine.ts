import type { WorkflowDefinition, WorkflowStep } from './types';
import {
  createWorkflowRun,
  getWorkflowRun,
  getWorkflowRunSteps,
  updateStep,
  completeRun,
  failRun,
  type WorkflowRunStep,
} from '../../services/suite-workflow-db';
import { submitFalJob, getFalJobState, getFalJobOutputUrls } from '../providers/fal';
import { writePromptFromFramework } from '../providers/gemini';

function resolveImages(
  ref: 'user_upload' | string,
  userImages: string[],
  steps: WorkflowRunStep[]
): string[] {
  if (ref === 'user_upload') return userImages;
  const step = steps.find((s) => s.step_id === ref);
  const output = step?.output_json as { urls?: string[] } | undefined;
  return output?.urls ?? [];
}

function resolvePrompt(
  prompt: { from: 'static'; text: string } | { from: string },
  steps: WorkflowRunStep[]
): string {
  if (prompt.from === 'static') return (prompt as { from: 'static'; text: string }).text;
  const step = steps.find((s) => s.step_id === prompt.from);
  const output = step?.output_json as { text?: string } | undefined;
  return output?.text ?? '';
}

export async function startWorkflowRun(
  workflow: WorkflowDefinition,
  userId: number,
  inputImageUrls: string[]
): Promise<number> {
  const run = await createWorkflowRun(userId, workflow.id, inputImageUrls, workflow.steps);
  await advanceWorkflowRun(workflow, run.id);
  return run.id;
}

// Moves the run forward by exactly one unit of work: starts the next
// pending step, or checks/finishes the currently-running one. Called again
// on every client poll — cheap when there's nothing new to do.
export async function advanceWorkflowRun(workflow: WorkflowDefinition, runId: number): Promise<void> {
  const run = await getWorkflowRun(runId);
  if (!run || run.status !== 'running') return;

  const runSteps = await getWorkflowRunSteps(runId);
  const stepIndex = runSteps.findIndex((s) => s.status !== 'completed');

  if (stepIndex === -1) {
    const lastStep = runSteps[runSteps.length - 1];
    const output = lastStep.output_json as { urls?: string[] } | undefined;
    await completeRun(runId, output?.urls ?? []);
    return;
  }

  const runStep = runSteps[stepIndex];
  const definition = workflow.steps.find((s) => s.id === runStep.step_id);
  if (!definition) {
    await failRun(runId, `Unknown step definition: ${runStep.step_id}`);
    return;
  }

  try {
    if (runStep.status === 'pending') {
      await startStep(workflow, run.id, run.input_image_urls, runSteps, stepIndex, definition);
    } else if (runStep.status === 'running') {
      await pollStep(runId, stepIndex, definition, runStep);
    }
    // 'awaiting_confirmation' steps only move forward via confirmWorkflowStep().
  } catch (error) {
    await updateStep(runId, stepIndex, { status: 'failed', error: (error as Error).message });
    await failRun(runId, (error as Error).message);
  }
}

async function startStep(
  workflow: WorkflowDefinition,
  runId: number,
  userImages: string[],
  steps: WorkflowRunStep[],
  stepIndex: number,
  definition: WorkflowStep
): Promise<void> {
  if (definition.type === 'confirm') {
    await updateStep(runId, stepIndex, { status: 'awaiting_confirmation' });
    return;
  }

  if (definition.type === 'write_prompt') {
    await updateStep(runId, stepIndex, { status: 'running' });
    const imageUrls = resolveImages(definition.imagesFrom, userImages, steps);
    const text = await writePromptFromFramework(definition.promptFramework, imageUrls);
    await updateStep(runId, stepIndex, { status: 'completed', output_json: { text } });
    return;
  }

  // generate_images / generate_video — both submit an async fal job.
  await updateStep(runId, stepIndex, { status: 'running' });
  const imageUrls = resolveImages(definition.imagesFrom, userImages, steps);
  const prompt = resolvePrompt(definition.prompt, steps);

  const input: Record<string, unknown> = { prompt, image_urls: imageUrls };
  if (definition.type === 'generate_images') {
    input.num_images = definition.count;
  }
  if (definition.type === 'generate_video' && definition.useTemplateVideoReference && workflow.templateVideoUrl) {
    input.video_url = workflow.templateVideoUrl;
  }

  const requestId = await submitFalJob(definition.falModelId, input);
  await updateStep(runId, stepIndex, { fal_request_id: requestId });
}

async function pollStep(
  runId: number,
  stepIndex: number,
  definition: WorkflowStep,
  runStep: WorkflowRunStep
): Promise<void> {
  if (definition.type === 'write_prompt' || definition.type === 'confirm') return; // not fal-backed
  if (!runStep.fal_request_id) return;

  const state = await getFalJobState(definition.falModelId, runStep.fal_request_id);
  if (state !== 'COMPLETED') return;

  const urls = await getFalJobOutputUrls(definition.falModelId, runStep.fal_request_id);
  await updateStep(runId, stepIndex, { status: 'completed', output_json: { urls } });
}

export async function confirmWorkflowStep(workflow: WorkflowDefinition, runId: number, stepId: string): Promise<void> {
  const runSteps = await getWorkflowRunSteps(runId);
  const stepIndex = runSteps.findIndex((s) => s.step_id === stepId);
  if (stepIndex === -1 || runSteps[stepIndex].status !== 'awaiting_confirmation') return;

  await updateStep(runId, stepIndex, { status: 'completed' });
  await advanceWorkflowRun(workflow, runId);
}
