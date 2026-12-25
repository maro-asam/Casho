"use client";

import { useId, useState, type ReactNode } from "react";

/** The product page's details as tabs (Description · Fabric & care ·
 *  Details · Shipping & exchange): one panel at a time under a row of
 *  underlined tabs that slides sideways on phones. Arrow keys move between
 *  tabs, as a tablist should. */
export default function InfoTabs({ tabs }: { tabs: { id: string; title: string; body: ReactNode }[] }) {
  const [on, setOn] = useState(0);
  const id = useId();
  if (tabs.length === 0) return null;
  const onKey = (e: React.KeyboardEvent) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const next = e.key === (rtl ? "ArrowLeft" : "ArrowRight") ? 1 : e.key === (rtl ? "ArrowRight" : "ArrowLeft") ? -1 : 0;
    if (!next) return;
    e.preventDefault();
    const i = (on + next + tabs.length) % tabs.length;
    setOn(i);
    document.getElementById(`${id}-t${i}`)?.focus();
  };
  return (
    <div className="cl-infotabs">
      <div role="tablist" className="cl-infotabs-list cl-rail" onKeyDown={onKey}>
        {tabs.map((t, i) => (
          <button key={t.id} type="button" role="tab" id={`${id}-t${i}`} aria-selected={i === on} aria-controls={`${id}-p${i}`} tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)} className="cl-infotab">
            {t.title}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`${id}-p${i}`} aria-labelledby={`${id}-t${i}`} hidden={i !== on} className="cl-infotabs-panel">
          {t.body}
        </div>
      ))}
    </div>
  );
}
