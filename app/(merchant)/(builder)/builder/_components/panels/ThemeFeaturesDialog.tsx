"use client";

import { Check, LayoutTemplate, Lightbulb, Loader2, Sparkles } from "lucide-react";
import { getThemePreset, STORE_THEMES, type StoreThemeId } from "@/constants/store-themes";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { appleButton } from "@/components/saas-page";
import { cn } from "@/lib/utils";
import { tdir, tr } from "@/lib/i18n/dashboard";
import { SECTION_META } from "../section-meta";
import { THEME_PREVIEWS } from "../theme-previews";
import { signatureLooks, themeSections, themeSwitches, themeTips } from "../theme-features";

/**
 * «شوف المميزات» in the theme picker: what a theme looks like and what it
 * has that the others don't, before the merchant tries it on the draft.
 */
export function ThemeFeaturesDialog({
  themeId,
  active,
  applying,
  onApply,
  onClose,
}: {
  themeId: StoreThemeId | null;
  active: boolean;
  applying: boolean;
  onApply: () => void;
  onClose: () => void;
}) {
  const open = themeId !== null;
  const t = themeId ? STORE_THEMES[themeId] : null;
  const Preview = themeId ? THEME_PREVIEWS[themeId] : null;
  const looks = themeId ? signatureLooks(themeId, getThemePreset(themeId).layout) : [];
  const switches = themeId ? themeSwitches(themeId) : [];
  const sections = themeId ? themeSections(themeId) : [];
  const tips = themeId ? themeTips(themeId) : [];

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent dir={tdir()} className="apple-ui max-h-[90dvh] gap-0 overflow-y-auto rounded-[22px] p-0 sm:max-w-lg">
        {t && (
          <>
            <div className="pointer-events-none [&>div]:rounded-none [&>div]:border-0">{Preview && <Preview />}</div>
            <div className="space-y-5 p-5">
              <div>
                <DialogTitle className="text-[22px] leading-7 font-bold">{t.name}</DialogTitle>
                <DialogDescription className="mt-1 text-[14px] leading-5 text-muted-foreground">{t.description}</DialogDescription>
              </div>

              {looks.length > 0 && (
                <Block icon={LayoutTemplate} title={tr("شكله")}>
                  <div className="flex flex-wrap gap-1.5">
                    {looks.map((l) => (
                      <span key={l} className="rounded-full bg-(--fill-3) px-2.5 py-1 text-[13px]">
                        {l}
                      </span>
                    ))}
                  </div>
                </Block>
              )}

              {(switches.length > 0 || sections.length > 0) && (
                <Block icon={Sparkles} title={tr("مش موجود في أي ثيم تاني")}>
                  <ul className="space-y-2.5">
                    {switches.map((sw) => (
                      <li key={sw.key} className="flex gap-2.5">
                        <span className={cn("grid size-7 shrink-0 place-items-center rounded-[7px] text-white", sw.tint)}>
                          <sw.icon className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[14px] leading-5 font-medium">{sw.label}</span>
                          <span className="block text-[13px] leading-[18px] text-muted-foreground">{sw.description}</span>
                        </span>
                      </li>
                    ))}
                    {sections.map((key) => {
                      const meta = SECTION_META[key];
                      return (
                        <li key={key} className="flex gap-2.5">
                          <span className={cn("grid size-7 shrink-0 place-items-center rounded-[7px] text-white", meta.tint)}>
                            <meta.icon className="size-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-[14px] leading-5 font-medium">{tr("قسم «{0}»", meta.label)}</span>
                            <span className="block text-[13px] leading-[18px] text-muted-foreground">{meta.description}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-2.5 text-[12px] leading-4 text-muted-foreground">{tr("كلها اختيارية: تشغّلها أو تقفلها من «مميزات الثيم» في الـ Studio.")}</p>
                </Block>
              )}

              {tips.length > 0 && (
                <Block icon={Lightbulb} title={tr("عشان تستفيد منه")}>
                  <ul className="space-y-1.5">
                    {tips.map((tip) => (
                      <li key={tip.title} className="text-[13px] leading-[18px]">
                        <span className="font-medium">{tip.title}: </span>
                        <span className="text-muted-foreground">{tip.body}</span>
                      </li>
                    ))}
                  </ul>
                </Block>
              )}
            </div>

            <div className="sticky bottom-0 flex items-center gap-2 border-t-[0.5px] border-border bg-background/90 p-4 backdrop-blur">
              {active ? (
                <span className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary/10 text-[15px] font-medium text-primary">
                  <Check className="size-4" strokeWidth={3} />
                  {tr("ده الثيم الحالي")}
                </span>
              ) : (
                <button type="button" onClick={onApply} disabled={applying} className={cn(appleButton.filled, "h-11 flex-1")}>
                  {applying && <Loader2 className="size-4 animate-spin" />}
                  {applying ? tr("بيتطبّق…") : tr("جرّبه على المسودة")}
                </button>
              )}
              <button type="button" onClick={onClose} className={cn(appleButton.tinted, "h-11")}>
                {tr("رجوع")}
              </button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Block({ icon: Icon, title, children }: { icon: typeof Sparkles; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground">
        <Icon className="size-4" />
        {title}
      </h3>
      {children}
    </section>
  );
}
