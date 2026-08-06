import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { getWorkflow } from '../../../../../../lib/workflows/registry';
import { startWorkflowRun } from '../../../../../../lib/workflows/engine';
import { getOrCreateSuiteUser } from '../../../../../../services/suite-db';

export async function POST(req: NextRequest, { params }: { params: Promise<{ workflowId: string }> }) {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { workflowId } = await params;
  const workflow = getWorkflow(workflowId);
  if (!workflow) {
    return NextResponse.json({ error: 'Unknown workflow' }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const imageUrls: string[] = body?.imageUrls ?? [];
  if (imageUrls.length === 0) {
    return NextResponse.json({ error: 'imageUrls is required' }, { status: 400 });
  }

  const suiteUser = await getOrCreateSuiteUser(clerkUserId, null);
  const runId = await startWorkflowRun(workflow, suiteUser.id, imageUrls);

  return NextResponse.json({ runId });
}
