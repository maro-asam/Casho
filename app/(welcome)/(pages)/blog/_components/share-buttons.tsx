"use client";

import { useState } from "react";
import { Link2, Check, X, MessageCircle } from "lucide-react";

type ShareButtonsProps = {
  title: string;
  url: string;
};

export function ShareButtons({ title, url }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareOnTwitter = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
      "_blank",
    );
  };

  const shareOnWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`,
      "_blank",
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-[15px] text-(--al-muted)">شارك المقال:</span>

      <button
        onClick={shareOnWhatsApp}
        type="button"
        className="al-chip inline-flex items-center gap-2"
      >
        <MessageCircle className="size-4" />
        واتساب
      </button>

      <button
        onClick={shareOnTwitter}
        type="button"
        className="al-chip inline-flex items-center gap-2"
      >
        <X className="size-4" />X
      </button>

      <button
        onClick={copyLink}
        type="button"
        className="al-chip inline-flex items-center gap-2"
      >
        {copied ? (
          <Check className="size-4 text-(--sys-green)" />
        ) : (
          <Link2 className="size-4" />
        )}
        {copied ? "تم النسخ!" : "نسخ الرابط"}
      </button>
    </div>
  );
}
