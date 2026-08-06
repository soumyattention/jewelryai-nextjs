import { fal } from '@fal-ai/client';

let configured = false;
function ensureConfigured() {
  if (configured) return;
  fal.config({ credentials: process.env.FAL_KEY });
  configured = true;
}

export async function submitFalJob(falModelId: string, input: Record<string, unknown>): Promise<string> {
  ensureConfigured();
  const { request_id } = await fal.queue.submit(falModelId, { input });
  return request_id;
}

export type FalJobState = 'IN_QUEUE' | 'IN_PROGRESS' | 'COMPLETED';

export async function getFalJobState(falModelId: string, requestId: string): Promise<FalJobState> {
  ensureConfigured();
  const status = await fal.queue.status(falModelId, { requestId, logs: false });
  return status.status;
}

// fal's output shape varies per model (images vs video, different field
// names). This tries the common shapes; log the raw `data` the first time
// you run a new model and adjust here if it doesn't match.
export async function getFalJobOutputUrls(falModelId: string, requestId: string): Promise<string[]> {
  ensureConfigured();
  const result = await fal.queue.result(falModelId, { requestId });
  const data = result.data as Record<string, any>;

  if (Array.isArray(data.images)) return data.images.map((img: { url: string }) => img.url);
  if (data.image?.url) return [data.image.url];
  if (data.video?.url) return [data.video.url];
  if (Array.isArray(data.videos)) return data.videos.map((v: { url: string }) => v.url);

  console.warn(`Unrecognized fal output shape for ${falModelId}:`, JSON.stringify(data).slice(0, 500));
  return [];
}
