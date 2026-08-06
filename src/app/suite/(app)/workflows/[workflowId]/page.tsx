import { notFound } from 'next/navigation';
import { getWorkflow } from '../../../../../lib/workflows/registry';
import { WorkflowRunner } from '../../../../../components/suite/WorkflowRunner';

export default async function WorkflowRunPage({ params }: { params: Promise<{ workflowId: string }> }) {
  const { workflowId } = await params;
  const workflow = getWorkflow(workflowId);
  if (!workflow) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-[22px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
        {workflow.title}
      </h1>
      <p className="mt-1 text-[14px]" style={{ color: 'var(--suite-text-secondary)' }}>
        {workflow.description}
      </p>

      <WorkflowRunner workflow={workflow} />
    </div>
  );
}
