/**
 * What each scheduled job does, as named steps. A step that throws is recorded
 * as failed and the next one still runs (lib/cron/heartbeat.ts). The cron
 * routes, the daily watchdog and the admin's "run now" button all start a job
 * from here, so they always run the same thing.
 */
import { prisma } from "@/lib/prisma";
import { sweepSubscriptions } from "@/lib/billing/renewal";
import { sweepSalesCommissions } from "@/lib/sales/engine";
import { sweepRepAlerts } from "@/lib/sales/notify";
import { releaseUnpaidOnlineOrders } from "@/lib/inventory/order-stock";
import { sweepDomainRegistrations } from "@/lib/domains/purchase";
import { sweepAnalytics } from "@/lib/analytics/retention";
import { sweepLeadConversions } from "@/lib/leads/conversion";
import { sweepLeadFollowUpReminders } from "@/lib/leads/notify";
import { sweepKashierTopups } from "@/lib/payments/kashier-topup";
import { sweepBranchBilling } from "@/lib/branches/billing";
import { runDomainCheck } from "@/lib/custom-domain/verify";
import { runDueImportJobs } from "@/lib/integrations/import/engine";
import type { CronJobKey } from "./jobs";

export type CronStep = { key: string; run: () => Promise<unknown> };

/**
 * The hourly job. Kashier first, so a top-up paid on Kashier counts toward this
 * run's renewals; rep alerts after renewals (trials ending unpaid, paid stores
 * that just closed); lead conversions are the safety net for the billing hook.
 */
const hourlySteps = (): CronStep[] => [
  { key: "kashierTopups", run: () => sweepKashierTopups() },
  { key: "subscriptions", run: () => sweepSubscriptions() },
  // Monthly branch fees, after the subscription so its renewal gets the balance first.
  { key: "branches", run: () => sweepBranchBilling() },
  { key: "sales", run: () => sweepSalesCommissions() },
  { key: "salesAlerts", run: () => sweepRepAlerts() },
  // Stock held by card orders nobody paid and cash orders nobody confirmed.
  { key: "unpaidOrders", run: () => releaseUnpaidOnlineOrders() },
  { key: "domains", run: () => sweepDomainRegistrations() },
  // Analytics Center retention: drop raw events / visits past the configured age.
  { key: "analytics", run: () => sweepAnalytics() },
  { key: "leadConversions", run: () => sweepLeadConversions() },
  // Follow-ups due within the hour, each reminded once.
  { key: "leadReminders", run: () => sweepLeadFollowUpReminders() },
];

/** Activates PENDING custom domains whose DNS is now right and flags ACTIVE ones that broke. */
async function checkCustomDomains() {
  const stores = await prisma.store.findMany({
    where: { customDomain: { not: null } },
    select: { id: true, slug: true, customDomain: true, customDomainStatus: true, customDomainConnectedAt: true },
    take: 500,
  });

  const results: Record<string, number> = { ACTIVE: 0, PENDING: 0, FAILED: 0 };
  let errors = 0;
  for (const store of stores) {
    try {
      const report = await runDomainCheck({ ...store, customDomain: store.customDomain! });
      results[report.status] += 1;
    } catch (error) {
      errors += 1;
      console.error("[verify-domains]", store.customDomain, error);
    }
  }
  return { checked: stores.length, ...results, errors };
}

export function cronSteps(job: CronJobKey): CronStep[] {
  switch (job) {
    case "renew-subscriptions":
      return hourlySteps();
    case "verify-domains":
      return [{ key: "domainChecks", run: checkCustomDomains }];
    case "run-imports":
      return [{ key: "imports", run: () => runDueImportJobs({ totalBudgetMs: 50_000 }) }];
  }
}
