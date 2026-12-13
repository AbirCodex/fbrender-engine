// poster8 · image rulebook v4 (Dec 13, owner asked for top-level images built for click-through and engagement).
// Research basis: fb-engine/image-research-v1.md (Journal of Marketing 2026 overlay study, Socialinsider 2026,
// Chartr/Tableau chart rules, Satori Graphics / The Futur layout rules).
// Rules enforced here, not left to the writer:
//  - 4:5, 1440x1800; title and graphic stay inside the centre square (y 180-1620) so a 1:1 crop keeps them.
//  - one idea per image; title <= 7 words / 40 characters, states the takeaway, one [accent] phrase.
//  - two text sizes only: BIG (title, auto-fit) and SMALL (labels, tag, source, brand line).
//  - two fonts per Page; one accent colour on neutral; text contrast >= 4.5:1, checked before render.
//  - busy graphic (UI, screenshot) -> smaller title at the top edge; simple graphic -> big title, centred.
//  - a number on the image carries a source line; logos only of the company the post is about.
//  - list / how-to posts become an album: cover + one step per slide + closing question.
const fs = require("fs");
const path = require("path");
const assets = require("./assets");

const W = 1440, H = 1800, M = 104, SAFE_TOP = 180, SAFE_BOT = 1620;
const SMALL = 42; // the one small text size
const FONTS = path.join(__dirname, "..", "node_modules", "@fontsource");

// Page families: same layout language every day so followers know the Page before reading the name.
const FAMILY = {
  EN: {
    fonts: [["Bricolage Grotesque", "bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2", 800], ["Manrope", "manrope/files/manrope-latin-700-normal.woff2", 700]],
    big: "'Bricolage Grotesque',sans-serif", small: "'Manrope',sans-serif", ls: "-.035em", lh: 1.0,
    themes: [
      { name: "navy", bg: "#0B1020", bg2: "#141B36", fg: "#F5F7FF", mute: "#8C96B8", card: "#1A2244", accents: ["#5B8CFF", "#C6F432", "#FF7A59"] },
      { name: "paper", bg: "#F4F1EA", bg2: "#FFFFFF", fg: "#111522", mute: "#5E6475", card: "#FFFFFF", accents: ["#2448E8", "#D9381E", "#0A7D5A"] },
    ],
    brand: "Abir AdCode Lab",
  },
  BN: {
    fonts: [["Anek Bangla", "anek-bangla/files/anek-bangla-bengali-800-normal.woff2", 800], ["Anek Bangla", "anek-bangla/files/anek-bangla-latin-800-normal.woff2", 800], ["Hind Siliguri", "hind-siliguri/files/hind-siliguri-bengali-600-normal.woff2", 600], ["Hind Siliguri", "hind-siliguri/files/hind-siliguri-latin-600-normal.woff2", 600]],
    big: "'Anek Bangla',sans-serif", small: "'Hind Siliguri',sans-serif", ls: "-.005em", lh: 1.18,
    themes: [
      { name: "forest", bg: "#07140F", bg2: "#0E2A20", fg: "#F2FBF6", mute: "#8FB3A3", card: "#123528", accents: ["#3EE6A8", "#FFC23D", "#FF7A8A"] },
      { name: "cream", bg: "#FBF5E9", bg2: "#FFFFFF", fg: "#14201A", mute: "#5C6B63", card: "#FFFFFF", accents: ["#0B7A55", "#C2410C", "#1D4ED8"] },
    ],
    brand: "Abir Hassan · Ads, AI & Business Growth",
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

// Words printed on one image (source line and brand line are not counted: they are small print).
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
    if ((s.number || s.bars) && !s.source && !spec.source) errs.push(at + "a number on the image needs a source line");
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

// ---------- graphics ----------
function logoTile(name, size = 150) {
  const b = name ? assets.brand(name) : null;
  if (!b) return "";
  return `<div class="logo" style="width:${size}px;height:${size}px">${b.svg}</div>`;
}

function graphic(s, page, th) {
  if (s.ui === "checkout") { // a video ad with a product card and a buy button: "you can buy inside the ad"
    return `<div class="g ui"><div class="video"><div class="play"></div><div class="prog"><i></i></div></div>
      <div class="prod"><div class="ph"></div><div class="pl"><s style="width:70%"></s><s style="width:40%"></s></div><div class="buy">${esc(s.button || "Buy")}</div></div>
      <div class="pay"><span>G</span> Pay</div></div>`;
  }
  if (s.number) { // one big number + optional two-bar comparison: accent on the bar that tells the story
    const bars = (s.bars || []).map((b, i) => {
      const max = Math.max(...s.bars.map((x) => x.value));
      return `<div class="bar${b.hi ? " hi" : ""}"><b style="height:${Math.round((b.value / max) * 100)}%"><span>${esc(bnDigits(page, b.text || b.value))}</span></b><i>${esc(b.label)}</i></div>`;
    }).join("");
    return `<div class="g stat"><div class="num">${esc(bnDigits(page, s.number.prefix || ""))}${esc(bnDigits(page, s.number.value))}<small>${esc(bnDigits(page, s.number.suffix || ""))}</small></div>${bars ? `<div class="bars">${bars}</div>` : ""}</div>`;
  }
  if (s.vs) {
    return `<div class="g vs"><div class="bad"><div class="mk">✕</div><p>${esc(s.vs.bad)}</p></div><div class="good"><div class="mk">✓</div><p>${esc(s.vs.good)}</p></div></div>`;
  }
  if (s.step) { // album inner slide: big step number + one idea + an icon that shows it
    const icon = s.icon ? assets.idea(s.icon) : "";
    return `<div class="g step"><div class="sn">${bnDigits(page, s.step)}</div><div class="ic">${icon}</div></div>`;
  }
  if (s.icon) return `<div class="g hero"><div class="ic">${assets.idea(s.icon)}</div></div>`;
  return "";
}

// busy = the graphic has its own details (UI, screenshot), so the title steps back to the top edge
const BUSY = (s) => !!(s.ui || s.screenshot);

function html(spec, s, idx, opts) {
  const page = spec.page === "BN" ? "BN" : "EN";
  const F = FAMILY[page];
  const { t, a, accentText } = opts.theme;
  const busy = BUSY(s);
  const faces = F.fonts.map(([fam, file, w]) => {
    try { return `@font-face{font-family:'${fam}';src:url('data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, file)).toString("base64")}') format('woff2');font-weight:${w}}`; } catch { return ""; }
  }).join("\n");
  const total = (spec.slides || [spec]).length;
  const source = s.source || (idx === 0 || total === 1 ? spec.source : "");
  const top = [
    s.logo || spec.logo ? logoTile(s.logo || spec.logo, 132) : "",
    s.tag ? `<div class="tag">${esc(s.tag)}</div>` : "",
  ].join("");
  const counter = total > 1 ? `<div class="count">${bnDigits(page, idx + 1)} / ${bnDigits(page, total)}</div>` : "";
  return `<!doctype html><html lang="${page === "BN" ? "bn" : "en"}"><head><meta charset="utf-8"><style>
${faces}
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:${t.bg};--bg2:${t.bg2};--fg:${t.fg};--mute:${t.mute};--card:${t.card};--a:${a};--at:${accentText ? a : t.fg}}
body{width:${W}px;height:${H}px;overflow:hidden;background:radial-gradient(1500px 1200px at 15% 0%,var(--bg2),var(--bg) 70%);color:var(--fg);font-family:${F.small};-webkit-font-smoothing:antialiased}
.small{font:600 ${SMALL}px/1.2 ${F.small}}
#top{position:absolute;left:${M}px;right:${M}px;top:${SAFE_TOP}px;display:flex;align-items:center;gap:28px}
.logo{display:grid;place-items:center;border-radius:36px;background:#fff;padding:22px;box-shadow:0 18px 50px -20px rgba(0,0,0,.45)}
.logo svg{width:100%;height:100%}
.tag{font:700 ${SMALL}px/1 ${F.small};letter-spacing:.06em;text-transform:uppercase;padding:18px 28px;border-radius:999px;background:var(--a);color:${contrast("#111111", a) >= contrast("#FFFFFF", a) ? "#111" : "#fff"}}
.count{position:absolute;right:${M}px;top:${SAFE_TOP + 30}px;font:700 ${SMALL}px/1 ${F.small};color:var(--mute)}
#main{position:absolute;left:${M}px;right:${M}px;top:${busy ? SAFE_TOP + 170 : SAFE_TOP + (top ? 180 : 40)}px;bottom:${H - SAFE_BOT}px;display:flex;flex-direction:${!busy && opts.flip ? "column-reverse" : "column"};justify-content:${busy ? "flex-start" : "center"};gap:${busy ? 56 : 80}px;${s.center ? "align-items:center;text-align:center;" : ""}}
h1{font:800 ${busy ? 104 : 132}px/${F.lh} ${F.big};letter-spacing:${F.ls};text-wrap:balance}
h1 .k{font-style:normal;color:var(--at);${accentText ? "" : "box-shadow:inset 0 -.22em 0 var(--a);"}}
.g{position:relative;width:100%}
.ui{display:grid;grid-template-columns:1fr;gap:28px}
.video{height:440px;border-radius:40px;background:linear-gradient(135deg,#1c1c1c,#3a3a3a);position:relative;overflow:hidden}
.play{position:absolute;left:50%;top:44%;width:150px;height:104px;margin:-52px 0 0 -75px;border-radius:30px;background:#FF0033}
.play::after{content:"";position:absolute;left:58px;top:28px;border-left:44px solid #fff;border-top:24px solid transparent;border-bottom:24px solid transparent}
.prog{position:absolute;left:0;right:0;bottom:0;height:12px;background:rgba(255,255,255,.25)}.prog i{display:block;width:38%;height:100%;background:#FF0033}
.prod{display:flex;align-items:center;gap:30px;padding:30px;border-radius:36px;background:var(--card);border:2px solid color-mix(in srgb,var(--fg) 12%,transparent);box-shadow:0 30px 70px -30px rgba(0,0,0,.5)}
.ph{width:150px;height:150px;border-radius:26px;background:linear-gradient(135deg,var(--a),color-mix(in srgb,var(--a) 40%,#fff))}
.pl{flex:1;display:flex;flex-direction:column;gap:20px}.pl s{display:block;height:24px;border-radius:12px;background:color-mix(in srgb,var(--fg) 22%,transparent)}
.buy{font:800 ${SMALL}px/1 ${F.small};padding:30px 40px;border-radius:24px;background:var(--a);color:${contrast("#111111", a) >= contrast("#FFFFFF", a) ? "#111" : "#fff"}}
.pay{align-self:flex-end;justify-self:end;font:700 ${SMALL}px/1 ${F.small};color:var(--mute)}.pay span{color:var(--fg)}
.stat{display:flex;align-items:flex-end;gap:70px}
.num{font:800 330px/.82 ${F.big};letter-spacing:-.05em;color:var(--at)}.num small{font-size:.42em;margin-left:6px}
.bars{flex:1;height:420px;display:flex;align-items:flex-end;gap:36px}
.bar{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:18px}
.bar b{width:100%;border-radius:24px 24px 8px 8px;background:color-mix(in srgb,var(--fg) 20%,transparent);display:flex;justify-content:center;align-items:flex-start;padding-top:18px}
.bar.hi b{background:var(--a)}
.bar b span,.bar i{font:700 ${SMALL}px/1 ${F.small};font-style:normal}.bar.hi b span{color:${contrast("#111111", a) >= contrast("#FFFFFF", a) ? "#111" : "#fff"}}
.vs{display:grid;grid-template-columns:1fr 1fr;gap:34px}
.vs>div{aspect-ratio:1/1.05;border-radius:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;padding:30px}
.vs .mk{font:900 210px/1 system-ui,sans-serif}.vs p{font:800 ${SMALL + 14}px/1.15 ${F.big};text-align:center}
.bad{background:color-mix(in srgb,#E5484D 14%,transparent);border:4px solid #E5484D;color:${contrast("#E5484D", t.bg) >= 4.5 ? "#E5484D" : t.fg}}
.bad .mk{color:#E5484D}.good{background:color-mix(in srgb,var(--a) 16%,transparent);border:4px solid var(--a)}.good .mk{color:var(--a)}
.step{display:flex;align-items:center;justify-content:space-between}
.sn{font:800 360px/.8 ${F.big};color:var(--at);letter-spacing:-.06em}
.ic{width:400px;height:400px}.ic svg{width:100%;height:100%}
.hero{display:flex;justify-content:${s.center ? "center" : "flex-start"}}
.src{position:absolute;left:${M}px;right:${M}px;top:${SAFE_BOT + 28}px;font:600 ${SMALL - 8}px/1.2 ${F.small};color:var(--mute)}
#brand{position:absolute;left:${M}px;right:${M}px;bottom:58px;display:flex;justify-content:space-between;align-items:center;font:700 ${SMALL - 8}px/1 ${F.small};color:var(--mute)}
</style></head><body>
${top ? `<div id="top">${top}</div>` : ""}${counter}
<div id="main"><h1 class="fit" data-max="${busy ? 112 : 140}" data-min="84">${marks(bnDigits(page, s.title))}</h1>${graphic(s, page, opts.theme)}</div>
${source ? `<div class="src">${esc(page === "BN" ? "সোর্স: " : "Source: ")}${esc(bnDigits(page, source))}</div>` : ""}
<div id="brand"><span>${esc(F.brand)}</span></div>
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
  const sizes = [...document.querySelectorAll('h1,.small,.tag,.count,.src,#brand,.bar i,.bar b span,.buy,.vs p')].map((e) => parseFloat(getComputedStyle(e).fontSize));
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
