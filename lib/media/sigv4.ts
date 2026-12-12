// AWS Signature V4 presigned URLs, as Cloudflare R2's S3 API checks them.
// Pure (node:crypto only, no local imports), so scripts/media/*.mjs can load
// this file directly with Node's TypeScript support.
//
// Every header named in `headers` is signed: the request has to send each one
// with exactly that value, or R2 answers 403 SignatureDoesNotMatch. That's how
// an upload URL pins the file's type, size and caching.

import { createHash, createHmac } from "node:crypto";

export type PresignInput = {
  method: "GET" | "PUT" | "HEAD" | "DELETE";
  host: string;
  /** Unencoded path, starting with "/" (`/<bucket>/<key>` for R2's path style). */
  path: string;
  /** Headers the request must send, besides Host. Names are lower-cased. */
  headers?: Record<string, string>;
  query?: Record<string, string>;
  accessKeyId: string;
  secretAccessKey: string;
  /** R2 signs with "auto". */
  region: string;
  service?: string;
  /** Seconds the URL stays valid (at most 7 days). */
  expiresIn: number;
  now?: Date;
};

/** RFC 3986 encoding, which SigV4 needs: encodeURIComponent leaves !'()* alone. */
export function encodeRfc3986(value: string) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** Each path segment encoded, the slashes kept. */
export function encodePath(path: string) {
  return path.split("/").map(encodeRfc3986).join("/");
}

const sha256 = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
const hmac = (key: Buffer | string, value: string) => createHmac("sha256", key).update(value, "utf8").digest();

/** 20130524T000000Z */
function amzDate(now: Date) {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function presignUrl(input: PresignInput): string {
  const service = input.service ?? "s3";
  const stamp = amzDate(input.now ?? new Date());
  const day = stamp.slice(0, 8);
  const scope = `${day}/${input.region}/${service}/aws4_request`;

  const headers: Record<string, string> = { host: input.host };
  for (const [name, value] of Object.entries(input.headers ?? {})) {
    headers[name.toLowerCase()] = value.trim().replace(/\s+/g, " ");
  }
  const names = Object.keys(headers).sort();
  const signedHeaders = names.join(";");

  const query: Record<string, string> = {
    ...input.query,
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${input.accessKeyId}/${scope}`,
    "X-Amz-Date": stamp,
    "X-Amz-Expires": String(input.expiresIn),
    "X-Amz-SignedHeaders": signedHeaders,
  };
  const canonicalQuery = Object.keys(query)
    .map((k) => [encodeRfc3986(k), encodeRfc3986(query[k])] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");

  const path = encodePath(input.path);
  const canonicalRequest = [
    input.method,
    path,
    canonicalQuery,
    names.map((name) => `${name}:${headers[name]}\n`).join(""),
    signedHeaders,
    "UNSIGNED-PAYLOAD",
  ].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", stamp, scope, sha256(canonicalRequest)].join("\n");

  const key = hmac(hmac(hmac(hmac(`AWS4${input.secretAccessKey}`, day), input.region), service), "aws4_request");
  const signature = createHmac("sha256", key).update(stringToSign, "utf8").digest("hex");

  return `https://${input.host}${path}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}
