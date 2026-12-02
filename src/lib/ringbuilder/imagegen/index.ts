import { createGeminiProvider } from './gemini';
import { createOpenAiProvider } from './openai';
import type { ImageGenProvider } from './types';

export * from './types';
export { buildPrompt, buildPromptWithReferences, referenceThumbnailPaths } from './prompt';

/** Reads IMAGEGEN_PROVIDER at call time so a redeploy is not needed to switch. */
export function getImageGenProvider(): ImageGenProvider {
  const configured = (process.env.IMAGEGEN_PROVIDER || 'gemini').toLowerCase();
  return configured === 'openai' ? createOpenAiProvider() : createGeminiProvider();
}
