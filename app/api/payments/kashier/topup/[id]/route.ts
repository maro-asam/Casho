/**
 * Kashier callbacks for balance top-ups on Casho's own account — the top-up id
 * is in the path (it's the session's `order` / merchantOrderId too).
 *  - POST: the session's server webhook (`serverWebhook`), signed with `x-kashier-signature`.
 *  - GET:  the merchant's browser coming back from the payment page (`merchantRedirect`).
 * Neither is trusted on its own word: both go through `confirmKashierTopup`,
 * which also asks Kashier about the session and credits once, whichever lands first.
 */
import { NextRequest, NextResponse } from "next/server";

import { getKashierConfig, proofFromRedirect, proofFromWebhook, verifyKashierRedirect, verifyKashierWebhook, type KashierProof } from "@/lib/kashier";
import { dashboardCallbackBase } from "@/lib/payments/callback-base";
import { confirmKashierTopup } from "@/lib/payments/kashier-topup";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const body = (await req.json().catch(() => null)) as { event?: unknown; data?: unknown } | null;
  const data = body?.data && typeof body.data === "object" ? (body.data as Record<string, unknown>) : null;

  // Only a payment can credit; refunds and the rest are an admin's business.
  if (body?.event && body.event !== "pay") return NextResponse.json({ received: true, ignored: body.event });

  const config = getKashierConfig();
  let signed: KashierProof | null = null;
  if (config && data && verifyKashierWebhook(data, req.headers.get("x-kashier-signature"), config.apiKey)) {
    signed = proofFromWebhook(data);
  } else {
    console.warn("[kashier topup] webhook signature didn't verify — asking Kashier instead", { id });
  }

  const outcome = await confirmKashierTopup(id, signed);
  // 200 even for "invalid": a retry wouldn't change the answer.
  return NextResponse.json({ received: true, outcome });
}

export async function GET(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  const query = req.nextUrl.searchParams;
  const config = getKashierConfig();
  const signed = config && verifyKashierRedirect(query, config.apiKey) ? proofFromRedirect(query) : null;

  const outcome = await confirmKashierTopup(id, signed);
  // A top-up opened to pay for a branch goes back to the branches page.
  const forBranch = await prisma.topupRequest.findUnique({ where: { id }, select: { branchId: true } }).catch(() => null);
  if (forBranch?.branchId) {
    return NextResponse.redirect(`${dashboardCallbackBase()}/dashboard/inventory/branches?payment=${outcome}`);
  }
  const target = outcome === "failed" ? "/dashboard/balance/topup" : "/dashboard/balance";
  return NextResponse.redirect(`${dashboardCallbackBase()}${target}?topup=${outcome}`);
}
