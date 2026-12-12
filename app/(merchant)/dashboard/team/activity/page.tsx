import Link from "next/link";
import type { Metadata } from "next";
import { ChevronLeft, ChevronRight, History, SearchX } from "lucide-react";

import { GetStoreActivityAction } from "@/actions/team/team.actions";
import {
  LargeTitle,
  Pager,
  Segmented,
  SelectFilter,
  Unavailable,
  appleButton,
  initialOf,
  readPage,
  readParam,
  type SearchParamsRecord,
} from "@/components/saas-page";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { activityHref, activityLabel, displayName, formatDateTime } from "../_components/team-format";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("سجل النشاط") };
}

const BASE_PATH = "/team/activity";

const TYPE_LABELS: Record<string, () => string> = {
  member: () => tr("الفريق"),
  transfer: () => tr("التحويلات"),
  product: () => tr("المنتجات"),
  inventory: () => tr("المخزون"),
  branch: () => tr("الفروع"),
  pos: () => tr("الكاشير"),
  order: () => tr("الطلبات"),
};

/** One short line on what changed, from the row's before/after (no secrets are ever stored there). */
function detail(row: { action: string; before: unknown; after: unknown }): string | null {
  const after = (row.after ?? {}) as Record<string, unknown>;
  const before = (row.before ?? {}) as Record<string, unknown>;
  if (row.action === "member.permissions_changed" && Array.isArray(after.permissions) && Array.isArray(before.permissions)) {
    return tr("من {0} لـ {1} صلاحية", before.permissions.length, after.permissions.length);
  }
  if (typeof after.units === "number") return tr("{0} قطعة", after.units);
  if (typeof after.name === "string" && row.action.startsWith("member.")) return after.name;
  if (typeof before.name === "string" && row.action === "member.removed") return before.name;
  if (typeof after.email === "string") return after.email;
  if (Array.isArray(after.changed) && after.changed.length) return tr("{0} حقل اتغير", after.changed.length);
  return null;
}

export default async function ActivityPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const type = readParam(params, "type");
  const actorId = readParam(params, "actor");
  const data = await GetStoreActivityAction({ page: readPage(params), type, actorId });
  const filtered = Boolean(type || actorId);

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        eyebrow={
          <Link
            href="/team"
            className="apple-press -ms-1.5 mb-1 inline-flex h-8 items-center gap-0.5 rounded-full pe-2.5 ps-1 text-[15px] text-primary hover:bg-primary/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="size-5 ltr:-scale-x-100" strokeWidth={2.2} />
            {tr("الفريق")}
          </Link>
        }
        title={tr("سجل النشاط")}
        subtitle={tr("كل اللي فريقك عمله في المتجر: مين، إيه، إمتى، وفي أنهي فرع.")}
      />

      <div className="space-y-4">
        <Segmented
          label={tr("النوع")}
          param="type"
          basePath={BASE_PATH}
          searchParams={params}
          segments={[{ label: tr("الكل") }, ...Object.entries(TYPE_LABELS).map(([value, label]) => ({ value, label: label() }))]}
        />

        <section className="apple-card overflow-hidden">
          {data.people.length > 0 && (
            <div className="flex justify-end p-4 sm:px-5">
              <SelectFilter
                label={tr("الشخص")}
                param="actor"
                allLabel={tr("كل الناس")}
                className="h-9 rounded-full border-0 bg-muted text-[15px] shadow-none sm:w-56"
                options={data.people.map((p) => ({ value: p.id, label: displayName(p) }))}
              />
            </div>
          )}

          {data.rows.length === 0 ? (
            <Unavailable
              icon={filtered ? SearchX : History}
              title={filtered ? tr("مفيش نشاط بالفلاتر دي") : tr("لسه مفيش نشاط")}
              description={filtered ? undefined : tr("أول ما حد من الفريق يعدّل منتج أو مخزون أو يطلب تحويل هيظهر هنا.")}
              className="border-t-[0.5px] border-border"
              action={
                filtered && (
                  <Link href={BASE_PATH} className={appleButton.tinted}>
                    {tr("مسح الفلاتر")}
                  </Link>
                )
              }
            />
          ) : (
            <ul className="apple-rows border-t-[0.5px] border-border [--row-inset:68px]">
              {data.rows.map((r) => {
                const who = r.actor ? displayName(r.actor) : tr("النظام");
                const href = activityHref(r.resourceType, r.resourceId);
                const extra = detail(r);
                return (
                  <li key={r.id} className="relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 sm:px-5">
                    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-[15px] font-semibold text-foreground/70">
                      {initialOf(who)}
                    </span>
                    <div className="min-w-0 flex-1">
                      {href ? (
                        <Link href={href} className="block truncate text-[15px] leading-5 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                          <span className="font-medium">{who}</span> {activityLabel(r.action)}
                        </Link>
                      ) : (
                        <p className="truncate text-[15px] leading-5">
                          <span className="font-medium">{who}</span> {activityLabel(r.action)}
                        </p>
                      )}
                      <p className="truncate text-[13px] text-muted-foreground">
                        {formatDateTime(r.createdAt)}
                        {r.branchName && ` · ${r.branchName}`}
                        {extra && ` · ${extra}`}
                      </p>
                    </div>
                    {href && <ChevronLeft className="size-4 shrink-0 text-(--label-3) ltr:-scale-x-100" strokeWidth={2.4} />}
                  </li>
                );
              })}
            </ul>
          )}

          {data.total > 0 && (
            <div className="border-t-[0.5px] border-border">
              <Pager page={data.page} pageSize={data.pageSize} total={data.total} basePath={BASE_PATH} searchParams={params} noun={tr("حركة")} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
