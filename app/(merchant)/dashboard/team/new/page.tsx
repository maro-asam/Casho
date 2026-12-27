import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { GetTeamFormDataAction } from "@/actions/team/team.actions";
import { BackLink, LargeTitle } from "@/components/saas-page";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { NewMemberForm } from "./new-member-form";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("إضافة للفريق") };
}

export default async function NewTeamMemberPage() {
  await loadDashboardLocale();
  const data = await GetTeamFormDataAction();
  if (!data.canCreate) redirect("/dashboard/team");

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        eyebrow={
          <BackLink href="/team">{tr("الفريق")}</BackLink>
        }
        title={tr("إضافة للفريق")}
        subtitle={tr("اعمل حساب لموظف أو مدير فرع، أو ابعت دعوة لحد عنده حساب في كاشو.")}
      />
      <NewMemberForm grantable={data.grantable} branches={data.branches} allBranchesAllowed={data.allBranchesAllowed} />
    </div>
  );
}
