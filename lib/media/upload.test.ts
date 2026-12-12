import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/actions/auth/require-user-id.actions", () => ({ requireUserId: vi.fn(async () => "user-1") }));

const { uploadFile, uploadImage } = await import("@/lib/media-upload");
const { GetMediaUploadAction } = await import("@/actions/uploads/media.actions");

const BASE = "https://media.example.com";
const png = () => new Blob([new Uint8Array([1, 2, 3, 4])], { type: "image/png" });

function r2On() {
  vi.stubEnv("MEDIA_STORAGE", "r2");
  vi.stubEnv("R2_ACCOUNT_ID", "acc");
  vi.stubEnv("R2_ACCESS_KEY_ID", "key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
  vi.stubEnv("R2_BUCKET", "casho-media");
  vi.stubEnv("R2_PUBLIC_URL", BASE);
}
function cloudinaryOn() {
  vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "democloud");
  vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET", "");
  vi.stubEnv("CLOUDINARY_API_KEY", "ck");
  vi.stubEnv("CLOUDINARY_API_SECRET", "cs");
}

const fetchMock = vi.fn();
beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const cloudinaryAnswer = (url: string) => new Response(JSON.stringify({ secure_url: url }), { status: 200 });

describe("uploads", () => {
  it("PUTs to R2 with exactly the signed headers and returns the public URL", async () => {
    r2On();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));

    const url = await uploadImage(png(), "casho/uploads/products");

    expect(url).toMatch(new RegExp(`^${BASE}/casho/uploads/products/[A-Za-z0-9_-]{20}\\.png$`));
    const [putUrl, init] = fetchMock.mock.calls[0];
    expect(putUrl).toMatch(/^https:\/\/acc\.r2\.cloudflarestorage\.com\/casho-media\/casho\/uploads\/products\//);
    expect(new URL(putUrl).searchParams.get("X-Amz-SignedHeaders")).toBe("cache-control;content-length;content-type;host");
    expect(init).toMatchObject({ method: "PUT", headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" } });
  });

  it("sends product files as downloads under their own name", async () => {
    r2On();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));
    const file = new File([new Uint8Array([1])], "كتاب.pdf", { type: "application/pdf" });

    const url = await uploadFile(file, "casho/uploads/digital");

    expect(url).toMatch(/\.pdf$/);
    expect(fetchMock.mock.calls[0][1].headers["content-disposition"]).toBe(
      `attachment; filename="____.pdf"; filename*=UTF-8''%D9%83%D8%AA%D8%A7%D8%A8.pdf`,
    );
  });

  it("falls back to Cloudinary when R2 refuses, and the server logs why", async () => {
    r2On();
    cloudinaryOn();
    fetchMock
      .mockResolvedValueOnce(new Response("SignatureDoesNotMatch", { status: 403 }))
      .mockResolvedValueOnce(cloudinaryAnswer("https://res.cloudinary.com/democloud/image/upload/v1/casho/uploads/products/x.png"));

    const url = await uploadImage(png(), "casho/uploads/products");

    expect(url).toBe("https://res.cloudinary.com/democloud/image/upload/v1/casho/uploads/products/x.png");
    expect(fetchMock.mock.calls[1][0]).toBe("https://api.cloudinary.com/v1_1/democloud/image/upload");
    expect(String(vi.mocked(console.error).mock.calls[0][0])).toContain("R2 upload failed in the browser");
  });

  it("fails plainly when R2 is down and Cloudinary is gone", async () => {
    r2On();
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(uploadImage(png(), "casho/uploads/products")).rejects.toThrow("فشل رفع الصورة");
  });

  it("stays on Cloudinary until MEDIA_STORAGE=r2", async () => {
    cloudinaryOn();
    fetchMock.mockResolvedValueOnce(cloudinaryAnswer("https://res.cloudinary.com/democloud/raw/upload/v1/casho/uploads/digital/a.zip"));

    await uploadFile(new File([new Uint8Array([1])], "a.zip"), "casho/uploads/digital");

    expect(fetchMock.mock.calls[0][0]).toBe("https://api.cloudinary.com/v1_1/democloud/raw/upload");
  });

  it("refuses what it shouldn't sign", async () => {
    r2On();
    const ok = { folder: "casho/uploads/products", kind: "image" as const, type: "image/png", size: 10 };
    expect(await GetMediaUploadAction({ ...ok, folder: "casho/../x" })).toEqual({ error: "Invalid upload" });
    expect(await GetMediaUploadAction({ ...ok, size: 11 * 1024 * 1024 })).toEqual({ error: "Invalid upload" });
    expect(await GetMediaUploadAction({ ...ok, size: 0 })).toEqual({ error: "Invalid upload" });
    expect(await GetMediaUploadAction({ ...ok, type: "text/html" })).toEqual({ error: "الملف ده مش صورة." });
    expect(await GetMediaUploadAction(ok)).toMatchObject({ provider: "r2" });
  });
});
