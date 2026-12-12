import { GetMediaUploadAction } from "@/actions/uploads/media.actions";
import type { CloudinaryUploadAuth } from "@/lib/cloudinary/upload-auth";

// Browser-side uploads. The server picks where a file goes (Cloudflare R2, or
// Cloudinary while R2 is off — lib/media/r2.ts) and signs that one upload for
// the signed-in user; the file then goes straight there, never through us.
// If R2 refuses or can't be reached, the upload goes to Cloudinary instead
// (when it's still set up) and the server logs why.

type Kind = "image" | "file";

/** Uploads an image and returns its public URL. `folder` must look like "casho/uploads/<name>". */
export async function uploadImage(file: Blob, folder: string, maxMb = 5) {
  if (!file.type.startsWith("image/")) throw new Error("الملف ده مش صورة.");
  if (file.size > maxMb * 1024 * 1024) throw new Error(`الصورة أكبر من ${maxMb} ميجا.`);
  return upload(file, folder, "image");
}

/**
 * Any file (PDF, ZIP…) for digital products, kept byte-for-byte; it downloads
 * under its own name. Returns the public URL.
 */
export async function uploadFile(file: File, folder: string, maxMb = 10) {
  if (file.size > maxMb * 1024 * 1024) throw new Error(`الملف أكبر من ${maxMb} ميجا — ارفعه على Drive وحط اللينك.`);
  return upload(file, folder, "file", file.name);
}

/** Short label for an image URL — the host, never the whole link. */
export function imageSource(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

async function upload(file: Blob, folder: string, kind: Kind, name?: string): Promise<string> {
  const request = { folder, kind, type: file.type, size: file.size, name };
  const ticket = await GetMediaUploadAction(request);
  if ("error" in ticket) throw new Error(ticket.error);
  if (ticket.provider === "cloudinary") return toCloudinary(ticket.auth, file, folder, kind);

  let failure: string;
  try {
    const response = await fetch(ticket.uploadUrl, { method: "PUT", headers: ticket.headers, body: file });
    if (response.ok) return ticket.url;
    failure = `HTTP ${response.status} ${(await response.text().catch(() => "")).slice(0, 200)}`;
  } catch (error) {
    failure = error instanceof Error ? error.message : String(error); // network or CORS
  }

  const fallback = await GetMediaUploadAction({ ...request, r2Failed: failure });
  if ("error" in fallback || fallback.provider !== "cloudinary") throw new Error(kind === "image" ? "فشل رفع الصورة" : "فشل رفع الملف");
  return toCloudinary(fallback.auth, file, folder, kind);
}

async function toCloudinary(auth: CloudinaryUploadAuth, file: Blob, folder: string, kind: Kind) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("folder", folder);
  if (auth.uploadPreset) fd.append("upload_preset", auth.uploadPreset);
  if (auth.signed) {
    fd.append("api_key", auth.signed.apiKey);
    fd.append("timestamp", String(auth.signed.timestamp));
    fd.append("signature", auth.signed.signature);
  }

  const response = await fetch(`https://api.cloudinary.com/v1_1/${auth.cloudName}/${kind === "image" ? "image" : "raw"}/upload`, {
    method: "POST",
    body: fd,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.secure_url) throw new Error(data?.error?.message || (kind === "image" ? "فشل رفع الصورة" : "فشل رفع الملف"));
  return data.secure_url as string;
}
