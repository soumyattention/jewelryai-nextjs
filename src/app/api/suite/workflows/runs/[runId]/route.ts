import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getWorkflow } from '../../../../../../lib/workflows/registry';
import { advanceWorkflowRun } from '../../../../../../lib/workflows/engine';
import { getWorkflowRun, getWorkflowRunSteps } from '../../../../../../services/suite-workflow-db';
import { getSuiteUserByClerkId } from '../../../../../../services/suite-db';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ runId: string }> }) {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { runId: runIdParam } = await params;
  const runId = Number(runIdParam);
  const run = await getWorkflowRun(runId);
  if (!run) {
    return NextResponse.json({ error: 'Run not found' }, { status: 404 });
  }

  const suiteUser = await getSuiteUserByClerkId(clerkUserId);
  if (!suiteUser || run.user_id !== suiteUser.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const workflow = getWorkflow(run.workflow_id);
  if (workflow && run.status === 'running') {
    await advanceWorkflowRun(workflow, runId);
  }

  const [freshRun, steps] = await Promise.all([getWorkflowRun(runId), getWorkflowRunSteps(runId)]);
  return NextResponse.json({ run: freshRun, steps });
}
