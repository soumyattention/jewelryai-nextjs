// A workflow is an ordered list of steps. Every step reads its input either
// from the user's uploaded images or from an earlier step's output — that's
// the one substitution rule that lets ~50 differently-shaped workflows share
// a single execution engine instead of needing custom code each.

export type StepId = string;

export interface WritePromptStep {
  type: 'write_prompt';
  id: StepId;
  // Fixed instructions you author once per workflow — the LLM fills this in
  // using the user's images, not the other way around.
  promptFramework: string;
  // Which images the LLM should look at: the user's originals, or a prior
  // generate_images step's output.
  imagesFrom: 'user_upload' | StepId;
}

export interface GenerateImagesStep {
  type: 'generate_images';
  id: StepId;
  falModelId: string; // e.g. 'fal-ai/nano-banana-2'
  // Prompt is either a fixed string, or comes from a prior write_prompt step.
  prompt: { from: 'static'; text: string } | { from: StepId };
  imagesFrom: 'user_upload' | StepId;
  count: number;
}

export interface GenerateVideoStep {
  type: 'generate_video';
  id: StepId;
  falModelId: string; // e.g. 'google/gemini-omni-flash/reference-to-video'
  prompt: { from: 'static'; text: string } | { from: StepId };
  imagesFrom: 'user_upload' | StepId;
  // When true, the workflow's templateVideoUrl is sent as an additional
  // video reference alongside the images — this is the single flag that
  // distinguishes "type 2" (template-video-reference) workflows from "type 1".
  useTemplateVideoReference: boolean;
}

export interface ConfirmStep {
  type: 'confirm';
  id: StepId;
  label: string;
}

export type WorkflowStep = WritePromptStep | GenerateImagesStep | GenerateVideoStep | ConfirmStep;

export interface WorkflowDefinition {
  id: string;
  title: string;
  description: string;
  category: string;
  previewVideoUrl: string; // library hover-to-play preview
  templateVideoUrl?: string; // used when a step sets useTemplateVideoReference
  steps: WorkflowStep[];
  estimatedCredits: number;
}

export function defineWorkflow(definition: WorkflowDefinition): WorkflowDefinition {
  return definition;
}
