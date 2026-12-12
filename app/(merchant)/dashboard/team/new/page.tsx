import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { GetTeamFormDataAction } from "@/actions/team/team.actions";
import { LargeTitle } from "@/components/saas-page";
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
          <Link
            href="/team"
            className="apple-press -ms-1.5 mb-1 inline-flex h-8 items-center gap-0.5 rounded-full pe-2.5 ps-1 text-[15px] text-primary hover:bg-primary/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="size-5 ltr:-scale-x-100" strokeWidth={2.2} />
            {tr("الفريق")}
          </Link>
        }
        title={tr("إضافة للفريق")}
        subtitle={tr("اعمل حساب لموظف أو مدير فرع، أو ابعت دعوة لحد عنده حساب في كاشو.")}
      />
      <NewMemberForm grantable={data.grantable} branches={data.branches} allBranchesAllowed={data.allBranchesAllowed} />
    </div>
  );
}
