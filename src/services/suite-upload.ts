import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Server-only — never import this from a client component (uses the API secret).
export async function uploadUserImage(buffer: Buffer, clerkUserId: string): Promise<string> {
  const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `suite/${clerkUserId}/uploads` },
      (error, uploadResult) => {
        if (error || !uploadResult) reject(error ?? new Error('Cloudinary upload failed'));
        else resolve(uploadResult);
      }
    );
    stream.end(buffer);
  });

  return result.secure_url;
}
