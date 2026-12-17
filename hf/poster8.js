// poster8 · image rulebook v6 (Dec 13, owner asked for top-level images built for click-through and engagement).
// Research basis: fb-engine/image-research-v1.md (Journal of Marketing 2026 overlay study, Socialinsider 2026,
// Chartr/Tableau chart rules, Satori Graphics / The Futur layout rules), image-rulebook-v6.md.
// Rules enforced here, not left to the writer:
//  - 4:5, 1440x1800; title and graphic stay inside the centre square (y 180-1620) so a 1:1 crop keeps them.
//  - one idea per image; title <= 7 words / 40 characters, states the takeaway, one [accent] phrase.
//  - two text sizes only: BIG (title, auto-fit) and SMALL (labels, tag, Page line).
//  - two fonts per Page; one accent colour on neutral; text contrast >= 4.5:1, checked before render.
//  - busy graphic (UI, screenshot) -> smaller title at the top edge; simple graphic -> big title, centred.
//  - no source text on the image (owner, Dec 13); logos only of the company the post is about.
//  - v5: 2026 palettes, colour grading (key light, accent bounce, vignette, grain), glass cards, depth.
//  - v6 (owner, Dec 13): backgrounds in 4 styles (aurora mesh, fading grid, dot field, light beam), accent phrase
//    highlighted in 4 styles (serif + hand-drawn swoosh, brush marker, tilted pill, gradient glow), richer elements
//    (icons on an orbit stage with a floor shadow, outlined step numbers, a full ad player with product card,
//    chart with grid and value chips), and GitHub repo posts with a live screenshot of the repo page.
//    Theme, background and highlight style never repeat the Page's last post (zero-template rule).
//  - list / how-to posts become an album: cover + one step per slide + closing question.
const fs = require("fs");
const path = require("path");
const assets = require("./assets");
const repoKit = require("./repo");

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
    hl: ["serif", "marker", "pill", "glow"],
  },
  BN: {
    fonts: [["Inter Tight", "inter-tight/files/inter-tight-latin-800-normal.woff2", 800], ["Anek Bangla", "anek-bangla/files/anek-bangla-bengali-800-normal.woff2", 800], ["Inter", "inter/files/inter-latin-600-normal.woff2", 600], ["Noto Sans Bengali", "noto-sans-bengali/files/noto-sans-bengali-bengali-600-normal.woff2", 600]],
    big: "'Inter Tight','Anek Bangla',sans-serif", small: "'Inter','Noto Sans Bengali',sans-serif", accent: null, ls: "-.01em", lh: 1.16,
    themes: [
      { name: "botanical", dark: true, bg: "#0A1A13", bg2: "#14382A", fg: "#F3FAF5", mute: "#A3BFB0", accents: ["#F5C451", "#5EE6B0", "#FF8FA3"] },
      { name: "cloud", dark: false, bg: "#F0EEE9", bg2: "#FBFAF7", fg: "#13201A", mute: "#56625B", accents: ["#0F5C63", "#B4410C", "#6D28D9"] },
    ],
    brand: "Abir Hassan · Ads, AI & Business Growth", mono: "A",
    hl: ["marker", "pill", "glow"],
  },
};
const BGS = ["aurora", "grid", "dots", "beam"];

// ---------- checks that run before any pixel is drawn ----------
const lum = (hex) => { const c = hex.replace("#", "").match(/../g).map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const plain = (s) => String(s || "").replace(/[\[\]]/g, "");
const words = (s) => plain(s).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// accent phrase -> <em class="k">; words joined by a hyphen (Blender-এ) never break at the hyphen
const marks = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<em class="k">$1</em>').replace(/([^\s<>"]+-[^\s<>"]+)/g, '<span style="white-space:nowrap">$1</span>');
const bnDigits = (page, s) => (page === "BN" ? String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]) : String(s));
const rnd = (seed) => { let a = (Number(seed) || 1) * 2654435761 >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const svgUrl = (svg) => `url("data:image/svg+xml;utf8,${svg.replace(/#/g, "%23").replace(/"/g, "'")}")`;

// Words printed on one image (the Page name line is not counted). No source text on images (owner, Dec 13):
// sources stay in the caption / first comment. A repo screenshot is a picture of the page, not our text; its two
// number chips count.
function imageWords(s) {
  let n = words(s.title) + words(s.tag) + words(s.label);
  if (s.vs) n += words(s.vs.bad) + words(s.vs.good);
  if (s.bars) n += s.bars.reduce((a, b) => a + words(b.label), 0);
  if (s.button) n += words(s.button);
  if (s.ui === "repo") n += 2;
  if (s.number) n += 1 + words(s.number.label);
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
    if (s.ui === "repo" && !repoKit.parse(s.repo || spec.repo)) errs.push(at + "repo post without owner/name");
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
    const a2 = t.accents[(c.ai + 1) % t.accents.length];
    // accent text must also read on the background; otherwise the accent is used only for shapes
    if (!avoid.includes(c.fp) && contrast(t.fg, t.bg) >= 7) return { t, a, a2, accentText: contrast(a, t.bg) >= 4.5, glowOk: contrast(a, t.bg) >= 4.5 && contrast(a2, t.bg) >= 4.5, fp: c.fp };
  }
  const t = F.themes[0];
  return { t, a: t.accents[0], a2: t.accents[1], accentText: contrast(t.accents[0], t.bg) >= 4.5, glowOk: false, fp: "0.0" };
}

// background and highlight style: rotate by seed, never the same as the Page's last post
function pickStyle(list, seed, avoid = [], ok = () => true) {
  for (let k = 0; k < list.length; k++) { const v = list[(Number(seed || 0) + k) % list.length]; if (!avoid.includes(v) && ok(v)) return v; }
  return list.find(ok) || list[0];
}

// ---------- backgrounds (v6) ----------
function background(style, theme, seed) {
  const { t, a, a2 } = theme, D = t.dark, r = rnd(seed);
  const key = `<div class="light"></div>`;
  if (style === "aurora") { // soft mesh of three blurred colour fields, placed differently every post
    const blob = (c, x, y, w, op) => `<i class="blob" style="left:${x}%;top:${y}%;width:${w}px;height:${Math.round(w * 0.8)}px;background:radial-gradient(closest-side,color-mix(in srgb,${c} ${op}%,transparent),transparent)"></i>`;
    return key + blob(a, 8 + r() * 30, 52 + r() * 18, 1300, D ? 46 : 30) + blob(a2, 55 + r() * 25, 8 + r() * 20, 1100, D ? 34 : 22) + blob(t.bg2, 30 + r() * 30, 30 + r() * 20, 900, 90);
  }
  if (style === "grid") { // a fine grid that fades out from the centre, with the accent glowing under it
    return key + `<div class="bounce"></div><div class="grid"></div>`;
  }
  if (style === "dots") { // a dot field fading in from one corner
    const corner = ["0% 100%", "100% 100%", "100% 0%"][Math.floor(r() * 3)];
    return key + `<div class="bounce"></div><div class="dotf" style="-webkit-mask-image:radial-gradient(120% 90% at ${corner},#000 10%,transparent 62%);mask-image:radial-gradient(120% 90% at ${corner},#000 10%,transparent 62%)"></div>`;
  }
  // beam: a studio light falling from a top corner onto the graphic, with a horizon glow
  const left = r() < 0.5;
  return key + `<div class="beam" style="background:conic-gradient(from ${left ? 140 : 190}deg at ${left ? 4 : 96}% -6%,transparent 0deg,color-mix(in srgb,${a} ${D ? 30 : 18}%,transparent) 10deg,color-mix(in srgb,${t.fg} ${D ? 10 : 4}%,transparent) 18deg,transparent 30deg)"></div><div class="horizon"></div>`;
}

// ---------- graphics (v6: depth, glass, light, crisp vector details) ----------
function logoTile(name, size = 150) {
  const b = name ? assets.brand(name) : null;
  if (!b) return "";
  return `<div class="logo" style="width:${size}px;height:${size}px">${b.svg}</div>`;
}

// an icon on a stage: glow disc, two orbit rings with an accent dot, the icon, and a soft floor shadow
const stage = (svg, size) => `<div class="stage" style="width:${size}px;height:${size}px"><div class="orbit"><i></i></div><div class="orbit o2"></div><div class="ic">${svg}</div><div class="floor"></div></div>`;
const stars5 = () => `<span class="stars">${Array.from({ length: 5 }, () => assets.ui("star-fill")).join("")}</span>`;

function graphic(s, page, spec) {
  if (s.ui === "checkout") { // a video ad playing with a product card and a buy button: "you can buy inside the ad"
    const prod = assets.idea(s.product || "running-shoe");
    return `<div class="g ui"><div class="player">
      <div class="scene"><div class="spot"></div><div class="prodimg">${prod}</div><div class="pfloor"></div></div>
      <div class="ptop"><b class="av"></b><s style="width:210px"></s><s style="width:120px;opacity:.55"></s></div>
      <div class="prog"><i></i><u></u></div>
      <div class="card glass"><div class="thumb">${prod}</div><div class="meta"><s style="width:78%"></s>${stars5()}<s class="price"></s></div>
        <div class="buy">${esc(s.button || "Buy")}<span class="ripple"></span><span class="cur"></span></div></div>
    </div></div>`;
  }
  if (s.ui === "repo") return repoGraphic(s, page);
  if (s.bars) { // one comparison: the bar that tells the story glows in the accent, the rest stays quiet
    const max = Math.max(...s.bars.map((x) => x.value));
    const bars = s.bars.map((b) => `<div class="bar${b.hi ? " hi" : ""}"><em${b.hi ? ' class="glass"' : ""}>${esc(bnDigits(page, b.text || b.value))}</em><b style="height:${Math.round((b.value / max) * 430)}px"></b><i>${esc(b.label)}</i></div>`).join("");
    const delta = s.delta ? `<div class="delta glass"><span>${esc(bnDigits(page, s.delta))}</span></div>` : "";
    return `<div class="g stat"><div class="bars">${bars}</div>${delta}</div>`;
  }
  if (s.number) { // one sourced number, very large, with what it counts under it
    return `<div class="g num"><div class="nv">${esc(bnDigits(page, s.number.value))}</div>${s.number.label ? `<div class="nl glass">${esc(bnDigits(page, s.number.label))}</div>` : ""}</div>`;
  }
  if (s.vs) {
    return `<div class="g vs"><div class="bad glass"><div class="mk">${assets.ui("x-bold")}</div><p>${esc(s.vs.bad)}</p></div><div class="good glass"><div class="mk">${assets.ui("check-bold")}</div><p>${esc(s.vs.good)}</p></div></div>`;
  }
  if (s.step) { // album inner slide: big outlined step number + one idea + an icon on its stage
    const n = bnDigits(page, s.step);
    return `<div class="g step"><div class="sn" data-n="${n}">${n}</div>${s.icon ? stage(assets.idea(s.icon), 470) : ""}</div>`;
  }
  if (s.icon) return `<div class="g hero">${stage(assets.idea(s.icon), s.center ? 560 : 520)}</div>`;
  return "";
}

// GitHub repo: the real page in a browser window, the About text spotlighted, stars and forks as glass chips
function repoGraphic(s, page) {
  const d = s._repo || {}, sh = s._shot;
  const FW = W - 2 * M; // frame width
  const chips = d.stars != null ? `<div class="chips"><div class="chip glass"><span class="st">${assets.ui("star-fill")}</span>${esc(bnDigits(page, d.starsShort))}</div><div class="chip glass"><span class="fk">${assets.ui("git-fork-bold")}</span>${esc(bnDigits(page, d.forksShort))}</div></div>` : "";
  if (sh) {
    const k = FW / sh.w, h = Math.round(sh.h * k);
    const spot = sh.about ? `<div class="spot2" style="left:${Math.round(sh.about.x * k) - 14}px;top:${Math.round(sh.about.y * k) - 12}px;width:${Math.round(sh.about.w * k) + 28}px;height:${Math.round(sh.about.h * k) + 24}px"></div>` : "";
    return `<div class="g repo"><div class="win glass"><div class="bar3"><i></i><i></i><i></i><span class="url">${assets.ui("lock-simple-fill")}<s></s></span></div>
      <div class="shot" style="height:${h}px"><img src="${sh.src}" style="width:${FW}px;height:${h}px">${spot}</div></div>${chips}</div>`;
  }
  // fallback card from the API data (no screenshot): avatar, owner / name, topics
  const topics = (d.topics || []).map((x) => `<span class="topic">${esc(x)}</span>`).join("");
  return `<div class="g repo"><div class="win glass rcard"><div class="bar3"><i></i><i></i><i></i></div>
    <div class="rc">${d.avatar ? `<img class="ava" src="${d.avatar}">` : `<div class="ava">${assets.ui("github-logo-fill")}</div>`}
    <div class="rn"><span>${esc(d.owner || "")} /</span><b>${esc(d.name || plain(s.repo))}</b></div><div class="topics">${topics}</div></div></div>${chips}</div>`;
}

// busy = the graphic has its own details (UI, screenshot), so the title is a little smaller
const BUSY = (s) => !!(s.ui || s.screenshot);

function highlightCss(hl, F, theme, onA) {
  const { t, a, a2, accentText } = theme, D = t.dark;
  const base = `h1 .k{white-space:nowrap;font-style:normal;`;
  if (hl === "serif" && F.accent) { // EN: italic serif in the accent with a hand-drawn swoosh under it
    const sw = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 40" preserveAspectRatio="none"><path d="M6 30 C 120 8, 260 6, 394 20" fill="none" stroke="${a}" stroke-width="7" stroke-linecap="round"/><path d="M60 36 C 170 22, 280 22, 360 28" fill="none" stroke="${a}" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/></svg>`);
    return base + `color:${accentText ? a : t.fg};font-family:${F.accent};font-style:italic;font-weight:400;letter-spacing:-.01em;font-size:1.12em;line-height:.9;padding:0 .04em .16em;background:${sw} no-repeat 50% 100%/100% .26em}`;
  }
  if (hl === "pill") { // a solid accent label, slightly tilted, with depth
    return base + `display:inline-block;color:${onA};background:linear-gradient(160deg,color-mix(in srgb,${a} 86%,#fff),${a} 55%,color-mix(in srgb,${a} 82%,#000));padding:.02em .2em .08em;margin:.04em .02em;border-radius:.2em;transform:rotate(-1.6deg);box-shadow:0 .03em 0 rgba(255,255,255,.35) inset,0 .22em .5em -.2em color-mix(in srgb,${a} ${D ? 80 : 60}%,transparent)}`;
  }
  if (hl === "glow" && theme.glowOk) { // gradient text with a soft light behind it
    return base + `color:transparent;background:linear-gradient(100deg,${a},${a2});-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 .32em color-mix(in srgb,${a} ${D ? 45 : 22}%,transparent))}`;
  }
  // marker: a hand-made brush stroke behind the lower half of the words
  const br = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M8 18 C 70 9, 200 4, 392 12 C 396 24, 394 40, 390 50 C 260 57, 120 58, 12 54 C 5 44, 4 28, 8 18 Z" fill="${a}" fill-opacity="${D ? 0.26 : 0.3}"/><path d="M14 50 C 140 54, 280 53, 386 48" fill="none" stroke="${a}" stroke-opacity="${D ? 0.95 : 0.45}" stroke-width="${D ? 5 : 3}"/></svg>`);
  if (D) return base + `color:${t.fg};background:color-mix(in srgb,${a} 20%,transparent);border-radius:.14em;box-shadow:inset 0 -.08em 0 ${a},0 .1em .6em -.2em color-mix(in srgb,${a} 45%,transparent);padding:0 .12em;margin:0 .02em;-webkit-box-decoration-break:clone;box-decoration-break:clone}`;
  return base + `color:${t.fg};background:${br} no-repeat 0 92%/100% .56em;padding:0 .1em;margin:0 -.04em}`;
}

function html(spec, s, idx, opts) {
  const page = spec.page === "BN" ? "BN" : "EN";
  const F = FAMILY[page];
  const theme = opts.theme;
  const { t, a } = theme;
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
  const counter = total > 1 ? `<div class="count glass">${bnDigits(page, idx + 1)}<span>/${bnDigits(page, total)}</span></div>` : "";
  const glass = D ? "linear-gradient(160deg,rgba(255,255,255,.10),rgba(255,255,255,.035))" : "linear-gradient(160deg,rgba(255,255,255,.92),rgba(255,255,255,.66))";
  const edge = D ? "rgba(255,255,255,.14)" : "rgba(17,24,39,.08)";
  const shadow = D
    ? "0 1px 0 rgba(255,255,255,.10) inset,0 40px 80px -24px rgba(0,0,0,.65),0 14px 28px -14px rgba(0,0,0,.55)"
    : "0 1px 0 rgba(255,255,255,.95) inset,0 40px 80px -32px rgba(17,24,39,.30),0 12px 24px -14px rgba(17,24,39,.20)";
  const dotC = D ? "rgba(255,255,255,.16)" : "rgba(17,24,39,.16)";
  const lineC = D ? "rgba(255,255,255,.06)" : "rgba(17,24,39,.07)";
  return `<!doctype html><html lang="${page === "BN" ? "bn" : "en"}"><head><meta charset="utf-8"><style>
${faces}
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:${t.bg};--bg2:${t.bg2};--fg:${t.fg};--mute:${t.mute};--a:${a};--a2:${theme.a2};--at:${theme.accentText ? a : t.fg};--glass:${glass};--edge:${edge}}
body{width:${W}px;height:${H}px;overflow:hidden;background:var(--bg);color:var(--fg);font-family:${F.small};-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision}
/* background (v6): key light + one of four styles, then vignette and fine grain on top of everything */
.light{position:absolute;inset:0;background:radial-gradient(1300px 1000px at 12% -4%,var(--bg2),transparent 62%)}
.blob{position:absolute;transform:translate(-50%,-50%);filter:blur(40px)}
.bounce{position:absolute;left:50%;top:64%;width:1500px;height:1100px;transform:translate(-50%,-50%);background:radial-gradient(closest-side,color-mix(in srgb,var(--a) ${D ? 26 : 16}%,transparent),transparent);filter:blur(10px)}
.grid{position:absolute;inset:0;background-image:linear-gradient(${lineC} 2px,transparent 2px),linear-gradient(90deg,${lineC} 2px,transparent 2px);background-size:96px 96px;background-position:-2px -2px;-webkit-mask-image:radial-gradient(70% 60% at 50% 46%,#000 20%,transparent 75%);mask-image:radial-gradient(70% 60% at 50% 46%,#000 20%,transparent 75%)}
.dotf{position:absolute;inset:0;background-image:radial-gradient(${dotC} 2.4px,transparent 2.6px);background-size:34px 34px}
.beam{position:absolute;inset:0;filter:blur(18px)}
.horizon{position:absolute;left:-10%;right:-10%;top:58%;height:700px;background:radial-gradient(50% 40% at 50% 50%,color-mix(in srgb,var(--a) ${D ? 22 : 12}%,transparent),transparent)}
.vig{position:absolute;inset:0;background:radial-gradient(ellipse 85% 75% at 50% 45%,transparent 60%,rgba(0,0,0,${D ? 0.42 : 0.06}))}
.grain{position:absolute;inset:0;opacity:${D ? 0.06 : 0.04};mix-blend-mode:${D ? "screen" : "multiply"};background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='320' height='320'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.glass{background:var(--glass);border:2px solid var(--edge);box-shadow:${shadow};backdrop-filter:blur(24px)}
#top{position:absolute;left:${M}px;right:${M}px;top:${SAFE_TOP}px;display:flex;align-items:center;gap:26px}
.logo{position:relative;display:grid;place-items:center;border-radius:36px;background:linear-gradient(160deg,#fff,#f1f3f7);padding:24px;box-shadow:${shadow};outline:2px solid ${D ? "rgba(255,255,255,.18)" : "rgba(17,24,39,.06)"};outline-offset:6px}
.logo svg{width:100%;height:100%}
.tag{display:flex;align-items:center;gap:16px;font:600 ${SMALL}px/1 ${F.small};letter-spacing:.02em;padding:20px 30px;border-radius:999px}
.tag i{width:18px;height:18px;border-radius:50%;background:var(--a);box-shadow:0 0 0 8px color-mix(in srgb,var(--a) 22%,transparent),0 0 24px var(--a)}
.count{position:absolute;right:${M}px;top:${SAFE_TOP}px;font:700 ${SMALL}px/1 ${F.small};letter-spacing:.02em;padding:18px 26px;border-radius:999px}.count span{color:var(--mute)}
#main{position:absolute;left:${M}px;right:${M}px;top:${top ? SAFE_TOP + 170 : SAFE_TOP + 60}px;bottom:${H - SAFE_BOT}px;display:flex;flex-direction:${!busy && opts.flip ? "column-reverse" : "column"};justify-content:center;gap:${busy ? 64 : 86}px;${s.center ? "align-items:center;text-align:center;" : ""}}
h1{font:800 ${busy ? 104 : 132}px/${F.lh} ${F.big};letter-spacing:${F.ls};text-wrap:balance;word-spacing:.06em;font-feature-settings:'ss01','cv11'}
${highlightCss(opts.hl, F, theme, onA)}
.g{position:relative;width:100%}
/* icon stage */
.stage{position:relative;flex:0 0 auto}
.stage::before{content:"";position:absolute;inset:2%;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--a) ${D ? 34 : 20}%,transparent),transparent)}
.orbit{position:absolute;inset:-2%;border-radius:50%;border:2px solid color-mix(in srgb,var(--fg) ${D ? 12 : 10}%,transparent)}
.orbit.o2{inset:12%;border-style:dashed;border-color:color-mix(in srgb,var(--a) 40%,transparent)}
.orbit i{position:absolute;top:9%;right:13%;width:26px;height:26px;border-radius:50%;background:var(--a);box-shadow:0 0 0 8px color-mix(in srgb,var(--a) 20%,transparent),0 0 30px var(--a)}
.ic{position:absolute;inset:16%}.ic svg{width:100%;height:100%;filter:drop-shadow(0 34px 34px rgba(0,0,0,${D ? 0.5 : 0.22})) drop-shadow(0 4px 6px rgba(0,0,0,${D ? 0.3 : 0.12}))}
.floor{position:absolute;left:24%;right:24%;bottom:6%;height:7%;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,${D ? 0.55 : 0.22}),transparent)}
.hero{display:flex;justify-content:${s.center ? "center" : "flex-start"}}
/* ad player */
.ui .player{position:relative;height:760px;border-radius:48px;overflow:hidden;background:linear-gradient(160deg,#1b2236,#0a0d16);box-shadow:${shadow};outline:2px solid rgba(255,255,255,.10);outline-offset:-2px}
.ui .scene{position:absolute;inset:0}
.ui .spot{position:absolute;inset:0;background:radial-gradient(700px 520px at 62% 40%,color-mix(in srgb,var(--a) 50%,transparent),transparent 70%),radial-gradient(500px 360px at 18% 90%,rgba(255,255,255,.10),transparent 70%)}
.ui .prodimg{position:absolute;left:50%;top:38%;width:400px;height:400px;transform:translate(-50%,-50%) rotate(-8deg)}.ui .prodimg svg{width:100%;height:100%;filter:drop-shadow(0 40px 40px rgba(0,0,0,.55))}
.ui .pfloor{position:absolute;left:36%;right:36%;top:58%;height:40px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.6),transparent)}
.ui .ptop{position:absolute;left:36px;top:40px;display:flex;align-items:center;gap:18px}.ui .ptop s{display:block;height:20px;border-radius:10px;background:rgba(255,255,255,.55)}
.ui .av{width:64px;height:64px;border-radius:50%;background:linear-gradient(135deg,var(--a),#fff);box-shadow:0 0 0 4px rgba(255,255,255,.2)}
.ui .prog{position:absolute;left:0;right:0;top:0;height:10px;background:rgba(255,255,255,.18)}.ui .prog i{display:block;width:42%;height:100%;background:#FF0033}
.ui .prog u{position:absolute;left:42%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:#FF0033;box-shadow:0 0 0 6px rgba(255,0,51,.25)}
.ui .card{position:absolute;left:32px;right:32px;bottom:32px;display:flex;align-items:center;gap:26px;padding:24px;border-radius:34px;background:linear-gradient(160deg,rgba(255,255,255,.20),rgba(255,255,255,.08));border-color:rgba(255,255,255,.24);color:#fff}
.ui .thumb{width:136px;height:136px;border-radius:26px;padding:16px;background:linear-gradient(135deg,color-mix(in srgb,var(--a) 70%,#fff),#fff)}.ui .thumb svg{width:100%;height:100%}
.ui .meta{flex:1;display:flex;flex-direction:column;gap:16px}.ui .meta s{display:block;height:22px;border-radius:11px;background:rgba(255,255,255,.5)}.ui .meta .price{width:30%;height:28px;background:rgba(255,255,255,.85)}
.stars{display:flex;gap:6px;color:#FBBF24}.stars svg{width:30px;height:30px}
.ui .buy{position:relative;font:700 ${SMALL}px/1 ${F.small};padding:30px 46px;border-radius:24px;background:linear-gradient(180deg,color-mix(in srgb,var(--a) 85%,#fff),var(--a));color:${onA};box-shadow:0 1px 0 rgba(255,255,255,.4) inset,0 18px 40px -12px color-mix(in srgb,var(--a) 80%,transparent)}
.ui .ripple{position:absolute;right:-6px;bottom:-12px;width:86px;height:86px;margin:-43px -43px 0 0;border-radius:50%;border:4px solid rgba(255,255,255,.7);box-shadow:0 0 0 14px rgba(255,255,255,.14)}
.ui .cur{position:absolute;right:-30px;bottom:-40px;width:58px;height:58px;background:#fff;clip-path:polygon(0 0,0 80%,22% 62%,38% 100%,52% 94%,37% 58%,66% 58%);filter:drop-shadow(0 6px 8px rgba(0,0,0,.45))}
/* chart */
.stat{display:flex;align-items:flex-end;gap:40px}
.bars{position:relative;flex:1;height:620px;display:flex;align-items:flex-end;gap:56px;padding:0 40px;background-image:linear-gradient(color-mix(in srgb,var(--fg) ${D ? 7 : 8}%,transparent) 2px,transparent 2px);background-size:100% 124px;background-position:0 -2px}
.bar{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:22px;padding-bottom:0}
.bar b{flex:0 0 auto;width:100%;border-radius:30px 30px 6px 6px;background:linear-gradient(180deg,color-mix(in srgb,var(--fg) 20%,transparent),color-mix(in srgb,var(--fg) 7%,transparent));border:2px solid var(--edge);border-bottom:0}
.bar.hi b{position:relative;background:linear-gradient(180deg,color-mix(in srgb,var(--a) 92%,#fff),var(--a) 30%,color-mix(in srgb,var(--a) 50%,var(--bg)));border:0;box-shadow:0 30px 90px -20px color-mix(in srgb,var(--a) 75%,transparent)}
.bar.hi b::after{content:"";position:absolute;left:9%;top:14px;width:7%;height:55%;border-radius:20px;background:linear-gradient(180deg,rgba(255,255,255,.38),rgba(255,255,255,0))}
.bar em{font:800 ${SMALL + 18}px/1 ${F.big};font-style:normal;letter-spacing:-.02em;color:var(--mute)}.bar.hi em{color:var(--at);padding:18px 26px;border-radius:24px}
.bar i{font:600 ${SMALL}px/1 ${F.small};font-style:normal;color:var(--mute)}
.delta{position:absolute;right:12px;top:-10px;padding:22px 30px;border-radius:26px;font:800 ${SMALL + 18}px/1 ${F.big};color:var(--at)}
/* one number */
.num{display:flex;flex-direction:column;align-items:${s.center ? "center" : "flex-start"};gap:30px}
.num .nv{font:800 360px/.86 ${F.big};letter-spacing:-.05em;background:linear-gradient(170deg,color-mix(in srgb,var(--a) 70%,${D ? "#ffffff" : "#000000"}),var(--a) 65%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 30px 60px color-mix(in srgb,var(--a) ${D ? 40 : 22}%,transparent))}
.num .nl{font:600 ${SMALL}px/1 ${F.small};padding:20px 30px;border-radius:999px;color:var(--mute)}
/* versus */
.vs{display:grid;grid-template-columns:1fr 1fr;gap:34px}
.vs>div{position:relative;overflow:hidden;aspect-ratio:1/1.05;border-radius:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px;padding:30px}
.vs .mk{width:210px;height:210px;border-radius:50%;display:grid;place-items:center}.vs .mk svg{width:52%;height:52%}
.vs p{font:800 ${SMALL + 16}px/1.15 ${F.big};text-align:center}
.bad .mk{background:color-mix(in srgb,#E5484D 16%,transparent);color:#E5484D;box-shadow:0 0 0 16px color-mix(in srgb,#E5484D 7%,transparent)}
.bad p{color:var(--mute)}
.good{border-color:color-mix(in srgb,var(--a) 60%,transparent)!important;background:linear-gradient(180deg,color-mix(in srgb,var(--a) ${D ? 16 : 10}%,transparent),transparent 70%),var(--glass)!important}
.good::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:linear-gradient(90deg,transparent,var(--a) 30%,color-mix(in srgb,var(--a) 60%,#fff) 70%,transparent)}
.good .mk{background:linear-gradient(160deg,color-mix(in srgb,var(--a) 80%,#fff),var(--a));color:${onA};box-shadow:0 0 0 16px color-mix(in srgb,var(--a) 16%,transparent),0 30px 60px -20px color-mix(in srgb,var(--a) 80%,transparent)}
/* album step */
.step{display:flex;align-items:center;justify-content:space-between}
.sn{position:relative;isolation:isolate;font:800 470px/.78 ${F.big};letter-spacing:-.07em;background:linear-gradient(170deg,color-mix(in srgb,var(--a) 75%,${D ? "#ffffff" : "#000000"}),var(--a) 60%);-webkit-background-clip:text;background-clip:text;color:transparent}
.sn::before{content:attr(data-n);position:absolute;left:0;top:0;z-index:-1;transform:translate(22px,22px);color:transparent;-webkit-text-stroke:4px color-mix(in srgb,var(--a) 55%,transparent);background:none}
/* GitHub repo */
.repo .win{border-radius:36px;overflow:hidden;padding:0}
.repo .bar3{display:flex;align-items:center;gap:14px;height:64px;padding:0 28px;border-bottom:2px solid var(--edge)}
.repo .bar3 i{width:18px;height:18px;border-radius:50%;background:#FF5F57}.repo .bar3 i:nth-child(2){background:#FEBC2E}.repo .bar3 i:nth-child(3){background:#28C840}
.repo .url{margin-left:24px;flex:1;max-width:620px;height:36px;border-radius:12px;display:flex;align-items:center;gap:12px;padding:0 16px;background:${D ? "rgba(255,255,255,.07)" : "rgba(17,24,39,.05)"};color:var(--mute)}.repo .url svg{width:20px;height:20px}.repo .url s{height:12px;width:46%;border-radius:6px;background:currentColor;opacity:.45}
.repo .shot{position:relative;overflow:hidden}.repo .shot img{display:block}
.repo .spot2{position:absolute;border-radius:18px;border:4px solid var(--a);box-shadow:0 0 0 9999px rgba(0,0,0,${D ? 0.38 : 0.12}),0 0 40px color-mix(in srgb,var(--a) 70%,transparent)}
.repo .chips{position:absolute;left:36px;bottom:-46px;display:flex;gap:20px}
.repo .chip{display:flex;align-items:center;gap:14px;padding:20px 30px;border-radius:26px;font:800 ${SMALL + 14}px/1 ${F.big};letter-spacing:-.02em;background:${D ? "linear-gradient(160deg,rgba(30,38,60,.94),rgba(16,20,34,.94))" : "linear-gradient(160deg,rgba(255,255,255,.98),rgba(246,246,242,.96))"}}
.repo .chip svg{width:46px;height:46px}.repo .st{color:#F5B301;display:flex}.repo .fk{color:var(--mute);display:flex}
.repo .rc{display:flex;flex-direction:column;align-items:center;gap:30px;padding:70px 40px 110px}
.repo .ava{width:200px;height:200px;border-radius:50%;box-shadow:0 0 0 8px var(--edge);display:grid;place-items:center;color:var(--fg)}.repo div.ava svg{width:60%;height:60%}
.repo .rn{display:flex;flex-direction:column;align-items:center;gap:12px;font:800 88px/1 ${F.big};letter-spacing:-.03em}.repo .rn span{font:600 ${SMALL}px/1 ${F.small};color:var(--mute)}
.repo .topics{display:flex;gap:14px}.repo .topic{font:600 ${SMALL - 6}px/1 ${F.small};padding:14px 22px;border-radius:999px;color:var(--at);background:color-mix(in srgb,var(--a) 14%,transparent)}
#brand{position:absolute;left:${M}px;right:${M}px;bottom:64px;display:flex;align-items:center;gap:18px;font:600 ${SMALL - 6}px/1 ${F.small};color:var(--mute)}
#brand b{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font:800 28px/1 ${F.big};background:linear-gradient(160deg,var(--fg),color-mix(in srgb,var(--fg) 70%,var(--a)));color:var(--bg)}
</style></head><body>
${background(opts.bg, theme, opts.seed)}
${top ? `<div id="top">${top}</div>` : ""}${counter}
<div id="main"><h1 class="fit" data-max="${busy ? 116 : s.center ? 164 : 144}" data-min="84">${marks(bnDigits(page, s.title))}</h1>${graphic(s, page, spec)}</div>
<div id="brand"><b>${esc(F.mono)}</b><span>${esc(F.brand)}</span></div>
<div class="vig"></div><div class="grain"></div>
<script>
document.fonts.ready.then(() => {
  const main = document.getElementById('main');
  // every line of a fitted text must sit inside the side margins too: a centred word that cannot wrap spills out on
  // both sides, and scrollWidth does not see the left side (BN-4 Dec 17)
  // (only the letters count: a marker's padding may reach a few pixels past the margin by design)
  const inside = (e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const rg = document.createRange(); rg.selectNodeContents(n); for (const b of rg.getClientRects()) if (b.width > 0 && (b.left < ${M} - 4 || b.right > ${W - M} + 4)) return false; } return true; };
  const ok = () => main.scrollHeight <= main.clientHeight + 1 && [...document.querySelectorAll('.fit')].every((e) => e.scrollWidth <= e.clientWidth + 1 && inside(e));
  for (const el of document.querySelectorAll('.fit')) {
    let lo = +el.dataset.min, hi = +el.dataset.max;
    el.style.fontSize = lo + 'px';
    while (hi - lo > 1) { const m = (lo + hi) >> 1; el.style.fontSize = m + 'px'; ok() ? lo = m : hi = m; }
    el.style.fontSize = lo + 'px';
  }
  const r = (q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; };
  const h = r('h1'), g = r('.g');
  const chips = r('.chips');
  const sizes = [...document.querySelectorAll('h1,.tag,.count,#brand span,.bar i,.bar em,.buy,.vs p,.chip,.nl')].map((e) => parseFloat(getComputedStyle(e).fontSize));
  const gBottom = g ? Math.round(Math.max(g.bottom, chips ? chips.bottom : 0)) : null;
  document.body.dataset.geo = JSON.stringify({ titleTop: Math.round(h.top), titleBottom: Math.round(h.bottom), title: Math.round(parseFloat(getComputedStyle(document.querySelector('h1')).fontSize)), gTop: g && Math.round(g.top), gBottom, minText: Math.min(...sizes) });
  const imgs = [...document.images];
  Promise.all(imgs.map((i) => i.complete ? 1 : new Promise((res) => { i.onload = i.onerror = res; }))).then(() => { document.body.dataset.ready = ok() ? 'ok' : 'overflow'; });
});
</script></body></html>`;
}

// Renders a single image or an album. Returns per-slide checks; throws on a broken rule.
// opts: { seed, avoid (themes), avoidBg, avoidHl, lastFlip, browser, liveShots (default true) }
async function render(spec, outBase, opts = {}) {
  const errs = check(spec);
  if (errs.length) throw new Error("poster8 rules: " + errs.join("; "));
  const page = spec.page === "BN" ? "BN" : "EN";
  const theme = pickTheme(page, opts.seed, opts.avoid || []);
  const bg = pickStyle(BGS, opts.seed, opts.avoidBg || [], (v) => v !== "beam" || theme.t.dark);
  const hl = pickStyle(FAMILY[page].hl, opts.seed, opts.avoidHl || [], (v) => (v === "serif" ? !!FAMILY[page].accent && theme.accentText : v === "glow" ? theme.glowOk : true));
  // zero-template rule: alternate title-first / graphic-first on simple slides, never the same as the last post
  const flip = opts.lastFlip === undefined ? (Number(opts.seed) || 0) % 2 === 1 : !opts.lastFlip;
  const puppeteer = require("puppeteer-core");
  const b = await puppeteer.launch({ executablePath: opts.browser || process.env.BROWSER || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  const slides = (spec.slides || [spec]).map((x) => ({ ...x }));
  const results = [];
  try {
    for (const s of slides) {
      if (s.ui !== "repo") continue;
      const repo = s.repo || spec.repo;
      s._repo = await repoKit.data(repo);
      s._shot = opts.liveShots === false ? null : await repoKit.shot(b, repo, { dark: theme.t.dark });
      // numbers: GitHub API first, the counts printed on the page second
      if (!s._repo && s._shot && s._shot.stars != null) {
        const p = repoKit.parse(repo);
        s._repo = { full: `${p.owner}/${p.name}`, owner: p.owner, name: p.name, stars: s._shot.stars, forks: s._shot.forks, starsShort: repoKit.short(s._shot.stars), forksShort: repoKit.short(s._shot.forks), topics: [] };
      }
    }
    for (let i = 0; i < slides.length; i++) {
      const pg = await b.newPage();
      await pg.setViewport({ width: W, height: H });
      await pg.setContent(html(spec, slides[i], i, { theme, bg, hl, seed: opts.seed, flip: flip && i === 0 }), { waitUntil: "load" });
      await pg.waitForSelector("body[data-ready]", { timeout: 20000 });
      const ready = await pg.$eval("body", (e) => e.dataset.ready);
      const geo = JSON.parse(await pg.$eval("body", (e) => e.dataset.geo));
      const out = slides.length > 1 ? `${outBase}_${i + 1}.png` : `${outBase}.png`;
      await pg.screenshot({ path: out, type: "png" });
      const inSafe = geo.titleTop >= SAFE_TOP - 1 && (geo.gBottom || geo.titleBottom) <= SAFE_BOT + 1;
      const extra = slides[i].ui === "repo" ? { repo: slides[i]._repo ? slides[i]._repo.full : null, stars: slides[i]._repo ? slides[i]._repo.stars : null, liveShot: !!slides[i]._shot, spotlight: !!(slides[i]._shot && slides[i]._shot.about) } : {};
      results.push({ out, ready, inSafe, title: geo.title, minText: geo.minText, words: imageWords(slides[i]), ...extra });
      await pg.close();
    }
  } finally { await b.close(); }
  return { theme: theme.fp, bg, hl, flip, contrast: Number(contrast(theme.t.fg, theme.t.bg).toFixed(1)), slides: results };
}

module.exports = { render, html, check, imageWords, contrast, pickTheme, W, H };
