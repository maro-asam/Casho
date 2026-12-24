"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpLeft, Lightbulb } from "lucide-react";
import { UpdateThemeLayoutAction } from "@/actions/settings/theme.actions";
import { STORE_THEMES, type StoreThemeId } from "@/constants/store-themes";
import type { ThemeLayout } from "@/types/store-theme.types";
import { useBuilder } from "../BuilderContext";
import { SECTION_META, SectionThumb } from "../section-meta";
import { Group, PanelBody, SwitchRow } from "../studio-ui";
import { Switch } from "@/components/ui/switch";
import { THEME_PREVIEWS } from "../theme-previews";
import { switchValue, themeSections, themeSwitches, themeTips } from "../theme-features";
import { useSections } from "./SectionsPanel";
import { tr } from "@/lib/i18n/dashboard";

/**
 * «مميزات الثيم»: everything the current theme has that others don't — its
 * own switches, its own home sections and how to feed them — on one screen.
 */
export default function FeaturesPanel() {
  const { storeId, theme, save, navigate } = useBuilder();
  const id = theme.presetId as StoreThemeId;
  const switches = themeSwitches(id);
  const sections = themeSections(id);
  const tips = themeTips(id);
  const Preview = THEME_PREVIEWS[id];
  const [layout, setLayout] = useState<ThemeLayout>(theme.layout);
  const { visible, setShown, add } = useSections();
  const [adding, setAdding] = useState<string | null>(null);

  function setSwitch<K extends keyof ThemeLayout>(key: K, value: ThemeLayout[K]) {
    const previous = layout[key];
    setLayout((l) => ({ ...l, [key]: value }));
    void save(() => UpdateThemeLayoutAction({ storeId, overrides: { [key]: value }, target: "draft" }), {
      onError: () => setLayout((l) => ({ ...l, [key]: previous })),
    });
  }

  async function toggleSection(key: (typeof sections)[number], on: boolean) {
    if (!on) return setShown(key, false);
    // Turning one on places it at the end of the page, like the library does.
    setAdding(key);
    await add(key);
    setAdding(null);
  }

  const empty = switches.length === 0 && sections.length === 0 && tips.length === 0;

  return (
    <PanelBody>
      <div className="overflow-hidden rounded-[18px] bg-card">
        <div className="pointer-events-none [&>div]:rounded-none [&>div]:border-0">{Preview && <Preview />}</div>
        <div className="px-4 py-3">
          <p className="text-[15px] leading-5 font-semibold">{STORE_THEMES[id]?.name ?? theme.presetName}</p>
          <p className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{STORE_THEMES[id]?.description}</p>
        </div>
      </div>

      {empty && (
        <p className="px-1 text-[13px] leading-[18px] text-muted-foreground">
          {tr("الثيم ده مفيهوش إضافات خاصة بيه: كل إعداداته في «شكل العرض» و«أقسام الرئيسية» زي باقي الثيمات.")}
        </p>
      )}

      {switches.map((sw) => (
        <Group key={sw.key} title={sw === switches[0] ? tr("اختيارات خاصة بالثيم") : undefined} footer={sw.footer}>
          <SwitchRow
            icon={sw.icon}
            tint={sw.tint}
            label={sw.label}
            description={sw.description}
            checked={switchValue(sw, layout)}
            onCheckedChange={(v) => setSwitch(sw.key, v)}
          />
        </Group>
      ))}

      {sections.length > 0 && (
        <Group title={tr("أقسام خاصة بالثيم")} footer={tr("بتظهر في الصفحة الرئيسية. رتّبها وعدّل كلامها من «أقسام الرئيسية».")} plain>
          <div className="space-y-2.5">
            {sections.map((key) => {
              const meta = SECTION_META[key];
              const on = Boolean(visible[key]);
              return (
                <div key={key} className="flex items-center gap-3 rounded-[14px] bg-card p-2">
                  <button type="button" onClick={() => navigate("sections", key)} className="apple-press w-24 shrink-0" aria-label={tr("عدّل {0}", meta.label)}>
                    <SectionThumb id={key} className="bg-(--fill-3)/60" />
                  </button>
                  <button type="button" onClick={() => navigate("sections", key)} className="min-w-0 flex-1 text-start">
                    <span className="block text-[14px] leading-5 font-medium">{meta.label}</span>
                    <span className="line-clamp-2 block text-[12px] leading-[16px] text-muted-foreground">{meta.description}</span>
                  </button>
                  <Switch
                    checked={on}
                    disabled={adding !== null}
                    onCheckedChange={(v) => void toggleSection(key, v)}
                    aria-label={tr("إظهار {0}", meta.label)}
                    className="shrink-0"
                  />
                </div>
              );
            })}
          </div>
        </Group>
      )}

      {tips.length > 0 && (
        <Group title={tr("عشان تستفيد منه")} plain>
          <div className="space-y-2.5">
            {tips.map((tip) => (
              <div key={tip.title} className="flex gap-3 rounded-[14px] bg-card p-3">
                <span className="grid size-[30px] shrink-0 place-items-center rounded-[8px] bg-(--sys-yellow) text-white">
                  <Lightbulb className="size-[18px]" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] leading-5 font-medium">{tip.title}</p>
                  <p className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{tip.body}</p>
                  {tip.href && (
                    <Link href={tip.href} className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">
                      {tip.hrefLabel}
                      <ArrowUpLeft className="size-3.5 ltr:-scale-x-100" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Group>
      )}
    </PanelBody>
  );
}
