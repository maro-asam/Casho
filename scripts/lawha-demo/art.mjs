// Draws every image of the "lawha" showcase store in code (Playwright → PNG)
// and uploads them to Cloudinary, then writes images.json for seed.mjs.
// Portfolio pieces for fictional client brands (catalog.mjs BRANDS): logos,
// identity boards, posts, packaging, screens — no real logos or stock photos.
//
//   node scripts/lawha-demo/art.mjs              render + upload, write images.json
//   node scripts/lawha-demo/art.mjs --no-upload  render only (look at the PNGs in --out)
//   node scripts/lawha-demo/art.mjs --only logo-pro,identity   render a few
//   --out <dir>   where the PNGs go (default: $TMPDIR/lawha-art)

import "dotenv/config";
import os from "node:os";
import path from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { BANNERS, BRANDS } from "./catalog.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const OUT = opt("--out") ?? path.join(os.tmpdir(), "lawha-art");
const ONLY = opt("--only")?.split(",");
const UPLOAD = !argv.includes("--no-upload");

// ─── Shared page ─────────────────────────────────────────────────────────────

const FONTS = ["Readex+Pro:wght@300;400;500;600;700", "Alexandria:wght@400;600;800;900", "Lalezar", "Reem+Kufi:wght@500;700", "Amiri:wght@400;700", "Baloo+Bhaijaan+2:wght@600;800", "Marhey:wght@500;700", "JetBrains+Mono:wght@400;600", "Bricolage+Grotesque:opsz,wght@12..96,400;12..96,700;12..96,800"];
const HEAD = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?${FONTS.map((f) => `family=${f}`).join("&")}&display=block" rel="stylesheet">`;
const BASE = `*{box-sizing:border-box;margin:0;padding:0}html,body{width:100%;height:100%}
body{font-family:"Readex Pro",sans-serif;direction:rtl;overflow:hidden;-webkit-font-smoothing:antialiased}
.mono{font-family:"JetBrains Mono",monospace;direction:ltr}
.abs{position:absolute}.c{display:grid;place-items:center}
.sh{box-shadow:0 40px 80px -30px rgba(0,0,0,.35),0 8px 20px -10px rgba(0,0,0,.15)}
.dots{background-image:radial-gradient(circle at 1px 1px,rgba(0,0,0,.12) 1.2px,transparent 1.6px);background-size:28px 28px}
.dots-l{background-image:radial-gradient(circle at 1px 1px,rgba(255,255,255,.14) 1.2px,transparent 1.6px);background-size:28px 28px}`;
const page = (body, css = "", bg = "#f2f1ed") => `<!doctype html><html dir="rtl"><head><meta charset="utf-8">${HEAD}<style>${BASE}body{background:${bg}}${css}</style></head><body>${body}</body></html>`;

/** A small studio caption in a corner: "لوحة — مشروع ٠٤ / HABBA". */
const caption = (n, brand, color = "rgba(0,0,0,.45)") =>
  `<div class="abs mono" style="left:56px;bottom:44px;font-size:22px;letter-spacing:.06em;color:${color}">LAWHA STUDIO · ${String(n).padStart(2, "0")} — ${brand}</div>`;

// ─── Brand marks (simple geometric SVGs) ─────────────────────────────────────

function mark(kind, fg, bg = "transparent", size = 200) {
  const s = (inner) => `<svg width="${size}" height="${size}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  switch (kind) {
    case "dot":
      return s(`<circle cx="100" cy="100" r="84" fill="${fg}"/><circle cx="128" cy="76" r="26" fill="${bg === "transparent" ? "#fff" : bg}"/><circle cx="72" cy="128" r="10" fill="${bg === "transparent" ? "#fff" : bg}"/>`);
    case "leaf":
      return s(`<path d="M30 170 C30 80 80 30 170 30 C170 120 120 170 30 170Z" fill="${fg}"/><path d="M40 160 L150 50" stroke="${bg === "transparent" ? "#fff" : bg}" stroke-width="9" stroke-linecap="round"/><path d="M70 130 h40 M95 105 h35" stroke="${bg === "transparent" ? "#fff" : bg}" stroke-width="7" stroke-linecap="round"/>`);
    case "orbit":
      return s(`<circle cx="100" cy="100" r="46" fill="${fg}"/><ellipse cx="100" cy="100" rx="88" ry="34" fill="none" stroke="${fg}" stroke-width="10" transform="rotate(-28 100 100)"/><circle cx="168" cy="62" r="13" fill="${fg}"/>`);
    case "cloud":
      return s(`<g fill="${fg}"><circle cx="70" cy="112" r="42"/><circle cx="112" cy="88" r="52"/><circle cx="148" cy="120" r="34"/><rect x="40" y="112" width="142" height="44" rx="22"/></g>`);
    case "olive":
      return s(`<path d="M100 22 C150 52 156 120 100 178 C44 120 50 52 100 22Z" fill="${fg}"/><path d="M100 46 V160" stroke="${bg === "transparent" ? "#fff" : bg}" stroke-width="8" stroke-linecap="round"/><ellipse cx="142" cy="150" rx="22" ry="30" fill="${fg}" transform="rotate(-30 142 150)"/>`);
    case "corner":
      return s(`<g fill="${fg}"><rect x="30" y="30" width="56" height="140" rx="8"/><rect x="30" y="114" width="140" height="56" rx="8"/><rect x="114" y="30" width="56" height="56" rx="28"/></g>`);
    case "pulse":
      return s(`<rect x="16" y="16" width="168" height="168" rx="48" fill="${fg}"/><polyline points="38,104 72,104 88,64 112,142 128,90 140,104 162,104" fill="none" stroke="${bg === "transparent" ? "#0a0a0a" : bg}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`);
    case "moon":
      return s(`<circle cx="100" cy="100" r="80" fill="${fg}"/><circle cx="132" cy="80" r="66" fill="${bg === "transparent" ? "#fff" : bg}"/><circle cx="66" cy="132" r="8" fill="${bg === "transparent" ? "#fff" : bg}"/>`);
  }
  return "";
}

/** Mark + Arabic wordmark + Latin name, as a lockup. */
function lockup(b, { fg, bg, size = 1, stack = true }) {
  const B = BRANDS[b];
  return `<div style="display:flex;flex-direction:${stack ? "column" : "row"};align-items:center;gap:${28 * size}px">
    ${mark(B.mark, fg, bg, 220 * size)}
    <div style="text-align:center">
      <div style="font-family:'${B.font}';font-size:${120 * size}px;line-height:1.05;color:${fg};font-weight:700">${B.ar}</div>
      <div class="mono" style="font-size:${26 * size}px;letter-spacing:.5em;color:${fg};opacity:.75;margin-top:${10 * size}px;padding-left:.5em">${B.en}</div>
    </div></div>`;
}

const swatches = (cols, labels = true, w = 150) =>
  `<div style="display:flex;gap:16px">${cols
    .map((c) => `<div><div style="width:${w}px;height:${w * 0.72}px;border-radius:14px;background:${c};box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)"></div>${labels ? `<div class="mono" style="margin-top:10px;font-size:20px;color:rgba(0,0,0,.55)">${c.toUpperCase()}</div>` : ""}</div>`)
    .join("")}</div>`;

// ─── Product art ─────────────────────────────────────────────────────────────

/** A logo presented on its board: construction lines, the lockup, the palette. */
function logoBoard(b, n, { dark = false } = {}) {
  const B = BRANDS[b];
  const [main, light, ink] = B.c;
  const bg = dark ? ink : light;
  const fg = dark ? light : main;
  return page(
    `<div class="abs c" style="inset:0">
      <svg class="abs" style="inset:0" width="1200" height="1600"><g fill="none" stroke="${fg}" stroke-opacity=".16" stroke-width="2">
        <circle cx="600" cy="640" r="330"/><circle cx="600" cy="640" r="210"/><line x1="0" y1="640" x2="1200" y2="640"/><line x1="600" y1="120" x2="600" y2="1180"/>
        <line x1="190" y1="230" x2="1010" y2="1050"/><line x1="1010" y1="230" x2="190" y2="1050"/></g></svg>
      <div style="position:relative;margin-top:-170px">${lockup(b, { fg, bg, size: 1.35 })}</div>
    </div>
    <div class="abs" style="left:56px;right:56px;bottom:120px;display:flex;justify-content:space-between;align-items:flex-end">
      <div class="mono" style="font-size:22px;color:${fg};opacity:.6;line-height:1.7">${B.en} ${B.what === "مخبز" ? "BAKERY" : ""}<br>PRIMARY LOCKUP</div>
      <div style="display:flex;gap:12px">${B.c.map((c) => `<div style="width:86px;height:86px;border-radius:50%;background:${c};box-shadow:0 0 0 3px ${bg},0 0 0 4px ${fg}33"></div>`).join("")}</div>
    </div>
    ${caption(n, B.en, dark ? "rgba(255,255,255,.5)" : "rgba(0,0,0,.45)")}`,
    "",
    bg,
  );
}

/** The logo on four backgrounds: color, light, ink and a photo-like gradient. */
function logoVariants(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const tiles = [
    [main, light],
    [light, main],
    [ink, light],
    [`linear-gradient(135deg, ${acc}, ${main})`, "#fff"],
  ];
  return page(
    `<div class="abs" style="inset:56px 56px 110px;display:grid;grid-template-columns:1fr 1fr;gap:28px">
      ${tiles.map(([bg, fg]) => `<div class="c" style="border-radius:28px;background:${bg}">${lockup(b, { fg, bg: bg.startsWith("linear") ? main : bg, size: 0.55 })}</div>`).join("")}
    </div>${caption(n, B.en)}`,
    "",
    "#f2f1ed",
  );
}

/** Identity bento: logo, palette, type, card, pattern, app icon. */
function identity(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const pattern = `background-color:${main};background-image:radial-gradient(circle at 25% 25%, ${acc} 0 14px, transparent 15px),radial-gradient(circle at 75% 75%, ${light} 0 9px, transparent 10px);background-size:90px 90px`;
  return page(
    `<div class="abs" style="inset:56px 56px 110px;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(8,1fr);gap:24px">
      <div class="c" style="grid-column:span 4;grid-row:span 3;border-radius:30px;background:${main}">${lockup(b, { fg: light, bg: main, size: 0.75, stack: false })}</div>
      <div class="c" style="grid-column:span 2;grid-row:span 3;border-radius:30px;background:${ink}">${mark(B.mark, acc, ink, 220)}</div>
      <div style="grid-column:span 3;grid-row:span 3;border-radius:30px;background:#fff;padding:40px;display:flex;flex-direction:column;justify-content:space-between">
        <div class="mono" style="font-size:20px;color:#999">TYPEFACE</div>
        <div style="font-family:'${B.font}';font-size:150px;line-height:1;color:${ink}">أبجد <span style="font-family:'Bricolage Grotesque';font-weight:700">Aa</span></div>
        <div style="font-family:'${B.font}';font-size:30px;color:${ink};opacity:.7">ا ب ت ث ج ح خ د ذ ر ز</div>
      </div>
      <div style="grid-column:span 3;grid-row:span 3;border-radius:30px;background:${light};display:grid;grid-template-columns:repeat(2,1fr);gap:14px;padding:22px">
        ${B.c.map((c) => `<div style="border-radius:18px;background:${c};position:relative;box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)"><span class="mono abs" style="left:16px;bottom:12px;font-size:18px;color:${c === light || c === "#ffffff" ? ink : "#fff"}">${c.toUpperCase()}</span></div>`).join("")}
      </div>
      <div style="grid-column:span 2;grid-row:span 2;border-radius:30px;${pattern}"></div>
      <div class="c" style="grid-column:span 2;grid-row:span 2;border-radius:30px;background:#e8e6e0">
        <div class="c sh" style="width:150px;height:150px;border-radius:38px;background:${main}">${mark(B.mark, light, main, 100)}</div></div>
      <div class="c" style="grid-column:span 2;grid-row:span 2;border-radius:30px;background:${ink}">
        <div class="sh" style="width:230px;height:140px;border-radius:12px;background:${light};transform:rotate(-8deg);padding:20px;position:relative">
          <div style="font-family:'${B.font}';font-size:36px;color:${main}">${B.ar}</div><div class="mono abs" style="left:20px;bottom:16px;font-size:13px;color:${ink}">hello@${B.en.toLowerCase()}.co</div></div></div>
    </div>${caption(n, B.en)}`,
  );
}

/** Stationery set: cards, letterhead and envelope on the brand color. */
function stationery(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  return page(
    `<div class="abs" style="inset:0;background:${main}"></div>
    <div class="abs sh" style="left:150px;top:180px;width:620px;height:860px;background:#fff;border-radius:6px;transform:rotate(-6deg);padding:60px">
      <div style="display:flex;align-items:center;gap:18px">${mark(B.mark, main, "#fff", 80)}<span style="font-family:'${B.font}';font-size:54px;color:${ink}">${B.ar}</span></div>
      ${Array.from({ length: 9 }, (_, i) => `<div style="height:14px;border-radius:7px;background:#eceae4;margin-top:${i === 0 ? 120 : 26}px;width:${[90, 80, 95, 70, 88, 60, 92, 75, 50][i]}%"></div>`).join("")}
      <div class="abs" style="left:60px;right:60px;bottom:50px;height:6px;background:${acc}"></div>
    </div>
    <div class="abs sh" style="right:120px;top:640px;width:560px;height:330px;border-radius:14px;background:${ink};transform:rotate(7deg);display:grid;place-items:center">${lockup(b, { fg: light, bg: ink, size: 0.42, stack: false })}</div>
    <div class="abs sh" style="right:200px;top:1050px;width:560px;height:330px;border-radius:14px;background:${light};transform:rotate(-4deg);padding:40px">
      <div style="font-family:'${B.font}';font-size:44px;color:${ink}">نور الهدى سالم</div><div style="font-size:24px;color:${ink};opacity:.6;margin-top:6px">مديرة الإبداع</div>
      <div class="mono abs" style="left:40px;bottom:36px;font-size:18px;color:${ink};opacity:.8;line-height:1.7">+20 100 000 0000<br>hello@${B.en.toLowerCase()}.co</div>
      <div class="abs" style="right:36px;bottom:36px">${mark(B.mark, main, light, 70)}</div></div>
    ${caption(n, B.en, "rgba(255,255,255,.6)")}`,
    "",
    main,
  );
}

/** An open brand book: clear-space diagram on one page, colors on the other. */
function guidelines(b, n) {
  const B = BRANDS[b];
  const [main, light, ink] = B.c;
  return page(
    `<div class="abs sh" style="left:90px;right:90px;top:250px;height:1000px;display:flex;border-radius:10px;overflow:hidden;transform:rotate(-2deg)">
      <div style="flex:1;background:#fff;padding:70px;position:relative">
        <div class="mono" style="font-size:20px;color:#999">02 — مساحة الأمان</div>
        <div class="c" style="margin-top:110px;position:relative;height:500px">
          <div class="abs" style="inset:40px 60px;border:3px dashed #ff4fa3"></div>
          <div class="c" style="position:relative">${mark(B.mark, main, "#fff", 230)}</div>
          <div class="abs mono" style="top:0;left:50%;transform:translateX(-50%);font-size:22px;color:#ff4fa3">X</div>
          <div class="abs mono" style="left:20px;top:50%;font-size:22px;color:#ff4fa3">X</div>
        </div>
        <div style="font-size:24px;color:#777;line-height:1.8;margin-top:30px">سيب حوالين الشعار مسافة قد ارتفاع حرف «X» على الأقل.</div>
      </div>
      <div style="width:6px;background:linear-gradient(90deg,rgba(0,0,0,.18),rgba(0,0,0,0))"></div>
      <div style="flex:1;background:${light};padding:70px">
        <div class="mono" style="font-size:20px;color:#999">03 — الألوان</div>
        <div style="display:grid;gap:22px;margin-top:80px">${B.c.map((c, i) => `<div style="display:flex;align-items:center;gap:26px"><div style="width:140px;height:110px;border-radius:16px;background:${c};box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)"></div><div><div style="font-size:30px;color:${ink};font-weight:600">${["الأساسي", "الخلفية", "الحبر", "المميز"][i]}</div><div class="mono" style="font-size:22px;color:#888">${c.toUpperCase()}</div></div></div>`).join("")}</div>
      </div></div>${caption(n, B.en)}`,
    "",
    "#e7e4dd",
  );
}

/** Two business cards, front and back, floating on a dotted desk. */
function cards(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  return page(
    `<div class="abs dots" style="inset:0"></div>
    <div class="abs sh c" style="left:170px;top:300px;width:860px;height:520px;border-radius:22px;background:${main};transform:rotate(-7deg)">${lockup(b, { fg: light, bg: main, size: 0.7, stack: false })}</div>
    <div class="abs sh" style="left:200px;top:820px;width:860px;height:520px;border-radius:22px;background:#fff;transform:rotate(5deg);padding:64px">
      <div style="font-family:'${B.font}';font-size:66px;color:${ink}">كريم الحسيني</div>
      <div style="font-size:30px;color:${main};margin-top:8px">الشريك المؤسس</div>
      <div class="abs" style="left:64px;bottom:60px;width:120px;height:10px;border-radius:5px;background:${acc}"></div>
      <div class="mono abs" style="right:64px;bottom:54px;font-size:24px;color:#555;line-height:1.8;text-align:right">+20 122 000 0000<br>${B.en.toLowerCase()}.co</div>
      <div class="abs" style="left:56px;top:56px">${mark(B.mark, main, "#fff", 90)}</div>
    </div>${caption(n, B.en)}`,
    "",
    "#ecebe6",
  );
}

const POST_COPY = [
  ["خصم ٣٠٪", "على كل المنتجات"],
  ["جديدنا", "وصل النهارده"],
  ["اطلب دلوقتي", "توصيل في نفس اليوم"],
  ["عرض الويك إند", "اتنين بسعر واحد"],
  ["قصتنا", "بدأت من مطبخ صغير"],
  ["سؤال اليوم", "تحب تجرب إيه؟"],
  ["الأكثر طلبًا", "الأسبوع ده"],
  ["مواعيدنا", "من ٩ الصبح لـ١٢ بالليل"],
  ["شكرًا", "١٠ آلاف متابع"],
];

/** One social post tile. */
function post(b, i, size) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const [t, s] = POST_COPY[i % POST_COPY.length];
  const v = i % 4;
  const bg = [main, light, ink, acc][v];
  const fg = v === 1 || v === 3 ? ink : light;
  const shape = [
    `<div class="abs" style="width:${size * 0.7}px;height:${size * 0.7}px;border-radius:50%;background:${acc};right:-${size * 0.18}px;top:-${size * 0.16}px;opacity:.9"></div>`,
    `<div class="abs" style="left:${size * 0.08}px;bottom:${size * 0.08}px;width:${size * 0.3}px;height:${size * 0.3}px">${mark(B.mark, main, light, size * 0.3)}</div>`,
    `<div class="abs" style="inset:${size * 0.08}px;border:${size * 0.012}px solid ${acc};border-radius:${size * 0.06}px"></div>`,
    `<div class="abs" style="right:${size * 0.06}px;bottom:${size * 0.06}px;width:${size * 0.38}px;height:${size * 0.38}px;border-radius:${size * 0.08}px;background:${main}"></div>`,
  ][v];
  return `<div style="position:relative;overflow:hidden;width:${size}px;height:${size * 1.25}px;border-radius:${size * 0.05}px;background:${bg}">${shape}
    <div class="abs" style="right:${size * 0.08}px;left:${size * 0.08}px;top:${size * 0.34}px">
      <div style="font-family:'${B.font}';font-size:${size * 0.15}px;line-height:1.15;color:${fg};font-weight:700">${t}</div>
      <div style="font-size:${size * 0.065}px;color:${fg};opacity:.8;margin-top:${size * 0.03}px">${s}</div></div>
    <div class="abs" style="left:${size * 0.07}px;top:${size * 0.07}px">${mark(B.mark, fg, bg, size * 0.11)}</div></div>`;
}

function socialGrid(b, n, cols, rotate = -8) {
  const B = BRANDS[b];
  const size = cols === 3 ? 330 : 250;
  const count = cols * (cols === 3 ? 4 : 5);
  return page(
    `<div class="abs" style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(${rotate}deg) scale(1.08);display:grid;grid-template-columns:repeat(${cols},${size}px);gap:22px">
      ${Array.from({ length: count }, (_, i) => `<div class="sh" style="border-radius:${size * 0.05}px">${post(b, i, size)}</div>`).join("")}
    </div>${caption(n, B.en)}`,
    "",
    "#ebe9e3",
  );
}

/** A phone frame (no maker's details) around some screen HTML. */
const phone = (screen, w = 380, extra = "") =>
  `<div class="sh" style="width:${w}px;height:${w * 2.05}px;border-radius:${w * 0.14}px;background:#0b0b0d;padding:${w * 0.035}px;${extra}">
    <div style="position:relative;width:100%;height:100%;border-radius:${w * 0.11}px;overflow:hidden;background:#fff">${screen}
      <div class="abs" style="top:${w * 0.03}px;left:50%;transform:translateX(-50%);width:${w * 0.28}px;height:${w * 0.075}px;border-radius:99px;background:#0b0b0d"></div></div></div>`;

function highlights(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const icons = ["menu", "box", "star", "map", "clock"];
  const glyph = { menu: "≡", box: "◫", star: "★", map: "⌖", clock: "◷" };
  const screen = `<div style="padding:90px 26px 0">
    <div style="display:flex;align-items:center;gap:22px">
      <div class="c" style="width:120px;height:120px;border-radius:50%;background:${main};box-shadow:0 0 0 5px #fff,0 0 0 8px ${acc}">${mark(B.mark, light, main, 70)}</div>
      <div style="display:flex;gap:26px;font-size:20px;text-align:center;color:#111"><div><b style="font-size:26px">٢٤٨</b><br>منشور</div><div><b style="font-size:26px">١٢٫٤ ألف</b><br>متابع</div></div></div>
    <div style="font-family:'${B.font}';font-size:30px;margin-top:18px;color:#111">${B.ar} · ${B.what}</div>
    <div style="font-size:18px;color:#666;margin-top:4px">بنخبز كل يوم من ٦ الصبح ☀️</div>
    <div style="display:flex;gap:16px;margin-top:30px">${icons.map((ic) => `<div style="text-align:center"><div class="c" style="width:76px;height:76px;border-radius:50%;background:${light};box-shadow:0 0 0 3px #fff,0 0 0 5px #ddd;font-size:34px;color:${main}">${glyph[ic]}</div><div style="font-size:14px;margin-top:8px;color:#333">${{ menu: "المنيو", box: "الطلبات", star: "آراء", map: "فروعنا", clock: "مواعيد" }[ic]}</div></div>`).join("")}</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:34px -26px 0">${Array.from({ length: 9 }, (_, i) => post(b, i, 125.3).replace(/border-radius:[^;]+;background/, "border-radius:0;background")).join("")}</div></div>`;
  return page(
    `<div class="abs" style="inset:0;background:radial-gradient(circle at 30% 20%, ${light}, #ebe9e3 60%)"></div>
    <div class="abs" style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(-4deg)">${phone(screen, 560)}</div>
    <div class="abs" style="right:90px;top:200px;display:flex;flex-direction:column;gap:22px">${icons.slice(0, 3).map((ic) => `<div class="c sh" style="width:130px;height:130px;border-radius:50%;background:${main};font-size:56px;color:${light}">${glyph[ic]}</div>`).join("")}</div>
    ${caption(n, B.en)}`,
  );
}

function thumbnails(n) {
  const T = [
    ["إزاي تبدأ مشروعك بـ٠ جنيه؟", "#ff3d3d", "#111", "#fff"],
    ["٥ أخطاء في الشعار", "#ffd400", "#111", "#111"],
    ["سرّ الألوان اللي بتبيع", "#2f5bff", "#fff", "#fff"],
    ["جرّبت أصمم ٣٠ يوم", "#111", "#c6ff3a", "#c6ff3a"],
  ];
  return page(
    `<div class="abs" style="left:50%;top:50%;transform:translate(-50%,-52%) rotate(-5deg);display:grid;gap:30px">
      ${T.map(([t, bg, fg, hl], i) => `<div class="sh" style="position:relative;width:900px;height:506px;border-radius:26px;overflow:hidden;background:${bg};margin-${i % 2 ? "left" : "right"}:120px">
        <div class="abs" style="left:-60px;bottom:-80px;width:420px;height:420px;border-radius:50%;background:${hl};opacity:.18"></div>
        <div class="abs c" style="left:60px;top:70px;width:300px;height:300px;border-radius:40px;background:${hl};opacity:.95;font-size:170px">${["💡", "✏️", "🎨", "🔥"][i]}</div>
        <div class="abs" style="right:56px;top:70px;width:460px;font-family:'Lalezar';font-size:96px;line-height:1.08;color:${fg}">${t}</div>
        <div class="abs mono" style="right:60px;bottom:40px;padding:6px 14px;border-radius:8px;background:rgba(0,0,0,.75);color:#fff;font-size:26px">12:4${i}</div></div>`).join("")}
    </div>${caption(10, "YOUTUBE")}`,
  );
}

/** A box in 3D (three faces) with the brand's pattern, and its flat dieline. */
function packaging(b, n, { flat = false } = {}) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const pat = `background-color:${main};background-image:radial-gradient(ellipse 18px 26px at 50% 50%, ${acc} 98%, transparent 100%);background-size:110px 110px`;
  if (flat) {
    const face = (w, h, inner, style = "") => `<div style="width:${w}px;height:${h}px;${style}">${inner}</div>`;
    return page(
      `<div class="abs dots" style="inset:0"></div>
      <div class="abs" style="direction:ltr;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;grid-template-columns:200px 320px 200px 320px;grid-template-rows:200px 620px 200px;gap:0;outline:3px dashed #ff4fa3;outline-offset:18px">
        <div></div>${face(320, 200, "", `background:${light};border:2px solid ${ink}22`)}<div></div><div></div>
        ${face(200, 620, "", pat)}${face(320, 620, `<div class="c" style="height:100%">${lockup(b, { fg: light, bg: ink, size: 0.6 })}</div>`, `background:${ink}`)}${face(200, 620, "", pat)}${face(320, 620, `<div style="padding:30px;color:${ink};font-size:20px;line-height:2">المكونات: زيتون مصري بكر ممتاز، معصور على البارد.<br><span class="mono">500 ML</span></div>`, `background:${light}`)}
        <div></div>${face(320, 200, "", `background:${light};border:2px solid ${ink}22`)}<div></div><div></div>
      </div>
      <div class="abs mono" style="left:60px;top:60px;font-size:22px;color:#ff4fa3">DIELINE — CUT / FOLD</div>${caption(n, B.en)}`,
      "",
      "#f2f1ed",
    );
  }
  return page(
    `<div class="abs" style="inset:0;background:radial-gradient(circle at 50% 35%, ${light}, #e6e2d6 70%)"></div>
    <div class="abs" style="left:50%;top:47%;transform:translate(-50%,-50%);perspective:2600px">
      <div style="position:relative;width:440px;height:780px;transform-style:preserve-3d;transform:rotateX(-12deg) rotateY(-32deg)">
        <div class="abs c" style="left:0;top:0;width:440px;height:780px;background:${ink};transform:translateZ(150px)">${lockup(b, { fg: light, bg: ink, size: 0.62 })}
          <div class="abs mono" style="bottom:40px;left:0;right:0;text-align:center;color:${acc};font-size:22px;letter-spacing:.3em">EXTRA VIRGIN · 500ML</div></div>
        <div class="abs" style="left:70px;top:0;width:300px;height:780px;${pat};transform:rotateY(90deg) translateZ(220px)"></div>
        <div class="abs" style="left:70px;top:0;width:300px;height:780px;${pat};filter:brightness(.72);transform:rotateY(-90deg) translateZ(220px)"></div>
        <div class="abs" style="left:0;top:240px;width:440px;height:300px;background:${light};transform:rotateX(90deg) translateZ(390px)"></div>
      </div></div>
    <div class="abs" style="left:50%;bottom:170px;width:620px;height:60px;transform:translateX(-50%);background:radial-gradient(ellipse at center, rgba(0,0,0,.28), transparent 70%)"></div>
    ${caption(n, B.en)}`,
  );
}

function label(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const jar = (x, rot, s) => `<div class="abs" style="left:${x}px;bottom:240px;transform:rotate(${rot}deg) scale(${s});transform-origin:bottom">
    <div style="width:420px;height:90px;margin:0 auto;border-radius:20px 20px 6px 6px;background:${ink};width:300px"></div>
    <div style="position:relative;width:420px;height:560px;border-radius:40px;background:linear-gradient(90deg,rgba(255,255,255,.5),rgba(255,255,255,.15) 30%,rgba(0,0,0,.08) 85%),${acc};">
      <div class="abs c" style="left:-2px;right:-2px;top:120px;height:300px;background:${light};border-top:10px solid ${main};border-bottom:10px solid ${main}">
        <div style="text-align:center"><div style="font-family:'${B.font}';font-size:84px;color:${ink};line-height:1">${B.ar}</div><div style="font-size:28px;color:${main};margin-top:10px">عسل جبلي</div><div class="mono" style="font-size:18px;color:${ink};opacity:.6;margin-top:10px">NET WT 450G</div></div></div></div></div>`;
  return page(
    `<div class="abs" style="inset:0;background:linear-gradient(180deg,${light} 0 70%, #d9cfb6 70%)"></div>
    ${jar(80, -4, 0.9)}${jar(640, 5, 0.9)}${jar(360, 0, 1.05)}${caption(n, B.en)}`,
  );
}

function menu(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const sec = (t, items) => `<div style="margin-top:44px"><div style="font-family:'${B.font}';font-size:44px;color:${main}">${t}</div>
    ${items.map(([a, p]) => `<div style="display:flex;align-items:baseline;gap:14px;margin-top:18px;font-size:28px;color:${ink}"><span>${a}</span><span style="flex:1;border-bottom:3px dotted ${ink}44"></span><span class="mono" style="font-size:26px">${p}</span></div>`).join("")}</div>`;
  return page(
    `<div class="abs" style="inset:0;background:${main}"></div>
    <div class="abs sh" style="left:150px;right:150px;top:120px;bottom:160px;background:${light};border-radius:10px;padding:80px 80px;transform:rotate(-2.5deg)">
      <div style="display:flex;align-items:center;justify-content:space-between"><div style="font-family:'${B.font}';font-size:110px;color:${ink};line-height:1">${B.ar}</div>${mark(B.mark, main, light, 130)}</div>
      <div class="mono" style="font-size:22px;color:${ink};opacity:.55;letter-spacing:.3em;margin-top:10px">MENU · ${B.en}</div>
      ${sec("مشروبات ساخنة", [["إسبريسو", "45"], ["لاتيه", "70"], ["شاي بالنعناع", "35"]])}
      ${sec("حلويات", [["كرواسون زبدة", "55"], ["بسبوسة بالقشطة", "60"], ["تشيز كيك", "85"]])}
      ${sec("مشروبات باردة", [["آيس لاتيه", "75"], ["ليموناضة", "50"]])}
      <div class="abs" style="left:80px;bottom:70px;width:120px;height:120px;background:repeating-conic-gradient(${ink} 0 25%, ${light} 0 50%) 0 0/24px 24px;border:8px solid ${ink}"></div>
    </div>${caption(n, B.en, "rgba(255,255,255,.6)")}`,
    "",
    main,
  );
}

function profile(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const pg = (i, inner, rot, x, y) => `<div class="abs sh" style="left:${x}px;top:${y}px;width:560px;height:780px;border-radius:8px;overflow:hidden;transform:rotate(${rot}deg);background:${i % 2 ? light : "#fff"}">${inner}</div>`;
  return page(
    `${pg(0, `<div style="height:100%;background:${main};padding:60px;position:relative">${mark(B.mark, light, main, 140)}<div style="font-family:'${B.font}';font-size:96px;color:${light};margin-top:300px;line-height:1.1">بروفايل<br>الشركة</div><div class="mono" style="color:${acc};font-size:24px;margin-top:20px">${B.en} — 2026</div></div>`, -10, 90, 260)}
    ${pg(1, `<div style="padding:60px"><div class="mono" style="font-size:20px;color:#999">04 — أرقامنا</div>${["+٢٠٠", "١٢", "٩٨٪"].map((v, i) => `<div style="margin-top:50px"><div style="font-family:'Alexandria';font-weight:800;font-size:110px;color:${ink};line-height:1">${v}</div><div style="font-size:26px;color:${main};margin-top:6px">${["عميل", "سنة خبرة", "رضا العملاء"][i]}</div></div>`).join("")}</div>`, 4, 560, 380)}
    ${pg(2, `<div style="height:55%;background:${acc}"></div><div style="padding:50px"><div style="font-family:'${B.font}';font-size:56px;color:${ink}">مين إحنا</div>${[90, 75, 85, 60].map((w) => `<div style="height:14px;border-radius:7px;background:#e6e3dc;margin-top:24px;width:${w}%"></div>`).join("")}</div>`, -1, 330, 720)}
    ${caption(n, B.en)}`,
    "",
    "#e9e7e1",
  );
}

/** A browser window (no maker's details) with a landing page, and the phone version. */
function landing(b, n, { phoneOnly = false } = {}) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const hero = (scale = 1) => `<div style="background:${ink};color:#fff;padding:${50 * scale}px ${56 * scale}px;position:relative;overflow:hidden;height:${(scale > 0.8 ? 560 : 640) * scale}px">
    <div style="display:flex;justify-content:space-between;align-items:center"><div style="display:flex;align-items:center;gap:${12 * scale}px">${mark(B.mark, main, ink, 46 * scale)}<b style="font-size:${30 * scale}px">${B.ar}</b></div>
    <div style="display:flex;gap:${26 * scale}px;font-size:${18 * scale}px;opacity:.7">${scale > 0.8 ? "<span>المميزات</span><span>الأسعار</span><span>الأسئلة</span>" : ""}</div>
    <div style="padding:${10 * scale}px ${22 * scale}px;border-radius:${12 * scale}px;background:${main};color:${ink};font-weight:700;font-size:${18 * scale}px">حمّل التطبيق</div></div>
    <div style="font-family:'Alexandria';font-weight:900;font-size:${(scale > 0.8 ? 74 : 80) * scale}px;line-height:1.15;margin-top:${70 * scale}px;max-width:${(scale > 0.8 ? 620 : 900) * scale}px">فلوسك تحت عينك في كل لحظة</div>
    <div style="font-size:${22 * scale}px;opacity:.7;margin-top:${18 * scale}px;max-width:${520 * scale}px">تابع مصروفك وادّخر لأهدافك من غير جداول ولا وجع دماغ.</div>
    <div style="display:flex;gap:${14 * scale}px;margin-top:${34 * scale}px"><div style="padding:${16 * scale}px ${30 * scale}px;border-radius:${14 * scale}px;background:${main};color:${ink};font-weight:700;font-size:${22 * scale}px">ابدأ مجانًا</div><div style="padding:${16 * scale}px ${30 * scale}px;border-radius:${14 * scale}px;border:2px solid rgba(255,255,255,.3);font-size:${22 * scale}px">شوف إزاي</div></div>
    ${scale > 0.8 ? `<div class="abs" style="left:${40 * scale}px;bottom:-${60 * scale}px;width:${380 * scale}px;height:${420 * scale}px;border-radius:${40 * scale}px;background:linear-gradient(160deg,${acc},${main})"></div>` : ""}</div>`;
  const features = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:22px;padding:44px 56px;background:#fff">${["تنبيهات ذكية", "أهداف ادخار", "تقارير شهرية"].map((t, i) => `<div style="border-radius:20px;background:${light};padding:26px"><div style="width:54px;height:54px;border-radius:14px;background:${[main, acc, ink][i]}"></div><div style="font-weight:700;font-size:24px;margin-top:18px;color:${ink}">${t}</div><div style="height:10px;border-radius:5px;background:#0001;margin-top:14px"></div><div style="height:10px;border-radius:5px;background:#0001;margin-top:10px;width:70%"></div></div>`).join("")}</div>`;
  const browser = `<div class="sh" style="width:1060px;border-radius:22px;overflow:hidden;background:#fff">
    <div style="height:56px;background:#ecebe8;display:flex;align-items:center;gap:10px;padding:0 22px;direction:ltr"><i style="width:16px;height:16px;border-radius:50%;background:#ff5f57"></i><i style="width:16px;height:16px;border-radius:50%;background:#febc2e"></i><i style="width:16px;height:16px;border-radius:50%;background:#28c840"></i>
    <div class="mono" style="margin-left:24px;flex:1;height:32px;border-radius:9px;background:#fff;font-size:16px;color:#888;display:flex;align-items:center;padding:0 14px">${B.en.toLowerCase()}.app</div></div>${hero()}${features}</div>`;
  const mobile = phone(`<div style="padding-top:60px;background:${ink};height:100%">${hero(0.5)}<div style="padding:24px;background:#fff;height:100%">${["تنبيهات ذكية", "أهداف ادخار", "تقارير شهرية"].map((t, i) => `<div style="display:flex;gap:14px;align-items:center;margin-bottom:18px"><div style="width:44px;height:44px;border-radius:12px;background:${[main, acc, ink][i]}"></div><b style="font-size:18px;color:${ink}">${t}</b></div>`).join("")}</div></div>`, 330);
  if (phoneOnly)
    return page(`<div class="abs" style="inset:0;background:${main}"></div><div class="abs" style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(6deg) scale(1.25)">${mobile}</div>${caption(n, B.en, "rgba(0,0,0,.5)")}`, "", main);
  return page(
    `<div class="abs dots" style="inset:0"></div>
    <div class="abs" style="left:70px;top:190px;transform:rotate(-3deg)">${browser}</div>
    <div class="abs" style="right:70px;bottom:120px;transform:rotate(5deg)">${mobile}</div>${caption(n, B.en)}`,
  );
}

function app(b, n, { alt = false } = {}) {
  const B = BRANDS[b];
  const [main, , ink] = B.c;
  const ring = (pct, c, r) => `<circle cx="150" cy="150" r="${r}" fill="none" stroke="#222" stroke-width="22"/><circle cx="150" cy="150" r="${r}" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * r * pct} 999" transform="rotate(-90 150 150)"/>`;
  const screens = [
    `<div style="height:100%;background:${ink};color:#fff;padding:90px 30px 30px;display:flex;flex-direction:column;justify-content:space-between"><div>${mark(B.mark, main, ink, 110)}<div style="font-family:'Alexandria';font-weight:900;font-size:58px;line-height:1.1;margin-top:40px">كل خطوة<br>بتفرق.</div><div style="opacity:.6;font-size:20px;margin-top:16px">تمارينك ونومك ومَيّتك في مكان واحد.</div></div><div style="padding:20px;border-radius:20px;background:${main};color:${ink};text-align:center;font-weight:800;font-size:24px">يلا نبدأ</div></div>`,
    `<div style="height:100%;background:#0a0a0a;color:#fff;padding:90px 26px 26px"><div style="font-size:22px;opacity:.6">صباح الخير، سلمى</div><div style="font-family:'Alexandria';font-weight:800;font-size:40px;margin-top:6px">نشاط النهارده</div><svg width="300" height="300" style="display:block;margin:20px auto">${ring(0.78, main, 120)}${ring(0.55, "#8af0ff", 84)}${ring(0.9, "#ff4fa3", 48)}</svg><div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">${[["٨٬٢٤٠", "خطوة"], ["٤٢٠", "سعرة"], ["٧ س", "نوم"], ["٦", "كوباية مية"]].map(([v, l]) => `<div style="border-radius:18px;background:#1a1a1a;padding:16px"><div style="font-family:'Alexandria';font-weight:800;font-size:30px;color:${main}">${v}</div><div style="opacity:.6;font-size:16px">${l}</div></div>`).join("")}</div></div>`,
    `<div style="height:100%;background:#f4f4f1;padding:90px 26px 26px;color:${ink}"><div style="font-family:'Alexandria';font-weight:800;font-size:40px">تمرين اليوم</div>${["إحماء ١٠ دقايق", "سكوات ٣ × ١٢", "بلانك ٤٥ ثانية", "جري خفيف ٢٠ دقيقة"].map((t, i) => `<div style="display:flex;align-items:center;gap:16px;margin-top:20px;padding:18px;border-radius:20px;background:#fff;box-shadow:0 2px 0 #0001"><div class="c" style="width:58px;height:58px;border-radius:16px;background:${i === 0 ? main : "#eee"};font-weight:800;font-size:22px">${i + 1}</div><div style="font-size:22px;font-weight:600">${t}</div></div>`).join("")}<div style="margin-top:30px;padding:20px;border-radius:20px;background:${ink};color:${main};text-align:center;font-weight:800;font-size:24px">ابدأ التمرين</div></div>`,
  ];
  const order = alt ? [2, 1, 0] : [0, 1, 2];
  return page(
    `<div class="abs dots-l" style="inset:0"></div>
    <div class="abs" style="left:50%;top:50%;transform:translate(-50%,-50%);display:flex;gap:40px;align-items:center">
      ${order.map((i, k) => `<div style="transform:translateY(${k === 1 ? -60 : 60}px) rotate(${(k - 1) * 4}deg)">${phone(screens[i], k === 1 ? 360 : 320)}</div>`).join("")}
    </div>${caption(n, B.en, "rgba(255,255,255,.5)")}`,
    "",
    "#151515",
  );
}

function deck(b, n) {
  const B = BRANDS[b];
  const [main, light, ink, acc] = B.c;
  const slide = (inner, x, y, rot, z) => `<div class="abs sh" style="left:${x}px;top:${y}px;width:880px;height:495px;border-radius:18px;overflow:hidden;transform:rotate(${rot}deg);z-index:${z}">${inner}</div>`;
  const bars = [40, 62, 55, 80, 96].map((h, i) => `<div style="width:70px;height:${h * 2.6}px;border-radius:10px 10px 0 0;background:${i === 4 ? acc : main}"></div>`).join("");
  return page(
    `${slide(`<div style="height:100%;background:${ink};padding:60px;color:${light}"><div class="mono" style="font-size:20px;opacity:.6">01 / 15</div><div style="font-family:'Alexandria';font-weight:900;font-size:84px;line-height:1.1;margin-top:60px">${B.ar}<br><span style="color:${acc}">الإدخار بقى سهل</span></div></div>`, 160, 170, -6, 1)}
    ${slide(`<div style="height:100%;background:#fff;padding:56px;display:flex;gap:50px"><div style="flex:1"><div class="mono" style="font-size:20px;color:#999">06 / 15 — السوق</div><div style="font-family:'Alexandria';font-weight:800;font-size:58px;color:${ink};margin-top:30px;line-height:1.2">نمو ٣ أضعاف<br>في سنتين</div></div><div style="display:flex;align-items:flex-end;gap:16px">${bars}</div></div>`, 200, 600, 3, 2)}
    ${slide(`<div style="height:100%;background:${light};padding:56px"><div class="mono" style="font-size:20px;color:#999">11 / 15 — الفريق</div><div style="display:flex;gap:40px;margin-top:50px">${[main, acc, ink].map((c) => `<div style="text-align:center"><div style="width:150px;height:150px;border-radius:50%;background:${c}"></div><div style="height:14px;width:120px;border-radius:7px;background:#0002;margin:20px auto 0"></div></div>`).join("")}</div></div>`, 140, 1020, -2, 3)}
    ${caption(n, B.en)}`,
    "",
    "#e9e8e4",
  );
}

function logoMotion(b, n) {
  const B = BRANDS[b];
  const [main, light, ink] = B.c;
  const frames = [0.15, 0.4, 0.7, 1, 1].map((sc, i) => `<div style="flex:1;aspect-ratio:1;border-radius:14px;background:${ink};display:grid;place-items:center;position:relative;overflow:hidden;${i === 2 ? "box-shadow:0 0 0 3px #ff4fa3" : ""}">
    <div style="transform:scale(${sc}) rotate(${(1 - sc) * -60}deg);opacity:${Math.min(1, sc + 0.2)}">${mark(B.mark, main, ink, 110)}</div>
    <div class="abs mono" style="top:10px;left:12px;font-size:15px;color:#fff8">00:0${i}</div></div>`);
  return page(
    `<div class="abs c" style="left:60px;right:60px;top:90px;height:640px;border-radius:26px;background:${ink};overflow:hidden">
      <div style="transform:scale(1.25)">${lockup(b, { fg: light, bg: ink, size: 0.9 })}</div>
      <div class="abs" style="left:-80px;top:-80px;width:340px;height:340px;border-radius:50%;border:2px solid ${main}55"></div>
      <div class="abs" style="right:-120px;bottom:-140px;width:460px;height:460px;border-radius:50%;border:2px solid ${main}33"></div>
      <div class="abs mono" style="left:26px;bottom:22px;font-size:18px;color:#fff9;direction:ltr">▶ 00:02:14 / 00:04:00</div></div>
    <div class="abs" style="left:60px;right:60px;top:770px;display:flex;gap:16px">${frames.join("")}</div>
    <div class="abs" style="left:60px;right:60px;top:1030px;padding:30px;border-radius:24px;background:#1b1b1f">
      <div class="mono" style="display:flex;justify-content:space-between;color:#777;font-size:18px;direction:ltr;padding-left:170px">${["00:00", "00:01", "00:02", "00:03", "00:04"].map((t) => `<span>${t}</span>`).join("")}</div>
      ${[["SCALE", [0.05, 0.35, 0.6]], ["ROTATION", [0.05, 0.45]], ["OPACITY", [0.05, 0.25]], ["TEXT", [0.62, 0.8]]].map(([nm, keys]) => `<div style="display:flex;align-items:center;gap:20px;margin-top:22px;direction:ltr"><div class="mono" style="width:150px;color:#aaa;font-size:18px">${nm}</div><div style="position:relative;flex:1;height:38px;border-radius:10px;background:#26262c">${keys.map((k) => `<i class="abs" style="left:${k * 100}%;top:50%;width:18px;height:18px;background:${main};transform:translate(-50%,-50%) rotate(45deg)"></i>`).join("")}<div class="abs" style="left:${keys[0] * 100}%;right:${100 - keys[keys.length - 1] * 100}%;top:17px;height:4px;background:${main}66"></div></div></div>`).join("")}
      <div class="abs" style="left:calc(200px + 45%);top:20px;bottom:20px;width:3px;background:#ff4fa3"></div>
    </div>${caption(n, B.en, "rgba(255,255,255,.5)")}`,
    "",
    "#0f0f12",
  );
}

function storyboard(n) {
  const scenes = [
    ["١", "مشكلة: الطلبات بتضيع", "#ff6a2b"],
    ["٢", "البطل بيكتشف التطبيق", "#2f5bff"],
    ["٣", "كل الطلبات في مكان واحد", "#c6ff3a"],
    ["٤", "إشعار: طلب جديد!", "#ff7eb6"],
    ["٥", "العميل مبسوط", "#8b6cf0"],
    ["٦", "الشعار + جملة الختام", "#111"],
  ];
  return page(
    `<div class="abs" style="left:70px;right:70px;top:150px;display:grid;grid-template-columns:1fr 1fr;gap:34px 30px">
      ${scenes.map(([no, t, c], i) => `<div><div class="sh" style="position:relative;aspect-ratio:16/10;border-radius:16px;background:#fff;overflow:hidden">
        <div class="abs" style="left:${20 + (i * 13) % 50}%;top:${25 + (i * 17) % 35}%;width:${30 + (i % 3) * 10}%;aspect-ratio:1;border-radius:${i % 2 ? "50%" : "24px"};background:${c};opacity:.9"></div>
        <div class="abs" style="right:8%;bottom:14%;width:22%;height:40%;border-radius:40px 40px 8px 8px;background:#111;opacity:${i === 5 ? 0 : 0.85}"></div>
        <div class="abs mono" style="top:12px;left:14px;font-size:18px;color:#999">SC ${String(i + 1).padStart(2, "0")}</div></div>
        <div style="display:flex;gap:12px;margin-top:14px;font-size:26px;color:#222"><b style="color:#2f5bff">${no}</b>${t}</div></div>`).join("")}
    </div>${caption(n, "STORYBOARD")}`,
    "",
    "#efeee9",
  );
}

function socialTemplates(n) {
  const brands = ["habba", "sahab", "madar", "qamra", "waraqa", "rokn", "zeitoun", "nabd", "habba"];
  return page(
    `<div class="abs" style="left:50%;top:50%;transform:translate(-50%,-50%) rotate(-6deg) scale(1.05);display:grid;grid-template-columns:repeat(3,300px);gap:26px">
      ${brands.map((b, i) => `<div class="sh" style="position:relative;border-radius:16px">${post(b, i, 300)}<div class="abs mono" style="top:-14px;right:14px;padding:4px 10px;border-radius:6px;background:#2f5bff;color:#fff;font-size:16px">T${String(i + 1).padStart(2, "0")}</div></div>`).join("")}
    </div>
    <div class="abs mono" style="left:56px;top:56px;padding:12px 20px;border-radius:12px;background:#111;color:#fff;font-size:26px">30 TEMPLATES · PSD + CANVA</div>${caption(n, "TEMPLATES")}`,
    "",
    "#e8e6e0",
  );
}

function mockups(n) {
  const B = BRANDS.sahab;
  const [main, light, ink, acc] = B.c;
  return page(
    `<div class="abs" style="left:60px;right:60px;top:60px;bottom:130px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:26px">
      <div style="border-radius:28px;background:#d9d4c7;position:relative;overflow:hidden"><div class="abs sh c" style="left:16%;top:22%;width:68%;height:52%;border-radius:12px;background:${main};transform:rotate(-8deg)">${lockup("sahab", { fg: light, bg: main, size: 0.36, stack: false })}</div></div>
      <div style="border-radius:28px;background:${light};position:relative;overflow:hidden"><div class="abs" style="left:50%;top:54%;transform:translate(-50%,-50%)"><div style="width:220px;height:46px;margin:0 auto;border-radius:12px 12px 0 0;background:#ddd"></div><div class="c sh" style="width:300px;height:340px;border-radius:0 0 40px 40px;background:${main}">${mark(B.mark, light, main, 140)}</div></div></div>
      <div style="border-radius:28px;background:${ink};position:relative;overflow:hidden"><div class="abs sh" style="left:50%;top:56%;width:300px;height:380px;transform:translate(-50%,-50%);background:${acc};clip-path:polygon(8% 0,92% 0,100% 100%,0 100%)"><div class="c" style="height:100%">${mark(B.mark, ink, acc, 150)}</div></div><div class="abs" style="left:50%;top:10%;width:160px;height:120px;transform:translateX(-50%);border:12px solid #aaa;border-bottom:0;border-radius:80px 80px 0 0"></div></div>
      <div style="border-radius:28px;background:#efe9df;position:relative;overflow:hidden"><div class="abs sh" style="left:50%;top:50%;transform:translate(-50%,-50%) rotateX(20deg) rotate(-12deg);width:340px;height:340px;background:${main};border-radius:10px;display:grid;place-items:center">${lockup("sahab", { fg: light, bg: main, size: 0.4 })}</div></div>
    </div>
    <div class="abs mono" style="left:56px;bottom:56px;font-size:22px;color:#666">12 PSD MOCKUPS · SMART OBJECTS</div>`,
    "",
    "#f2f1ed",
  );
}

async function icons(n) {
  const names = ["shopping-bag", "truck", "credit-card", "wallet", "gift", "tag", "store", "package", "heart", "star", "message-circle", "phone", "map-pin", "clock", "calendar", "search", "user", "settings", "bell", "camera", "image", "file-text", "download", "share-2", "percent", "receipt", "coffee", "home", "lock", "headphones", "zap", "globe", "bookmark", "send", "smile", "sparkles"];
  const nodes = await Promise.all(
    names.map(async (nm) => {
      const dir = path.join(root, "node_modules/lucide-react/dist/esm/icons");
      let mod = await import(pathToFileURL(path.join(dir, `${nm}.mjs`)).href);
      // Old names re-export the renamed icon ("home" → "house").
      if (!mod.__iconNode) {
        const target = (await readFile(path.join(dir, `${nm}.mjs`), "utf8")).match(/from '\.\/([\w-]+)\.mjs'/)?.[1];
        mod = await import(pathToFileURL(path.join(dir, `${target}.mjs`)).href);
      }
      return mod.__iconNode
        .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).filter(([k]) => k !== "key").map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}="${v}"`).join(" ")}/>`)
        .join("");
    }),
  );
  return page(
    `<div class="abs" style="left:80px;right:80px;top:120px;display:grid;grid-template-columns:repeat(6,1fr);gap:22px">
      ${nodes.map((d, i) => `<div class="c" style="aspect-ratio:1;border-radius:24px;background:${i === 7 ? "#2f5bff" : "#fff"};box-shadow:0 1px 0 #0000000d"><svg width="76" height="76" viewBox="0 0 24 24" fill="none" stroke="${i === 7 ? "#fff" : "#111"}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg></div>`).join("")}
    </div>
    <div class="abs mono" style="left:80px;bottom:110px;display:flex;gap:16px;font-size:22px;direction:ltr">${["SVG", "PNG", "AI", "FIG"].map((f) => `<span style="padding:8px 16px;border-radius:8px;background:#111;color:#fff">${f}</span>`).join("")}<span style="padding:8px 0;color:#777">120 ICONS · 1.5PX STROKE · 24PX GRID</span></div>`,
    "",
    "#ecebe6",
  );
}

function stories(n) {
  const S = [
    ["qamra", "سؤال", "إيه أكتر مشكلة بتواجهك مع بشرتك؟"],
    ["habba", "عرض", "النهارده بس: الكرواسون بـ٣٠"],
    ["madar", "تصويت", "بتدّخر كل شهر؟"],
  ];
  return page(
    `<div class="abs" style="left:50%;top:50%;transform:translate(-50%,-50%);display:flex;gap:30px;align-items:center">
      ${S.map(([b, k, t], i) => {
        const B = BRANDS[b];
        const [main, light, ink, acc] = B.c;
        return `<div style="transform:translateY(${i === 1 ? -50 : 40}px) rotate(${(i - 1) * 5}deg)">${phone(`<div style="height:100%;background:${i === 1 ? main : light};padding:110px 30px 40px;position:relative">
          <div style="display:flex;gap:6px;position:absolute;top:70px;left:24px;right:24px">${[1, 0, 0].map((on) => `<i style="flex:1;height:5px;border-radius:3px;background:${on ? ink : ink + "33"}"></i>`).join("")}</div>
          <div style="display:inline-block;padding:8px 18px;border-radius:99px;background:${ink};color:${light};font-size:20px">${k}</div>
          <div style="font-family:'${B.font}';font-size:54px;line-height:1.2;color:${ink};margin-top:30px">${t}</div>
          <div class="abs" style="left:30px;right:30px;bottom:90px;padding:22px;border-radius:22px;background:#fff;box-shadow:0 10px 30px -10px #0004;font-size:22px;color:#999">اكتب ردك…</div>
          <div class="abs" style="left:30px;bottom:30px">${mark(B.mark, ink, i === 1 ? main : light, 44)}</div></div>`, i === 1 ? 340 : 300)}</div>`;
      }).join("")}
    </div>${caption(n, "STORIES")}`,
    "",
    "#e9e8e3",
  );
}

// ─── Banners and the about board ─────────────────────────────────────────────

/** A collage of the studio's work, the composition centered so any crop holds. */
function bannerStudio(w) {
  const t = (inner, x, y, ww, hh, rot, z = 1) => `<div class="abs sh" style="left:${x}%;top:${y}%;width:${ww}%;height:${hh}%;transform:rotate(${rot}deg);z-index:${z};border-radius:20px;overflow:hidden">${inner}</div>`;
  const H = BRANDS.habba.c, M = BRANDS.madar.c, S = BRANDS.sahab.c, Z = BRANDS.zeitoun.c, N = BRANDS.nabd.c;
  return page(
    `<div class="abs dots" style="inset:0"></div>
    ${t(`<div class="c" style="height:100%;background:${H[0]}">${lockup("habba", { fg: H[1], bg: H[0], size: w > 1200 ? 0.7 : 0.55 })}</div>`, 8, 8, 46, 40, -5, 2)}
    ${t(`<div class="c" style="height:100%;background:${M[2]}">${mark("orbit", M[3], M[2], w > 1200 ? 220 : 160)}</div>`, 52, 12, 38, 30, 6, 1)}
    ${t(`<div class="c" style="height:100%;background:${S[1]}">${lockup("sahab", { fg: S[0], bg: S[1], size: w > 1200 ? 0.6 : 0.45, stack: false })}</div>`, 14, 50, 48, 24, 3, 3)}
    ${t(`<div style="height:100%;background:${Z[0]};background-image:radial-gradient(ellipse 14px 20px at 50% 50%, ${Z[3]} 98%, transparent 100%);background-size:80px 80px"></div>`, 58, 44, 32, 26, -7, 2)}
    ${t(`<div class="c" style="height:100%;background:${N[1]}">${mark("pulse", N[0], N[1], w > 1200 ? 200 : 150)}</div>`, 30, 72, 34, 20, -3, 4)}
    <div class="abs" style="left:46%;top:44%;z-index:6"><svg width="48" height="48" viewBox="0 0 24 24"><path d="M4.2 2.6 19.6 10a.6.6 0 0 1-.05 1.1l-6.3 2.2a1 1 0 0 0-.6.58l-2.5 6.1a.6.6 0 0 1-1.12-.04L3.4 3.4a.6.6 0 0 1 .8-.8Z" fill="#ff4fa3" stroke="#fff" stroke-width="1.4"/></svg><span style="display:inline-block;margin-top:28px;margin-left:-6px;padding:6px 14px;border-radius:4px 14px 14px 14px;background:#ff4fa3;color:#fff;font-size:24px;font-weight:600;vertical-align:top">لوحة</span></div>`,
    "",
    "#f2f1ed",
  );
}

function bannerIdentity() {
  return identity("rokn", 0).replace(caption(0, BRANDS.rokn.en), "");
}

function bannerFiles() {
  return socialTemplates(0).replace(caption(0, "TEMPLATES"), "");
}

function about() {
  return page(
    `<div class="abs dots" style="inset:0"></div>
    <div class="abs sh" style="left:8%;top:10%;width:52%;height:46%;border-radius:20px;overflow:hidden;transform:rotate(-4deg)"><div class="c" style="height:100%;background:${BRANDS.qamra.c[0]}">${lockup("qamra", { fg: "#fff", bg: BRANDS.qamra.c[0], size: 0.6 })}</div></div>
    <div class="abs sh" style="right:8%;top:16%;width:34%;height:36%;border-radius:20px;overflow:hidden;transform:rotate(5deg)"><div class="c" style="height:100%;background:${BRANDS.waraqa.c[1]}">${mark("leaf", BRANDS.waraqa.c[0], BRANDS.waraqa.c[1], 200)}</div></div>
    <div class="abs sh" style="left:20%;bottom:10%;width:62%;height:34%;border-radius:20px;overflow:hidden;transform:rotate(2deg);background:#fff;padding:40px">
      <div class="mono" style="font-size:20px;color:#999">MOODBOARD — 2026</div>
      <div style="display:flex;gap:16px;margin-top:30px">${["#ff6a2b", "#3b2bff", "#c6ff3a", "#ff7eb6", "#14532d", "#8b6cf0"].map((c) => `<div style="flex:1;aspect-ratio:1;border-radius:14px;background:${c}"></div>`).join("")}</div>
      <div style="font-family:'Alexandria';font-weight:800;font-size:64px;margin-top:30px;color:#111">نرسم الفكرة<span style="color:#2f5bff">.</span></div></div>`,
    "",
    "#f2f1ed",
  );
}

// ─── Jobs ────────────────────────────────────────────────────────────────────

const P = (key, html) => ({ key, group: "products", html, w: 1200, h: 1600 });
const jobs = [
  P("logo-basic", () => logoBoard("habba", 1)),
  P("logo-basic-2", () => logoVariants("habba", 1)),
  P("logo-pro", () => logoBoard("madar", 2, { dark: true })),
  P("logo-pro-2", () => logoVariants("madar", 2)),
  P("logo-full", () => logoBoard("rokn", 3)),
  P("logo-full-2", () => stationery("rokn", 3)),
  P("identity", () => identity("waraqa", 4)),
  P("identity-2", () => stationery("waraqa", 4)),
  P("guidelines", () => guidelines("qamra", 5)),
  P("cards", () => cards("zeitoun", 6)),
  P("social-12", () => socialGrid("habba", 7, 3)),
  P("social-12-2", () => socialGrid("sahab", 7, 3, 6)),
  P("social-30", () => socialGrid("qamra", 8, 4)),
  P("highlights", () => highlights("habba", 9)),
  P("thumbnails", () => thumbnails(10)),
  P("packaging", () => packaging("zeitoun", 11)),
  P("packaging-2", () => packaging("zeitoun", 11, { flat: true })),
  P("label", () => label("habba", 12)),
  P("menu", () => menu("sahab", 13)),
  P("profile", () => profile("rokn", 14)),
  P("landing", () => landing("madar", 15)),
  P("landing-2", () => landing("madar", 15, { phoneOnly: true })),
  P("app", () => app("nabd", 16)),
  P("app-2", () => app("nabd", 16, { alt: true })),
  P("deck", () => deck("madar", 17)),
  P("logo-motion", () => logoMotion("qamra", 18)),
  P("storyboard", () => storyboard(19)),
  P("social-templates", () => socialTemplates(20)),
  P("mockups", () => mockups(21)),
  P("icons", () => icons(22)),
  P("stories", () => stories(23)),
  ...BANNERS.flatMap((b) => {
    const draw = { "banner-studio": bannerStudio, "banner-identity": bannerIdentity, "banner-files": bannerFiles }[b.key];
    return [
      { key: b.key, group: "banners", html: () => draw(1500, 1700), w: 1500, h: 1700 },
      { key: `${b.key}-tall`, group: "banners", html: () => draw(1000, 1400), w: 1000, h: 1400 },
    ];
  }),
  { key: "about", group: "misc", html: about, w: 1400, h: 1750 },
].filter((j) => !ONLY || ONLY.includes(j.key));

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
const run = Date.now().toString(36);

async function upload(file, key) {
  const fd = new FormData();
  fd.append("file", new Blob([await readFile(file)], { type: "image/png" }), `${key}.png`);
  fd.append("upload_preset", preset);
  fd.append("folder", "casho/uploads/showcase-lawha");
  fd.append("public_id", `${key}-${run}`);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: fd, signal: AbortSignal.timeout(90_000) });
  const data = await res.json().catch(() => null);
  if (!res.ok || typeof data?.secure_url !== "string") throw new Error(`${key}: ${data?.error?.message ?? res.status}`);
  return data.secure_url.replace("/image/upload/", "/image/upload/f_auto,q_auto/");
}

await mkdir(OUT, { recursive: true });
if (UPLOAD && (!cloud || !preset)) throw new Error("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME / _UPLOAD_PRESET missing");

const manifestPath = path.join(here, "images.json");
const manifest = UPLOAD ? JSON.parse(await readFile(manifestPath, "utf8").catch(() => "{}")) : {};
const browser = await chromium.launch();
try {
  const tab = await browser.newPage({ deviceScaleFactor: 1 });
  for (const job of jobs) {
    await tab.setViewportSize({ width: job.w, height: job.h });
    await tab.setContent(await job.html(), { waitUntil: "networkidle" });
    await tab.evaluate(() => document.fonts.ready);
    const file = path.join(OUT, `${job.key}.png`);
    await tab.screenshot({ path: file, type: "png" });
    if (UPLOAD) {
      const url = await upload(file, job.key);
      (manifest[job.group] ??= {})[job.key] = url;
    }
    process.stdout.write(`${job.key} `);
  }
} finally {
  await browser.close();
}
if (UPLOAD) await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
console.log(`\n${jobs.length} images → ${OUT}${UPLOAD ? ` (uploaded, ${path.relative(process.cwd(), manifestPath)})` : ""}`);
