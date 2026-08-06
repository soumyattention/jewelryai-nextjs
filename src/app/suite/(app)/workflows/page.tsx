import { WORKFLOWS } from '../../../../lib/workflows/registry';
import { WorkflowCard } from '../../../../components/suite/WorkflowCard';

export default function WorkflowsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-[22px] font-semibold" style={{ color: 'var(--suite-text-primary)' }}>
        AI Workflows
      </h1>
      <p className="mt-1 text-[14px]" style={{ color: 'var(--suite-text-secondary)' }}>
        Hover a card to preview, click to recreate it with your own jewelry.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {WORKFLOWS.map((workflow) => (
          <WorkflowCard key={workflow.id} workflow={workflow} />
        ))}
      </div>
    </div>
  );
}
