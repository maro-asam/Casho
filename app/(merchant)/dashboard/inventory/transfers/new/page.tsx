import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, Store } from "lucide-react";

import { GetTransferFormDataAction } from "@/actions/inventory/transfers.actions";
import { LargeTitle, Unavailable, appleButton } from "@/components/saas-page";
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
          <Link
            href="/inventory/transfers"
            className="apple-press -ms-1.5 mb-1 inline-flex h-8 items-center gap-0.5 rounded-full pe-2.5 ps-1 text-[15px] text-primary hover:bg-primary/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRight className="size-5 ltr:-scale-x-100" strokeWidth={2.2} />
            {tr("التحويلات")}
          </Link>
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
