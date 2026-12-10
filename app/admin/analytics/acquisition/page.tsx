import { Segmented } from "@/components/saas-page";
import { CHANNEL_DESCRIPTIONS, CHANNEL_LABELS, CHANNELS } from "@/lib/analytics/channel";
import { readAnalyticsFilter } from "@/lib/analytics/access";
import { filterParams, isStorefrontView } from "@/lib/analytics/filters";
import { ratio } from "@/lib/analytics/metrics";
import { getAcquisition, getBreakdown, type AttributionModel, type Dimension, type TouchDimension } from "@/lib/analytics/queries/breakdowns";
import { BarList } from "../_components/bar-list";
import { Toolbar } from "../_components/toolbar";
import { DataTable, Note, Section } from "../_components/ui";
import { channelLabel, deviceLabel, fmtMoney, fmtNum, fmtPct, pathLabel } from "../_lib/format";
import { tr } from "@/lib/i18n/dashboard";

export const dynamic = "force-dynamic";

const DIMS: { value: Dimension & TouchDimension; label: string }[] = [
  { value: "channel", get label() { return tr("نوع المصدر"); } },
  { value: "source", get label() { return tr("المصدر"); } },
  { value: "medium", label: "utm_medium" },
  { value: "campaign", label: "utm_campaign" },
  { value: "content", label: "utm_content" },
  { value: "term", label: "utm_term" },
  { value: "referrer", get label() { return tr("المواقع المحيلة"); } },
  { value: "landing", get label() { return tr("صفحات الهبوط"); } },
];

export default async function AcquisitionPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const { f } = await readAnalyticsFilter(sp);
  const storefront = isStorefrontView(f);
  const dim = (DIMS.find((d) => d.value === sp.dim)?.value ?? "channel") as Dimension & TouchDimension;
  const model: AttributionModel = sp.model === "last" ? "last" : "first";
  const [{ traffic, conversions }, channels] = await Promise.all([getAcquisition(f, dim, model), getBreakdown(f, "channel", 10)]);

  const convByKey = new Map(conversions.map((c) => [c.key ?? "", c]));
  const keys = [...new Set([...traffic.map((t) => t.key ?? ""), ...conversions.map((c) => c.key ?? "")])];
  const rows = keys
    .map((key) => {
      const t = traffic.find((x) => (x.key ?? "") === key);
      const c = convByKey.get(key) as Record<string, number> | undefined;
      return { key, t, c };
    })
    .sort((a, b) => (b.t?.sessions ?? 0) - (a.t?.sessions ?? 0) || (b.c?.signups ?? b.c?.orders ?? 0) - (a.c?.signups ?? a.c?.orders ?? 0));

  const label = (key: string) => {
    if (!key) return <span className="text-muted-foreground">{dim === "landing" || dim === "channel" ? "—" : tr("(من غير قيمة)")}</span>;
    if (dim === "channel") return channelLabel(key);
    if (dim === "landing") return <span dir="auto">{pathLabel(key)}</span>;
    if (dim === "source" && key === "(direct)") return tr("(مباشر)");
    return <span dir="auto">{key}</span>;
  };

  const head = storefront
    ? ["", tr("زيارات"), tr("زوار"), tr("تفاعل"), tr("تحويل"), tr("طلبات"), tr("قيمة الطلبات")]
    : ["", tr("زيارات"), tr("زوار"), tr("تفاعل"), tr("تحويل"), tr("تسجيلات"), tr("دفعوا"), tr("الإيراد")];

  return (
    <div className="space-y-6">
      <Toolbar filter={f} report={`acquisition:${dim}:${model}`} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Section
          title={tr("أنواع المصادر")}
          subtitle={tr("الزيارات ونسبة التحويل لكل نوع")}
          flush
          info={
            <>
              {CHANNELS.map((c) => (
                <p key={c}>
                  <b className="text-foreground">{CHANNEL_LABELS[c]}:</b> {CHANNEL_DESCRIPTIONS[c]}
                </p>
              ))}
            </>
          }
        >
          <BarList
            valueLabel={tr("زيارات")}
            items={channels.map((r) => ({
              key: r.key ?? "none",
              label: channelLabel(r.key),
              value: r.sessions,
              extra: tr("{0} تحويل", fmtPct(ratio(r.converted, r.sessions))),
              href: `/admin/analytics/acquisition${filterParams(f, { dim: "source" })}`,
            }))}
          />
        </Section>
        <Section
          title={tr("إزاي بنحسب التحويلات")}
          info={<p>{tr("حملات Meta: حط في رابط الإعلان utm_source={{site_source_name}}&utm_medium=paid&utm_campaign={{campaign.name}}&utm_content={{ad.name}} — fb/ig بيتجمعوا تلقائيًا كـ facebook/instagram.")}</p>}
        >
          <div className="space-y-2 text-[14px] leading-[21px] text-muted-foreground">
            {storefront ? (
              <p>{tr("الطلبات والقيمة من جدول الطلبات نفسه، مربوطة بالزيارة اللي اتعمل فيها الطلب (آخر زيارة). الطلبات الملغية مش محسوبة.")}</p>
            ) : (
              <>
                <p>
                  {tr("التسجيلات = حسابات اتعملت في الفترة، كل حساب بيتنسب لـ")}
                  <b className="text-foreground"> {model === "first" ? tr("أول زيارة") : tr("آخر زيارة من مصدر معروف")}</b> {tr("للمتصفح قبل التسجيل.")}
                </p>
                <p>{tr("«دفعوا» و«الإيراد» = متاجر الحسابات دي اللي اتخصم منها اشتراك فعلًا (لحد النهارده)، وصافي الاشتراكات منهم.")}</p>
                <p>{tr("الحسابات اللي اتعملت من متصفح مش متتبع (رفض القياس مثلًا) مش بتظهر هنا، فمجموع الجدول ممكن يبقى أقل من إجمالي التسجيلات.")}</p>
              </>
            )}
            {!storefront && (
              <Segmented
                label={tr("طريقة النسب")}
                param="model"
                basePath="/admin/analytics/acquisition"
                searchParams={sp}
                segments={[
                  { label: tr("أول زيارة"), value: undefined },
                  { label: tr("آخر زيارة"), value: "last" },
                ]}
              />
            )}
          </div>
        </Section>
      </div>

      <Section title={tr("التفاصيل")} subtitle={tr("اختار البُعد")} flush actions={null}>
        <div className="px-5 pb-3">
          <Segmented label={tr("البُعد")} param="dim" basePath="/admin/analytics/acquisition" searchParams={sp} segments={DIMS.map((d) => ({ label: d.label, value: d.value === "channel" ? undefined : d.value }))} />
        </div>
        {rows.length ? (
          <DataTable head={head} minWidth={760}>
            {rows.slice(0, 100).map(({ key, t, c }) => (
              <tr key={key || "none"}>
                <td className="max-w-72 truncate font-medium">{label(key)}</td>
                <td>{fmtNum(t?.sessions ?? 0)}</td>
                <td>{fmtNum(t?.visitors ?? 0)}</td>
                <td>{fmtPct(t ? ratio(t.engaged, t.sessions) : null)}</td>
                <td>{fmtPct(t ? ratio(t.converted, t.sessions) : null)}</td>
                {storefront ? (
                  <>
                    <td>{fmtNum(c?.orders ?? 0)}</td>
                    <td>{fmtMoney(c?.revenue ?? 0)}</td>
                  </>
                ) : (
                  <>
                    <td>{fmtNum(c?.signups ?? 0)}</td>
                    <td>{fmtNum(c?.paid ?? 0)}</td>
                    <td>{fmtMoney(c?.revenue ?? 0)}</td>
                  </>
                )}
              </tr>
            ))}
          </DataTable>
        ) : (
          <p className="px-5 pb-6 text-[14px] text-muted-foreground">{tr("مفيش زيارات بالبُعد ده في الفترة.")}</p>
        )}
      </Section>

      <Note className="px-1">
        {dim === "referrer" && tr("المواقع المحيلة = الدومين اللي الزائر جه منه (من غير الصفحة). ")}
        {tr("«تحويل» = نسبة الزيارات من المصدر ده اللي")} {storefront ? tr("اتعمل فيها طلب") : tr("اتعمل فيها حساب")} {tr("في نفس الزيارة.")}{f.device !== "all" && tr(" ({0} بس)", deviceLabel(f.device))}
      </Note>
    </div>
  );
}
