import { uploadImageToCloudinaryFromServer } from "@/lib/cloudinary/server-upload";
import { CACHE_FOREVER, imageContentType, imageExtension, newUploadKey } from "./keys";
import { mediaStorage, putR2Object, r2Config, r2PublicUrl, randomKeyId } from "./r2";

/**
 * Uploads an image from the server — for files that come from people who
 * aren't signed in (a shopper's transfer screenshot), so the browser never
 * gets an upload URL. Goes where uploads go now (lib/media/r2.ts); if R2
 * fails, Cloudinary takes it when it's still set up. Returns the public URL;
 * throws when nothing could store it.
 */
export async function uploadImageFromServer(file: Blob, folder: string): Promise<string> {
  const config = mediaStorage() === "r2" ? r2Config() : null;
  const extension = imageExtension(file.type);
  if (config && extension) {
    const key = newUploadKey(folder, extension, randomKeyId());
    try {
      await putR2Object(config, key, file, { "content-type": imageContentType(file.type), "cache-control": CACHE_FOREVER });
      return r2PublicUrl(config, key);
    } catch (error) {
      console.error(`[media] R2 upload from the server failed (${folder}) — trying Cloudinary`, error);
    }
  }
  return uploadImageToCloudinaryFromServer(file, folder);
}
