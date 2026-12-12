import { describe, expect, it } from "vitest";

import { encodePath, encodeRfc3986, presignUrl } from "./sigv4";

describe("presignUrl", () => {
  it("matches AWS's published presigned GET example", () => {
    // docs.aws.amazon.com/AmazonS3/latest/API/sigv4-query-string-auth.html
    const url = presignUrl({
      method: "GET",
      host: "examplebucket.s3.amazonaws.com",
      path: "/test.txt",
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      region: "us-east-1",
      expiresIn: 86400,
      now: new Date("2013-05-24T00:00:00Z"),
    });
    expect(url).toBe(
      "https://examplebucket.s3.amazonaws.com/test.txt" +
        "?X-Amz-Algorithm=AWS4-HMAC-SHA256" +
        "&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request" +
        "&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host" +
        "&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404",
    );
  });

  it("signs the headers the upload must send", () => {
    const base = {
      method: "PUT" as const,
      host: "acc.r2.cloudflarestorage.com",
      path: "/bucket/casho/uploads/products/a.webp",
      accessKeyId: "k",
      secretAccessKey: "s",
      region: "auto",
      expiresIn: 600,
      now: new Date("2026-12-12T10:00:00Z"),
    };
    const url = presignUrl({ ...base, headers: { "Content-Type": "image/webp", "content-length": "1200" } });
    expect(url).toContain("X-Amz-SignedHeaders=content-length%3Bcontent-type%3Bhost");
    // Another size or type is another signature.
    const other = presignUrl({ ...base, headers: { "Content-Type": "image/webp", "content-length": "1201" } });
    expect(new URL(other).searchParams.get("X-Amz-Signature")).not.toBe(new URL(url).searchParams.get("X-Amz-Signature"));
  });
});

describe("encoding", () => {
  it("encodes what SigV4 expects", () => {
    expect(encodeRfc3986("a b!'()*")).toBe("a%20b%21%27%28%29%2A");
    expect(encodePath("/bucket/casho/ملف 1.pdf")).toBe("/bucket/casho/%D9%85%D9%84%D9%81%201.pdf");
  });
});
