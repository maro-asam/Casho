import { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { PageHeader, StatusText } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { KpiStrip, Panel, PanelEmpty } from "../_components/admin-ui";
import { fmtDateTime, fmtNum } from "../_lib/format";
import { tr } from "@/lib/i18n/dashboard";

export const metadata: Metadata = { title: "Instagram AI" };

export const dynamic = "force-dynamic";

export default async function AdminInstagramPage() {
  await requireAdminPage();

  const now   = new Date();
  const h24   = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const h1    = new Date(now.getTime() - 60 * 60 * 1000);
  const d14   = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const today = now.toISOString().slice(0, 10);

  const [
    totalConnections,
    activeConnections,
    expiredConnections,
    expiringConnections,
    pendingSuggested,
    approvedSuggested,
    rejectedSuggested,
    queuedJobs,
    failedJobs24h,
    doneJobs24h,
    rawFailedJobs,
    topAiUsageToday,
    recentWebhookEvents,
    totalWebhookEvents,
  ] = await Promise.all([
    prisma.instagramConnection.count(),
    prisma.instagramConnection.count({ where: { status: "ACTIVE" } }),
    prisma.instagramConnection.count({ where: { status: "EXPIRED" } }),
    prisma.instagramConnection.count({
      where: { status: "ACTIVE", tokenExpiresAt: { lte: d14 } },
    }),
    prisma.suggestedOrder.count({ where: { status: "PENDING" } }),
    prisma.suggestedOrder.count({ where: { status: "APPROVED" } }),
    prisma.suggestedOrder.count({ where: { status: "REJECTED" } }),
    prisma.igProcessingJob.count({ where: { status: "QUEUED" } }),
    prisma.igProcessingJob.count({ where: { status: "FAILED", updatedAt: { gte: h24 } } }),
    prisma.igProcessingJob.count({ where: { status: "DONE",   updatedAt: { gte: h24 } } }),
    // Last 10 failed jobs — fetch storeId via conversation
    prisma.igProcessingJob.findMany({
      where: { status: "FAILED" },
      orderBy: { updatedAt: "desc" },
      take: 10,
      select: {
        id: true,
        updatedAt: true,
        attempts: true,
        errorMessage: true,
        conversation: {
          select: {
            storeId: true,
            igConversationId: true,
          },
        },
      },
    }),
    // Top AI usage today — store relation exists on IgAiUsageLog
    prisma.igAiUsageLog.findMany({
      where: { date: today },
      orderBy: { jobCount: "desc" },
      take: 10,
      select: {
        jobCount: true,
        storeId: true,
        store: { select: { name: true, slug: true } },
      },
    }),
    prisma.igProcessedWebhookEvent.count({ where: { processedAt: { gte: h1 } } }),
    prisma.igProcessedWebhookEvent.count(),
  ]);

  // Enrich failed jobs with store names (separate query avoids broken relation)
  const storeIds = [...new Set(rawFailedJobs.map((j) => j.conversation.storeId))];
  const stores   = await prisma.store.findMany({
    where: { id: { in: storeIds } },
    select: { id: true, name: true, slug: true },
  });
  const storeMap = Object.fromEntries(stores.map((s) => [s.id, s]));

  const recentFailedJobs = rawFailedJobs.map((j) => ({
    ...j,
    store: storeMap[j.conversation.storeId] ?? { name: j.conversation.storeId.slice(0, 8), slug: "—" },
  }));

  const DAILY_AI_LIMIT = 100;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Instagram AI"
        description={tr("مراقبة ربط إنستجرام، الطلبات المقترحة من الرسايل، ووظائف الذكاء الاصطناعي.")}
        actions={<StatusText tone="neutral">{tr("داخلي")}</StatusText>}
      />

      {expiringConnections > 0 && (
        <div className="flex items-start gap-3 rounded-[22px] bg-(--sys-orange)/12 px-5 py-4">
          <Clock className="mt-0.5 size-4 shrink-0 text-(--sys-orange)" />
          <p className="text-[15px] leading-6 text-(--sys-orange)">
            <span className="font-semibold">{tr("{0} اتصال", fmtNum(expiringConnections))}</span> {tr("التوكن بتاعه بينتهي خلال ١٤ يوم. التحديث بيشتغل من")}{" "}
            <code className="rounded bg-(--sys-orange)/10 px-1 py-0.5 font-mono text-[13px]" dir="ltr">
              GET /api/instagram/token-refresh/run
            </code>{" "}
            {tr("بالـ Authorization header.")}
          </p>
        </div>
      )}

      <KpiStrip
        items={[
          { label: tr("اتصالات شغالة"), value: fmtNum(activeConnections), hint: tr("من {0} · {1} منتهي", fmtNum(totalConnections), fmtNum(expiredConnections)) },
          { label: tr("طلبات مقترحة مستنية"), value: fmtNum(pendingSuggested), hint: tr("{0} اتقبل · {1} اترفض", fmtNum(approvedSuggested), fmtNum(rejectedSuggested)) },
          { label: tr("وظائف في الطابور"), value: fmtNum(queuedJobs), hint: tr("{0} خلصت آخر ٢٤ ساعة", fmtNum(doneJobs24h)) },
          { label: tr("وظائف فشلت (٢٤ ساعة)"), value: fmtNum(failedJobs24h), hint: tr("Webhook: {0} حدث آخر ساعة · {1} إجمالًا", fmtNum(recentWebhookEvents), fmtNum(totalWebhookEvents)) },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel
          title={tr("آخر الوظائف الفاشلة")}
          className="lg:col-span-3"
          flush
          actions={failedJobs24h > 0 ? <StatusText tone="danger">{tr("{0} آخر ٢٤ ساعة", fmtNum(failedJobs24h))}</StatusText> : undefined}
        >
          {recentFailedJobs.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-8 text-[15px] text-muted-foreground">
              <CheckCircle2 className="size-4 text-(--sys-green)" />
              {tr("مفيش وظائف فاشلة.")}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recentFailedJobs.map((job) => (
                <li key={job.id} className="space-y-1 px-4 py-3 text-[15px]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {job.store.slug !== "—" ? (
                        <Link href={`/admin/stores/${job.store.slug}`} className="font-medium hover:underline">
                          {job.store.name}
                        </Link>
                      ) : (
                        <span className="font-medium">{job.store.name}</span>
                      )}
                      <p className="font-mono text-[13px] text-muted-foreground" dir="ltr">
                        <span className="block text-start">{job.id.slice(0, 12)}…</span>
                      </p>
                    </div>
                    <div className="shrink-0 text-end text-[13px] text-muted-foreground">
                      <p>{tr("{0} محاولة", fmtNum(job.attempts))}</p>
                      <p>{fmtDateTime(job.updatedAt)}</p>
                    </div>
                  </div>
                  {job.errorMessage && (
                    <p className="flex items-start gap-1.5 rounded-md bg-(--sys-red)/5 px-2 py-1.5 font-mono text-[13px] text-(--sys-red)" dir="ltr">
                      <AlertTriangle className="mt-0.5 size-3 shrink-0" />
                      <span className="break-all">{job.errorMessage}</span>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={tr("استهلاك الذكاء الاصطناعي النهارده")} description={tr("الحد اليومي {0} وظيفة لكل متجر · {1}", fmtNum(DAILY_AI_LIMIT), today)} className="lg:col-span-2" flush>
          {topAiUsageToday.length === 0 ? (
            <PanelEmpty>{tr("مفيش استهلاك النهارده لسه.")}</PanelEmpty>
          ) : (
            <ul className="divide-y divide-border">
              {topAiUsageToday.map((log) => {
                const pct = Math.min(100, (log.jobCount / DAILY_AI_LIMIT) * 100);
                return (
                  <li key={log.storeId} className="space-y-1.5 px-4 py-3 text-[15px]">
                    <div className="flex items-center justify-between gap-3">
                      <Link href={`/admin/stores/${log.store.slug}`} className="min-w-0 truncate font-medium hover:underline">
                        {log.store.name}
                      </Link>
                      <span className="shrink-0 text-[13px] tabular-nums text-muted-foreground">
                        {fmtNum(log.jobCount)} / {fmtNum(DAILY_AI_LIMIT)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={tr("{0}٪ من الحد", Math.round(pct))}>
                      <div className={cn("h-full rounded-full", pct >= 80 ? "bg-(--sys-red)" : pct >= 50 ? "bg-(--sys-orange)" : "bg-primary")} style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
