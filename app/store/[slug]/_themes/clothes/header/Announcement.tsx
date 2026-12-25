import { Sparkle } from "lucide-react";

/** The merchant's announcement as a black marquee over the header: every
 *  message ("|" or new lines separate them) runs by in a loop, a small star
 *  between them. The loop is two copies of the list moving half its width,
 *  so it never jumps; it stops on hover and stands still (the first message,
 *  centered) for reduced motion or the Studio's "no motion" (CSS). Only the
 *  first copy is read out. */
export default function Announcement({ text }: { text: string | null }) {
  const messages = (text ?? "")
    .split(/\s*[|\n]\s*/)
    .map((m) => m.trim())
    .filter(Boolean);
  if (messages.length === 0) return null;
  // Enough items that one copy is wider than any screen.
  const reps = Math.max(1, Math.ceil(6 / messages.length));
  const row = Array.from({ length: reps }, () => messages).flat();
  const copy = (hidden: boolean) => (
    <ul className="cl-marquee-run" aria-hidden={hidden || undefined}>
      {row.map((m, i) => (
        <li key={i} aria-hidden={(!hidden && i >= messages.length) || undefined}>
          <span>{m}</span>
          <Sparkle aria-hidden className="cl-marquee-star" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="cl-announce cl-marquee" data-n={messages.length}>
      <div className="cl-marquee-track">
        {copy(false)}
        {copy(true)}
      </div>
      <p className="cl-marquee-still">{messages[0]}</p>
    </div>
  );
}
