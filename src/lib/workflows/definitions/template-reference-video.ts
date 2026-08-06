import { defineWorkflow } from '../types';

// Type 2 from the spec: a template video is used as a style/motion
// reference. User's images go to nano banana 2 first, they confirm or
// regenerate, then the video model gets both the confirmed images and the
// template video as reference.
export const templateReferenceVideo = defineWorkflow({
  id: 'template-reference-video',
  title: 'Template-Matched Video',
  description: 'Recreate a viral video format with your own jewelry, using the original as a style reference.',
  category: 'Trending',
  previewVideoUrl: '/suite/workflow-previews/template-reference-video.mp4',
  templateVideoUrl: '/suite/workflow-templates/template-reference-video-source.mp4',
  estimatedCredits: 15,
  steps: [
    {
      type: 'generate_images',
      id: 'editorial_shots',
      falModelId: 'fal-ai/nano-banana-2',
      imagesFrom: 'user_upload',
      prompt: {
        from: 'static',
        text:
          'Create 4 editorial product photos of this jewelry piece styled for a premium fashion shoot, ' +
          'matching the exact metal, gemstones, and design of the uploaded images.',
      },
      count: 4,
    },
    {
      type: 'confirm',
      id: 'review_shots',
      label: 'Review your editorial shots — regenerate or continue',
    },
    {
      type: 'generate_video',
      id: 'final_video',
      falModelId: 'bytedance/seedance-2.0/reference-to-video',
      imagesFrom: 'editorial_shots',
      prompt: {
        from: 'static',
        text: 'Animate these product shots following the framing, pacing, and camera motion of the reference video.',
      },
      useTemplateVideoReference: true,
    },
  ],
});
