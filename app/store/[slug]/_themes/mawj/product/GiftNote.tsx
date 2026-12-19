"use client";

import { useId } from "react";
import { Gift } from "lucide-react";

import { GIFT_FROM_KEY, GIFT_MESSAGE_KEY, GIFT_TO_KEY, MAX_GIFT_MESSAGE } from "@/lib/orders/account-fields";
import { Shell, Wave, num } from "../ui";
import { st } from "@/lib/i18n/storefront";

export type GiftNoteValue = { on: boolean; to: string; message: string; from: string };

export const EMPTY_NOTE: GiftNoteValue = { on: false, to: "", message: "", from: "" };

/** The card as cart-line features: nothing when it's off or left empty. */
export function giftNoteFeatures(v: GiftNoteValue): Record<string, string> {
  if (!v.on) return {};
  const out: Record<string, string> = {};
  if (v.to.trim()) out[GIFT_TO_KEY] = v.to.trim();
  if (v.message.trim()) out[GIFT_MESSAGE_KEY] = v.message.trim();
  if (v.from.trim()) out[GIFT_FROM_KEY] = v.from.trim();
  return out;
}

/** Mawj's gift card — the store's pieces are often gifts: a switch that opens
 *  a small editor (who it's to, the message, who it's from — all optional)
 *  beside a live postcard with a shell stamp. It rides with the piece to the
 *  order (lib/orders/account-fields), so the store writes it on the card. It is
 *  opt-in: it shows only once the Studio turns `layout.giftNote` on. */
export default function GiftNote({ value, onChange }: { value: GiftNoteValue; onChange: (v: GiftNoteValue) => void }) {
  const id = useId();
  const set = (patch: Partial<GiftNoteValue>) => onChange({ ...value, ...patch });
  const left = MAX_GIFT_MESSAGE - value.message.length;

  return (
    <div className="mw-note-box" data-on={value.on || undefined}>
      <label className="mw-note-switch">
        <span className="mw-note-switch-icon" aria-hidden>
          <Gift />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.9375rem] font-semibold text-(--mw-ink)">{st("هدية؟ ضيف كارت برسالتك")}</span>
          <span className="block text-xs text-(--mw-ink-2)">{st("بنكتب رسالتك على كارت ويتبعت مع الطلب.")}</span>
        </span>
        <input type="checkbox" role="switch" checked={value.on} onChange={(e) => set({ on: e.target.checked })} className="mw-switch" />
      </label>

      {value.on && (
        <div className="mw-note-editor">
          <div className="mw-note-fields">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`${id}-to`} className="mw-note-label">
                  {st("إلى")}
                </label>
                <input id={`${id}-to`} value={value.to} maxLength={80} onChange={(e) => set({ to: e.target.value })} placeholder={st("مثال: صاحبتي")} className="mw-field" autoComplete="off" />
              </div>
              <div>
                <label htmlFor={`${id}-from`} className="mw-note-label">
                  {st("من")}
                </label>
                <input id={`${id}-from`} value={value.from} maxLength={80} onChange={(e) => set({ from: e.target.value })} placeholder={st("اسمك")} className="mw-field" autoComplete="off" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={`${id}-msg`} className="mw-note-label">
                  {st("الرسالة")}
                </label>
                <span id={`${id}-left`} className="mw-num text-xs text-(--mw-ink-3)">
                  {num(left)}
                </span>
              </div>
              <textarea
                id={`${id}-msg`}
                value={value.message}
                maxLength={MAX_GIFT_MESSAGE}
                rows={3}
                onChange={(e) => set({ message: e.target.value })}
                placeholder={st("كل سنة وانتي طيبة 🤍")}
                aria-describedby={`${id}-left`}
                className="mw-field mw-textarea"
              />
            </div>
          </div>

          <figure className="mw-postcard" aria-label={st("شكل الكارت")}>
            <span className="mw-postcard-stamp" aria-hidden>
              <Shell />
            </span>
            <p className="mw-postcard-to">{value.to.trim() ? st("إلى {0}", value.to.trim()) : st("إلى …")}</p>
            <p className="mw-postcard-msg">{value.message.trim() || st("رسالتك هتظهر هنا")}</p>
            <Wave className="mw-postcard-wave" />
            <p className="mw-postcard-from">{value.from.trim() ? st("من {0}", value.from.trim()) : st("من …")}</p>
          </figure>
        </div>
      )}
    </div>
  );
}
