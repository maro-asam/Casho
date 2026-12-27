"use client";

import { useState } from "react";
import { Copy, Check, Gift, Users, Wallet, Link as LinkIcon, Share2, Trophy, TrendingUp, Calendar } from "lucide-react";
import { toast } from "sonner";
import { appleButton, Card, LargeTitle, Metric, Tag, Unavailable } from "@/components/saas-page";
import { Progress } from "@/components/ui/progress";
import { formatMoneyFromPiasters } from "@/lib/subscriptions";
import type { ReferralLevel } from "@/lib/referral";
import { cn } from "@/lib/utils";
import { intlLocale, tdir, tr } from "@/lib/i18n/dashboard";

type Referral = {
  id: string;
  createdAt: Date;
  amount: number;
};

type Props = {
  referralCode: string;
  referralLink: string;
  totalEarnedPiasters: number;
  successfulReferrals: number;
  referrals: Referral[];
  referralSuccessfulPayments: number;
  freeMonthsEarned: number;
  referralLevel: ReferralLevel;
  nextLevelThreshold: number | null;
  currentLevelThreshold: number;
  freeMonthProgress: number;
};

const LEVEL_CONFIG: Record<ReferralLevel, { label: string; icon: string }> = {
  BRONZE: { get label() { return tr("برونزي"); }, icon: "🥉" },
  SILVER: { get label() { return tr("فضي"); }, icon: "🥈" },
  GOLD: { get label() { return tr("ذهبي"); }, icon: "🥇" },
  DIAMOND: { get label() { return tr("ماسي"); }, icon: "💎" },
};

export function ReferralPageClient({
  referralCode,
  referralLink,
  totalEarnedPiasters,
  successfulReferrals,
  referrals,
  referralSuccessfulPayments,
  freeMonthsEarned,
  referralLevel,
  nextLevelThreshold,
  currentLevelThreshold,
  freeMonthProgress,
}: Props) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const level = LEVEL_CONFIG[referralLevel];

  async function copyLink() {
    await navigator.clipboard.writeText(referralLink);
    setCopiedLink(true);
    toast.success(tr("تم نسخ رابط الإحالة"));
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function copyCode() {
    await navigator.clipboard.writeText(referralCode);
    setCopiedCode(true);
    toast.success(tr("تم نسخ الكود"));
    setTimeout(() => setCopiedCode(false), 2000);
  }

  async function shareLink() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: tr("انضم إلى كاشو"),
          text: tr("أنشئ متجرك الإلكتروني الآن واحصل على تجربة مجانية! استخدم رابط الدعوة الخاص بي:"),
          url: referralLink,
        });
      } catch {
        await copyLink();
      }
    } else {
      await copyLink();
    }
  }

  // Level progress calculation
  const levelProgressPct =
    nextLevelThreshold !== null
      ? Math.round(
          ((referralSuccessfulPayments - currentLevelThreshold) /
            (nextLevelThreshold - currentLevelThreshold)) *
            100,
        )
      : 100;

  // Free month progress (0-3)
  const freeMonthPct = Math.round((freeMonthProgress / 3) * 100);
  const paymentsUntilFreeMonth = 3 - freeMonthProgress;

  return (
    <div className="space-y-6" dir={tdir()}>
      <LargeTitle title={tr("ادعُ واكسب")} subtitle={tr("ادعُ تجاراً جدداً واحصل على مكافآت تتصاعد كلما ارتقيت في المستويات")} />

      {/* ── Level Badge Card ─────────────────────────────────── */}
      <section className="apple-card p-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-6">
            {/* Big level badge */}
            <div
              className={"flex size-20 shrink-0 items-center justify-center rounded-full bg-muted text-4xl"}
            >
              {level.icon}
            </div>

            <div className="flex-1 text-center sm:text-start">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="text-xl font-bold text-foreground">
                  {tr("المستوى الحالي")}
                </span>
                <Tag tone="info">{level.label}</Tag>
              </div>

              {nextLevelThreshold !== null ? (
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[13px] text-muted-foreground">
                    <span>
                      {tr("{0} / {1} دفعة", referralSuccessfulPayments, nextLevelThreshold)}
                    </span>
                    <span>
                      {tr("{0} متبقية للمستوى التالي", nextLevelThreshold - referralSuccessfulPayments)}
                    </span>
                  </div>
                  <Progress value={levelProgressPct} className="h-2" />
                </div>
              ) : (
                <p className="mt-2 text-[15px] font-medium text-primary">
                  {tr("وصلت للمستوى الأعلى 💎 — أنت في قمة نظام الإحالة!")}
                </p>
              )}
            </div>
          </div>

          {/* Level ladder */}
          <div className="mt-5 grid grid-cols-4 gap-2">
            {(["BRONZE", "SILVER", "GOLD", "DIAMOND"] as ReferralLevel[]).map(
              (lvl) => {
                const cfg = LEVEL_CONFIG[lvl];
                const isActive = lvl === referralLevel;
                const isUnlocked =
                  ["BRONZE", "SILVER", "GOLD", "DIAMOND"].indexOf(lvl) <=
                  ["BRONZE", "SILVER", "GOLD", "DIAMOND"].indexOf(referralLevel);
                return (
                  <div
                    key={lvl}
                    className={`flex flex-col items-center gap-1 rounded-[14px] p-2.5 text-center transition-colors ${
                      isActive
                        ? "bg-primary/10"
                        : isUnlocked
                          ? "bg-muted/60"
                          : "opacity-40"
                    }`}
                  >
                    <span className="text-xl">{cfg.icon}</span>
                    <span className="text-[12px] font-semibold">{cfg.label}</span>
                    {isActive && (
                      <span className="text-[11px] font-bold text-primary">
                        {tr("أنت هنا")}
                      </span>
                    )}
                  </div>
                );
              },
            )}
          </div>
      </section>

      {/* ── Stats ────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Metric title={tr("إجمالي الأرباح")} value={formatMoneyFromPiasters(totalEarnedPiasters)} note={tr("رصيد مضاف لمتجرك")} icon={Wallet} />
        <Metric title={tr("الدفعات الناجحة")} value={referralSuccessfulPayments} note={tr("دفعات اشتراك مُحالة")} icon={TrendingUp} />
        <Metric title={tr("أشهر مجانية كُسبت")} value={freeMonthsEarned} note={tr("شهر مجاني بالاشتراك")} icon={Calendar} tone="success" />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {/* ── Referral code & link ─────────────────────────────── */}
        <Card title={tr("رابط الإحالة الخاص بك")} icon={LinkIcon}>
          <div className="space-y-4 px-5 pb-5">
            <CopyField label={tr("كود الإحالة")} value={referralCode} copied={copiedCode} onCopy={copyCode} strong />
            <CopyField label={tr("رابط التسجيل")} value={referralLink} copied={copiedLink} onCopy={copyLink} />
            <button type="button" className={cn(appleButton.filled, "w-full")} onClick={shareLink}>
              <Share2 className="size-4" />
              {tr("مشاركة رابط الإحالة")}
            </button>
          </div>
        </Card>

        <div className="space-y-4">
          {/* ── Free month progress ───────────────────────────── */}
          <Card title={tr("شهر مجاني كل 3 دفعات")} icon={Gift} action={<span className="text-[15px] font-semibold tabular-nums" dir="ltr">{freeMonthProgress} / 3</span>}>
            <div className="px-5 pb-5">
              <Progress value={freeMonthPct} className="h-2 [&>div]:bg-(--sys-green)" />
              <p className="mt-2 text-[13px] text-muted-foreground">
                {freeMonthProgress === 0
                  ? tr("ابدأ الإحالة وسيُضاف شهر مجاني كل 3 دفعات ناجحة")
                  : tr("{0} دفع{1} متبقية للشهر المجاني القادم", paymentsUntilFreeMonth, paymentsUntilFreeMonth === 1 ? tr("ة") : tr("ات"))}
              </p>
            </div>
          </Card>

          {/* ── How it works ───────────────────────────────────── */}
          <Card title={tr("ادعُ المزيد وارتقِ في المستويات — احصل على مكافآت أكبر!")}>
            <ol className="space-y-2.5 px-5 pb-5 text-[15px] leading-[21px] text-muted-foreground">
              {[
                [tr("١"), tr("شارك رابطك — يسجل التاجر ويبدأ تجربته")],
                [tr("٢"), tr("عند دفع الاشتراك — تحصل على 5 جنيه رصيد فوراً")],
                [tr("٣"), tr("كل 3 دفعات — شهر مجاني يُضاف لاشتراكك تلقائياً")],
                [tr("٤"), tr("كلما زادت إحالاتك ارتقيت من برونزي ← ماسي")],
              ].map(([n, text]) => (
                <li key={n} className="flex items-start gap-2.5">
                  <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-primary/10 text-[12px] font-semibold text-primary">{n}</span>
                  {text}
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      {/* ── Referral history ─────────────────────────────────── */}
      <Card title={tr("سجل الإحالات")} icon={Users}>
        {referrals.length === 0 ? (
          <Unavailable icon={Trophy} title={tr("لا توجد إحالات ناجحة بعد")} description={tr("شارك رابطك مع التجار وابدأ في كسب الرصيد والمستويات")} className="py-12" />
        ) : (
          <ul className="apple-rows pb-2 [--row-inset:20px]">
            {referrals.map((ref) => (
              <li key={ref.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p className="text-[15px]">{tr("تاجر جديد")}</p>
                  <p className="text-[13px] text-muted-foreground">
                    {new Date(ref.createdAt).toLocaleDateString(intlLocale(), { year: "numeric", month: "long", day: "numeric" })}
                  </p>
                </div>
                <span className="text-[15px] font-semibold tabular-nums text-(--sys-green)">+{formatMoneyFromPiasters(ref.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Note */}
      <p className="text-center text-[13px] text-muted-foreground">
        {tr("الرصيد يُضاف لمتجرك تلقائياً ويُستخدم فقط في تجديد الاشتراك · الأشهر المجانية تُضاف مباشرة لمدة اشتراكك")}
      </p>
    </div>
  );
}

function CopyField({ label, value, copied, onCopy, strong }: { label: string; value: string; copied: boolean; onCopy: () => void; strong?: boolean }) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] text-muted-foreground">{label}</p>
      <div className="flex items-center gap-2 rounded-[12px] bg-(--fill-3) ps-3.5 pe-1.5" dir="ltr">
        <span className={cn("min-w-0 flex-1 truncate py-3 text-[15px]", strong ? "font-mono font-semibold tracking-widest" : "text-muted-foreground")}>{value}</span>
        <button type="button" onClick={onCopy} className={cn(appleButton.plain, "mx-0 text-[13px]")}>
          {copied ? <Check className="size-4 text-(--sys-green)" /> : <Copy className="size-4" />}
          {tr("نسخ")}
        </button>
      </div>
    </div>
  );
}
