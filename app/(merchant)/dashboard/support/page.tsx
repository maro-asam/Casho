import DashboardSectionHeader from "../../_components/main/DashboardSectionHeader";
import { Store } from "lucide-react";
import { Unavailable } from "@/components/saas-page";
import { requireUserId } from "@/actions/auth/require-user-id.actions";
import { prisma } from "@/lib/prisma";

import SupportForm from "./_components/support-form";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { loadDashboardLocale } from "@/lib/i18n/dashboard/server";

export default async function SupportPage() {
  await loadDashboardLocale();
  const userId = await requireUserId();

  const store = await prisma.store.findFirst({
    where: { userId },
    select: {
      id: true,
      name: true,
    },
  });

  if (!store) {
    return <NoStoreFound />;
  }

  return (
    <div className="space-y-6" dir={tdir()}>
      <DashboardSectionHeader
        title={tr("مركز المساعدة")}
        description={
          <>
            {tr("الدعم الفني الخاص بمتجر")}{" "}
            <span className="font-semibold text-foreground">{store.name}</span>
          </>
        }
      />

      <SupportForm />
    </div>
  );
}

function NoStoreFound() {
  return (
    <section className="apple-card" dir={tdir()}>
      <Unavailable
        icon={Store}
        title={tr("لم يتم العثور على متجر")}
        description={tr("يجب إنشاء متجر أولًا حتى تتمكن من الوصول إلى مركز المساعدة وإرسال طلبات الدعم الفني.")}
      />
    </section>
  );
}
