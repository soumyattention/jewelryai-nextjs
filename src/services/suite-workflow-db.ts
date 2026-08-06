import { neon } from '@neondatabase/serverless';
import { ensureSuiteSchema } from './suite-db';
import type { WorkflowStep } from '../lib/workflows/types';

const DATABASE_URL = process.env.NEXT_PUBLIC_DATABASE_URL;
const sql = DATABASE_URL && DATABASE_URL !== 'your_neon_database_url_here' ? neon(DATABASE_URL) : null;

const isDatabaseAvailable = () => sql !== null;

export type RunStatus = 'running' | 'completed' | 'failed';
export type StepStatus = 'pending' | 'running' | 'awaiting_confirmation' | 'completed' | 'failed';

export interface WorkflowRun {
  id: number;
  user_id: number;
  workflow_id: string;
  status: RunStatus;
  input_image_urls: string[];
  output_urls: string[] | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface WorkflowRunStep {
  id: number;
  run_id: number;
  step_index: number;
  step_id: string;
  step_type: WorkflowStep['type'];
  status: StepStatus;
  fal_request_id: string | null;
  output_json: unknown;
  error: string | null;
}

let workflowSchemaReady: Promise<void> | null = null;

function ensureWorkflowSchema(): Promise<void> {
  if (!isDatabaseAvailable()) {
    return Promise.reject(new Error('Database not available - please configure NEXT_PUBLIC_DATABASE_URL'));
  }

  if (!workflowSchemaReady) {
    workflowSchemaReady = (async () => {
      await ensureSuiteSchema(); // suite_users must exist first (FK target)

      await sql!`
        CREATE TABLE IF NOT EXISTS suite_workflow_runs (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES suite_users(id) NOT NULL,
          workflow_id VARCHAR(100) NOT NULL,
          status VARCHAR(20) NOT NULL DEFAULT 'running',
          input_image_urls TEXT[] NOT NULL,
          output_urls TEXT[],
          error TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          completed_at TIMESTAMP WITH TIME ZONE
        )
      `;

      await sql!`
        CREATE TABLE IF NOT EXISTS suite_workflow_run_steps (
          id SERIAL PRIMARY KEY,
          run_id INTEGER REFERENCES suite_workflow_runs(id) NOT NULL,
          step_index INTEGER NOT NULL,
          step_id VARCHAR(100) NOT NULL,
          step_type VARCHAR(30) NOT NULL,
          status VARCHAR(20) NOT NULL DEFAULT 'pending',
          fal_request_id VARCHAR(255),
          output_json JSONB,
          error TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          completed_at TIMESTAMP WITH TIME ZONE
        )
      `;
    })().catch((error) => {
      workflowSchemaReady = null;
      throw error;
    });
  }

  return workflowSchemaReady;
}

export async function createWorkflowRun(
  userId: number,
  workflowId: string,
  inputImageUrls: string[],
  steps: WorkflowStep[]
): Promise<WorkflowRun> {
  await ensureWorkflowSchema();

  const [run] = await sql!`
    INSERT INTO suite_workflow_runs (user_id, workflow_id, input_image_urls)
    VALUES (${userId}, ${workflowId}, ${inputImageUrls})
    RETURNING *
  `;

  for (let i = 0; i < steps.length; i++) {
    await sql!`
      INSERT INTO suite_workflow_run_steps (run_id, step_index, step_id, step_type)
      VALUES (${run.id}, ${i}, ${steps[i].id}, ${steps[i].type})
    `;
  }

  return run as WorkflowRun;
}

export async function getWorkflowRun(runId: number): Promise<WorkflowRun | null> {
  await ensureWorkflowSchema();
  const result = await sql!`SELECT * FROM suite_workflow_runs WHERE id = ${runId}`;
  return (result[0] as WorkflowRun) || null;
}

export async function getWorkflowRunSteps(runId: number): Promise<WorkflowRunStep[]> {
  await ensureWorkflowSchema();
  const result = await sql!`
    SELECT * FROM suite_workflow_run_steps WHERE run_id = ${runId} ORDER BY step_index ASC
  `;
  return result as WorkflowRunStep[];
}

export async function updateStep(
  runId: number,
  stepIndex: number,
  fields: Partial<Pick<WorkflowRunStep, 'status' | 'fal_request_id' | 'output_json' | 'error'>>
): Promise<void> {
  await ensureWorkflowSchema();
  const completedAt = fields.status === 'completed' || fields.status === 'failed' ? new Date() : null;

  await sql!`
    UPDATE suite_workflow_run_steps
    SET
      status = COALESCE(${fields.status ?? null}, status),
      fal_request_id = COALESCE(${fields.fal_request_id ?? null}, fal_request_id),
      output_json = COALESCE(${fields.output_json ? JSON.stringify(fields.output_json) : null}::jsonb, output_json),
      error = COALESCE(${fields.error ?? null}, error),
      completed_at = COALESCE(${completedAt}, completed_at)
    WHERE run_id = ${runId} AND step_index = ${stepIndex}
  `;
}

export async function completeRun(runId: number, outputUrls: string[]): Promise<void> {
  await ensureWorkflowSchema();
  await sql!`
    UPDATE suite_workflow_runs
    SET status = 'completed', output_urls = ${outputUrls}, completed_at = NOW()
    WHERE id = ${runId}
  `;
}

export async function failRun(runId: number, error: string): Promise<void> {
  await ensureWorkflowSchema();
  await sql!`
    UPDATE suite_workflow_runs
    SET status = 'failed', error = ${error}, completed_at = NOW()
    WHERE id = ${runId}
  `;
}
