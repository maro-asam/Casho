"use client";

import { useEffect, useState } from "react";

import { motionOff } from "../../shared/motion";
import { Asterisk } from "lucide-react";

/** The merchant's announcement on the ink strip above the header, one
 *  message at a time ("|" or new lines separate them). */
export default function Announcement({ text }: { text: string | null }) {
  const messages = (text ?? "")
    .split(/\s*[|\n]\s*/)
    .map((m) => m.trim())
    .filter(Boolean);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (messages.length < 2 || motionOff()) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % messages.length), 5000);
    return () => clearInterval(t);
  }, [messages.length]);

  if (messages.length === 0) return null;
  return (
    <div className="ms-announce">
      <p className="ms-wrap flex items-center justify-center gap-2.5">
        <Asterisk aria-hidden className="ms-announce-mark" />
        <span key={index} className="ms-fade truncate">
          {messages[index % messages.length]}
        </span>
        {messages.length > 1 && (
          <button type="button" onClick={() => setIndex((i) => (i + 1) % messages.length)} className="ms-announce-dots" aria-label={`${index + 1} / ${messages.length}`}>
            {messages.map((m, i) => (
              <i key={m + i} data-on={i === index % messages.length || undefined} />
            ))}
          </button>
        )}
      </p>
    </div>
  );
}
