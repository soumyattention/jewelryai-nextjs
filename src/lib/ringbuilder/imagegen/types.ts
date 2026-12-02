export interface ImageGenRequest {
  prompt: string;
  /** Geometry references, in the order named by the prompt prefix. */
  referenceImages?: Buffer[];
  size: '1024';
}

export interface ImageGenResult {
  imageBuffer: Buffer;
  /** Exact model string used, recorded on the Render row. */
  model: string;
  /** Estimated cost of this single call, for the admin dashboard. */
  estCostUsd: number;
  /** Mime type of imageBuffer, e.g. "image/webp". */
  mimeType: string;
}

export interface ImageGenProvider {
  readonly name: 'gemini' | 'openai';
  /** False providers simply ignore referenceImages. */
  readonly supportsReferenceImages: boolean;
  generate(req: ImageGenRequest): Promise<ImageGenResult>;
}

export class ImageGenError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly cause?: unknown
  ) {
    super(message);
    this.name = 'ImageGenError';
  }
}

/** Reads the mime type off the leading magic bytes of an image buffer. */
export function detectMimeType(buffer: Buffer): string {
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer.toString('ascii', 1, 4) === 'PNG') {
    return 'image/png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  return 'application/octet-stream';
}
