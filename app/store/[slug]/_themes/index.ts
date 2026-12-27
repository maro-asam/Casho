// ─────────────────────────────────────────────────────────────────────────────
//  Storefront theme registry
//  Maps a theme preset id to the components that render the storefront.
//  To add a theme: build it under ./<name>/ implementing StorefrontTheme,
//  add its id to THEME_PRESET_IDS and register it here.
// ─────────────────────────────────────────────────────────────────────────────

import { isThemePresetId, type ThemePresetId } from "@/types/store-theme.types";
import { classicTheme } from "./classic";
import { duneTheme } from "./dune";
import { gymTheme } from "./gym";
import { madaTheme } from "./mada";
import { marketTheme } from "./market";
import { stageTheme } from "./stage";
import { maximizeTheme } from "./maximize";
import { medicalTheme } from "./medical";
import { celloTheme } from "./cello";
import { qiratTheme } from "./qirat";
import { arenaTheme } from "./arena";
import { bunnTheme } from "./bunn";
import { marsamTheme } from "./marsam";
import { hendamTheme } from "./hendam";
import { farhaTheme } from "./farha";
import { nesmaTheme } from "./nesma";
import { mawjTheme } from "./mawj";
import { beitTheme } from "./beit";
import { waraqTheme } from "./waraq";
import { clothesTheme } from "./clothes";
import { warshaTheme } from "./warsha";
import { riwaqTheme } from "./riwaq";
import type { StorefrontTheme } from "./types";

const THEMES: Record<ThemePresetId, StorefrontTheme> = {
  default: classicTheme,
  riwaq: riwaqTheme,
  mada: madaTheme,
  dune: duneTheme,
  maximize: maximizeTheme,
  cello: celloTheme,
  medical: medicalTheme,
  gym: gymTheme,
  market: marketTheme,
  stage: stageTheme,
  qirat: qiratTheme,
  arena: arenaTheme,
  bunn: bunnTheme,
  marsam: marsamTheme,
  hendam: hendamTheme,
  farha: farhaTheme,
  nesma: nesmaTheme,
  mawj: mawjTheme,
  beit: beitTheme,
  waraq: waraqTheme,
  clothes: clothesTheme,
  warsha: warshaTheme,
};

export function getStorefrontTheme(themeId?: string | null): StorefrontTheme {
  return THEMES[isThemePresetId(themeId) ? themeId : "default"];
}

export type { StorefrontTheme } from "./types";
