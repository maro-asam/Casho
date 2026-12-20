import { BranchAccessError } from "@/lib/store/branch-context";
import { entitlementErrorMessage, isEntitlementError } from "@/lib/entitlements/errors";

/**
 * A refusal the cashier should read as written ("not enough stock", "the price
 * changed"…). Next.js hides the message of anything a server action throws in
 * production, so POS actions catch these and answer `{ ok: false, error }`.
 */
export class PosError extends Error {}

export type PosResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** The message a cashier may see; anything unexpected (a database error…) is logged and answered generically. */
export function posErrorMessage(error: unknown): string {
  if (error instanceof PosError || error instanceof BranchAccessError) return error.message;
  if (isEntitlementError(error)) return entitlementErrorMessage(error);
  console.error("[pos]", error);
  return "حصلت مشكلة — جرّب تاني";
}

/** Runs a POS mutation and turns refusals into a result the client can show. */
export async function posResult<T>(run: () => Promise<T>): Promise<PosResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    // redirect() / notFound() must keep propagating.
    if (error && typeof error === "object" && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_")) throw error;
    return { ok: false, error: posErrorMessage(error) };
  }
}
