"use client";

import { useState } from "react";
import { Check, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ApplyThemeStyleAction, ResetThemeColorsAction } from "@/actions/settings/theme.actions";
import { ARABIC_FONTS, type ArabicFontId } from "@/constants/arabic-fonts";
import { themeStyles, type StyleName } from "@/lib/studio/theme-styles";
import { cn } from "@/lib/utils";
import { tr } from "@/lib/i18n/dashboard";
import { useBuilder } from "../BuilderContext";

const NAMES: Record<StyleName, () => string> = {
  ocean: () => tr("محيط"),
  emerald: () => tr("زمرد"),
  plum: () => tr("برقوقي"),
  coral: () => tr("مرجان"),
  terracotta: () => tr("طين محروق"),
  olive: () => tr("زيتوني"),
  indigo: () => tr("نيلي"),
  rose: () => tr("ورد"),
  navy: () => tr("كحلي"),
  rust: () => tr("صدأ"),
  forest: () => tr("غابة"),
  sand: () => tr("رملي"),
  slate: () => tr("رصاصي"),
  wine: () => tr("نبيتي"),
  moss: () => tr("طحلبي"),
  blue: () => tr("أزرق"),
  orange: () => tr("برتقالي"),
  purple: () => tr("بنفسجي"),
  red: () => tr("أحمر"),
  royal: () => tr("ملكي"),
  crimson: () => tr("قرمزي"),
  black: () => tr("أسود"),
  green: () => tr("أخضر"),
  teal: () => tr("تركواز"),
  volt: () => tr("فسفوري"),
  gold: () => tr("دهبي"),
  cyan: () => tr("سماوي"),
  lime: () => tr("ليموني"),
  graphite: () => tr("جرافيت"),
  pink: () => tr("بينك"),
  noir: () => tr("نوار"),
  burgundy: () => tr("عنابي"),
  roseGold: () => tr("روز جولد"),
  mocha: () => tr("موكا"),
  cafe: () => tr("كافيه"),
  cherry: () => tr("كرز"),
  violet: () => tr("بنفسج"),
  camel: () => tr("جملي"),
  lavender: () => tr("لافندر"),
  maroon: () => tr("ماروني"),
  sunset: () => tr("غروب"),
  charcoal: () => tr("فحمي"),
};

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * «ستايلات جاهزة»: the theme's own original colors plus four styles made for
 * it — brand colors and a font — applied in one tap (one undo).
 */
export function StylePicker() {
  const { storeId, theme, appearance, save, undo } = useBuilder();
  const [busy, setBusy] = useState<string | null>(null);
  const styles = themeStyles(theme.presetId);
  if (!styles.length) return null;
  const english = appearance.storeLanguage === "en";
  const isOriginal = same(theme.tokens.primary, theme.presetTokens.primary);

  async function run(id: string, action: () => ReturnType<typeof ApplyThemeStyleAction>, label: string) {
    if (busy) return;
    setBusy(id);
    const ok = await save(action);
    setBusy(null);
    if (ok) toast.success(tr("اتطبق ستايل {0}", label), { action: { label: tr("تراجع"), onClick: () => void undo() } });
  }

  const tile =
    "apple-press relative flex w-[5.5rem] shrink-0 flex-col items-center gap-1.5 rounded-[14px] bg-card px-1.5 pt-2.5 pb-2 transition-shadow disabled:opacity-60";

  return (
    <section className="space-y-1.5">
      <h3 className="px-4 text-[13px] text-muted-foreground">{tr("ستايلات جاهزة")}</h3>
      <div className="-mx-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <div className="flex w-max gap-2">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => run("original", () => ResetThemeColorsAction({ storeId, target: "draft" }), tr("الأصلي"))}
            aria-pressed={isOriginal}
            className={cn(tile, isOriginal ? "ring-2 ring-primary" : "ring-1 ring-transparent hover:ring-foreground/10")}
          >
            <span className="grid size-9 place-items-center rounded-full bg-(--fill-3)">
              {busy === "original" ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
            </span>
            <span className="text-[12px] leading-4 font-medium">{tr("الأصلي")}</span>
            <span className="text-[10px] leading-3 text-muted-foreground">{tr("ألوان الثيم")}</span>
          </button>
          {styles.map((s) => {
            const active = !isOriginal && same(theme.tokens.primary, s.primary) && same(theme.tokens.accent, s.accent);
            const font = ARABIC_FONTS[s.font as ArabicFontId];
            const label = NAMES[s.name]();
            return (
              <button
                key={s.id}
                type="button"
                disabled={busy !== null}
                onClick={() => run(s.id, () => ApplyThemeStyleAction({ storeId, styleId: s.id, target: "draft" }), label)}
                aria-pressed={active}
                className={cn(tile, active ? "ring-2 ring-primary" : "ring-1 ring-transparent hover:ring-foreground/10")}
              >
                <span className="relative size-9">
                  <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)]" style={{ background: s.primary }} />
                  <span
                    className="absolute -end-1 -bottom-0.5 size-4 rounded-full ring-2 ring-card"
                    style={{ background: s.accent }}
                  />
                  {busy === s.id && <Loader2 className="absolute inset-0 m-auto size-4 animate-spin text-white" />}
                  {active && <Check className="absolute inset-0 m-auto size-4 text-white" strokeWidth={3} />}
                </span>
                <span className="text-[12px] leading-4 font-medium">{label}</span>
                <span className="w-full truncate text-center text-[10px] leading-3 text-muted-foreground">
                  {english || !font ? tr("ألوان بس") : font.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="px-4 text-[12px] leading-4 text-muted-foreground">
        {english ? tr("ألوان مختارة للثيم ده. خطك الإنجليزي بيفضل زي ما هو.") : tr("ألوان وخط مختارين للثيم ده. تقدر تعدّل أي حاجة بعدها.")}
      </p>
    </section>
  );
}
