import { afterEach, describe, expect, it, vi } from "vitest";

import {
  attachmentDisposition,
  extractR2Keys,
  fileContentType,
  fileExtension,
  imageContentType,
  imageExtension,
  isUploadFolder,
  keyFromPublicUrl,
  publicUrlFor,
} from "./keys";
import { resizeCloudinary, resizeImage } from "./resize";
import { mediaStorage } from "./r2";

const BASE = "https://media.example.com";

afterEach(() => vi.unstubAllEnvs());

describe("keys", () => {
  it("only takes casho/uploads/<name> folders", () => {
    expect(isUploadFolder("casho/uploads/products")).toBe(true);
    expect(isUploadFolder("casho/uploads/payment-proofs")).toBe(true);
    expect(isUploadFolder("casho/uploads/../x")).toBe(false);
    expect(isUploadFolder("casho/other")).toBe(false);
  });

  it("knows image types and names JPEG once", () => {
    expect(imageExtension("image/jpeg")).toBe("jpg");
    expect(imageExtension("IMAGE/WEBP")).toBe("webp");
    expect(imageExtension("text/html")).toBeNull();
    expect(imageExtension("image/x-made-up")).toBeNull();
    expect(imageContentType("image/jpg")).toBe("image/jpeg");
  });

  it("keeps product files' types and names safe", () => {
    expect(fileContentType("application/pdf")).toBe("application/pdf");
    expect(fileContentType("")).toBe("application/octet-stream");
    expect(fileContentType("bad type\r\nx: y")).toBe("application/octet-stream");
    expect(fileExtension("Guide 2026.PDF")).toBe("pdf");
    expect(fileExtension("noext")).toBe("bin");
    expect(attachmentDisposition("دليل.pdf")).toBe(`attachment; filename="____.pdf"; filename*=UTF-8''%D8%AF%D9%84%D9%8A%D9%84.pdf`);
    expect(attachmentDisposition('a"b.zip')).toBe(`attachment; filename="a_b.zip"; filename*=UTF-8''a%22b.zip`);
    expect(attachmentDisposition("C:\\Users\\me\\c.zip")).toContain('filename="c.zip"');
    expect(attachmentDisposition(undefined)).toContain('filename="file"');
  });

  it("maps keys to public URLs and back", () => {
    const url = publicUrlFor(`${BASE}/`, "casho/uploads/products/a b.webp");
    expect(url).toBe(`${BASE}/casho/uploads/products/a%20b.webp`);
    expect(keyFromPublicUrl(BASE, url)).toBe("casho/uploads/products/a b.webp");
    expect(keyFromPublicUrl(BASE, `${BASE}/casho/x.webp?v=1`)).toBe("casho/x.webp");
    expect(keyFromPublicUrl(BASE, "https://res.cloudinary.com/x/image/upload/casho/a.jpg")).toBeNull();
    expect(keyFromPublicUrl(BASE, `${BASE}/casho/../secret`)).toBeNull();
  });

  it("finds our bucket's files in stored text, shared sample photos left out", () => {
    const text = [
      `${BASE}/casho/uploads/products/a.webp`,
      `["${BASE}/casho/uploads/sections/b.png","https://other.example.com/casho/uploads/c.png"]`,
      `<img src="${BASE}/casho/uploads/products/a.webp">`,
      `${BASE}/casho/uploads/demo-kit/fashion/x.jpg`,
      `${BASE}/casho/alone`,
    ].join(" ");
    expect(extractR2Keys(text, BASE).sort()).toEqual(["casho/uploads/products/a.webp", "casho/uploads/sections/b.png"]);
  });
});

describe("mediaStorage", () => {
  const full = () => {
    vi.stubEnv("R2_ACCOUNT_ID", "acc");
    vi.stubEnv("R2_ACCESS_KEY_ID", "key");
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
    vi.stubEnv("R2_BUCKET", "casho-media");
    vi.stubEnv("R2_PUBLIC_URL", BASE);
  };

  it("stays on Cloudinary until R2 is switched on and complete", () => {
    vi.stubEnv("MEDIA_STORAGE", "r2");
    expect(mediaStorage()).toBe("cloudinary");
    full();
    vi.stubEnv("MEDIA_STORAGE", "");
    expect(mediaStorage()).toBe("cloudinary");
    vi.stubEnv("MEDIA_STORAGE", "r2");
    expect(mediaStorage()).toBe("r2");
    vi.stubEnv("R2_PUBLIC_URL", "http://insecure.example.com");
    expect(mediaStorage()).toBe("cloudinary");
  });

  it("resizes R2 images only when Cloudflare transformations are on", () => {
    full();
    const url = `${BASE}/casho/uploads/sections/a.png`;
    expect(resizeImage(url, 960)).toBe(url);
    vi.stubEnv("R2_IMAGE_RESIZING", "on");
    expect(resizeImage(url, 960)).toBe(`${BASE}/cdn-cgi/image/width=960,fit=scale-down,format=auto,quality=85/casho/uploads/sections/a.png`);
    expect(resizeImage(`${BASE}/casho/uploads/sections/a.svg`, 960)).toBe(`${BASE}/casho/uploads/sections/a.svg`);
    expect(resizeImage("https://img.example.com/a.png", 960)).toBe("https://img.example.com/a.png");
  });
});

describe("resizeCloudinary", () => {
  it("adds a width cap to plain Cloudinary uploads only", () => {
    expect(resizeCloudinary("https://res.cloudinary.com/x/image/upload/v1/casho/a.png", 960)).toBe(
      "https://res.cloudinary.com/x/image/upload/f_auto,q_auto,c_limit,w_960/v1/casho/a.png",
    );
    const transformed = "https://res.cloudinary.com/x/image/upload/w_400,c_fill/v1/a.png";
    expect(resizeCloudinary(transformed, 960)).toBe(transformed);
    expect(resizeImage(transformed, 960)).toBe(transformed);
    expect(resizeCloudinary("https://img.example.com/a.png", 960)).toBe("https://img.example.com/a.png");
  });
});
