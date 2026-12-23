import { describe, expect, it } from "vitest";

import { backupPath, cloudinaryUrlRe, servesOriginal, swap, target, urlColumnKind } from "./migration-lib.mjs";

const CLD = "https://res.cloudinary.com/demo";

describe("target", () => {
  it("keeps a plain upload's path, and names the original it is", () => {
    expect(target(`${CLD}/image/upload/v17/casho/uploads/products/a.jpg`)).toEqual({
      type: "image",
      key: "casho/uploads/products/a.jpg",
      transformed: false,
      publicId: "casho/uploads/products/a",
      extension: "jpg",
    });
    expect(target(`${CLD}/raw/upload/v1/casho/uploads/digital/b.pdf`)).toMatchObject({ key: "casho/uploads/digital/b.pdf", publicId: "casho/uploads/digital/b.pdf" });
  });

  it("gives a transformed URL its own key, the same for the same transformation", () => {
    const a = target(`${CLD}/image/upload/f_auto,q_auto/v1/casho/uploads/products/a.jpg`);
    const b = target(`${CLD}/image/upload/f_auto,q_auto/v2/casho/uploads/products/a.jpg`);
    const c = target(`${CLD}/image/upload/w_300/v1/casho/uploads/products/a.jpg`);
    expect(a?.key).toMatch(/^casho\/uploads\/products\/a~[0-9a-f]{8}\.jpg$/);
    expect(a?.transformed).toBe(true);
    expect(b?.key).toBe(a?.key);
    expect(c?.key).not.toBe(a?.key);
  });

  it("leaves sample photos, other folders and path tricks alone", () => {
    expect(target(`${CLD}/image/upload/v1/casho/uploads/demo-kit/x.jpg`)).toBeNull();
    expect(target(`${CLD}/image/upload/v1/other/x.jpg`)).toBeNull();
    expect(target(`${CLD}/image/upload/v1/casho/x.jpg`)).toBeNull();
    expect(target(`${CLD}/image/upload/v1/casho/uploads/../x.jpg`)).toBeNull();
    expect(target(`${CLD}/image/upload/v1/casho/uploads/%E0%A4%A.jpg`)).toBeNull();
  });
});

describe("servesOriginal", () => {
  const t = (url: string) => target(`${CLD}/image/upload/v1/${url}`);
  it("is true only when the URL asks for the stored format, untransformed", () => {
    expect(servesOriginal(t("casho/uploads/products/a.png"), { format: "png" })).toBe(true);
    expect(servesOriginal(t("casho/uploads/products/a.jpeg"), { format: "jpg" })).toBe(true);
    expect(servesOriginal(t("casho/uploads/products/a.jpg"), { format: "png" })).toBe(false);
    expect(servesOriginal(target(`${CLD}/image/upload/f_auto/v1/casho/uploads/products/a.png`), { format: "png" })).toBe(false);
    expect(servesOriginal(t("casho/uploads/products/a.png"), undefined)).toBe(false);
  });
});

describe("swap", () => {
  const map = new Map([[`${CLD}/image/upload/v1/casho/uploads/products/a.jpg`, "https://media.x/casho/uploads/products/a.jpg"]]);
  const re = cloudinaryUrlRe("demo");
  it("swaps whole URLs in text, arrays and nested JSON, nothing else", () => {
    const url = `${CLD}/image/upload/v1/casho/uploads/products/a.jpg`;
    expect(swap("text", `<img src="${url}">`, map, re)).toBe('<img src="https://media.x/casho/uploads/products/a.jpg">');
    expect(swap("array", [url, "x"], map, re)).toEqual(["https://media.x/casho/uploads/products/a.jpg", "x"]);
    expect(swap("json", { a: [{ b: url }], n: 1, t: true, z: null }, map, re)).toEqual({ a: [{ b: "https://media.x/casho/uploads/products/a.jpg" }], n: 1, t: true, z: null });
    expect(swap("text", `${url}x`, map, re)).toBe(`${url}x`); // a longer URL is another file
    expect(swap("text", null, map, re)).toBeNull();
  });
});

describe("backupPath / urlColumnKind", () => {
  it("saves files under their own id and refuses path tricks", () => {
    expect(backupPath({ resource_type: "image", type: "upload", public_id: "casho/uploads/a", format: "jpg" })).toBe("upload/image/casho/uploads/a.jpg");
    expect(backupPath({ resource_type: "raw", type: "upload", public_id: "casho/uploads/b.pdf" })).toBe("upload/raw/casho/uploads/b.pdf");
    expect(backupPath({ resource_type: "image", public_id: "../etc/passwd", format: "jpg" })).toBeNull();
    expect(backupPath({ resource_type: "image", public_id: "/abs", format: "jpg" })).toBeNull();
  });

  it("knows which column types can hold a URL", () => {
    expect(urlColumnKind("text", "text")).toBe("text");
    expect(urlColumnKind("character varying", "varchar")).toBe("text");
    expect(urlColumnKind("jsonb", "jsonb")).toBe("json");
    expect(urlColumnKind("ARRAY", "_text")).toBe("array");
    expect(urlColumnKind("ARRAY", "_int4")).toBeNull();
    expect(urlColumnKind("integer", "int4")).toBeNull();
  });
});
