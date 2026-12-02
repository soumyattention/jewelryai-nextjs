import 'server-only';

import sharp from 'sharp';
import { createServiceClient } from '@/lib/supabase/service';

/**
 * Supabase Storage, behind two functions. Both buckets are public and
 * CDN-served: renders appear on public share pages and inside lead emails,
 * thumbnails appear on public configurators.
 *
 * Everything is converted to webp on the way in — one format downstream, and
 * a jeweler's 2MB phone photo becomes a ~60KB thumbnail.
 */

const RENDERS_BUCKET = 'renders';
const THUMBNAILS_BUCKET = 'thumbnails';

export const MAX_THUMBNAIL_BYTES = 2 * 1024 * 1024;
export const ACCEPTED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function publicUrl(bucket: string, path: string): string {
  return createServiceClient().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** Stores a generated render. The cache key is the filename, so a re-run overwrites. */
export async function storeRenderImage(params: { cacheKey: string; buffer: Buffer }): Promise<string> {
  const webp = await sharp(params.buffer).webp({ quality: 88 }).toBuffer();
  const path = `${params.cacheKey}.webp`;

  const { error } = await createServiceClient()
    .storage.from(RENDERS_BUCKET)
    .upload(path, webp, { contentType: 'image/webp', upsert: true, cacheControl: '31536000' });

  if (error) throw new Error(`Render upload failed: ${error.message}`);

  return publicUrl(RENDERS_BUCKET, path);
}

/**
 * Stores one jeweler's replacement for a platform option thumbnail. Square-
 * cropped so the option grid stays even however the photo was framed.
 */
export async function storeThumbnail(params: {
  jewelerId: string;
  stepId: string;
  optionId: string;
  buffer: Buffer;
}): Promise<string> {
  const webp = await sharp(params.buffer)
    .rotate()
    .resize(800, 800, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toBuffer();

  const path = `${params.jewelerId}/${params.stepId}/${params.optionId}.webp`;

  const { error } = await createServiceClient()
    .storage.from(THUMBNAILS_BUCKET)
    .upload(path, webp, { contentType: 'image/webp', upsert: true, cacheControl: '3600' });

  if (error) throw new Error(`Thumbnail upload failed: ${error.message}`);

  // Cache-busted so a replacement shows immediately rather than after an hour.
  return `${publicUrl(THUMBNAILS_BUCKET, path)}?v=${Date.now().toString(36)}`;
}

export async function deleteThumbnail(params: {
  jewelerId: string;
  stepId: string;
  optionId: string;
}): Promise<void> {
  await createServiceClient()
    .storage.from(THUMBNAILS_BUCKET)
    .remove([`${params.jewelerId}/${params.stepId}/${params.optionId}.webp`]);
}

/** Stores a jeweler's logo, kept as-is in aspect but bounded in size. */
export async function storeLogo(params: { jewelerId: string; buffer: Buffer }): Promise<string> {
  const webp = await sharp(params.buffer)
    .rotate()
    .resize(400, 160, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();

  const path = `${params.jewelerId}/logo.webp`;

  const { error } = await createServiceClient()
    .storage.from(THUMBNAILS_BUCKET)
    .upload(path, webp, { contentType: 'image/webp', upsert: true, cacheControl: '3600' });

  if (error) throw new Error(`Logo upload failed: ${error.message}`);

  return `${publicUrl(THUMBNAILS_BUCKET, path)}?v=${Date.now().toString(36)}`;
}
