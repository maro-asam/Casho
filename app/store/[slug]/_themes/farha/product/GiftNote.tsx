"use client";

import { useId } from "react";
import { Gift } from "lucide-react";

import { GIFT_FROM_KEY, GIFT_MESSAGE_KEY, GIFT_TO_KEY, MAX_GIFT_MESSAGE } from "@/lib/orders/account-fields";
import { Bow, num } from "../ui";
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

/** Casho Farha's gift card: a switch that opens a small card editor — who
 *  it's to, the message and who it's from, every field optional — beside a
 *  live preview of the card in the hand face. It rides with the gift to the
 *  order (lib/orders/account-fields). The Studio's `layout.giftNote` turns it
 *  off. */
export default function GiftNote({ value, onChange }: { value: GiftNoteValue; onChange: (v: GiftNoteValue) => void }) {
  const id = useId();
  const set = (patch: Partial<GiftNoteValue>) => onChange({ ...value, ...patch });
  const left = MAX_GIFT_MESSAGE - value.message.length;

  return (
    <div className="fr-note-box" data-on={value.on || undefined}>
      <label className="fr-note-switch">
        <span className="fr-note-switch-icon" aria-hidden>
          <Gift />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.9375rem] font-semibold text-(--fr-ink)">{st("ضيف كارت إهداء برسالتك")}</span>
          <span className="block text-xs text-(--fr-ink-2)">{st("بنكتب رسالتك على كارت ويتبعت مع الهدية.")}</span>
        </span>
        <input type="checkbox" role="switch" checked={value.on} onChange={(e) => set({ on: e.target.checked })} className="fr-switch" />
      </label>

      {value.on && (
        <div className="fr-note-editor">
          <div className="fr-note-fields">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor={`${id}-to`} className="fr-note-label">
                  {st("إلى")}
                </label>
                <input id={`${id}-to`} value={value.to} maxLength={80} onChange={(e) => set({ to: e.target.value })} placeholder={st("مثال: ماما")} className="fr-field" autoComplete="off" />
              </div>
              <div>
                <label htmlFor={`${id}-from`} className="fr-note-label">
                  {st("من")}
                </label>
                <input id={`${id}-from`} value={value.from} maxLength={80} onChange={(e) => set({ from: e.target.value })} placeholder={st("اسمك")} className="fr-field" autoComplete="off" />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor={`${id}-msg`} className="fr-note-label">
                  {st("الرسالة")}
                </label>
                <span id={`${id}-left`} className="fr-num text-xs text-(--fr-ink-3)">
                  {num(left)}
                </span>
              </div>
              <textarea
                id={`${id}-msg`}
                value={value.message}
                maxLength={MAX_GIFT_MESSAGE}
                rows={3}
                onChange={(e) => set({ message: e.target.value })}
                placeholder={st("كل سنة وانتي طيبة، ربنا يخليكي لينا ❤️")}
                aria-describedby={`${id}-left`}
                className="fr-field fr-textarea"
              />
            </div>
          </div>

          <figure className="fr-giftcard" aria-label={st("شكل الكارت")}>
            <Bow className="fr-giftcard-bow" />
            <p className="fr-hand fr-giftcard-to">{value.to.trim() ? st("إلى {0}", value.to.trim()) : st("إلى …")}</p>
            <p className="fr-hand fr-giftcard-msg">{value.message.trim() || st("رسالتك هتظهر هنا")}</p>
            <p className="fr-hand fr-giftcard-from">{value.from.trim() ? st("من {0}", value.from.trim()) : st("من …")}</p>
          </figure>
        </div>
      )}
    </div>
  );
}
