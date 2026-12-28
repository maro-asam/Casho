import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { parseAnalyticsFilter, scopeWhere } from "@/lib/analytics/filters";
import { isDemoEmail, notDemoStoreSql } from "./where";

describe("demo stores", () => {
  it("are recognised by their owner's address only", () => {
    expect(isDemoEmail("beit-demo@casho.store")).toBe(true);
    expect(isDemoEmail("berry@casho.store")).toBe(false);
    expect(isDemoEmail("my-demo@gmail.com")).toBe(false);
    expect(isDemoEmail(null)).toBe(false);
  });

  it("stay out of storefront analytics unless one is picked", () => {
    const marker = notDemoStoreSql(Prisma.sql`x`).sql.split("NOT IN")[1];
    const sql = (p: Record<string, string>) => scopeWhere(parseAnalyticsFilter(p), "s").sql;
    expect(sql({ scope: "storefront" })).toContain(marker);
    expect(sql({ scope: "all" })).toContain(marker);
    expect(sql({ scope: "marketing" })).not.toContain(marker);
    expect(sql({ store: "0b4c9c3e-6a7d-4c8e-9f12-3456789abcde" })).not.toContain(marker);
  });
});
