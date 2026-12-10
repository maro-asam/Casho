"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/actions/admin/admin-guard.actions";
import { runCronJob } from "@/lib/cron/heartbeat";
import { CRON_JOBS, isCronJobKey, stepLabel } from "@/lib/cron/jobs";

/** "Run now" on the admin overview: the same run cron-job.org starts, recorded as the admin's. */
export async function RunCronJobAction(job: string) {
  await requireAdmin();
  if (!isCronJobKey(job)) return { success: false, message: "المهمة دي مش موجودة" };

  const result = await runCronJob(job, "admin");
  revalidatePath("/admin");
  if (!result.ran) return { success: false, message: "فيه تشغيلة شغالة دلوقتي، استنى لما تخلص" };

  const seconds = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 1 }).format(result.durationMs / 1000);
  if (result.failures.length > 0) {
    return { success: false, message: `خلصت في ${seconds} ث، بس وقع فيها: ${result.failures.map(stepLabel).join("، ")}` };
  }
  return { success: true, message: `${CRON_JOBS[job].label} اشتغل وخلص في ${seconds} ث` };
}
