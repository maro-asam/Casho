"use client";

import type { LandingStat } from "@/lib/landing/stats";
import { useLandingCopy } from "./copy";
import Reveal from "./Reveal";

/**
 * Real numbers under the hero: live counts of real merchants (only those past
 * their threshold, lib/landing/stats.ts), then two facts that are always true.
 */
export default function LiveStats({ stats, themeCount }: { stats: LandingStat[]; themeCount: number }) {
  const c = useLandingCopy().stats;
  const items = [
    ...stats.map((s) => ({ key: s.key, value: `+${s.value.toLocaleString("en-US")}`, label: c[s.key] })),
    { key: "themes", value: String(themeCount), label: c.themes },
    { key: "minutes", value: "3", label: c.minutes },
  ];

  return (
    <section aria-label={c.label} className="al-section-surface ls">
      <ul className="al-container-wide ls-list">
        {items.map((item, i) => (
          <Reveal as="li" key={item.key} delay={i * 60} className="ls-item">
            <span className="ls-value tabular-nums">{item.value}</span>
            <span className="ls-label">{item.label}</span>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
