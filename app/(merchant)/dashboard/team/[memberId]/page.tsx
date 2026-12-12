import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Info, Lock } from "lucide-react";

import { GetTeamFormDataAction, GetTeamMemberAction } from "@/actions/team/team.actions";
import { Card, LargeTitle, Row, Rows, Tag, initialOf } from "@/components/saas-page";
import { ROLE_LABELS, isMemberRole, permissionGroups } from "@/lib/store/permissions";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { activityHref, activityLabel, displayName, formatDate, formatDateTime, lastSeen } from "../_components/team-format";
import { MemberAccessForm } from "./_components/member-access-form";
import { MemberActions } from "./_components/member-actions";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("عضو في الفريق") };
}

export default async function TeamMemberPage({ params }: { params: Promise<{ memberId: string }> }) {
  await loadDashboardLocale();
  const { memberId } = await params;
  const [member, form] = await Promise.all([GetTeamMemberAction(memberId), GetTeamFormDataAction()]);
  if (!member || !isMemberRole(member.role)) notFound();

  const name = displayName(member);
  const branchName = new Map(form.branches.map((b) => [b.id, b.name]));
  const granted = new Set<string>(member.permissions);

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
        title={
          <span className="flex items-center gap-3">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-muted text-[20px] font-semibold text-foreground/70">
              {initialOf(name)}
            </span>
            <span className="min-w-0 truncate">{name}</span>
          </span>
        }
        subtitle={
          <span dir="ltr" className="inline-block">
            {member.email}
          </span>
        }
      >
        <div className="flex flex-wrap items-center gap-1.5 pt-2">
          <Tag tone={member.isActive ? "success" : "neutral"}>{member.isActive ? tr("نشط") : tr("موقوف")}</Tag>
          <Tag tone="info">{ROLE_LABELS[member.role]}</Tag>
          {member.managed && <Tag tone="neutral">{tr("حساب من المتجر")}</Tag>}
          {member.isMe && <Tag tone="accent">{tr("أنت")}</Tag>}
        </div>
      </LargeTitle>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {member.can.edit ? (
            <MemberAccessForm
              memberId={member.id}
              name={member.name ?? ""}
              canRename={member.managed}
              initial={{
                role: member.role,
                permissions: member.permissions,
                allBranches: member.allBranches,
                branchIds: member.branchIds,
              }}
              grantable={form.grantable}
              branches={form.branches}
              allBranchesAllowed={form.allBranchesAllowed}
            />
          ) : (
            <>
              {member.reason && (
                <div className="flex items-start gap-2.5 rounded-[14px] bg-card px-4 py-3 text-[15px] text-muted-foreground">
                  <Info className="mt-0.5 size-4 shrink-0" />
                  {member.reason}
                </div>
              )}
              <Card title={tr("الصلاحيات")} subtitle={tr("{0} صلاحية", member.permissions.length)}>
                <div className="space-y-4 px-5 pb-5">
                  {permissionGroups().map((g) => {
                    const on = g.items.filter((i) => granted.has(i.key));
                    if (!on.length) return null;
                    return (
                      <div key={g.id} className="space-y-1.5">
                        <p className="text-[13px] font-semibold text-muted-foreground">{g.label}</p>
                        <ul className="flex flex-wrap gap-1.5">
                          {on.map((i) => (
                            <li key={i.key} className="inline-flex h-7 items-center gap-1 rounded-full bg-primary/8 px-2.5 text-[13px]">
                              <Check className="size-3 text-primary" strokeWidth={3} />
                              {i.label}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </Card>
              <Card title={tr("الفروع")}>
                <p className="px-5 pb-5 text-[15px]">
                  {member.allBranches ? tr("كل الفروع") : member.branchIds.map((id) => branchName.get(id) ?? tr("فرع")).join(tr("، "))}
                </p>
              </Card>
            </>
          )}

          {member.activity.length > 0 && (
            <Card title={tr("آخر نشاط")} subtitle={tr("اللي عمله، واللي اتغيّر في حسابه")}>
              <ul className="apple-rows pb-2 [--row-inset:20px]">
                {member.activity.map((a) => {
                  const href = activityHref(a.resourceType, a.resourceId);
                  const body = (
                    <>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px]">{activityLabel(a.action)}</span>
                        <span className="block text-[13px] text-muted-foreground">
                          {a.actor ? displayName(a.actor) : tr("النظام")} · {formatDateTime(a.createdAt)}
                        </span>
                      </span>
                      {href && <ChevronLeft className="size-4 shrink-0 text-(--label-3) ltr:-scale-x-100" strokeWidth={2.4} />}
                    </>
                  );
                  return (
                    <li key={a.id}>
                      {href ? (
                        <Link href={href} className="flex min-h-11 items-center gap-3 px-5 py-2 transition-colors hover:bg-muted/50">
                          {body}
                        </Link>
                      ) : (
                        <div className="flex min-h-11 items-center gap-3 px-5 py-2">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card title={tr("الحساب")}>
            <Rows>
              <Row label={tr("آخر دخول")}>{lastSeen(member.lastLoginAt)}</Row>
              <Row label={tr("في الفريق من")}>{formatDate(member.joinedAt)}</Row>
              {member.addedBy && <Row label={tr("ضافه")}>{displayName(member.addedBy)}</Row>}
              {!member.isActive && member.deactivatedAt && <Row label={tr("اتوقف")}>{formatDate(member.deactivatedAt)}</Row>}
              <Row label={tr("نوع الحساب")}>{member.managed ? tr("المتجر عمله") : tr("حسابه الشخصي")}</Row>
            </Rows>
          </Card>

          <MemberActions memberId={member.id} name={name} isActive={member.isActive} managed={member.managed} can={member.can} />

          <p className="flex items-start gap-2 px-1 text-[13px] leading-[18px] text-muted-foreground">
            <Lock className="mt-0.5 size-3.5 shrink-0" />
            {tr("كلمة السر محفوظة متشفّرة ومحدش يقدر يشوفها، ولا حتى إنت. تقدر تحط واحدة جديدة بس.")}
          </p>
        </div>
      </div>
    </div>
  );
}
