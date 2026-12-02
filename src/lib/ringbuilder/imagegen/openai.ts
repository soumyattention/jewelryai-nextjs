import OpenAI, { toFile } from 'openai';
import { ImageGenError, detectMimeType, type ImageGenProvider, type ImageGenRequest, type ImageGenResult } from './types';

/**
 * OpenAI image generation (GPT Image 2), quality "low", 1024x1024.
 * The exact model string comes from OPENAI_IMAGE_MODEL.
 */
const DEFAULT_MODEL = 'gpt-image-2';

/** Low quality 1024x1024 is the cheapest tier; override if pricing moves. */
const DEFAULT_COST_USD = 0.01;

export function createOpenAiProvider(): ImageGenProvider {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_IMAGE_MODEL || DEFAULT_MODEL;
  const estCostUsd = Number(process.env.OPENAI_IMAGE_COST_USD || DEFAULT_COST_USD);

  return {
    name: 'openai',
    supportsReferenceImages: true,

    async generate(req: ImageGenRequest): Promise<ImageGenResult> {
      if (!apiKey) {
        throw new ImageGenError('OPENAI_API_KEY is not set', 'openai');
      }

      const client = new OpenAI({ apiKey });
      const references = req.referenceImages ?? [];

      let b64: string | undefined;
      try {
        if (references.length > 0) {
          // Reference geometry is passed through the edit endpoint, which is the
          // only one that accepts input images for the gpt-image family.
          const files = await Promise.all(
            references.map((buffer, index) =>
              toFile(buffer, `reference-${index}.${extensionFor(buffer)}`, { type: detectMimeType(buffer) })
            )
          );
          const edit = await client.images.edit({
            model,
            image: files,
            prompt: req.prompt,
            size: '1024x1024',
            quality: 'low',
            n: 1,
          });
          b64 = edit.data?.[0]?.b64_json;
        } else {
          const generation = await client.images.generate({
            model,
            prompt: req.prompt,
            size: '1024x1024',
            quality: 'low',
            output_format: 'webp',
            n: 1,
          });
          b64 = generation.data?.[0]?.b64_json;
        }
      } catch (error) {
        throw new ImageGenError('OpenAI image request failed', 'openai', error);
      }

      if (!b64) {
        throw new ImageGenError('OpenAI returned no image data', 'openai');
      }

      const imageBuffer = Buffer.from(b64, 'base64');
      return { imageBuffer, model, estCostUsd, mimeType: detectMimeType(imageBuffer) };
    },
  };
}

function extensionFor(buffer: Buffer): string {
  const mime = detectMimeType(buffer);
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/jpeg') return 'jpg';
  return 'png';
}
