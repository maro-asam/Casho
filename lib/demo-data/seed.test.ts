import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: Record<string, unknown[]> = {};
const record = (model: string) => ({
  createMany: vi.fn(({ data }: { data: unknown[] }) => {
    calls[model] = data;
    return { count: data.length };
  }),
});

vi.mock("@/lib/prisma", () => ({
  prisma: {
    product: { ...record("product"), findFirst: vi.fn(async () => null) },
    category: record("category"),
    customer: record("customer"),
    order: record("order"),
    orderItem: record("orderItem"),
    banner: record("banner"),
    productReview: record("productReview"),
    $transaction: vi.fn(async (ops: unknown[]) => ops),
  },
}));

const { seedDemoData, DEMO_ORDER_COUNT } = await import("./seed");
const { demoKitFor, DEMO_MEDIA_MARK, DEMO_SKU_PREFIX, DEMO_SESSION_PREFIX } = await import("./kits");

type Row = Record<string, unknown>;

describe("seedDemoData", () => {
  beforeEach(() => {
    for (const key of Object.keys(calls)) delete calls[key];
  });

  it.each(["ملابس وأزياء", "خدمات رقمية", "كتب وتعليم", "نشاط مش معروف"])("builds a consistent catalog for %s", async (type) => {
    const result = await seedDemoData("store-1234-5678", type);
    const kit = demoKitFor(type);
    const products = calls.product as Row[];
    const categories = calls.category as Row[];
    const orders = calls.order as Row[];
    const items = calls.orderItem as Row[];

    expect(result).toMatchObject({ products: kit.products.length, orders: DEMO_ORDER_COUNT, customers: (calls.customer as Row[]).length });
    expect(products.every((p) => String(p.sku).startsWith(DEMO_SKU_PREFIX))).toBe(true);
    expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
    expect(products.every((p) => categories.some((c) => c.id === p.categoryId))).toBe(true);
    expect((calls.customer as Row[]).every((c) => /^01[0125]\d{8}$/.test(String(c.phone)))).toBe(true);

    for (const order of orders) {
      expect(String(order.guestSessionId).startsWith(DEMO_SESSION_PREFIX)).toBe(true);
      const lines = items.filter((i) => i.orderId === order.id);
      expect(lines.length).toBeGreaterThan(0);
      expect(lines.every((l) => products.some((p) => p.id === l.productId))).toBe(true);
      const subtotal = lines.reduce((sum, l) => sum + Number(l.price) * Number(l.quantity), 0);
      expect(order.subtotal).toBe(subtotal);
      expect(order.total).toBe(subtotal + Number(order.shipping));
      expect(Number.isInteger(order.total)).toBe(true);
    }
  });

  it("stores product prices in pounds and order amounts in piasters", async () => {
    await seedDemoData("store-1", "ملابس وأزياء");
    const kit = demoKitFor("ملابس وأزياء");
    const products = calls.product as Row[];
    const items = calls.orderItem as Row[];

    // Product.price is EGP (the storefront shows it as-is): a 350 tee must not become 35,000.
    kit.products.forEach((p, i) => {
      expect(products[i].price).toBe(p.price);
      expect(products[i].compareAtPrice).toBe(p.compareAt ?? null);
      expect(Number(products[i].costPrice)).toBeLessThan(p.price);
    });

    // OrderItem.price / Order totals are piasters, like a real checkout.
    for (const item of items) {
      const product = products.find((p) => p.id === item.productId)!;
      expect(item.price).toBe(Number(product.price) * 100);
      expect(item.costPrice).toBe(Number(product.costPrice) * 100);
    }
  });

  it("never offers cash on delivery for a digital-only order", async () => {
    await seedDemoData("store-1", "خدمات رقمية");
    for (const order of calls.order as Row[]) {
      expect(order.paymentMethod).not.toBe("cash_on_delivery");
      expect(order.shipping).toBe(0);
    }
  });

  it("dresses the fashion store like a real one: category photos, banners, galleries, reviews", async () => {
    const result = await seedDemoData("store-1", "ملابس وأزياء");
    const products = calls.product as Row[];
    const categories = calls.category as Row[];
    const banners = calls.banner as Row[];
    const reviews = calls.productReview as Row[];

    expect(result.banners).toBeGreaterThanOrEqual(2);
    expect(categories.every((c) => String(c.image).includes(DEMO_MEDIA_MARK))).toBe(true);
    for (const banner of banners) {
      expect(String(banner.image)).toContain(DEMO_MEDIA_MARK); // how clearDemoData finds them again
      expect(String(banner.mobileImage)).toContain(DEMO_MEDIA_MARK);
      expect(categories.some((c) => c.id === banner.linkCategoryId)).toBe(true);
    }
    for (const product of products) {
      const images = product.images as string[];
      expect(images[0]).toBe(product.image);
      expect(images.every((url) => url.includes(DEMO_MEDIA_MARK))).toBe(true);
    }
    expect(products.filter((p) => p.isFeatured).length).toBeGreaterThan(2);
    expect(reviews.length).toBeGreaterThan(0);
    expect(reviews.every((r) => products.some((p) => p.id === r.productId) && Number(r.rating) >= 1 && Number(r.rating) <= 5)).toBe(true);
    expect(reviews.some((r) => r.verifiedPurchase)).toBe(true);
  });

  it("leaves banners and reviews out of kits that have none", async () => {
    const result = await seedDemoData("store-1", "كتب وتعليم");
    expect(result).toMatchObject({ banners: 0, reviews: 0 });
    expect(calls.product as Row[]).toHaveLength(demoKitFor("كتب وتعليم").products.length);
  });
});
