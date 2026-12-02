import { GoogleGenAI } from '@google/genai';
import { detectMimeType, ImageGenError, type ImageGenProvider, type ImageGenRequest, type ImageGenResult } from './types';

/**
 * Google image generation ("Nano Banana 2 Lite").
 *
 * The exact model string always comes from GEMINI_IMAGE_MODEL — the constant
 * below is only a fallback so a misconfigured environment fails loudly at the
 * API rather than silently at import time.
 */
const DEFAULT_MODEL = 'gemini-3-pro-image-preview';

/** Per-image price, overridable so the admin cost column stays honest. */
const DEFAULT_COST_USD = 0.02;

export function createGeminiProvider(): ImageGenProvider {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_IMAGE_MODEL || DEFAULT_MODEL;
  const estCostUsd = Number(process.env.GEMINI_IMAGE_COST_USD || DEFAULT_COST_USD);

  return {
    name: 'gemini',
    supportsReferenceImages: true,

    async generate(req: ImageGenRequest): Promise<ImageGenResult> {
      if (!apiKey) {
        throw new ImageGenError('GEMINI_API_KEY is not set', 'gemini');
      }

      const ai = new GoogleGenAI({ apiKey });

      const parts: Array<Record<string, unknown>> = [{ text: req.prompt }];
      for (const image of req.referenceImages ?? []) {
        parts.push({
          inlineData: { mimeType: detectMimeType(image), data: image.toString('base64') },
        });
      }

      let response;
      try {
        response = await ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: { responseModalities: ['IMAGE'] },
        });
      } catch (error) {
        throw new ImageGenError('Gemini image request failed', 'gemini', error);
      }

      const candidateParts = response.candidates?.[0]?.content?.parts ?? [];
      for (const part of candidateParts) {
        const data = part.inlineData?.data;
        if (data) {
          return {
            imageBuffer: Buffer.from(data, 'base64'),
            model,
            estCostUsd,
            mimeType: part.inlineData?.mimeType || 'image/png',
          };
        }
      }

      throw new ImageGenError('Gemini returned no image data', 'gemini');
    },
  };
}
