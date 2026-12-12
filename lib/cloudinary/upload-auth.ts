import { cloudinarySignature } from "./sign";

export type CloudinaryUploadAuth = {
  cloudName: string;
  uploadPreset: string | null;
  /** Present when the server holds API credentials — the upload is then signed. */
  signed: { apiKey: string; timestamp: number; signature: string } | null;
};

/**
 * One browser upload's Cloudinary credentials, for a folder the caller has
 * already checked. With the upload preset switched to "Signed" in Cloudinary,
 * nobody can upload to our account without this signature (the cloud name +
 * preset are public in the browser bundle). Signatures are valid for one hour.
 * Null when Cloudinary isn't set up.
 */
export function cloudinaryUploadAuth(folder: string): CloudinaryUploadAuth | null {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return null;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || null;

  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!apiKey || !apiSecret) {
    if (!uploadPreset) return null;
    // Legacy unsigned mode — keeps uploads working until the keys are set.
    console.warn("[cloudinary] CLOUDINARY_API_KEY/SECRET missing — uploads are unsigned");
    return { cloudName, uploadPreset, signed: null };
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const params: Record<string, string> = { folder, timestamp: String(timestamp) };
  if (uploadPreset) params.upload_preset = uploadPreset;
  const signature = cloudinarySignature(params, apiSecret);

  return { cloudName, uploadPreset, signed: { apiKey, timestamp, signature } };
}
