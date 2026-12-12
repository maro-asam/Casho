import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeftRight, ChevronLeft, History, Plus, SearchX, Users } from "lucide-react";

import { GetTeamOverviewAction } from "@/actions/team/team.actions";
import {
  Card,
  LargeTitle,
  Segmented,
  SelectFilter,
  StatusText,
  Tag,
  Unavailable,
  appleButton,
  initialOf,
  readParam,
  type SearchParamsRecord,
} from "@/components/saas-page";
import { ROLE_LABELS } from "@/lib/store/permissions";
import { cn } from "@/lib/utils";
import { lazyIntl, tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { InvitationRow } from "./_components/invitation-row";
import { displayName, formatDate, lastSeen } from "./_components/team-format";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("الفريق") };
}

const BASE_PATH = "/team";
const nf = lazyIntl.number();

export default async function TeamPage({ searchParams }: { searchParams?: Promise<SearchParamsRecord> }) {
  await loadDashboardLocale();
  const params = await searchParams;
  const data = await GetTeamOverviewAction();
  const now = new Date().getTime();

  const status = readParam(params, "status");
  const branch = readParam(params, "branch");
  const branchName = new Map(data.branches.map((b) => [b.id, b.name]));
  const validBranch = branch && branchName.has(branch) ? branch : undefined;

  const members = data.members.filter(
    (m) =>
      (status === "active" ? m.isActive : status === "suspended" ? !m.isActive : status === "managers" ? m.role === "STORE_MANAGER" : true) &&
      (!validBranch || m.allBranches || m.branchIds.includes(validBranch)),
  );
  const showOwner = !status || status === "active";

  const stats = [
    { label: tr("في الفريق"), value: nf.format(data.stats.total), hint: tr("معاك أنت") },
    { label: tr("نشطين"), value: nf.format(data.stats.active), hint: data.stats.suspended ? tr("{0} موقوف", nf.format(data.stats.suspended)) : tr("محدش موقوف") },
    { label: tr("مديرين فروع"), value: nf.format(data.stats.managers), hint: tr("من الأعضاء النشطين") },
    {
      label: tr("تحويلات مستنية"),
      value: nf.format(data.stats.awaitingTransfers),
      hint: data.isOwner ? tr("مستنية موافقتك") : tr("مستنية صاحب المتجر"),
      href: data.can.transfers ? "/inventory/transfers?status=awaiting" : undefined,
    },
  ];

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        title={tr("الفريق")}
        subtitle={tr("الموظفين والمديرين، صلاحيات كل واحد، والفروع اللي بيشتغل فيها.")}
        actions={
          <>
            {data.can.activity && (
              <Link href="/team/activity" className={appleButton.gray}>
                <History className="size-4 text-muted-foreground" />
                {tr("سجل النشاط")}
              </Link>
            )}
            {data.can.create && (
              <Link href="/team/new" className={appleButton.filled}>
                <Plus className="size-4" strokeWidth={2.4} />
                {tr("إضافة للفريق")}
              </Link>
            )}
          </>
        }
      />

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] bg-border/60 lg:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <dt className="text-[13px] text-muted-foreground">{s.label}</dt>
              <dd className="mt-0.5 text-[28px] leading-[34px] font-bold tabular-nums">{s.value}</dd>
              <dd className="text-[12px] text-muted-foreground">{s.hint}</dd>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="flex flex-col bg-card px-5 py-4 transition-colors hover:bg-muted/40">
              {body}
            </Link>
          ) : (
            <div key={s.label} className="flex flex-col bg-card px-5 py-4">
              {body}
            </div>
          );
        })}
      </dl>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Segmented
            label={tr("حالة العضو")}
            param="status"
            basePath={BASE_PATH}
            searchParams={params}
            segments={[
              { label: tr("الكل"), count: data.members.length + 1 },
              { label: tr("نشطين"), value: "active", count: data.stats.active },
              { label: tr("مديرين"), value: "managers", count: data.stats.managers },
              { label: tr("موقوفين"), value: "suspended", count: data.stats.suspended },
            ]}
          />

          <section className="apple-card overflow-hidden">
            {data.branches.length > 1 && (
              <div className="flex justify-end p-4 sm:px-5">
                <SelectFilter
                  label={tr("الفرع")}
                  param="branch"
                  allLabel={tr("كل الفروع")}
                  className="h-9 rounded-full border-0 bg-muted text-[15px] shadow-none sm:w-48"
                  options={data.branches.map((b) => ({ value: b.id, label: b.name }))}
                />
              </div>
            )}

            <ul className={cn("apple-rows [--row-inset:72px]", data.branches.length > 1 && "border-t-[0.5px] border-border")}>
              {showOwner && (
                <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <Avatar name={displayName(data.owner)} owner />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] leading-5">
                      {displayName(data.owner)}
                      {data.owner.id === data.myUserId && <span className="text-muted-foreground"> · {tr("أنت")}</span>}
                    </p>
                    <p className="truncate text-[13px] text-muted-foreground" dir="ltr">
                      {data.owner.email}
                    </p>
                  </div>
                  <Tag tone="accent">{tr("صاحب المتجر")}</Tag>
                </li>
              )}
              {members.map((m) => (
                <li key={m.id} className="relative flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 sm:px-5">
                  <Avatar name={displayName(m)} muted={!m.isActive} />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/team/${m.id}`}
                      className="block truncate text-[15px] leading-5 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                    >
                      {displayName(m)}
                      {m.isMe && <span className="text-muted-foreground"> · {tr("أنت")}</span>}
                    </Link>
                    <p className="truncate text-[13px] text-muted-foreground">
                      {ROLE_LABELS[m.role]}
                      {m.customized && m.role !== "STORE_CUSTOM" && ` · ${tr("صلاحيات متعدّلة")}`} ·{" "}
                      {m.allBranches
                        ? tr("كل الفروع")
                        : m.branchIds.length === 1
                          ? (branchName.get(m.branchIds[0]) ?? tr("فرع"))
                          : tr("{0} فروع", nf.format(m.branchIds.length))}
                    </p>
                  </div>
                  <div className="hidden shrink-0 text-end sm:block">
                    <p className="text-[13px] text-muted-foreground">{lastSeen(m.lastLoginAt, now)}</p>
                    {m.managed && <p className="text-[12px] text-(--label-3)">{tr("حساب من المتجر")}</p>}
                  </div>
                  <div className="w-20 shrink-0 text-end">
                    <StatusText tone={m.isActive ? "success" : "neutral"}>{m.isActive ? tr("نشط") : tr("موقوف")}</StatusText>
                  </div>
                  <ChevronLeft className="size-4 shrink-0 text-(--label-3) ltr:-scale-x-100" strokeWidth={2.4} />
                </li>
              ))}
            </ul>

            {members.length === 0 &&
              (data.members.length === 0 ? (
                <Unavailable
                  icon={Users}
                  title={tr("لسه لوحدك هنا")}
                  description={tr("ضيف مدير فرع أو كاشير بحساب خاص بيه، وحدد بالظبط يشوف ويعمل إيه وفي أنهي فرع.")}
                  className="border-t-[0.5px] border-border"
                  action={
                    data.can.create && (
                      <Link href="/team/new" className={appleButton.tinted}>
                        {tr("ضيف أول عضو")}
                      </Link>
                    )
                  }
                />
              ) : (
                <Unavailable
                  icon={SearchX}
                  title={tr("مفيش حد بالفلاتر دي")}
                  className="border-t-[0.5px] border-border"
                  action={
                    <Link href={BASE_PATH} className={appleButton.tinted}>
                      {tr("مسح الفلاتر")}
                    </Link>
                  }
                />
              ))}
          </section>
        </div>

        <div className="space-y-5">
          {data.invitations.length > 0 && (
            <Card title={tr("دعوات مستنية")} subtitle={tr("لحد ما الشخص يقبل من اللينك")}>
              <ul className="apple-rows pb-2 [--row-inset:20px]">
                {data.invitations.map((i) => (
                  <InvitationRow
                    key={i.id}
                    id={i.id}
                    email={i.email}
                    roleLabel={ROLE_LABELS[i.role]}
                    expiresLabel={tr("صالحة لحد {0}", formatDate(i.expiresAt))}
                    url={i.url}
                  />
                ))}
              </ul>
            </Card>
          )}

          {data.branches.length > 0 && (
            <Card title={tr("حسب الفرع")} subtitle={tr("الأعضاء النشطين في كل فرع")} icon={ArrowLeftRight}>
              <ul className="apple-rows pb-2 [--row-inset:20px]">
                {data.stats.byBranch.map((b) => (
                  <li key={b.id}>
                    <Link
                      href={`${BASE_PATH}?branch=${b.id}`}
                      scroll={false}
                      className="flex min-h-11 items-center justify-between gap-3 px-5 py-2.5 text-[15px] transition-colors hover:bg-muted/50"
                    >
                      <span className="min-w-0 truncate">
                        {b.name}
                        {!b.isActive && <span className="text-muted-foreground"> · {tr("متوقف")}</span>}
                      </span>
                      <span className="shrink-0 text-muted-foreground tabular-nums">{tr("{0} شخص", nf.format(b.people))}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Avatar({ name, owner, muted }: { name: string; owner?: boolean; muted?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full text-[15px] font-semibold",
        owner ? "bg-linear-to-b from-primary/70 to-primary text-primary-foreground" : "bg-muted text-foreground/70",
        muted && "opacity-50",
      )}
    >
      {initialOf(name)}
    </span>
  );
}
