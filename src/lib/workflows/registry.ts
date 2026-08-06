import type { WorkflowDefinition } from './types';
import { editorialGrid } from './definitions/editorial-grid';
import { templateReferenceVideo } from './definitions/template-reference-video';

// Add a new workflow: create a file in ./definitions using defineWorkflow(),
// then add it to this list. Nothing else needs to change — the engine, API
// routes, and UI all read from here.
export const WORKFLOWS: WorkflowDefinition[] = [editorialGrid, templateReferenceVideo];

export function getWorkflow(id: string): WorkflowDefinition | undefined {
  return WORKFLOWS.find((w) => w.id === id);
}
