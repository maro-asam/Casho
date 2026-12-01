"use client";

import { useState } from "react";
import { SunMoon } from "lucide-react";

import { UpdateThemeLayoutAction } from "@/actions/settings/theme.actions";
import { cn } from "@/lib/utils";
import type { ColorMode, ThemeLayout } from "@/types/store-theme.types";
import { useBuilder } from "../BuilderContext";
import { ChoiceTiles, Group, SwitchRow } from "../studio-ui";
import { tr } from "@/lib/i18n/dashboard";

/** A tiny page in each appearance; "system" shows both halves. */
function ModePreview({ mode }: { mode: ColorMode }) {
  const pane = (dark: boolean) => (
    <div className={cn("flex h-full flex-1 flex-col justify-center gap-1 px-2", dark ? "bg-[#1c1c1e]" : "bg-white")}>
      <div className="h-1.5 w-6 rounded-[3px] bg-primary/70" />
      <div className={cn("h-1 w-full rounded-full", dark ? "bg-white/25" : "bg-black/15")} />
      <div className={cn("h-1 w-2/3 rounded-full", dark ? "bg-white/25" : "bg-black/15")} />
    </div>
  );
  return (
    <div className="flex h-12 overflow-hidden rounded-[9px] ring-1 ring-foreground/10">
      {mode !== "dark" && pane(false)}
      {mode !== "light" && pane(true)}
    </div>
  );
}

/**
 * The store's main appearance and the shopper's light / dark switch. Lives at
 * the top of the Colors panel: the colors below are the main appearance's.
 */
export function AppearanceGroup() {
  const { storeId, theme, save } = useBuilder();
  const [mode, setMode] = useState<ColorMode>(theme.layout.colorMode ?? theme.colorScheme);
  const [toggle, setToggle] = useState(theme.layout.modeToggle === true);
  if (!theme.bothModes) return null;

  function persist(overrides: Partial<ThemeLayout>, undo: () => void) {
    void save(() => UpdateThemeLayoutAction({ storeId, overrides, target: "draft" }), { onError: undo });
  }

  function pickMode(next: ColorMode) {
    const previous = mode;
    setMode(next);
    persist({ colorMode: next }, () => setMode(previous));
  }

  function pickToggle(next: boolean) {
    setToggle(next);
    persist({ modeToggle: next }, () => setToggle(!next));
  }

  const colorsFor = theme.colorScheme === "dark" ? tr("الغامق") : tr("الفاتح");

  return (
    <>
      <Group title={tr("الوضع الأساسي")} plain>
        <ChoiceTiles
          label={tr("الوضع الأساسي")}
          columns={3}
          value={mode}
          onChange={pickMode}
          options={[
            { value: "light", label: tr("فاتح"), preview: <ModePreview mode="light" /> },
            { value: "dark", label: tr("غامق"), preview: <ModePreview mode="dark" /> },
            { value: "system", label: tr("تلقائي"), description: tr("حسب الجهاز"), preview: <ModePreview mode="system" /> },
          ]}
        />
      </Group>

      <Group
        footer={
          mode === "system"
            ? tr("المتجر بيفتح فاتح أو غامق زي موبايل العميل. ألوان الخلفية والكلام اللي تحت للوضع {0}، والوضع التاني بياخد ألوان البراند بس.", colorsFor)
            : tr("ألوان الخلفية والكلام اللي تحت للوضع {0}، والوضع التاني بياخد ألوان البراند بس.", colorsFor)
        }
      >
        <SwitchRow
          icon={SunMoon}
          tint="bg-(--sys-indigo)"
          label={tr("زرار فاتح / غامق للعميل")}
          description={
            toggle
              ? tr("العميل يقدر يبدّل بنفسه، واختياره بيتحفظ على جهازه.")
              : tr("مقفول: المتجر دايمًا بالوضع الأساسي.")
          }
          checked={toggle}
          onCheckedChange={pickToggle}
        />
      </Group>
    </>
  );
}
