import type { KeyboardEvent } from "react";

/**
 * Arrow keys for a `radiogroup` of buttons: moves to the next / previous
 * `role="radio"` and picks it, like native radios. Put it on the group's
 * `onKeyDown` and give the options `radioTabIndex`. A group nested inside an
 * option (a follow-up question) keeps its own arrows.
 */
export function radioKeys(e: KeyboardEvent<HTMLElement>) {
  const group = e.currentTarget;
  const from = (e.target as HTMLElement).closest<HTMLElement>('[role="radio"]');
  if (!from || from.closest('[role="radiogroup"]') !== group) return;
  const rtl = getComputedStyle(group).direction === "rtl";
  const step = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const radios = [...group.querySelectorAll<HTMLElement>('[role="radio"]')].filter((r) => r.closest('[role="radiogroup"]') === group);
  const next = radios[(radios.indexOf(from) + step + radios.length) % radios.length];
  next.focus();
  next.click();
}

/** One tab stop per group: the picked option, or the first while none is. */
export const radioTabIndex = (selected: boolean, anySelected: boolean, index: number) => (selected || (!anySelected && index === 0) ? 0 : -1);
