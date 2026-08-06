import { defineWorkflow } from '../types';

// Type 1 from the spec: no template video — an LLM writes the image-grid
// prompt from the user's photos, nano banana 2 builds the editorial grid,
// then a second LLM call writes the motion prompt for that grid.
export const editorialGrid = defineWorkflow({
  id: 'editorial-grid',
  title: 'Editorial Grid Video',
  description: 'Turns your jewelry photos into an editorial shot grid, then animates it into a video.',
  category: 'Editorial',
  previewVideoUrl: '/suite/workflow-previews/editorial-grid.mp4',
  estimatedCredits: 12,
  steps: [
    {
      type: 'write_prompt',
      id: 'grid_prompt',
      imagesFrom: 'user_upload',
      promptFramework:
        'You are an editorial jewelry photographer. Look at the attached product photos and write a single ' +
        'image-generation prompt for a 4-panel editorial grid combining shots of the product styled on props ' +
        'and worn on a model. Match the jewelry\'s actual metal, gemstones, and design exactly. Return only the prompt text.',
    },
    {
      type: 'generate_images',
      id: 'grid_images',
      falModelId: 'fal-ai/nano-banana-2',
      imagesFrom: 'user_upload',
      prompt: { from: 'grid_prompt' },
      count: 4,
    },
    {
      type: 'write_prompt',
      id: 'video_prompt',
      imagesFrom: 'grid_images',
      promptFramework:
        'You are a video director. Look at this editorial image grid and write a single video-generation prompt ' +
        'describing smooth camera motion and product-focused transitions across the shots. Return only the prompt text.',
    },
    {
      type: 'generate_video',
      id: 'final_video',
      falModelId: 'google/gemini-omni-flash/reference-to-video',
      imagesFrom: 'grid_images',
      prompt: { from: 'video_prompt' },
      useTemplateVideoReference: false,
    },
  ],
});
