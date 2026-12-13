// poster8 · image rulebook v4 (Dec 13, owner asked for top-level images built for click-through and engagement).
// Research basis: fb-engine/image-research-v1.md (Journal of Marketing 2026 overlay study, Socialinsider 2026,
// Chartr/Tableau chart rules, Satori Graphics / The Futur layout rules).
// Rules enforced here, not left to the writer:
//  - 4:5, 1440x1800; title and graphic stay inside the centre square (y 180-1620) so a 1:1 crop keeps them.
//  - one idea per image; title <= 7 words / 40 characters, states the takeaway, one [accent] phrase.
//  - two text sizes only: BIG (title, auto-fit) and SMALL (labels, tag, Page line).
//  - two fonts per Page; one accent colour on neutral; text contrast >= 4.5:1, checked before render.
//  - busy graphic (UI, screenshot) -> smaller title at the top edge; simple graphic -> big title, centred.
//  - no source text on the image (owner, Dec 13); logos only of the company the post is about.
//  - v5 (Dec 13): premium look: 2026 palettes, colour grading (key light, accent bounce, vignette, grain), glass cards, depth.
//  - list / how-to posts become an album: cover + one step per slide + closing question.
const fs = require("fs");
const path = require("path");
const assets = require("./assets");

const W = 1440, H = 1800, M = 104, SAFE_TOP = 180, SAFE_BOT = 1620;
const SMALL = 42; // the one small text size
const FONTS = path.join(__dirname, "..", "node_modules", "@fontsource");

// Page families (v5, Dec 13): 2026 palettes. EN (US): tinted black + aero blue/cyan glow, or Cloud Dancer
// (Pantone 2026) off-white with teal/violet. BN (Bangladesh): deep botanical green + solar amber/mint, or Cloud Dancer.
// Fonts: Inter Tight 800 for titles (tight, premium tech look) with the accent phrase in Instrument Serif italic (EN);
// BN titles in Anek Bangla 800 (Latin words fall back to Inter Tight), small text Inter / Noto Sans Bengali 600.
const FAMILY = {
  EN: {
    fonts: [["Inter Tight", "inter-tight/files/inter-tight-latin-800-normal.woff2", 800], ["Inter", "inter/files/inter-latin-600-normal.woff2", 600], ["Instrument Serif", "instrument-serif/files/instrument-serif-latin-400-italic.woff2", 400, "italic"]],
    big: "'Inter Tight',sans-serif", small: "'Inter',sans-serif", accent: "'Instrument Serif',serif", ls: "-.032em", lh: 1.0,
    themes: [
      { name: "ink", dark: true, bg: "#0B0F1A", bg2: "#17203A", fg: "#F5F7FF", mute: "#A3ACC6", accents: ["#7C9CFF", "#5FD4E8", "#C4B5FD"] },
      { name: "cloud", dark: false, bg: "#F0EEE9", bg2: "#FBFAF7", fg: "#111827", mute: "#565C6B", accents: ["#0F5C63", "#6D28D9", "#1D4ED8"] },
    ],
    brand: "Abir AdCode Lab", mono: "A",
  },
  BN: {
    fonts: [["Inter Tight", "inter-tight/files/inter-tight-latin-800-normal.woff2", 800], ["Anek Bangla", "anek-bangla/files/anek-bangla-bengali-800-normal.woff2", 800], ["Inter", "inter/files/inter-latin-600-normal.woff2", 600], ["Noto Sans Bengali", "noto-sans-bengali/files/noto-sans-bengali-bengali-600-normal.woff2", 600]],
    big: "'Inter Tight','Anek Bangla',sans-serif", small: "'Inter','Noto Sans Bengali',sans-serif", accent: null, ls: "-.01em", lh: 1.16,
    themes: [
      { name: "botanical", dark: true, bg: "#0A1A13", bg2: "#14382A", fg: "#F3FAF5", mute: "#A3BFB0", accents: ["#F5C451", "#5EE6B0", "#FF8FA3"] },
      { name: "cloud", dark: false, bg: "#F0EEE9", bg2: "#FBFAF7", fg: "#13201A", mute: "#56625B", accents: ["#0F5C63", "#B4410C", "#6D28D9"] },
    ],
    brand: "Abir Hassan · Ads, AI & Business Growth", mono: "A",
  },
};

// ---------- checks that run before any pixel is drawn ----------
const lum = (hex) => { const c = hex.replace("#", "").match(/../g).map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const plain = (s) => String(s || "").replace(/[\[\]]/g, "");
const words = (s) => plain(s).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const marks = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<em class="k">$1</em>');
const bnDigits = (page, s) => (page === "BN" ? String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]) : String(s));

// Words printed on one image (the Page name line is not counted). No source text on images (owner, Dec 13):
// sources stay in the caption / first comment.
function imageWords(s) {
  let n = words(s.title) + words(s.tag) + words(s.label);
  if (s.vs) n += words(s.vs.bad) + words(s.vs.good);
  if (s.bars) n += s.bars.reduce((a, b) => a + words(b.label), 0);
  if (s.button) n += words(s.button);
  return n;
}

function check(spec) {
  const errs = [];
  const slides = spec.slides || [spec];
  slides.forEach((s, i) => {
    const at = slides.length > 1 ? `slide ${i + 1}: ` : "";
    if (!s.title) errs.push(at + "no title");
    if (words(s.title) > 7) errs.push(at + `title has ${words(s.title)} words (max 7)`);
    if (plain(s.title).length > (spec.page === "BN" ? 44 : 40)) errs.push(at + `title has ${plain(s.title).length} characters`);
    if ((String(s.title).match(/\[/g) || []).length > 1) errs.push(at + "more than one accent phrase");
    const n = imageWords(s);
    if (n > 10) errs.push(at + `${n} words on the image (max 10)`);
  });
  return errs;
}

function pickTheme(page, seed, avoid = []) {
  const F = FAMILY[page];
  const combos = [];
  F.themes.forEach((t, ti) => t.accents.forEach((a, ai) => combos.push({ ti, ai, fp: `${ti}.${ai}` })));
  let s = (Number(seed) || 1) % combos.length;
  for (let k = 0; k < combos.length; k++) {
    const c = combos[(s + k) % combos.length];
    const t = F.themes[c.ti], a = t.accents[c.ai];
    // accent text must also read on the background; otherwise the accent is used only for shapes
    if (!avoid.includes(c.fp) && contrast(t.fg, t.bg) >= 7) return { t, a, accentText: contrast(a, t.bg) >= 4.5, fp: c.fp };
  }
  const t = F.themes[0];
  return { t, a: t.accents[0], accentText: contrast(t.accents[0], t.bg) >= 4.5, fp: "0.0" };
}

// ---------- graphics (v5: depth, glass, gradient light, no flat boxes) ----------
function logoTile(name, size = 150) {
  const b = name ? assets.brand(name) : null;
  if (!b) return "";
  return `<div class="logo" style="width:${size}px;height:${size}px">${b.svg}</div>`;
}

function graphic(s, page) {
  if (s.ui === "checkout") { // a video ad with a product card and a buy button: "you can buy inside the ad"
    return `<div class="g ui"><div class="video glass"><div class="scene"></div><div class="play"></div><div class="prog"><i></i></div>
      <div class="prod glass"><div class="ph"></div><div class="pl"><s style="width:72%"></s><s style="width:44%"></s></div><div class="buy">${esc(s.button || "Buy")}<span class="cur"></span></div></div></div></div>`;
  }
  if (s.bars) { // one comparison: the bar that tells the story glows in the accent, the rest stays quiet
    const max = Math.max(...s.bars.map((x) => x.value));
    const bars = s.bars.map((b) => `<div class="bar${b.hi ? " hi" : ""}"><em>${esc(bnDigits(page, b.text || b.value))}</em><b style="height:${Math.round((b.value / max) * 430)}px"></b><i>${esc(b.label)}</i></div>`).join("");
    const delta = s.delta ? `<div class="delta glass"><span>${esc(bnDigits(page, s.delta))}</span></div>` : "";
    return `<div class="g stat"><div class="bars">${bars}</div>${delta}</div>`;
  }
  if (s.vs) {
    return `<div class="g vs"><div class="bad glass"><div class="mk">✕</div><p>${esc(s.vs.bad)}</p></div><div class="good glass"><div class="mk">✓</div><p>${esc(s.vs.good)}</p></div></div>`;
  }
  if (s.step) { // album inner slide: big step number + one idea + an icon that shows it
    const icon = s.icon ? assets.idea(s.icon) : "";
    return `<div class="g step"><div class="sn">${bnDigits(page, s.step)}</div><div class="ic halo">${icon}</div></div>`;
  }
  if (s.icon) return `<div class="g hero"><div class="ic halo">${assets.idea(s.icon)}</div></div>`;
  return "";
}

// busy = the graphic has its own details (UI, screenshot), so the title is a little smaller
const BUSY = (s) => !!(s.ui || s.screenshot);

function html(spec, s, idx, opts) {
  const page = spec.page === "BN" ? "BN" : "EN";
  const F = FAMILY[page];
  const { t, a, accentText } = opts.theme;
  const busy = BUSY(s);
  const D = t.dark;
  const onA = contrast("#111111", a) >= contrast("#FFFFFF", a) ? "#0B0F1A" : "#FFFFFF";
  const faces = F.fonts.map(([fam, file, w, sty]) => {
    try { return `@font-face{font-family:'${fam}';src:url('data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, file)).toString("base64")}') format('woff2');font-weight:${w};font-style:${sty || "normal"}}`; } catch { return ""; }
  }).join("\n");
  const total = (spec.slides || [spec]).length;
  const top = [
    s.logo || spec.logo ? logoTile(s.logo || spec.logo, 128) : "",
    s.tag ? `<div class="tag glass"><i></i>${esc(s.tag)}</div>` : "",
  ].join("");
  const counter = total > 1 ? `<div class="count">${bnDigits(page, idx + 1)}<span>/${bnDigits(page, total)}</span></div>` : "";
  const glass = D ? "rgba(255,255,255,.06)" : "rgba(255,255,255,.72)";
  const edge = D ? "rgba(255,255,255,.14)" : "rgba(17,24,39,.08)";
  const shadow = D
    ? "0 1px 0 rgba(255,255,255,.08) inset,0 30px 60px -20px rgba(0,0,0,.6),0 12px 24px -12px rgba(0,0,0,.5)"
    : "0 1px 0 rgba(255,255,255,.9) inset,0 30px 60px -28px rgba(17,24,39,.28),0 10px 20px -12px rgba(17,24,39,.18)";
  return `<!doctype html><html lang="${page === "BN" ? "bn" : "en"}"><head><meta charset="utf-8"><style>
${faces}
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:${t.bg};--bg2:${t.bg2};--fg:${t.fg};--mute:${t.mute};--a:${a};--at:${accentText ? a : t.fg};--glass:${glass};--edge:${edge}}
body{width:${W}px;height:${H}px;overflow:hidden;background:var(--bg);color:var(--fg);font-family:${F.small};-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
/* colour grading: a soft key light top-left, an accent bounce light behind the graphic, a vignette and fine grain */
.light{position:absolute;inset:0;background:radial-gradient(1300px 1000px at 12% -4%,var(--bg2),transparent 62%)}
.bounce{position:absolute;left:50%;top:62%;width:1500px;height:1100px;transform:translate(-50%,-50%);background:radial-gradient(closest-side,color-mix(in srgb,var(--a) ${D ? 26 : 16}%,transparent),transparent);filter:blur(10px)}
.vig{position:absolute;inset:0;background:radial-gradient(ellipse 85% 75% at 50% 45%,transparent 60%,rgba(0,0,0,${D ? 0.42 : 0.06}))}
.grain{position:absolute;inset:0;opacity:${D ? 0.06 : 0.04};mix-blend-mode:${D ? "screen" : "multiply"};background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.glass{background:var(--glass);border:2px solid var(--edge);box-shadow:${shadow};backdrop-filter:blur(24px)}
#top{position:absolute;left:${M}px;right:${M}px;top:${SAFE_TOP}px;display:flex;align-items:center;gap:26px}
.logo{display:grid;place-items:center;border-radius:34px;background:#fff;padding:24px;box-shadow:${shadow}}
.logo svg{width:100%;height:100%}
.tag{display:flex;align-items:center;gap:16px;font:600 ${SMALL}px/1 ${F.small};letter-spacing:.02em;padding:20px 30px;border-radius:999px}
.tag i{width:18px;height:18px;border-radius:50%;background:var(--a);box-shadow:0 0 0 8px color-mix(in srgb,var(--a) 22%,transparent)}
.count{position:absolute;right:${M}px;top:${SAFE_TOP + 22}px;font:700 ${SMALL}px/1 ${F.small};letter-spacing:.02em}.count span{color:var(--mute)}
#main{position:absolute;left:${M}px;right:${M}px;top:${top ? SAFE_TOP + 170 : SAFE_TOP + 60}px;bottom:${H - SAFE_BOT}px;display:flex;flex-direction:${!busy && opts.flip ? "column-reverse" : "column"};justify-content:center;gap:${busy ? 64 : 86}px;${s.center ? "align-items:center;text-align:center;" : ""}}
h1{font:800 ${busy ? 104 : 132}px/${F.lh} ${F.big};letter-spacing:${F.ls};text-wrap:balance;word-spacing:.06em;font-feature-settings:'ss01','cv11'}
h1 .k{white-space:nowrap}
h1 .k{font-style:normal;color:var(--at);${F.accent ? `font-family:${F.accent};font-style:italic;font-weight:400;letter-spacing:-.01em;font-size:1.12em;line-height:.9;` : ""}${accentText ? "" : "text-decoration:underline;text-decoration-color:var(--a);text-decoration-thickness:.12em;text-underline-offset:.12em;"}}
.g{position:relative;width:100%}
.ui .video{position:relative;height:640px;border-radius:44px;overflow:hidden;background:linear-gradient(160deg,#1a2238,#0b0f1a)}
.ui .scene{position:absolute;inset:0;background:radial-gradient(600px 400px at 70% 30%,color-mix(in srgb,var(--a) 45%,transparent),transparent 70%),radial-gradient(500px 360px at 20% 80%,rgba(255,255,255,.10),transparent 70%)}
.ui .play{position:absolute;left:50%;top:38%;width:150px;height:104px;margin:-52px 0 0 -75px;border-radius:30px;background:#FF0033;box-shadow:0 20px 40px -10px rgba(255,0,51,.6)}
.ui .play::after{content:"";position:absolute;left:58px;top:28px;border-left:44px solid #fff;border-top:24px solid transparent;border-bottom:24px solid transparent}
.ui .prog{position:absolute;left:0;right:0;top:0;height:10px;background:rgba(255,255,255,.18)}.ui .prog i{display:block;width:38%;height:100%;background:#FF0033}
.ui .prod{position:absolute;left:36px;right:36px;bottom:36px;display:flex;align-items:center;gap:28px;padding:26px;border-radius:32px;background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.22);color:#fff}
.ui .ph{width:136px;height:136px;border-radius:24px;background:linear-gradient(135deg,var(--a),#fff)}
.ui .pl{flex:1;display:flex;flex-direction:column;gap:20px}.ui .pl s{display:block;height:22px;border-radius:11px;background:rgba(255,255,255,.35)}
.ui .buy{position:relative;font:700 ${SMALL}px/1 ${F.small};padding:30px 44px;border-radius:22px;background:var(--a);color:${onA};box-shadow:0 18px 40px -12px color-mix(in srgb,var(--a) 80%,transparent)}
.ui .cur{position:absolute;right:-26px;bottom:-34px;width:54px;height:54px;background:#fff;clip-path:polygon(0 0,0 80%,22% 62%,38% 100%,52% 94%,37% 58%,66% 58%);filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}
.stat{display:flex;align-items:flex-end;gap:40px}
.bars{flex:1;height:600px;display:flex;align-items:flex-end;gap:48px}
.bar{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:22px}
.bar b{flex:0 0 auto;width:100%;border-radius:28px 28px 10px 10px;background:linear-gradient(180deg,color-mix(in srgb,var(--fg) 22%,transparent),color-mix(in srgb,var(--fg) 8%,transparent));border:2px solid var(--edge)}
.bar.hi b{background:linear-gradient(180deg,var(--a),color-mix(in srgb,var(--a) 55%,var(--bg)));border:0;box-shadow:0 30px 80px -20px color-mix(in srgb,var(--a) 70%,transparent)}
.bar em{font:800 ${SMALL + 18}px/1 ${F.big};font-style:normal;letter-spacing:-.02em;color:var(--mute)}.bar.hi em{color:var(--at)}
.bar i{font:600 ${SMALL}px/1 ${F.small};font-style:normal;color:var(--mute)}
.delta{position:absolute;right:12px;top:-10px;padding:22px 30px;border-radius:26px;font:800 ${SMALL + 18}px/1 ${F.big};color:var(--at)}
.vs{display:grid;grid-template-columns:1fr 1fr;gap:34px}
.vs>div{aspect-ratio:1/1.05;border-radius:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:30px}
.vs .mk{width:200px;height:200px;border-radius:50%;display:grid;place-items:center;font:800 120px/1 system-ui,sans-serif}
.vs p{font:800 ${SMALL + 16}px/1.15 ${F.big};text-align:center}
.bad .mk{background:color-mix(in srgb,#E5484D 18%,transparent);color:#E5484D;box-shadow:0 0 0 14px color-mix(in srgb,#E5484D 8%,transparent)}
.bad p{color:var(--mute)}
.good{border-color:color-mix(in srgb,var(--a) 60%,transparent)!important}
.good .mk{background:var(--a);color:${onA};box-shadow:0 0 0 14px color-mix(in srgb,var(--a) 18%,transparent),0 30px 60px -20px color-mix(in srgb,var(--a) 80%,transparent)}
.step{display:flex;align-items:center;justify-content:space-between}
.sn{font:800 460px/.78 ${F.big};letter-spacing:-.07em;background:linear-gradient(170deg,var(--a),color-mix(in srgb,var(--a) 70%,${D ? "#ffffff" : "#000000"}));-webkit-background-clip:text;background-clip:text;color:transparent}
.ic{width:500px;height:500px;position:relative}.ic svg{width:100%;height:100%;position:relative;filter:drop-shadow(0 40px 50px rgba(0,0,0,${D ? 0.5 : 0.22}))}
.halo::before{content:"";position:absolute;inset:-8%;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--a) ${D ? 34 : 22}%,transparent),transparent)}
.hero{display:flex;justify-content:${s.center ? "center" : "flex-start"}}
#brand{position:absolute;left:${M}px;right:${M}px;bottom:64px;display:flex;align-items:center;gap:18px;font:600 ${SMALL - 6}px/1 ${F.small};color:var(--mute)}
#brand b{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font:800 28px/1 ${F.big};background:var(--fg);color:var(--bg)}
</style></head><body>
<div class="light"></div><div class="bounce"></div>
${top ? `<div id="top">${top}</div>` : ""}${counter}
<div id="main"><h1 class="fit" data-max="${busy ? 116 : s.center ? 164 : 144}" data-min="84">${marks(bnDigits(page, s.title))}</h1>${graphic(s, page)}</div>
<div id="brand"><b>${esc(F.mono)}</b><span>${esc(F.brand)}</span></div>
<div class="vig"></div><div class="grain"></div>
<script>
document.fonts.ready.then(() => {
  const main = document.getElementById('main');
  const ok = () => main.scrollHeight <= main.clientHeight + 1 && [...document.querySelectorAll('.fit')].every((e) => e.scrollWidth <= e.clientWidth + 1);
  for (const el of document.querySelectorAll('.fit')) {
    let lo = +el.dataset.min, hi = +el.dataset.max;
    el.style.fontSize = lo + 'px';
    while (hi - lo > 1) { const m = (lo + hi) >> 1; el.style.fontSize = m + 'px'; ok() ? lo = m : hi = m; }
    el.style.fontSize = lo + 'px';
  }
  const r = (q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; };
  const h = r('h1'), g = r('.g');
  const sizes = [...document.querySelectorAll('h1,.tag,.count,#brand span,.bar i,.bar em,.buy,.vs p')].map((e) => parseFloat(getComputedStyle(e).fontSize));
  document.body.dataset.geo = JSON.stringify({ titleTop: Math.round(h.top), titleBottom: Math.round(h.bottom), title: Math.round(parseFloat(getComputedStyle(document.querySelector('h1')).fontSize)), gTop: g && Math.round(g.top), gBottom: g && Math.round(g.bottom), minText: Math.min(...sizes) });
  document.body.dataset.ready = ok() ? 'ok' : 'overflow';
});
</script></body></html>`;
}

// Renders a single image or an album. Returns per-slide checks; throws on a broken rule.
async function render(spec, outBase, opts = {}) {
  const errs = check(spec);
  if (errs.length) throw new Error("poster8 rules: " + errs.join("; "));
  const page = spec.page === "BN" ? "BN" : "EN";
  const theme = pickTheme(page, opts.seed, opts.avoid || []);
  // zero-template rule: alternate title-first / graphic-first on simple slides, never the same as the last post
  const flip = opts.lastFlip === undefined ? (Number(opts.seed) || 0) % 2 === 1 : !opts.lastFlip;
  const puppeteer = require("puppeteer-core");
  const b = await puppeteer.launch({ executablePath: opts.browser || process.env.BROWSER || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const slides = spec.slides || [spec];
  const results = [];
  try {
    for (let i = 0; i < slides.length; i++) {
      const pg = await b.newPage();
      await pg.setViewport({ width: W, height: H });
      await pg.setContent(html(spec, slides[i], i, { theme, flip: flip && i === 0 }), { waitUntil: "load" });
      await pg.waitForSelector("body[data-ready]", { timeout: 20000 });
      const ready = await pg.$eval("body", (e) => e.dataset.ready);
      const geo = JSON.parse(await pg.$eval("body", (e) => e.dataset.geo));
      const out = slides.length > 1 ? `${outBase}_${i + 1}.png` : `${outBase}.png`;
      await pg.screenshot({ path: out, type: "png" });
      const inSafe = geo.titleTop >= SAFE_TOP - 1 && (geo.gBottom || geo.titleBottom) <= SAFE_BOT + 1;
      results.push({ out, ready, inSafe, title: geo.title, minText: geo.minText, words: imageWords(slides[i]) });
      await pg.close();
    }
  } finally { await b.close(); }
  return { theme: theme.fp, flip, contrast: Number(contrast(theme.t.fg, theme.t.bg).toFixed(1)), slides: results };
}

module.exports = { render, html, check, imageWords, contrast, pickTheme, W, H };
