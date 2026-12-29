import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, LogOut, MailCheck, Monitor } from "lucide-react";
import { UserRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { adminSetUserPasswordAction, markUserEmailVerifiedAction, revokeUserSessionsAction, setUserRoleAction } from "@/actions/admin/admin-users.actions";
import { StatusText } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { ActionButton } from "../../_components/action-button";
import { BackLink, Fields, Panel, PanelEmpty, th, theadRow } from "../../_components/admin-ui";
import { StatusMenu } from "../../_components/status-menu";
import { DangerDelete } from "../../_components/danger-delete";
import { SetPasswordButton } from "../../_components/set-password";
import { adminDeleteUserAction } from "@/actions/admin/admin-delete.actions";
import { getUserDeletionCheck } from "@/lib/admin/deletion";
import { ROLE_META, SUBSCRIPTION_META, deviceLabel, fmtDate, fmtDateTime, fmtMoney, fmtRelative, securityEventMeta } from "../../_lib/format";
import { signupNeedParts } from "@/lib/onboarding/signup-need";
import { tr, trv, bilingual } from "@/lib/i18n/dashboard";

type PageProps = { params: Promise<{ userId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await requireAdminPage(); // the title names the account / store
  const { userId } = await params;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } });
  return { title: user ? (user.name ?? user.email) : tr("مستخدم") };
}

const roleOptions = () => ([UserRole.USER, UserRole.MEDIA_BUYER, UserRole.ADMIN, UserRole.SUPER_ADMIN] as const).map((value) => ({ value, ...ROLE_META[value] }));

export default async function AdminUserPage({ params }: PageProps) {
  const { userId } = await params;
  const viewer = await requireAdminPage();

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone_number: true,
      role: true,
      emailVerified: true,
      googleId: true,
      password: true,
      country: true,
      businessType: true,
      signupNeed: true,
      currentPlatform: true,
      referralCode: true,
      createdAt: true,
      referredBy: { select: { id: true, name: true, email: true } },
      salesRep: { select: { id: true } },
      salesAttribution: { select: { salesRep: { select: { id: true, user: { select: { name: true, email: true } } } } } },
      stores: {
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, slug: true, subscriptionStatus: true, balance: true, createdAt: true, plan: { select: { name: true } } },
      },
      storeMembers: { select: { role: true, store: { select: { name: true, slug: true } } } },
      sessions: { orderBy: { lastUsedAt: "desc" }, select: { id: true, userAgent: true, ipAddress: true, lastUsedAt: true, createdAt: true, expiresAt: true } },
      securityLogs: { orderBy: { createdAt: "desc" }, take: 15, select: { id: true, event: true, ipAddress: true, createdAt: true } },
    },
  });

  if (!user) notFound();

  const deletion = await getUserDeletionCheck(user.id, viewer.id);

  const now = new Date();
  const activeSessions = user.sessions.filter((s) => s.expiresAt > now);
  const isSelf = viewer.id === user.id;
  const canEditRole = viewer.role === UserRole.SUPER_ADMIN && !isSelf && user.role !== UserRole.SALES;
  const canSetPassword = viewer.role === UserRole.SUPER_ADMIN && !isSelf;
  const signIn = [user.password && tr("كلمة مرور"), user.googleId && "Google"].filter(Boolean).join(" + ") || "—";
  // Stores they work in as a team member (not owner).
  const memberships = user.storeMembers.filter((m) => !user.stores.some((s) => s.slug === m.store.slug));

  return (
    <div className="space-y-6">
      <BackLink href="/admin/users">{tr("كل المستخدمين")}</BackLink>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{user.name ?? tr("بدون اسم")}</h1>
            {isSelf && <StatusText tone="info">{tr("ده حسابك")}</StatusText>}
          </div>
          <p className="text-[15px] text-muted-foreground">
            <span dir="ltr">{user.email}</span> {tr("· سجّل")} {fmtDate(user.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEditRole ? (
            <StatusMenu value={user.role} options={roleOptions()} action={setUserRoleAction.bind(null, user.id)} label={tr("تغيير الصلاحية")} />
          ) : (
            <StatusText tone={ROLE_META[user.role].tone}>{ROLE_META[user.role].label}</StatusText>
          )}
          {canSetPassword && <SetPasswordButton email={user.email} action={adminSetUserPasswordAction.bind(null, user.id)} />}
          {!isSelf && (
            <ActionButton
              action={revokeUserSessionsAction.bind(null, user.id)}
              variant="destructive"
              disabled={activeSessions.length === 0}
              confirm={{
                title: tr("تسجيل خروج من كل الأجهزة؟"),
                description: tr("هيتقفل {0} جلسة مفتوحة، والمستخدم هيحتاج يسجّل دخول تاني. استخدمها لو الحساب ممكن يكون اتسرق.", activeSessions.length),
                confirmLabel: tr("اقفل الجلسات"),
                destructive: true,
              }}
            >
              <LogOut className="size-3.5" />
              {tr("اقفل كل الجلسات")}
            </ActionButton>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title={tr("المتاجر")} description={tr("المتاجر اللي الحساب ده مالكها.")} flush>
            {user.stores.length === 0 ? (
              <PanelEmpty>{tr("الحساب ده معندوش متجر.")}</PanelEmpty>
            ) : (
              <table className="w-full text-[15px]">
                <thead>
                  <tr className={theadRow}>
                    <th className={cn(th, "ps-4")}>{tr("المتجر")}</th>
                    <th className={th}>{tr("الاشتراك")}</th>
                    <th className={cn(th, "hidden sm:table-cell")}>{tr("الباقة")}</th>
                    <th className={cn(th, "pe-4 text-end")}>{tr("الرصيد")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {user.stores.map((s) => (
                    <tr key={s.id} className="relative transition-colors hover:bg-muted/40">
                      <td className="py-3 ps-4">
                        <Link href={`/admin/stores/${s.slug}`} className="font-medium after:absolute after:inset-0">
                          {s.name}
                        </Link>
                        <p className="font-mono text-[13px] text-muted-foreground" dir="ltr">
                          {s.slug}
                        </p>
                      </td>
                      <td className="py-3">
                        <StatusText tone={SUBSCRIPTION_META[s.subscriptionStatus].tone}>{SUBSCRIPTION_META[s.subscriptionStatus].label}</StatusText>
                      </td>
                      <td className="hidden py-3 sm:table-cell">{s.plan?.name ?? "—"}</td>
                      <td className="py-3 pe-4 text-end tabular-nums">{fmtMoney(s.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {memberships.length > 0 && (
              <div className="border-t border-border px-4 py-3 text-[15px]">
                <p className="mb-1 text-[13px] text-muted-foreground">{tr("عضو في فريق:")}</p>
                <div className="flex flex-wrap gap-2">
                  {memberships.map((m) => (
                    <Link key={m.store.slug} href={`/admin/stores/${m.store.slug}`} className="rounded-md border border-border px-2 py-1 text-[13px] hover:bg-muted">
                      {m.store.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          <Panel title={tr("الجلسات المفتوحة")} description={tr("الأجهزة اللي مسجّلة دخول دلوقتي.")} flush>
            {activeSessions.length === 0 ? (
              <PanelEmpty>{tr("مفيش جلسات مفتوحة.")}</PanelEmpty>
            ) : (
              <ul className="divide-y divide-border">
                {activeSessions.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 px-4 py-3 text-[15px]">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                      <Monitor className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{deviceLabel(s.userAgent)}</p>
                      <p className="text-[13px] text-muted-foreground">
                        <span dir="ltr">{s.ipAddress ?? tr("IP غير معروف")}</span> {tr("· بدأت")} {fmtDate(s.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 text-[13px] text-muted-foreground">{fmtRelative(s.lastUsedAt, now)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title={tr("سجل الأمان")}
            flush
            actions={
              <Link href={`/admin/security?q=${encodeURIComponent(user.email)}`} className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                {tr("السجل كامل")} <ArrowUpRight className="size-3" />
              </Link>
            }
          >
            {user.securityLogs.length === 0 ? (
              <PanelEmpty>{tr("مفيش أحداث مسجّلة.")}</PanelEmpty>
            ) : (
              <ul className="divide-y divide-border">
                {user.securityLogs.map((log) => {
                  const meta = securityEventMeta(log.event);
                  return (
                    <li key={log.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[15px]">
                      <StatusText tone={meta.tone}>{meta.label}</StatusText>
                      <span className="text-[13px] text-muted-foreground">
                        <span dir="ltr">{log.ipAddress ?? ""}</span> {log.ipAddress && "·"} {fmtDateTime(log.createdAt)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title={tr("بيانات الحساب")}>
            <Fields
              rows={[
                { label: tr("البريد"), value: user.email, ltr: true },
                {
                  label: tr("البريد متأكد"),
                  value: user.emailVerified ? (
                    tr("أيوه")
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      {tr("لأ")}
                      <ActionButton action={markUserEmailVerifiedAction.bind(null, user.id)} size="xs" variant="ghost" className="h-6 px-1.5 text-[13px]">
                        <MailCheck className="size-3" />
                        {tr("أكّده")}
                      </ActionButton>
                    </span>
                  ),
                },
                { label: tr("الموبايل"), value: user.phone_number ?? "—", ltr: !!user.phone_number },
                { label: tr("طريقة الدخول"), value: signIn },
                { label: tr("الدولة"), value: user.country ?? "—" },
                { label: tr("نوع النشاط"), value: user.businessType ?? "—" },
                { label: tr("احتياجه من كاشو"), value: signupNeedParts(user).map((part) => trv(part)).join(" · ") || "—" },
                { label: tr("كود الإحالة"), value: user.referralCode ?? "—", ltr: !!user.referralCode },
              ]}
            />
          </Panel>

          <Panel title={tr("مصدر التسجيل")}>
            <Fields
              rows={[
                {
                  label: tr("مندوب المبيعات"),
                  value: user.salesAttribution ? (
                    <Link href={`/admin/sales/reps/${user.salesAttribution.salesRep.id}`} className="text-primary hover:underline">
                      {user.salesAttribution.salesRep.user.name ?? user.salesAttribution.salesRep.user.email}
                    </Link>
                  ) : (
                    "—"
                  ),
                },
                {
                  label: tr("دعوة من تاجر"),
                  value: user.referredBy ? (
                    <Link href={`/admin/users/${user.referredBy.id}`} className="text-primary hover:underline">
                      {user.referredBy.name ?? user.referredBy.email}
                    </Link>
                  ) : (
                    "—"
                  ),
                },
              ]}
            />
            {user.salesRep && (
              <Link href={`/admin/sales/reps/${user.salesRep.id}`} className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                {tr("ملف المندوب")} <ArrowUpRight className="size-3" />
              </Link>
            )}
          </Panel>

          <DangerDelete
            noun={bilingual({ ar: "الحساب", en: "this account" })}
            confirmValue={user.email}
            confirmLabel={tr("البريد")}
            blockers={deletion.blockers}
            hardBlockers={deletion.hardBlockers}
            canForce={viewer.role === UserRole.SUPER_ADMIN}
            forceConsequences={[
              tr("سجل رصيد متاجره وعمولات المندوب ومكافآت الإحالة — التقارير هتتحسب من غيرها"),
              tr("ملخص الفلوس اللي اتمسحت بيتسجل في سجل الأمان"),
            ]}
            alternative={tr("بدل الحذف: اقفل كل الجلسات، وألغِ اشتراك متاجره من صفحة المتجر.")}
            consequences={[
              tr("الحساب وجلساته وإشعاراته"),
              deletion.stores.length
                ? tr("متاجره ({0}) بكل بياناتها وصورها المرفوعة", deletion.stores.map((s) => s.name).join(tr("، ")))
                : tr("مفيش متاجر مملوكة للحساب"),
              tr("عضويته في فرق المتاجر التانية"),
            ]}
            action={adminDeleteUserAction.bind(null, user.id)}
            redirectTo="/admin/users"
          />

          {user.role === UserRole.SALES && (
            <p className="rounded-[12px] bg-(--fill-3) p-3 text-[13px] leading-5 text-muted-foreground">
              {tr("صلاحية المندوب وإيقافه بيتداروا من صفحة فريق المبيعات.")}
            </p>
          )}
          {viewer.role !== UserRole.SUPER_ADMIN && user.role !== UserRole.SALES && (
            <p className="rounded-[12px] bg-(--fill-3) p-3 text-[13px] leading-5 text-muted-foreground">{tr("تغيير الصلاحيات متاح للسوبر أدمن بس.")}</p>
          )}
        </div>
      </div>
    </div>
  );
}
