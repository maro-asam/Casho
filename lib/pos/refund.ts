/**
 * What a return gives back. Pure: the action loads the order and its earlier
 * returns, these rules decide the money (all piasters).
 *
 * A piece refunds what the customer actually paid for it: its price, less its
 * line discount, less its share of any discount on the whole invoice (a coupon
 * online, an invoice discount at the till). Shipping is never refunded at the
 * counter. Refunds are rounded cumulatively, so returning a line in several
 * goes adds up to exactly what was paid for it, never a piaster more.
 */

export type RefundOrder = {
  total: number;
  shipping: number;
  items: { productId: string; price: number; quantity: number; discountAmount: number | null }[];
};

export type RefundLine = {
  productId: string;
  sold: number;
  /** What the customer paid for all of this product's pieces on the order. */
  paid: number;
  alreadyReturned: number;
};

/** Share of the item prices the customer kept paying after invoice-level discounts (0–1). */
export function paidShare(order: RefundOrder) {
  const itemsNet = order.items.reduce((s, i) => s + i.price * i.quantity - (i.discountAmount ?? 0), 0);
  if (itemsNet <= 0) return 0;
  return Math.min(1, Math.max(0, (order.total - order.shipping) / itemsNet));
}

/** Per product: pieces sold, money paid for them, and pieces already returned. */
export function refundLines(order: RefundOrder, returned: { productId: string; quantity: number }[]): Map<string, RefundLine> {
  const share = paidShare(order);
  const lines = new Map<string, RefundLine>();
  for (const item of order.items) {
    const line = lines.get(item.productId) ?? { productId: item.productId, sold: 0, paid: 0, alreadyReturned: 0 };
    line.sold += item.quantity;
    line.paid += (item.price * item.quantity - (item.discountAmount ?? 0)) * share;
    lines.set(item.productId, line);
  }
  for (const r of returned) {
    const line = lines.get(r.productId);
    if (line) line.alreadyReturned += r.quantity;
  }
  for (const line of lines.values()) line.paid = Math.round(line.paid);
  return lines;
}

/** The refund for `quantity` more pieces of a line (cumulative rounding: the pieces of a line add up to `paid`). */
export function refundFor(line: RefundLine, quantity: number) {
  if (line.sold <= 0) return 0;
  const upTo = (n: number) => Math.round((line.paid * n) / line.sold);
  return upTo(line.alreadyReturned + quantity) - upTo(line.alreadyReturned);
}

export function returnableQuantity(line: RefundLine) {
  return Math.max(0, line.sold - line.alreadyReturned);
}

/** Which orders may come back at the counter: a till sale that wasn't cancelled, or an online order the customer received. */
export function returnRefusal(order: { source: string; status: string }): string | null {
  if (order.status === "CANCELED") return "الطلب ده متلغي — مفيش حاجة ترجع منه";
  if (order.source !== "POS" && order.status !== "DELIVERED") return "الطلب الأونلاين يترجع بعد ما يتسلّم للعميل";
  return null;
}
