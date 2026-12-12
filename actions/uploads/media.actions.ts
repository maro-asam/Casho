"use server";

import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { cloudinaryUploadAuth, type CloudinaryUploadAuth } from "@/lib/cloudinary/upload-auth";
import {
  CACHE_FOREVER,
  MAX_UPLOAD_BYTES,
  attachmentDisposition,
  fileContentType,
  fileExtension,
  imageContentType,
  imageExtension,
  isUploadFolder,
  newUploadKey,
} from "@/lib/media/keys";
import { mediaStorage, presignR2, r2Config, r2PublicUrl, randomKeyId } from "@/lib/media/r2";

export type MediaUploadRequest = {
  /** casho/uploads/<name> */
  folder: string;
  kind: "image" | "file";
  /** The file's MIME type. */
  type: string;
  /** Bytes. Signed into the R2 URL: another size is refused. */
  size: number;
  /** The file's own name (product files download under it). */
  name?: string;
  /** Set when the R2 upload this ticket was for failed in the browser: logs it and answers with Cloudinary. */
  r2Failed?: string;
};

export type MediaUploadTicket =
  /** PUT the file to `uploadUrl` with exactly `headers`; it's then served at `url`. */
  | { provider: "r2"; uploadUrl: string; headers: Record<string, string>; url: string }
  | { provider: "cloudinary"; auth: CloudinaryUploadAuth }
  | { error: string };

const R2_URL_TTL = 10 * 60;

/** One upload for a signed-in user, to wherever uploads go now (lib/media/r2.ts). */
export async function GetMediaUploadAction(request: MediaUploadRequest): Promise<MediaUploadTicket> {
  const userId = await requireUserId();

  const { folder, kind } = request;
  const size = Number(request.size);
  if (!isUploadFolder(folder) || (kind !== "image" && kind !== "file")) return { error: "Invalid upload" };
  if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_UPLOAD_BYTES) return { error: "Invalid upload" };
  if (kind === "image" && !imageExtension(String(request.type))) return { error: "الملف ده مش صورة." };

  const notSetUp = kind === "image" ? "رفع الصور مش متظبط حاليًا، استخدم رابط." : "رفع الملفات مش متظبط حاليًا، استخدم لينك.";
  const cloudinary = () => {
    const auth = cloudinaryUploadAuth(folder);
    return auth ? ({ provider: "cloudinary", auth } as const) : { error: notSetUp };
  };

  if (request.r2Failed !== undefined) {
    console.error(`[media] R2 upload failed in the browser (user ${userId}, ${folder}) — sent to Cloudinary:`, String(request.r2Failed).slice(0, 300));
    return cloudinary();
  }

  const config = mediaStorage() === "r2" ? r2Config() : null;
  if (!config) return cloudinary();

  const headers: Record<string, string> =
    kind === "image"
      ? { "content-type": imageContentType(String(request.type)), "cache-control": CACHE_FOREVER }
      : {
          "content-type": fileContentType(request.type),
          "cache-control": CACHE_FOREVER,
          "content-disposition": attachmentDisposition(request.name),
        };
  const extension = kind === "image" ? imageExtension(String(request.type))! : fileExtension(request.name);
  const key = newUploadKey(folder, extension, randomKeyId());

  return {
    provider: "r2",
    uploadUrl: presignR2(config, "PUT", key, { ...headers, "content-length": String(size) }, R2_URL_TTL),
    headers,
    url: r2PublicUrl(config, key),
  };
}
