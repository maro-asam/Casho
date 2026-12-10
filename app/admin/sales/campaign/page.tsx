import { Gift, Pill, ShoppingCart, Sparkles, Users } from "lucide-react";
import { requireAdminPage } from "@/lib/admin/page-guard";
import { KpiStrip } from "@/app/admin/_components/admin-ui";
import { Card, StatusText, Unavailable, initialOf } from "@/components/saas-page";
import { campaignDaysFromWindow, campaignDaysLeft } from "@/lib/sales/campaign";
import { getCampaignAdmin } from "@/lib/sales/campaign-queries";
import { fmtDayMonth, fmtMoney, fmtNum, fmtPounds } from "@/lib/sales/format";
import { formatRateBps } from "@/lib/sales/rules";
import { cn } from "@/lib/utils";
import { AddCampaignMember, EditCampaignDialog, RemoveCampaignMember } from "../_components/campaign-dialogs";
import { tr } from "@/lib/i18n/dashboard";

export default async function AdminSalesCampaignPage() {
  await requireAdminPage();
  const data = await getCampaignAdmin();

  if (!data) {
    return (
      <div className="apple-card">
        <Unavailable icon={Sparkles} title={tr("مفيش عرض متسجل")} description={tr("العرض بيتعمل من الـ migration بتاع عرض الإطلاق.")} />
      </div>
    );
  }

  const { campaign: c, members, candidates } = data;
  const now = new Date();
  const state = now < c.startsAt ? "upcoming" : now < c.endsAt ? "running" : "ended";
  const { firstDay, lastDay } = campaignDaysFromWindow(c);
  const seatsLeft = c.maxMembers - members.length;
  const daysLeft = campaignDaysLeft(c, now);

  return (
    <div className="space-y-5">
      <section className="apple-card relative isolate flex flex-col gap-4 overflow-hidden p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -top-24 -start-16 -z-10 size-72 rounded-full bg-[#a855f7]/12 blur-3xl" />
        <div className="space-y-1.5">
          <StatusText tone={state === "running" ? "success" : state === "upcoming" ? "info" : "neutral"}>
            {state === "running" ? tr("شغال · فاضل {0} يوم", fmtNum(daysLeft)) : state === "upcoming" ? tr("لسه مبدأش") : tr("خلص")}
          </StatusText>
          <h2 className="text-[28px] leading-[34px] font-bold">{c.name}</h2>
          <p className="text-[15px] text-muted-foreground">
            {tr("من {0} لحد {1} (توقيت القاهرة) · لأول {2} مندوبين", fmtDayMonth(c.startsAt), fmtDayMonth(new Date(c.endsAt.getTime() - 1)), fmtNum(c.maxMembers))}
          </p>
        </div>
        <EditCampaignDialog
          defaults={{
            campaignId: c.id,
            name: c.name,
            firstDay,
            lastDay,
            baseRate: c.baseRateBps / 100,
            pharmacyRate: c.pharmacyRateBps / 100,
            posRate: c.posRateBps / 100,
            bonusTarget: c.bonusTarget,
            bonusEgp: c.bonusAmount / 100,
            maxMembers: c.maxMembers,
          }}
        />
      </section>

      <KpiStrip
        items={[
          { icon: Sparkles, label: tr("أي عميل جديد"), value: <span dir="ltr">{formatRateBps(c.baseRateBps)}</span>, hint: tr("على أول اشتراك للعميل جوه الشهر") },
          { icon: Pill, label: tr("صيدلية"), value: <span dir="ltr">{formatRateBps(c.pharmacyRateBps)}</span>, hint: tr("التاجر اختار «صيدلية» وهو بيسجل") },
          { icon: ShoppingCart, label: tr("باقة Scale (الكاشير)"), value: <span dir="ltr">{formatRateBps(c.posRateBps)}</span>, hint: tr("أعلى نسبة بتغلب لو أكتر من واحدة") },
          { icon: Gift, label: tr("البونص"), value: fmtPounds(c.bonusAmount), hint: tr("مرة واحدة لما {0} عملاء جداد يدفعوا جوه الشهر", fmtNum(c.bonusTarget)) },
        ]}
      />

      <Card
        icon={Users}
        title={tr("المندوبين في العرض · {0} من {1}", fmtNum(members.length), fmtNum(c.maxMembers))}
        subtitle={seatsLeft > 0 ? tr("فاضل {0} {1} — المندوب الجديد بيتضاف من «إضافة مندوب» أو من هنا", fmtNum(seatsLeft), seatsLeft === 1 ? tr("مكان") : tr("أماكن")) : tr("العرض كامل")}
        action={
          seatsLeft > 0 && state !== "ended" ? (
            <AddCampaignMember campaignId={c.id} candidates={candidates.map((r) => ({ id: r.id, label: r.user.name ?? r.user.email }))} />
          ) : null
        }
      >
        {members.length === 0 ? (
          <p className="px-5 pb-5 text-[15px] text-muted-foreground">{tr("مفيش مندوبين في العرض لسه.")}</p>
        ) : (
          <ul className="apple-rows pb-2 [--row-inset:72px]">
            {members.map((m) => {
              const name = m.salesRep.user.name ?? m.salesRep.user.email;
              const pct = c.bonusTarget > 0 ? Math.min(1, m.acquiredInWindow / c.bonusTarget) : 0;
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-b from-primary/80 to-primary text-[15px] font-bold text-primary-foreground"
                  >
                    {initialOf(name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">
                      {name}
                      {m.salesRep.status === "DISABLED" && <StatusText tone="danger" className="ms-2 text-[12px]">{tr("موقوف")}</StatusText>}
                    </p>
                    <p className="text-[13px] text-muted-foreground">{tr("انضم {0} · كسب من العرض {1}", fmtDayMonth(m.createdAt), fmtMoney(m.campaignEarned))}</p>
                  </div>
                  <div className="w-full shrink-0 sm:w-56">
                    <div className="flex items-baseline justify-between text-[13px]">
                      <span className="text-muted-foreground">{tr("عملاء جداد دفعوا")}</span>
                      <span className="font-semibold tabular-nums">
                        {fmtNum(m.acquiredInWindow)} / {fmtNum(c.bonusTarget)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-(--fill-3)">
                      <div className={cn("h-full rounded-full", m.bonusAwardedAt ? "bg-(--sys-green)" : "bg-primary")} style={{ width: `${pct * 100}%` }} />
                    </div>
                    <p className="mt-1 text-[12px] text-muted-foreground">{m.bonusAwardedAt ? tr("البونص اتحسب {0}", fmtDayMonth(m.bonusAwardedAt)) : tr("البونص لسه")}</p>
                  </div>
                  <RemoveCampaignMember memberId={m.id} name={name} />
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card title={tr("إزاي العرض بيتحسب")}>
        <ul className="list-disc space-y-1.5 px-5 ps-10 pb-5 text-[15px] leading-6 text-muted-foreground">
          <li>{tr("أول اشتراك لأي عميل جديد بيجيبه المندوب جوه الشهر بياخد نسبة العرض بدل نسبة المستوى، لو أعلى منها.")}</li>
          <li>{tr("التجديد مش داخل في العرض: بيفضل بنسبة التجديد العادية (6%) لمدة الأهلية زي أي عميل.")}</li>
          <li>{tr("لو أكتر من نسبة تنفع (مثلًا صيدلية على Scale) بتتحسب الأعلى. ولو نسبة مستوى المندوب أعلى من العرض، بتفضل نسبته.")}</li>
          <li>{tr("البونص بيتضاف مرة واحدة كعمولة «بونص» مع دفعة العميل اللي بيكمّل العدد، وبيتصرف مع باقي المستحق.")}</li>
          <li>{tr("بعد آخر يوم العرض بيقفل لوحده. العمولات اللي اتحسبت بيه بتفضل زي ما هي، وتقدر تراجعها أو تلغيها من «العمولات».")}</li>
        </ul>
      </Card>
    </div>
  );
}
