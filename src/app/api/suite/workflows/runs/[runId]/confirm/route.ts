import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getWorkflow } from '../../../../../../../lib/workflows/registry';
import { confirmWorkflowStep } from '../../../../../../../lib/workflows/engine';
import { getWorkflowRun } from '../../../../../../../services/suite-workflow-db';
import { getSuiteUserByClerkId } from '../../../../../../../services/suite-db';

export async function POST(req: NextRequest, { params }: { params: Promise<{ runId: string }> }) {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { runId: runIdParam } = await params;
  const runId = Number(runIdParam);
  const run = await getWorkflowRun(runId);
  const suiteUser = await getSuiteUserByClerkId(clerkUserId);
  if (!run || !suiteUser || run.user_id !== suiteUser.id) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const workflow = getWorkflow(run.workflow_id);
  if (!workflow) {
    return NextResponse.json({ error: 'Unknown workflow' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const stepId = body?.stepId as string | undefined;
  if (!stepId) {
    return NextResponse.json({ error: 'stepId is required' }, { status: 400 });
  }

  await confirmWorkflowStep(workflow, runId, stepId);
  return NextResponse.json({ ok: true });
}
