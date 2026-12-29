// One-off (2026-12): onboarding used to mark every new store `planSelected`
// while it sat on the trial's Scale (PLATINUM) plan, so a merchant who never
// chose anything was shown the entry price and charged the Scale price. This
// lists those stores; the fix is `planSelected = false` (back to the entry
// plan's price until they choose).
//
// Dry run by default, in a read-only transaction. Apply (only once approved):
//   npx tsx --env-file=.env scripts/fix-unchosen-scale.ts --apply

import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { priceForCycle } from "@/lib/billing/plan-quote";
import { getEntryPlan } from "@/lib/billing/renewal";
import { REAL_STORES } from "@/lib/demo-stores/where";

const APPLY = process.argv.includes("--apply");
const PLAN_KEY = "PLATINUM";

/** On Scale, marked as chosen, never paid, and no plan change on record. */
const UNPROVEN: Prisma.StoreWhereInput = {
  ...REAL_STORES,
  planSelected: true,
  plan: { key: PLAN_KEY },
  balanceTransactions: { none: { type: "SUBSCRIPTION_CHARGE" } },
  planAuditLogs: { none: { action: { startsWith: "subscription_" } } },
};

const SELECT = {
  id: true,
  slug: true,
  planId: true,
  planName: true,
  billingCycle: true,
  monthlyPrice: true,
  balance: true,
  autoRenew: true,
  subscriptionStatus: true,
  onboardingCompleted: true,
  createdAt: true,
  _count: { select: { planAuditLogs: { where: { action: "admin_plan_assigned" } } } },
} satisfies Prisma.StoreSelect;

async function main() {
  const stores = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return tx.store.findMany({ where: UNPROVEN, select: SELECT, orderBy: { createdAt: "asc" } });
  });
  const entry = await getEntryPlan();
  if (!entry) throw new Error("No active plan");

  const admin = stores.filter((s) => s._count.planAuditLogs > 0);
  // Every real choice writes planName = the plan's key; onboarding never touched it. A closed
  // store that chose Scale without enough balance left no audit row, only this.
  const chose = stores.filter((s) => !admin.includes(s) && s.planName === PLAN_KEY);
  const rest = stores.filter((s) => !admin.includes(s) && !chose.includes(s));
  // Without onboardingCompleted, planSelected = false would send them back to onboarding.
  const legacy = rest.filter((s) => !s.onboardingCompleted);
  const fix = rest.filter((s) => s.onboardingCompleted);

  console.log(`${stores.length} real stores on ${PLAN_KEY}, planSelected, never charged, no subscription_* log`);
  console.log(`  left alone: ${admin.length} assigned by an admin, ${chose.length} look like a real choice, ${legacy.length} never finished onboarding`);
  console.log(`  to fix (planSelected = false): ${fix.length}`);
  // Applying lowers their price, so these renew (and are charged) on the next hourly sweep.
  const charged = fix.filter((s) => s.autoRenew && s.subscriptionStatus === "PAST_DUE" && s.balance >= priceForCycle(entry, s.billingCycle));
  console.log(`  of those, closed stores whose balance already covers the entry price: ${charged.length}${charged.length ? ` (${charged.map((s) => s.slug).join(", ")})` : ""}`);
  for (const s of fix) {
    console.log(`    - ${s.slug} [${s.subscriptionStatus}] ${s.createdAt.toISOString().slice(0, 10)} ${s.billingCycle}: cached ${s.monthlyPrice / 100} → ${priceForCycle(entry, s.billingCycle) / 100} EGP`);
  }
  for (const s of chose) console.log(`    ? ${s.slug} [${s.subscriptionStatus}] looks chosen`);

  if (!APPLY) {
    console.log("\nDry run: nothing changed.");
    return;
  }

  let done = 0;
  for (const s of fix) {
    const price = priceForCycle(entry, s.billingCycle);
    done += await prisma.$transaction(async (tx) => {
      // Conditional: a store that paid or chose meanwhile no longer matches.
      const res = await tx.store.updateMany({ where: { AND: [UNPROVEN, { id: s.id, planName: s.planName, billingCycle: s.billingCycle }] }, data: { planSelected: false, monthlyPrice: price } });
      if (res.count !== 1) return 0;
      await tx.planAuditLog.create({
        data: {
          storeId: s.id,
          planId: s.planId,
          action: "plan_choice_reset",
          before: { planSelected: true, price: s.monthlyPrice },
          after: { planSelected: false, price },
          note: "الإعداد كان بيسجّل اختيار Scale من غير ما التاجر يختار",
        },
      });
      return 1;
    });
  }
  console.log(`\nFixed ${done} of ${fix.length}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
