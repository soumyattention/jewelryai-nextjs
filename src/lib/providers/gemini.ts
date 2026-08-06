import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';

async function imageUrlToInlinePart(url: string) {
  const res = await fetch(url);
  const mimeType = res.headers.get('content-type') || 'image/jpeg';
  const buffer = Buffer.from(await res.arrayBuffer());
  return { inlineData: { data: buffer.toString('base64'), mimeType } };
}

// Fills in a workflow's fixed prompt framework using the actual input
// images, so the final generation prompt adapts to what the user uploaded
// instead of being a one-size-fits-all string.
export async function writePromptFromFramework(promptFramework: string, imageUrls: string[]): Promise<string> {
  const model = genAI.getGenerativeModel({ model: MODEL });
  const imageParts = await Promise.all(imageUrls.map(imageUrlToInlinePart));

  const result = await model.generateContent([promptFramework, ...imageParts]);
  return result.response.text().trim();
}
