"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { appleButton } from "@/components/saas-page";
import { DeleteAccountAnalyticsAction, DeleteVisitorDataAction, SaveAnalyticsSettingsAction, type AnalyticsSettingsInput } from "@/actions/admin/analytics.actions";
import type { AnalyticsSettingsValue } from "@/lib/analytics/settings";
import { lazyIntl, tr, trv } from "@/lib/i18n/dashboard";

type Values = Omit<AnalyticsSettingsValue, "updatedAt" | "updatedById">;

const nf = lazyIntl.number();
const field = "apple-field h-11 w-full px-3 text-[15px] text-foreground disabled:opacity-60";

function Group({ title, footer, children }: { title: string; footer?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="px-5 text-[13px] font-semibold text-muted-foreground">{title}</h2>
      <div className="apple-card apple-rows overflow-hidden [--row-inset:20px]">{children}</div>
      {footer && <p className="px-5 text-[12px] leading-[17px] text-muted-foreground">{footer}</p>}
    </section>
  );
}

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-4 px-5 py-2.5">
      <span className="min-w-0">
        <span className="block text-[15px]">{label}</span>
        {hint && <span className="block text-[12px] leading-[17px] text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} className="apple-switch" aria-label={label} />
    </label>
  );
}

function NumberRow({ label, hint, value, onChange, min, max, suffix, disabled }: { label: string; hint?: string; value: number; onChange: (v: number) => void; min: number; max: number; suffix: string; disabled?: boolean }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-4 px-5 py-2.5">
      <span className="min-w-0">
        <span className="block text-[15px]">{label}</span>
        {hint && <span className="block text-[12px] leading-[17px] text-muted-foreground">{hint}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-2 text-[13px] text-muted-foreground">
        <input type="number" min={min} max={max} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className="apple-field h-9 w-20 px-2 text-center text-[15px] text-foreground" />
        {suffix}
      </span>
    </label>
  );
}

function ListRow({ label, hint, value, onChange, placeholder, disabled }: { label: string; hint: string; value: string[]; onChange: (v: string[]) => void; placeholder: string; disabled?: boolean }) {
  return (
    <label className="block space-y-1.5 px-5 py-3">
      <span className="block text-[15px]">{label}</span>
      <span className="block text-[12px] leading-[17px] text-muted-foreground">{hint}</span>
      <textarea
        dir="ltr"
        rows={3}
        disabled={disabled}
        value={value.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
        placeholder={placeholder}
        className="apple-field w-full px-3 py-2 font-mono text-[13px] text-foreground"
      />
    </label>
  );
}

export function SettingsForm({ initial, readOnly, rows }: { initial: Values; readOnly: boolean; rows: { sessions: number; pageviews: number; events: number } | null }) {
  const router = useRouter();
  const [v, setV] = useState<Values>(initial);
  const [pending, start] = useTransition();
  const set = <K extends keyof Values>(key: K) => (value: Values[K]) => setV((prev) => ({ ...prev, [key]: value }));
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);

  const save = () =>
    start(async () => {
      const input: AnalyticsSettingsInput = {
        ...v,
        excludedPaths: v.excludedPaths.map((s) => s.trim()).filter(Boolean),
        excludedQueryParams: v.excludedQueryParams.map((s) => s.trim()).filter(Boolean),
        internalIps: v.internalIps.map((s) => s.trim()).filter(Boolean),
      };
      const res = await SaveAnalyticsSettingsAction(input);
      if (!res.ok) return void toast.error(trv(res.error));
      toast.success(trv(res.message ?? tr("اتحفظت")));
      router.refresh();
    });

  const off = readOnly || pending;

  return (
    <div className="apple-form space-y-8">
      <Group title={tr("التتبع")} footer={tr("لما التتبع يقف، عداد زيارات المتاجر للتجار بيفضل شغال (عدد بس، من غير أي بيانات عن الزائر).")}>
        <Toggle label={tr("تشغيل التحليلات")} hint={tr("قفلها بيوقف جمع أي بيانات جديدة فورًا (خلال دقايق).")} checked={v.enabled} onChange={set("enabled")} disabled={off} />
        <Toggle label={tr("موقع كاشو")} hint={tr("casho.store وصفحات التسجيل والدخول")} checked={v.trackMarketing} onChange={set("trackMarketing")} disabled={off || !v.enabled} />
        <Toggle label={tr("لوحة التاجر")} hint={tr("الصفحات اللي التجار بيفتحوها في الداشبورد")} checked={v.trackApp} onChange={set("trackApp")} disabled={off || !v.enabled} />
        <Toggle label={tr("متاجر التجار")} hint={tr("زوار كل المتاجر (كل متجر لوحده)")} checked={v.trackStorefronts} onChange={set("trackStorefronts")} disabled={off || !v.enabled} />
      </Group>

      <Group
        title={tr("الموافقة والخصوصية")}
        footer={tr("«حسب البلد» بيسأل زوار الاتحاد الأوروبي وبريطانيا وسويسرا بس (GDPR) ويقيس الباقي من غير سؤال، لأن البيانات مجهولة (رقم عشوائي، من غير IP). «اسأل الكل» مناسب لو عايز أعلى درجة حذر — بس هيقلل الأرقام.")}
      >
        <label className="flex min-h-12 items-center justify-between gap-4 px-5 py-2.5">
          <span className="text-[15px]">{tr("طلب الموافقة")}</span>
          <select value={v.consentMode} disabled={off} onChange={(e) => set("consentMode")(e.target.value as Values["consentMode"])} className="apple-field h-10 w-48 px-3 text-[15px]">
            <option value="REGION">{tr("حسب البلد (GDPR)")}</option>
            <option value="BANNER">{tr("اسأل كل الزوار")}</option>
            <option value="NONE">{tr("من غير سؤال")}</option>
          </select>
        </label>
        <Toggle label={tr("احترام Do Not Track")} hint={tr("المتصفحات اللي باعتة DNT أو Global Privacy Control مش بتتقاس خالص.")} checked={v.respectDnt} onChange={set("respectDnt")} disabled={off} />
        <Toggle label={tr("استبعاد الفريق")} hint={tr("الأدمن والمبيعات (أي متصفح فتح /admin أو /sales) مش بيتحسبوا. أصحاب المتاجر على متاجرهم مش بيتحسبوا دايمًا.")} checked={v.excludeTeam} onChange={set("excludeTeam")} disabled={off} />
        <ListRow label={tr("IPs داخلية")} hint={tr("سطر لكل IP أو نطاق IPv4 (مثال 41.33.0.0/16). الزيارات منها بتتشال قبل ما تتسجل، والـ IP نفسه عمره ما بيتخزن.")} value={v.internalIps} onChange={set("internalIps")} placeholder="41.33.10.5" disabled={off} />
      </Group>

      <Group title={tr("الجلسات والاحتفاظ بالبيانات")} footer={tr("البيانات القديمة بتتمسح تلقائيًا كل ساعة (مع cron التجديد). قصّر المدة = بيانات أقل محفوظة ومساحة أقل في قاعدة البيانات.")}>
        <NumberRow label={tr("مهلة انتهاء الزيارة")} hint={tr("من غير نشاط المدة دي = زيارة جديدة")} value={v.sessionTimeoutMin} onChange={set("sessionTimeoutMin")} min={5} max={240} suffix={tr("دقيقة")} disabled={off} />
        <NumberRow label={tr("«نشط دلوقتي» يعني")} hint={tr("آخر نشاط خلال")} value={v.realtimeWindowMin} onChange={set("realtimeWindowMin")} min={1} max={30} suffix={tr("دقيقة")} disabled={off} />
        <NumberRow label={tr("الصفحات والأحداث والنقرات")} hint={tr("التفاصيل الخام (heatmaps، الرحلات، الأحداث)")} value={v.rawRetentionDays} onChange={set("rawRetentionDays")} min={7} max={730} suffix={tr("يوم")} disabled={off} />
        <NumberRow label={tr("ملخص الزيارات وربط الحسابات")} hint={tr("الأرقام العامة والمصادر والنسب للحسابات")} value={v.sessionRetentionDays} onChange={set("sessionRetentionDays")} min={30} max={1095} suffix={tr("يوم")} disabled={off} />
      </Group>

      <Group title={tr("الصفحات والروابط")} footer={tr("أسماء الباراميترات الحساسة (token, email, phone, code, password…) ومعرّفات الإعلانات (fbclid, gclid) بتتشال دايمًا. UTM بتتقرا للمصدر ومش بتتخزن مع الصفحة.")}>
        <ListRow label={tr("صفحات مستبعدة")} hint={tr("سطر لكل بادئة مسار. أي صفحة تبدأ بيها مش بتتسجل خالص (لا مشاهدة ولا نقرات).")} value={v.excludedPaths} onChange={set("excludedPaths")} placeholder="/checkout/success" disabled={off} />
        <ListRow label={tr("باراميترات مستبعدة")} hint={tr("سطر لكل اسم — بتتشال من أي رابط بيتسجل.")} value={v.excludedQueryParams} onChange={set("excludedQueryParams")} placeholder="ref_id" disabled={off} />
      </Group>

      <Group title={tr("الـ Heatmaps")} footer={tr("بنسجل مكان النقرة والعنصر بس — من غير تسجيل شاشة ولا قيم حقول. صفحات لوحة التاجر خاصة، فمقفولة افتراضيًا.")}>
        <Toggle label={tr("جمع أماكن النقرات")} checked={v.heatmapsEnabled} onChange={set("heatmapsEnabled")} disabled={off || !v.trackClicks} />
        <NumberRow label={tr("نسبة الزيارات")} hint={tr("لو الزيارات كتير، قلّلها توفر في قاعدة البيانات")} value={v.heatmapSampleRate} onChange={set("heatmapSampleRate")} min={1} max={100} suffix={tr("٪")} disabled={off || !v.heatmapsEnabled} />
        <Toggle label={tr("صفحات لوحة التاجر كمان")} hint={tr("النقرات جوه الداشبورد (من غير أي نصوص — بس مكان النقرة والعنصر).")} checked={v.heatmapPrivatePages} onChange={set("heatmapPrivatePages")} disabled={off || !v.heatmapsEnabled} />
      </Group>

      <Group title={tr("الأحداث اللي بتتسجل")}>
        <Toggle label={tr("النقرات")} hint={tr("الضغطات على العناصر (للـ heatmaps والعناصر الأكتر ضغطًا). ضغطات أزرار CTA بتتسجل دايمًا.")} checked={v.trackClicks} onChange={set("trackClicks")} disabled={off} />
        <Toggle label={tr("عمق السكرول")} checked={v.trackScroll} onChange={set("trackScroll")} disabled={off} />
        <Toggle label={tr("الفورمز")} hint={tr("بدأ يملأ / أرسل — من غير أي قيمة أو اسم حقل.")} checked={v.trackForms} onChange={set("trackForms")} disabled={off} />
        <Toggle label={tr("الأخطاء والطلبات الفاشلة")} checked={v.trackErrors} onChange={set("trackErrors")} disabled={off} />
        <Toggle label={tr("سرعة الصفحات (Web Vitals)")} checked={v.trackVitals} onChange={set("trackVitals")} disabled={off} />
        <Toggle label={tr("أحداث مخصصة")} hint={tr("اللي بتتبعت من الكود بـ trackEvent()")} checked={v.trackCustomEvents} onChange={set("trackCustomEvents")} disabled={off} />
      </Group>

      {rows && (
        <p className="px-5 text-[12px] text-muted-foreground tabular-nums">
          {tr("محفوظ دلوقتي: {0} زيارة · {1} مشاهدة صفحة · {2} حدث.", nf.format(rows.sessions), nf.format(rows.pageviews), nf.format(rows.events))}
        </p>
      )}

      {!readOnly && (
        <div className="sticky bottom-4 z-10 flex justify-end">
          <button type="button" onClick={save} disabled={pending || !dirty} className={`${appleButton.filled} shadow-lg`}>
            {pending ? tr("بنحفظ…") : tr("حفظ الإعدادات")}
          </button>
        </div>
      )}
    </div>
  );
}

/** Data-subject requests: delete one visitor's data, or everything linked to an account. */
export function DataTools() {
  const [visitor, setVisitor] = useState("");
  const [email, setEmail] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(trv(res.error ?? tr("حصل خطأ")));
      else toast.success(trv(res.message ?? tr("اتمسح")));
    });

  return (
    <section className="apple-form space-y-2">
      <h2 className="px-5 text-[13px] font-semibold text-muted-foreground">{tr("طلبات حذف البيانات")}</h2>
      <div className="apple-card apple-rows overflow-hidden [--row-inset:20px]">
        <div className="space-y-2 px-5 py-3">
          <p className="text-[15px]">{tr("حذف بيانات حساب")}</p>
          <p className="text-[12px] text-muted-foreground">{tr("كل الزيارات والأحداث المربوطة بحساب كاشو ده وبالمتصفحات اللي سجّل منها. مش بيأثر على الحساب نفسه.")}</p>
          <div className="flex gap-2">
            <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="merchant@example.com" className={field} aria-label={tr("إيميل الحساب")} />
            <button
              type="button"
              disabled={pending || !email}
              onClick={() => confirm(tr("تمسح كل بيانات التحليلات لـ {0}؟ مفيش رجوع.", email)) && run(() => DeleteAccountAnalyticsAction(email))}
              className={appleButton.destructive}
            >
              {tr("امسح")}
            </button>
          </div>
        </div>
        <div className="space-y-2 px-5 py-3">
          <p className="text-[15px]">{tr("حذف بيانات زائر")}</p>
          <p className="text-[12px] text-muted-foreground">{tr("برقم الزائر (أول جزء في cookie اسمها _ca، أو _cs_… في المتاجر).")}</p>
          <div className="flex gap-2">
            <input dir="ltr" value={visitor} onChange={(e) => setVisitor(e.target.value)} placeholder="Visitor id" className={field} aria-label={tr("رقم الزائر")} />
            <button
              type="button"
              disabled={pending || !visitor}
              onClick={() => confirm(tr("تمسح كل بيانات الزائر ده؟ مفيش رجوع.")) && run(() => DeleteVisitorDataAction(visitor))}
              className={appleButton.destructive}
            >
              {tr("امسح")}
            </button>
          </div>
        </div>
      </div>
      <p className="px-5 text-[12px] text-muted-foreground">{tr("كل حذف بيتسجل في سجل الأمان.")}</p>
    </section>
  );
}
