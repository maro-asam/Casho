import Link from "next/link";
import type { Metadata } from "next";
import { Store } from "lucide-react";

import { GetTransferFormDataAction } from "@/actions/inventory/transfers.actions";
import { appleButton, BackLink, LargeTitle, Unavailable } from "@/components/saas-page";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";
import { NewTransferForm } from "../_components/NewTransferForm";

export async function generateMetadata(): Promise<Metadata> {
  await loadDashboardLocale();
  return { title: tr("تحويل جديد") };
}

export default async function NewTransferPage() {
  await loadDashboardLocale();
  const { from, to, isOwner } = await GetTransferFormDataAction();
  const possible = from.length > 0 && to.length > 1;

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle
        eyebrow={
          <BackLink href="/inventory/transfers">{tr("التحويلات")}</BackLink>
        }
        title={tr("تحويل جديد")}
        subtitle={
          isOwner
            ? tr("انقل بضاعة من فرع لفرع. تقدر تنفّذه على طول أو تسيبه طلب لحد ما تراجعه.")
            : tr("اطلب بضاعة من فرع لفرع. مفيش حاجة هتتحرك غير بعد موافقة صاحب المتجر.")
        }
      />

      {possible ? (
        <NewTransferForm from={from} to={to} isOwner={isOwner} />
      ) : (
        <div className="apple-card">
          <Unavailable
            icon={Store}
            title={tr("محتاج فرعين شغالين على الأقل")}
            description={
              isOwner
                ? tr("التحويل بيكون بين فرعين. افتح فرع تاني من صفحة الفروع الأول.")
                : tr("مفيش فرع تاني شغال تبعتله أو تطلب منه دلوقتي.")
            }
            action={
              isOwner && (
                <Link href="/inventory/branches" className={appleButton.tinted}>
                  {tr("الفروع")}
                </Link>
              )
            }
          />
        </div>
      )}
    </div>
  );
}
