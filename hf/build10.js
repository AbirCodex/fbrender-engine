// v10 reel builder, "element first" (owner, Dec 13 2026): every beat shows one big visual thing that explains it
// on mute: a brand logo, a 3D-style icon, a diagram, a counter, an app screen. Text is only the spoken subtitle
// (active word highlighted) and short point labels next to the thing they name.
// Research behind it: fb-engine/reel-research-v10.md (Mayer: picture + speech at the same moment; one dominant
// element per moment; visual change every 2-4 s; captions 20-70% from the top, >= 48 px).
// No two reels look alike: a style director picks palette, background, fonts, tile look, caption look, entrances
// and transitions from the seed and rejects any combination too close to the recent reels (spec.avoid).
const fs = require("fs");
const path = require("path");
const A = require("./assets");

const W = 1080, H = 1920, CX = 540;
// v16 (Abir Dec 15: "a little lower, middle or just below the middle"): the main element sits around the frame's
// centre, where eyes rest in vertical video, inside the 20-70% band clear of the Reels UI; was top 300 / cy 700.
const STAGE = { top: 420, bot: 1250, cy: 860 };
const CAP = { top: 1305, h: 170, side: 130 }; // v29: the last line always ends above y 1536 (80%); two lines grow upwards
// was top 1420 / h 150: // owner Dec 13: subtitles lower, clear of cards; Reels UI keeps the bottom 280 px (stays above y 1640)
const SIDE = 96;
const NM = path.join(__dirname, "..", "node_modules");

// ---------------------------------------------------------------- style library
const PALETTES = [
  { name: "lavender", light: 1, bg: "#EEE8FF", bg2: "#FFFFFF", fg: "#17122B", dim: "#6B6384", a: "#7C4DFF", b: "#FF5CA8", card: "#FFFFFF", edge: "rgba(124,77,255,.20)", good: "#14B87A", bad: "#F0445B", onA: "#FFFFFF" },
  { name: "midnight", light: 0, bg: "#060A18", bg2: "#13204A", fg: "#F2F6FF", dim: "#8FA1C9", a: "#3DE0FF", b: "#8B7CFF", card: "#101935", edge: "rgba(61,224,255,.35)", good: "#3DFFA8", bad: "#FF5A72", onA: "#04121A" },
  { name: "paper", light: 1, bg: "#F4EEE3", bg2: "#FFFDF8", fg: "#1B1A17", dim: "#6E6A60", a: "#FF5A1F", b: "#1F6BFF", card: "#FFFFFF", edge: "rgba(27,26,23,.10)", good: "#14995F", bad: "#E0352B", onA: "#FFFFFF" },
  { name: "graphite", light: 0, bg: "#0D0E10", bg2: "#1E2126", fg: "#F4F4F1", dim: "#9A9C9F", a: "#C6F432", b: "#5B8CFF", card: "#1A1D22", edge: "rgba(198,244,50,.35)", good: "#C6F432", bad: "#FF5A5A", onA: "#0D0E10" },
  { name: "sky", light: 1, bg: "#E4F0FF", bg2: "#FFFFFF", fg: "#0B1E3A", dim: "#5A6E8C", a: "#1677FF", b: "#00BFA6", card: "#FFFFFF", edge: "rgba(22,119,255,.18)", good: "#00A67E", bad: "#F0445B", onA: "#FFFFFF" },
  { name: "sunset", light: 0, bg: "#170914", bg2: "#3E1534", fg: "#FFF3F7", dim: "#C9A2B4", a: "#FF8A3D", b: "#FF4F8B", card: "#2A1026", edge: "rgba(255,138,61,.35)", good: "#4BE3A6", bad: "#FF4F6B", onA: "#1A0B14" },
  { name: "mint", light: 1, bg: "#E5F7EF", bg2: "#FFFFFF", fg: "#0D2A20", dim: "#5C7A6E", a: "#0FB57F", b: "#6C5CE7", card: "#FFFFFF", edge: "rgba(15,181,127,.20)", good: "#0FB57F", bad: "#E5484D", onA: "#FFFFFF" },
  { name: "crimson", light: 0, bg: "#0C090A", bg2: "#2A111B", fg: "#FFFFFF", dim: "#A6959C", a: "#FF3B5C", b: "#FFC24B", card: "#1E1216", edge: "rgba(255,59,92,.35)", good: "#3BE38B", bad: "#FF3B5C", onA: "#FFFFFF" },
];
const FONTS = {
  EN: [
    { name: "inter", fam: "Inter", files: [["inter/files/inter-latin-800-normal.woff2", 800], ["inter/files/inter-latin-600-normal.woff2", 600]], w: 800, em: 0.6, lh: 1.08, track: "-0.02em" },
    { name: "sora", fam: "Sora", files: [["sora/files/sora-latin-800-normal.woff2", 800], ["sora/files/sora-latin-600-normal.woff2", 600]], w: 800, em: 0.64, lh: 1.08, track: "-0.03em" },
    { name: "poppins", fam: "Poppins", files: [["poppins/files/poppins-latin-800-normal.woff2", 800], ["poppins/files/poppins-latin-600-normal.woff2", 600]], w: 800, em: 0.64, lh: 1.1, track: "-0.01em" },
    { name: "bricolage", fam: "Bricolage Grotesque", files: [["bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2", 800], ["bricolage-grotesque/files/bricolage-grotesque-latin-600-normal.woff2", 600]], w: 800, em: 0.6, lh: 1.06, track: "-0.02em" },
  ],
  BN: [ // Bangla matras and conjuncts need more line height; these faces carry Bengali digits too
    { name: "anek", fam: "Anek Bangla", files: [["anek-bangla/files/anek-bangla-bengali-800-normal.woff2", 800], ["anek-bangla/files/anek-bangla-bengali-600-normal.woff2", 600], ["anek-bangla/files/anek-bangla-latin-800-normal.woff2", 800]], w: 800, em: 0.66, lh: 1.3, track: "0" },
    { name: "hind", fam: "Hind Siliguri", files: [["hind-siliguri/files/hind-siliguri-bengali-700-normal.woff2", 700], ["hind-siliguri/files/hind-siliguri-bengali-600-normal.woff2", 600], ["hind-siliguri/files/hind-siliguri-latin-700-normal.woff2", 700]], w: 700, em: 0.66, lh: 1.32, track: "0" },
    { name: "baloo", fam: "Baloo Da 2", files: [["baloo-da-2/files/baloo-da-2-bengali-800-normal.woff2", 800], ["baloo-da-2/files/baloo-da-2-bengali-600-normal.woff2", 600], ["baloo-da-2/files/baloo-da-2-latin-800-normal.woff2", 800]], w: 800, em: 0.68, lh: 1.3, track: "0" },
  ],
};
const BGS = ["grid", "dots", "glow", "rays", "mesh"];
const TILES = ["card", "glass", "outline"];
const CAPS = ["pill", "color", "underline"];
const ENTRY = ["pop", "rise", "flip"];
const TRANS = [["zoom", "whip", "rise"], ["stripes", "iris", "zoom"], ["whip", "flip", "push"], ["rise", "stripes", "iris"]];
const DIMS = { pal: PALETTES.length, font: 3, bg: BGS.length, tile: TILES.length, cap: CAPS.length, entry: ENTRY.length, trans: TRANS.length };

// A candidate style is rejected if it shares more than 2 of the 7 dimensions with any recent reel, and the palette,
// font and background (what a scroller notices first) never repeat the last reels'.
// v27 (Dec 22, Abir: "every reel looks the same"): each post type has its own colour family, so a news reel, a
// how-to and a mistake reel look different at first sight; the picker still avoids the last reels' looks within it
const TYPE_PAL = { news: [1, 4], howto: [4, 6], "howto-fix": [4, 6], mistake: [7, 5], myth: [0, 5], compare: [3, 0], opinion: [7, 2], stat: [3, 1], github: [3, 1], tool: [3, 1], prompt: [0, 2], list: [2, 6], story: [2, 5] };
function pickStyle(seed, avoid = [], force = {}, postType = "") {
  const pals = TYPE_PAL[String(postType || "").toLowerCase()];
  const rnd = (s) => { s = (s ^ 0x9e3779b9) >>> 0; s = Math.imul(s ^ (s >>> 16), 0x85ebca6b) >>> 0; s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35) >>> 0; return (s ^ (s >>> 16)) >>> 0; };
  const keys = Object.keys(DIMS);
  const old = avoid.map((fp) => String(fp).split("."));
  let best = null, bestScore = 1e9;
  for (let k = 0; k < 600; k++) {
    let s = rnd((Number(seed) || 0) * 7919 + k);
    const st = {};
    for (const d of keys) { s = rnd(s); st[d] = force[d] ?? (d === "pal" && pals ? pals[s % pals.length] : s % DIMS[d]); }
    const fp = keys.map((d) => st[d]).join(".");
    const worst = Math.max(0, ...old.map((o) => fp.split(".").filter((x, i) => x === o[i]).length));
    // palette differs from the last 3 reels, font and background from the last 2
    const fresh = old.slice(pals ? -1 : -3).every((o) => String(st.pal) !== o[0]) && old.slice(-2).every((o) => String(st.font) !== o[1] && String(st.bg) !== o[2]);
    if (worst <= 2 && fresh) return { ...st, fp };
    if (worst < bestScore && fresh) { bestScore = worst; best = { ...st, fp }; }
  }
  return best || { pal: 0, font: 0, bg: 0, tile: 0, cap: 0, entry: 0, trans: 0, fp: "0.0.0.0.0.0.0" };
}

// ---------------------------------------------------------------- helpers
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const num = (page, s) => (page === "BN" ? String(s ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[d]) : String(s ?? ""));
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (s) => String(s ?? "").replace(/[\[\]*]/g, "").trim();
const r3 = (x) => +Number(x).toFixed(3);
const J = JSON.stringify;

// v28: maxH keeps bigger type inside its row or card
function fit(X, text, maxW, maxLines, base, min = 46, maxH = Infinity) {
  const F = X.F, words = plain(text).split(/\s+/).filter(Boolean);
  for (let fs = base; fs >= min; fs -= 2) {
    let lines = 1, x = 0, wide = false;
    for (const w of words) {
      const ww = [...w].length * fs * F.em, sp = x ? fs * 0.28 : 0;
      if (ww > maxW) wide = true; // one long word cannot wrap
      if (x + sp + ww > maxW && x > 0) { lines++; x = ww; } else x += sp + ww;
    }
    if (!wide && lines <= maxLines && lines * fs * F.lh <= maxH) return { fs, lines, h: lines * fs * F.lh, ok: true };
  }
  return { fs: min, lines: maxLines, h: maxLines * min * F.lh, ok: false };
}
// "Cut [42%] of spend" -> word spans, bracketed words get the accent. Spaces are margins (flex keeps them).
function rich(X, text, cls = "w") {
  let on = false;
  return String(text ?? "").split(/\s+/).filter(Boolean).map((w) => {
    if (w.startsWith("[")) on = true;
    const acc = on;
    if (w.includes("]")) on = false;
    return `<span class="${cls}${acc ? " acc" : ""}">${esc(num(X.page, plain(w)))}</span>`;
  }).join("");
}
// element entrance in the reel's chosen style
function enter(X, sel, t, dur = 0.5, delayStagger = 0) {
  const st = delayStagger ? `,stagger:${delayStagger}` : "";
  if (X.entry === "pop") return `tl.fromTo(${J(sel)},{opacity:0,scale:.4},{opacity:1,scale:1,duration:${dur},ease:"back.out(1.9)"${st}},${r3(t)});`;
  if (X.entry === "rise") return `tl.fromTo(${J(sel)},{opacity:0,y:90,filter:"blur(10px)"},{opacity:1,y:0,filter:"blur(0px)",duration:${dur},ease:"expo.out"${st}},${r3(t)});`;
  return `tl.fromTo(${J(sel)},{opacity:0,rotationX:-80,transformPerspective:900,transformOrigin:"50% 100%"},{opacity:1,rotationX:0,duration:${dur},ease:"expo.out"${st}},${r3(t)});`;
}
const float = (sel, t, dur, amp = 10) => (dur > 1.4 ? `tl.to(${J(sel)},{y:${-amp},duration:${r3(Math.min(1.6, dur / 2))},ease:"sine.inOut",yoyo:true,repeat:1},${r3(t)});` : "");
const shine = (sel, t) => `tl.fromTo(${J(sel + " .shine")},{xPercent:-160},{xPercent:160,duration:.9,ease:"power2.inOut"},${r3(t)});`;

// a tile holding a logo or an icon; brand logos sit on the card colour, never recoloured
// v21 (sample check: the dark GitHub mark disappeared on a dark glass tile): on a dark palette, a full-colour logo's
// near-black parts are drawn in the palette's text colour, so a black mark (GitHub, X, Notion, Vercel...) stays visible
const lumOf = (hex) => { let h = hex.replace("#", ""); if (h.length === 3) h = h.split("").map((c) => c + c).join(""); const v = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
function lightenDark(svg) {
  let out = svg.replace(/(fill|stroke)(=")(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})(")/g, (m, a, b, c, d) => (lumOf(c) < 0.18 ? `${a}${b}currentColor${d}` : m))
    .replace(/(fill|stroke):\s*(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})/g, (m, a, c) => (lumOf(c) < 0.18 ? `${a}:currentColor` : m))
    .replace(/(fill|stroke)(=")(black|#000)(")/gi, "$1$2currentColor$4");
  // paths with no colour of their own are drawn black by default; a fill on the root reaches only those paths
  // (v27c, Dec 22 sample: the NVIDIA wordmark has unfilled letters next to its green eye and vanished on a dark tile)
  if (!/^<svg[^>]*\sfill=/.test(out)) out = out.replace(/<svg/, '<svg fill="currentColor"');
  return out;
}
function tile(X, el, size, id, extra = "") {
  const e0 = A.element(el);
  const e = e0 && !e0.mono && e0.kind === "brand" && X.P && !X.P.light ? { ...e0, svg: lightenDark(e0.svg), mono: lightenDark(e0.svg) !== e0.svg ? "part" : false } : e0;
  const pad = Math.round(size * (e.kind === "brand" ? 0.2 : 0.14));
  const inner = e.mono ? `<div class="ti" style="color:var(--fg)">${e.svg}</div>` : `<div class="ti">${e.svg}</div>`; // "part": only the dark parts take --fg
  const tcls = e.kind === "brand" || X.tile !== "outline" ? `tile t-${X.tile}` : "tile t-card";
  return `<div class="${tcls}" id="${id}" style="width:${size}px;height:${size}px;padding:${pad}px;border-radius:${Math.round(size * 0.26)}px;${extra}">${inner}<i class="shine"></i></div>`;
}
const at = (x, y, w, h) => `left:${Math.round(x - w / 2)}px;top:${Math.round(y - h / 2)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`;
const label = (X, text, x, y, w, id, size = 54, lines = 2) => {
  if (!plain(text)) return "";
  const f = fit(X, text, w - 40, lines, size, 40);
  return `<div class="lbl" id="${id}" style="left:${Math.round(x - w / 2)}px;top:${Math.round(y)}px;width:${Math.round(w)}px;font-size:${f.fs}px">${esc(num(X.page, plain(text)))}</div>`;
};
// split a beat into n even moments for things that arrive one after another
const beats = (S, D, n, lead = 0.25, tail = 0.6) => Array.from({ length: n }, (_, k) => S + lead + (k * Math.max(0.3, D - lead - tail)) / Math.max(1, n));
// v13: an item lands on the word that names it. X.words holds this scene's spoken words with their real times
// (forced alignment). An item whose name is not heard in the scene keeps its even beat; order is always kept.
const keyOf = (t) => String(t || "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, "");
const nameOf = (it) => (typeof it === "string" ? it : it ? it.text || it.label || it.brand || it.name || it.icon || "" : "");
// v17: the first item never waits more than 0.35 s into its scene (frame audit: a scene that opened on its subtitle
// alone looked empty for up to a second); later items still land on their spoken words
function syncBeats(X, S, D, items, lead = 0.25, tail = 0.6, firstBy = 0.35) {
  const n = Math.max(1, items.length), even = beats(S, D, n, lead, tail);
  const ws = (X.words || []).filter((w) => w.start >= S - 0.05 && w.start < S + D - 0.2);
  if (!ws.length) return even;
  const out = [];
  let from = 0, last = S;
  items.forEach((it, k) => {
    // the item's content words (numbers are often written as digits but spoken as words, so they are skipped)
    const wants = nameOf(it).split(/\s+/).map(keyOf).filter((w) => w.length >= 2 && !/[0-9০-৯]/.test(w));
    const same = (got, want) => {
      const stem = Math.min(want.length, got.length, X.page === "BN" ? 3 : 4);
      return got === want || (got.length >= 3 && want.length >= 3 && (got.startsWith(want) || want.startsWith(got))) || (stem >= 3 && got.slice(0, stem) === want.slice(0, stem));
    };
    let hit = -1;
    for (let j = from; j < ws.length && hit < 0; j++) { const got = keyOf(ws[j].text); if (got && wants.some((w) => same(got, w))) hit = j; }
    let t = hit >= 0 ? Math.max(S + 0.05, ws[hit].start - 0.08) : even[k];
    if (hit >= 0) from = hit + 1;
    t = Math.max(t, k ? last + 0.22 : S + 0.05);
    if (k === 0) t = Math.min(t, S + firstBy);
    out.push(Math.min(t, S + D - 0.25)); last = out[k];
  });
  return out;
}

// ---------------------------------------------------------------- scenes (each returns {html, tl, sfx})
const SC = {};

SC.hook = (sc, X, S, D) => {
  const id = X.id, tl = [], sfx = [];
  const el = sc.brand ? { brand: sc.brand } : sc.icon || sc.emoji ? { icon: sc.icon || sc.emoji } : sc.text;
  const text = sc.text || sc.title || "";
  const f = fit(X, text, W - 2 * SIDE, 3, X.page === "BN" ? 104 : 112, 64);
  let html = "";
  const hasNum = sc.value !== undefined && String(sc.value).trim() !== "";
  if (hasNum) {
    // v28: "24 skills" at 260 px ran past both edges; words after the number now shrink it to fit (it also pops to 1.1x)
    const big = (sc.prefix || "") + sc.value + (sc.suffix || "");
    html += `<div class="giant" id="${id}g" style="top:${STAGE.top + 40}px;font-size:${fit(X, big.replace(/\s+/g, "\u00a0"), X.page === "BN" ? 1260 : 1030, 1, 260, 90).fs}px">${esc(num(X.page, big))}</div>`;
  } else {
    html += `<div class="halo" id="${id}h" style="${at(CX, STAGE.cy - 120, 620, 620)}"></div><div class="hold" style="${at(CX, STAGE.cy - 120, 440, 440)}">${tile(X, el, 440, `${id}t`)}</div>`;
  }
  if (sc.wrong) html += `<div class="wrong" id="${id}x" style="top:${STAGE.top + 455}px"><span>${esc(num(X.page, plain(sc.wrong)))}<i></i></span></div>`;
  html += `<h1 class="hk" id="${id}k" style="top:${hasNum ? STAGE.top + 360 : STAGE.top + 560}px;font-size:${f.fs}px">${rich(X, text)}</h1>`;
  // frame 0 is the thumbnail: everything is already there; motion starts right after
  tl.push(`tl.fromTo("#${id} .acc",{scale:1},{scale:1.08,duration:.22,yoyo:true,repeat:1,ease:"power2.out"},${r3(S + 0.45)});`,
    `tl.fromTo("#${id}k",{scale:1.04},{scale:1,duration:1.2,ease:"power2.out"},${r3(S)});`);
  if (hasNum) tl.push(`tl.fromTo("#${id}g",{scale:1.08},{scale:1,duration:.6,ease:"back.out(2)"},${r3(S)});`);
  else tl.push(shine(`#${id}t`, S + 0.3), float(`#${id}t`, S + 0.2, D), `tl.fromTo("#${id}h",{scale:.7,opacity:.0},{scale:1.1,opacity:.55,duration:1.2,ease:"power2.out"},${r3(S)});`);
  if (sc.wrong) { tl.push(`tl.fromTo("#${id}x i",{scaleX:0},{scaleX:1,duration:.3,ease:"power3.inOut"},${r3(S + 0.35)});`); sfx.push({ name: "hit", at: S + 0.4, vol: 0.3 }); }
  // v17 (frame audit Dec 15: every opening sat still after ~1.2 s): the headline keeps pushing in to the end of the
  // hook, the logo or icon turns once at ~1.2 s and a ring bursts from it at ~2.1 s, so the first 3 s keep moving
  if (S === 0) {
    // v19: an accent wash fills the frame twice (~0.6 s and ~1.8 s), so the hook never reads as a still picture
    html = `<div class="kfl" id="${id}fl"></div>` + html;
    [0.6, 1.8].filter((a) => a < D - 0.4).forEach((a) => tl.push(`tl.to("#${id}fl",{keyframes:[{opacity:.6,duration:.14,ease:"power2.out"},{opacity:0,duration:.6,ease:"power2.in"}]},${r3(S + a)});`));
    tl.push(`tl.to("#${id}k",{scale:1.06,duration:${r3(Math.max(0.6, D - 1.25))},ease:"none"},${r3(S + 1.2)});`);
    if (!hasNum && D > 1.6) {
      html += `<div class="ring" id="${id}r" style="${at(CX, STAGE.cy - 120, 460, 460)};opacity:0"></div>`;
      // 2D only: a 3D turn let the tile's glass shine spill outside its rounded corners in the sample
      tl.push(`tl.to("#${id}t",{keyframes:[{scale:1.14,rotation:-8,duration:.22,ease:"power2.out"},{scale:1,rotation:0,duration:.45,ease:"back.out(2.4)"}]},${r3(S + 1.2)});`);
      if (D > 2.4) tl.push(`tl.fromTo("#${id}r",{scale:.9,opacity:.85},{scale:1.6,opacity:0,duration:.8,ease:"power2.out"},${r3(S + 2.1)});`);
    } else if (hasNum && D > 1.6) tl.push(`tl.to("#${id}g",{keyframes:[{scale:1.1,duration:.18,ease:"power2.out"},{scale:1,duration:.35,ease:"back.out(3)"}]},${r3(S + 1.3)});`);
  }
  return { html, tl, sfx, noCaps: true };
};

// one big thing: a logo or an idea icon with its label
SC.logo = (sc, X, S, D) => {
  const id = X.id, el = sc.brand ? { brand: sc.brand } : { icon: sc.icon || sc.emoji || sc.label || sc.title };
  const html = `<div class="ring" id="${id}r" style="${at(CX, STAGE.cy - 40, 640, 640)}"></div><div class="hold" style="${at(CX, STAGE.cy - 40, 460, 460)}">${tile(X, el, 460, `${id}t`)}</div>` + label(X, sc.label || sc.title || sc.brand, CX, STAGE.cy + 230, 860, `${id}l`, 64);
  return {
    html,
    tl: [enter(X, `#${id}t`, S + 0.1, 0.55), shine(`#${id}t`, S + 0.6), float(`#${id}t`, S + 0.7, D - 0.8), enter(X, `#${id}l`, S + 0.35, 0.4),
      `tl.fromTo("#${id}r",{scale:.5,opacity:.8},{scale:1.25,opacity:0,duration:1.1,ease:"power2.out"},${r3(S + 0.2)});`],
    sfx: [{ name: "pop", at: S + 0.12, vol: 0.32 }],
  };
};
SC.icon = SC.logo;

// 2-4 logos or icons arriving one by one (e.g. "Meta, Google and TikTok")
SC.logos = (sc, X, S, D) => {
  const id = X.id, items = (sc.brands || sc.items || []).slice(0, 4);
  const n = items.length || 1, size = n <= 2 ? 330 : 280, tl = [], sfx = [];
  const pos = n <= 3 ? items.map((_, k) => [CX + (k - (n - 1) / 2) * (size + 50), STAGE.cy - 60]) : items.map((_, k) => [CX + (k % 2 ? 1 : -1) * (size / 2 + 30), STAGE.cy - 220 + Math.floor(k / 2) * (size + 70)]);
  let html = "";
  const ts = syncBeats(X, S, D, items, 0.15, 0.9);
  items.forEach((it, k) => {
    const el = typeof it === "string" ? it : it;
    html += `<div class="hold" style="${at(pos[k][0], pos[k][1], size, size)}">${tile(X, el, size, `${id}t${k}`)}</div>`;
    const name = typeof it === "string" ? it : it.text || it.brand || "";
    if (n <= 3) html += label(X, name, pos[k][0], pos[k][1] + size / 2 + 24, size, `${id}n${k}`, 44, 1);
    tl.push(enter(X, `#${id}t${k}`, ts[k], 0.5), shine(`#${id}t${k}`, ts[k] + 0.4));
    if (n <= 3) tl.push(enter(X, `#${id}n${k}`, ts[k] + 0.15, 0.35));
    sfx.push({ name: "pop", at: ts[k], vol: 0.3 });
  });
  if (sc.label) { html += label(X, sc.label, CX, STAGE.bot - 110, 900, `${id}l`, 58); tl.push(enter(X, `#${id}l`, ts[n - 1] + 0.3, 0.4)); }
  return { html, tl, sfx };
};

// A -> B: two things joined by a line that draws itself, a packet travels across (connect, send, integrate)
SC.connect = (sc, X, S, D) => {
  const id = X.id, size = 330, y = STAGE.cy - 60, xa = 235, xb = W - 235;
  const elA = sc.from || sc.left || {}, elB = sc.to || sc.right || {};
  let html = `<svg class="plot" viewBox="0 0 ${W} ${H}"><path class="dash" d="M${xa + size / 2 - 10} ${y} L${xb - size / 2 + 10} ${y}"/><path class="ln" id="${id}p" pathLength="1" d="M${xa + size / 2 - 10} ${y} L${xb - size / 2 + 10} ${y}"/></svg>`;
  html += `<div class="hold" style="${at(xa, y, size, size)}">${tile(X, elA, size, `${id}a`)}</div><div class="hold" style="${at(xb, y, size, size)}">${tile(X, elB, size, `${id}b`)}</div>`;
  html += label(X, elA.label || elA.text || elA.brand || "", xa, y + size / 2 + 26, 340, `${id}la`, 46, 2) + label(X, elB.label || elB.text || elB.brand || "", xb, y + size / 2 + 26, 340, `${id}lb`, 46, 2);
  html += `<div class="packet" id="${id}k" style="left:${xa + size / 2 - 22}px;top:${y - 22}px"></div>`;
  if (sc.via) html += `<div class="hold" style="${at(CX, y - 220, 170, 170)}">${tile(X, sc.via, 170, `${id}v`)}</div>`;
  if (sc.label) html += label(X, sc.label, CX, STAGE.bot - 90, 900, `${id}l`, 56);
  const t1 = S + 0.15, t2 = S + Math.min(1.1, D * 0.3), travel = Math.max(0.8, D - (t2 - S) - 0.9);
  const tl = [enter(X, `#${id}a`, t1), enter(X, `#${id}la`, t1 + 0.2, 0.35), enter(X, `#${id}b`, t2), enter(X, `#${id}lb`, t2 + 0.2, 0.35),
    `tl.fromTo("#${id}p",{strokeDashoffset:1},{strokeDashoffset:0,duration:${r3(travel * 0.6)},ease:"power2.inOut"},${r3(t2 + 0.3)});`,
    `tl.fromTo("#${id}k",{x:0,opacity:0},{x:${xb - xa - size},opacity:1,duration:${r3(travel)},ease:"power1.inOut"},${r3(t2 + 0.3)});`,
    `tl.to("#${id}b",{scale:1.08,duration:.18,yoyo:true,repeat:1,ease:"power2.out"},${r3(t2 + 0.3 + travel)});`];
  if (sc.via) tl.push(enter(X, `#${id}v`, t2 + 0.5, 0.45));
  if (sc.label) tl.push(enter(X, `#${id}l`, t2 + 0.6, 0.4));
  return { html, tl, sfx: [{ name: "pop", at: t1, vol: 0.3 }, { name: "pop", at: t2, vol: 0.3 }, { name: "whoosh", at: t2 + 0.3, vol: 0.2 }, { name: "tick", at: t2 + 0.3 + travel, vol: 0.3 }] };
};

// a hub with satellites ("7 agents on one account", "one tool, many jobs")
SC.orbit = (sc, X, S, D) => {
  const id = X.id, items = (sc.items || []).slice(0, 8), n = items.length || 1, R = items.some((it) => it && it.text) ? 290 : 320, cy = STAGE.cy - 40, size = 150; // v27: room for names at the frame edge
  let html = `<svg class="plot" viewBox="0 0 ${W} ${H}"><circle class="orb" id="${id}o" cx="${CX}" cy="${cy}" r="${R}" pathLength="1"/></svg>`;
  html += `<div class="sat" id="${id}s" style="${at(CX, cy, 2 * R + size, 2 * R + size)}">`;
  items.forEach((it, k) => {
    const ang = -Math.PI / 2 + (k * 2 * Math.PI) / n, x = R + size / 2 + R * Math.cos(ang), y = R + size / 2 + R * Math.sin(ang);
    // v27 (Dec 22 sample: satellites showed icons with no names): each satellite carries its name under it
    // v29b: the upper ones carry it above, a long name went behind the centre tile
    const up = Math.sin(ang) < -0.2;
    const nm = typeof it === "object" && it.text ? `<b id="${id}m${k}" style="opacity:0;position:absolute;${up ? "bottom" : "top"}:${size + 10}px;left:50%;transform:translateX(-50%);width:230px;white-space:normal;text-align:center;line-height:1.1;font-size:${String(plain(it.text)).length > 12 ? 30 : 34}px;font-weight:700;color:var(--fg);text-shadow:0 2px 12px rgba(0,0,0,.35)">${esc(num(X.page, plain(it.text)))}</b>` : "";
    html += `<div class="hold up" style="${at(x, y, size, size)}">${tile(X, it, size, `${id}i${k}`)}${nm}</div>`;
  });
  html += `</div><div class="hold" style="${at(CX, cy, 300, 300)}">${tile(X, sc.center || sc.brand || { icon: "robot" }, 300, `${id}c`)}</div>`;
  if (sc.count !== undefined) html += `<div class="badge" id="${id}n" style="left:${CX + 80}px;top:${cy - 190}px">${esc(num(X.page, sc.count))}</div>`;
  if (sc.label) html += label(X, sc.label, CX, cy + R + (items.some((it) => it && it.text) ? 175 : 110), 900, `${id}l`, 56);
  const ts = syncBeats(X, S, D, items, 0.6, 0.6), tl = [enter(X, `#${id}c`, S + 0.1, 0.55), shine(`#${id}c`, S + 0.5),
    `tl.fromTo("#${id}o",{strokeDashoffset:1},{strokeDashoffset:0,duration:${r3(Math.min(1.2, D * 0.4))},ease:"power2.inOut"},${r3(S + 0.3)});`,
    `tl.fromTo("#${id}s",{rotation:-14},{rotation:10,duration:${r3(D)},ease:"none"},${r3(S)});`,
    `tl.fromTo("#${id}s .up",{rotation:14},{rotation:-10,duration:${r3(D)},ease:"none"},${r3(S)});`];
  const sfx = [{ name: "pop", at: S + 0.12, vol: 0.32 }];
  // v27c (Dec 22 sample: names showed before their icon and over the scene before): a name fades in with its icon
  items.forEach((it, k) => { tl.push(enter(X, `#${id}i${k}`, ts[k], 0.4)); if (typeof it === "object" && it.text) tl.push(`tl.fromTo("#${id}m${k}",{opacity:0},{opacity:1,duration:.3},${r3(ts[k] + 0.15)});`); sfx.push({ name: "pop", at: ts[k], vol: 0.2 }); });
  if (sc.count !== undefined) tl.push(`tl.fromTo("#${id}n",{scale:0},{scale:1,duration:.4,ease:"back.out(2.4)"},${r3(ts[n - 1] + 0.3)});`);
  if (sc.label) tl.push(enter(X, `#${id}l`, ts[n - 1] + 0.4, 0.4));
  return { html, tl, sfx };
};

// 2-4 points, each an icon and a few words, arriving with the voice; the current one is lit
SC.points = (sc, X, S, D) => {
  const id = X.id, items = listItems(sc, 4), n = items.length || 1, hasT = !!plain(sc.title || "");
  const room = STAGE.bot - STAGE.top - 40 - (hasT ? 130 : 0), rowH = Math.min(240, room / n), y0 = STAGE.cy + (hasT ? 65 : 0) - (rowH * n) / 2 + rowH / 2 - 20, isz = Math.min(170, rowH - 30);
  let html = titleOf(X, sc, id);
  const ts = lastBy(syncBeats(X, S, D, items, 0.2, 0.5), S, D), tl = hasT ? [enter(X, `#${id}h`, S + 0.05, 0.4)] : [], sfx = [];
  items.forEach((it, k) => {
    const y = y0 + k * rowH, f = fit(X, it.text, W - 2 * SIDE - isz - 60, 2, 96, 46, rowH - 24);
    html += `<div class="pt" id="${id}p${k}" style="left:${SIDE}px;top:${Math.round(y - rowH / 2 + 10)}px;width:${W - 2 * SIDE}px;height:${Math.round(rowH - 20)}px"><div class="hold rel" style="width:${isz}px;height:${isz}px">${tile(X, itemEl(sc, it, k), isz, `${id}t${k}`)}</div><span style="font-size:${f.fs}px">${esc(num(X.page, plain(it.text)))}</span></div>`;
    tl.push(enter(X, `#${id}p${k}`, ts[k], 0.45), shine(`#${id}t${k}`, ts[k] + 0.3));
    if (k > 0) tl.push(`tl.to("#${id}p${k - 1}",{opacity:.45,scale:.96,duration:.3},${r3(ts[k])});`);
    sfx.push({ name: "pop", at: ts[k], vol: 0.26 });
  });
  return { html, tl, sfx };
};
SC.checklist = SC.points;

// a number that counts up, with an icon; a ring when it is a percent
SC.counter = (sc, X, S, D) => {
  const id = X.id, v = Number(sc.value), pct = String(sc.suffix || "").trim() === "%" && v > 0 && v <= 100;
  const dec = String(sc.value).includes(".") ? String(sc.value).split(".")[1].length : 0, cy = STAGE.cy - 40;
  let html = "";
  if (pct) html += `<svg class="plot" viewBox="0 0 ${W} ${H}"><circle class="trk" cx="${CX}" cy="${cy}" r="300"/><circle class="arc" id="${id}r" cx="${CX}" cy="${cy}" r="300" pathLength="100" transform="rotate(-90 ${CX} ${cy})"/></svg>`;
  html += `<div class="hold" style="${at(CX, cy - (pct ? 120 : 250), 170, 170)}">${tile(X, sc.brand ? { brand: sc.brand } : { icon: sc.icon || sc.label || "data" }, 170, `${id}t`)}</div>`;
  html += `<div class="giant" id="${id}g" style="top:${cy - (pct ? 40 : 110)}px;font-size:${fit(X, ((sc.prefix || "") + sc.value + (sc.suffix || "")).replace(/\s+/g, "\u00a0"), pct ? 520 : 960, 1, pct ? 170 : 230, 90).fs}px">${esc(num(X.page, sc.prefix || ""))}<b class="odo" id="${id}c" data-to="${esc(String(sc.value))}">${esc(num(X.page, sc.value))}</b>${esc(num(X.page, sc.suffix || ""))}</div>`;
  html += label(X, sc.label, CX, cy + (pct ? 330 : 200), 880, `${id}l`, 58);
  html += `<div class="burst" id="${id}x" style="left:${CX}px;top:${cy - (pct ? 40 : 110) + 110}px">${Array.from({ length: 10 }, () => "<i></i>").join("")}</div>`;
  const tl = [enter(X, `#${id}t`, S + 0.1, 0.45), `tl.fromTo("#${id}g",{opacity:0,scale:.8},{opacity:1,scale:1,duration:.5,ease:"expo.out"},${r3(S + 0.2)});`,
    `odo("#${id}c",${r3(S + 0.25)},${r3(Math.min(1.4, D * 0.5))},${J(X.page)});`, `burst("#${id}x",${r3(S + 0.3 + Math.min(1.4, D * 0.5))});`, enter(X, `#${id}l`, S + 0.6, 0.4)];
  if (pct) tl.push(`tl.fromTo("#${id}r",{strokeDashoffset:100},{strokeDashoffset:${r3(100 - v)},duration:${r3(Math.min(1.4, D * 0.5))},ease:"power3.out"},${r3(S + 0.25)});`);
  return { html, tl, sfx: [{ name: "tick", at: S + 0.25, vol: 0.25 }, { name: "pop", at: S + 0.1, vol: 0.25 }] };
};
SC.stat = SC.counter;

// bar chart that builds bar by bar; the highlighted bar lights up and gets a note
SC.chart = (sc, X, S, D) => {
  const id = X.id;
  let vals, labels, hi;
  if (sc.type === "bars") { vals = [sc.before?.value, sc.after?.value].map(Number); labels = [sc.before?.label, sc.after?.label]; hi = 1; }
  else { vals = (sc.values || []).slice(0, 6).map(Number); labels = (sc.labels || []).slice(0, 6); hi = Number.isInteger(sc.highlight) ? sc.highlight : vals.length - 1; }
  if (!vals.length || vals.some((v) => !Number.isFinite(v))) return SC.points({ items: labels }, X, S, D);
  const top = STAGE.top + 250, base = STAGE.bot - 190, ph = base - top, n = vals.length, gap = n <= 3 ? 80 : 36;
  const bw = Math.min(220, (W - 2 * SIDE - gap * (n - 1)) / n), x0 = CX - (bw * n + gap * (n - 1)) / 2, mx = Math.max(...vals.map(Math.abs), 1e-9);
  let html = `<div class="axis" style="top:${base}px"></div>`;
  if (sc.icon || sc.brand) html += `<div class="hold" style="${at(SIDE + 70, STAGE.top + 60, 130, 130)}">${tile(X, sc.brand ? { brand: sc.brand } : { icon: sc.icon }, 130, `${id}i`)}</div>`;
  if (sc.title || sc.label) html += label(X, sc.title || sc.label, CX + (sc.icon || sc.brand ? 80 : 0), STAGE.top + 25, 760, `${id}h`, 52, 1);
  const ts = syncBeats(X, S, D, vals.map((_, k) => ({ text: labels[k] || "" })), 0.3, 1.0), tl = [], sfx = [];
  if (sc.icon || sc.brand) tl.push(enter(X, `#${id}i`, S + 0.05, 0.4));
  if (sc.title || sc.label) tl.push(enter(X, `#${id}h`, S + 0.1, 0.4));
  vals.forEach((v, k) => {
    const h = Math.max(10, Math.round((Math.abs(v) / mx) * ph)), x = Math.round(x0 + k * (bw + gap));
    const dec = String(v).includes(".") ? String(v).split(".")[1].length : 0;
    html += `<div class="bar${k === hi ? " hi" : ""}" id="${id}b${k}" style="left:${x}px;width:${Math.round(bw)}px;top:${base - h}px;height:${h}px"></div>`;
    html += `<div class="val" id="${id}v${k}" style="left:${x - 30}px;width:${Math.round(bw) + 60}px;top:${base - h - 84}px">${esc(num(X.page, sc.prefix || ""))}<span class="cnt" data-to="${v}" data-dec="${dec}">0</span>${esc(num(X.page, sc.unit || ""))}</div>`;
    html += `<div class="xl" style="left:${x - gap / 2}px;width:${Math.round(bw + gap)}px;top:${base + 18}px">${esc(num(X.page, plain(labels[k])))}</div>`;
    tl.push(`tl.fromTo("#${id}b${k}",{scaleY:0},{scaleY:1,duration:.55,ease:"expo.out"},${r3(ts[k])});`, `tl.fromTo("#${id}v${k}",{opacity:0,y:24},{opacity:1,y:0,duration:.3},${r3(ts[k] + 0.12)});`, `count("#${id}v${k} .cnt",${r3(ts[k])},.55,${J(X.page)});`);
    sfx.push({ name: "pop", at: ts[k], vol: 0.2 });
  });
  const tHi = ts[n - 1] + 0.6;
  tl.push(`tl.to("#${id} .bar:not(.hi)",{opacity:.35,duration:.3},${r3(tHi)});`);
  if (sc.note) {
    html += `<div class="note" id="${id}n" style="left:${CX - 300}px;top:${base + 100}px;width:600px">${esc(num(X.page, plain(sc.note)))}</div>`;
    tl.push(enter(X, `#${id}n`, tHi + 0.1, 0.4));
  }
  return { html, tl, sfx };
};
SC.bars = SC.chart;

// process: icon nodes on a line, a token travels from step to step, finished steps get a tick
// v24 (Dec 20 video checks: "steps scene is missing its title", "step 3 missing"): the scene's title shows on top,
// a number the writer put before an item ("1.", "১.") is dropped because the scene numbers the items itself, and the
// last item lands at least 1.2 s before the scene ends
const unnum = (t) => String(t || "").replace(/^\s*[0-9০-৯]+\s*[.)।:-]\s*/, "");
// v27 (Dec 22, Abir: "same bulb on most cards"): an item's picture is its own icon or brand, else an icon its words
// name, else the scene's brand logo, else its number; the bulb is no longer the default for every row
const itemEl = (sc, it, k) => it.brand ? { brand: it.brand } : !it.icon && A.brandText(plain(it.text)) ? { brand: plain(it.text) } : (it.icon && A.idea(it.icon, false)) || A.idea(plain(it.text), false) ? { icon: it.icon, text: plain(it.text) } : sc.brand ? { brand: sc.brand } : { icon: `keycap-${Math.min(9, k + 1)}` };
const listItems = (sc, max) => (sc.items || []).slice(0, max).map((it) => (typeof it === "string" ? { text: it } : it)).map((it) => ({ ...it, text: unnum(it.text) }));
const titleOf = (X, sc, id) => (plain(sc.title || "") ? label(X, sc.title, CX, STAGE.top - 40, W - 2 * SIDE, `${id}h`, 64, 2) : "");
const lastBy = (ts, S, D) => { const n = ts.length; for (let k = n - 1; k >= 0; k--) ts[k] = Math.min(ts[k], S + D - 1.2 - (n - 1 - k) * 0.45, k < n - 1 ? ts[k + 1] - 0.35 : Infinity); for (let k = 0; k < n; k++) ts[k] = Math.max(ts[k], S + 0.15 + k * 0.3); return ts; };
SC.flow = (sc, X, S, D) => {
  const id = X.id, items = listItems(sc, 5), n = items.length || 1, hasT = !!plain(sc.title || "");
  // v26 (Dec 22 sample: 2 steps sat 590 px apart with an empty middle): rows are at most 260 px apart, centred
  const t0 = STAGE.top + (hasT ? 170 : 60), bot = STAGE.bot - 60, step = n > 1 ? Math.min(260, (bot - t0) / (n - 1)) : 0, top = t0 + (bot - t0 - step * (n - 1)) / 2, nx = SIDE + 75, isz = Math.min(140, step ? step - 40 : 140);
  let html = titleOf(X, sc, id) + `<svg class="plot" viewBox="0 0 ${W} ${H}"><path class="dash" d="M${nx} ${top} L${nx} ${top + step * (n - 1)}"/><path class="ln" id="${id}p" pathLength="1" d="M${nx} ${top} L${nx} ${top + step * (n - 1)}"/></svg>`;
  const ts = lastBy(syncBeats(X, S, D, items, 0.25, 0.5), S, D), tl = hasT ? [enter(X, `#${id}h`, S + 0.05, 0.4)] : [], sfx = [];
  items.forEach((it, k) => {
    const y = n > 1 ? top + step * k : STAGE.cy, f = fit(X, it.text, W - SIDE - (nx + isz / 2 + 40) - 110, 2, 96, 46, step ? step - 24 : 400);
    html += `<div class="hold" style="${at(nx, y, isz, isz)}">${tile(X, itemEl(sc, it, k), isz, `${id}t${k}`)}<b class="tick" id="${id}c${k}">✓</b></div>`;
    html += `<div class="step" id="${id}s${k}" style="left:${nx + isz / 2 + 40}px;top:${Math.round(y - f.h / 2)}px;width:${W - SIDE - (nx + isz / 2 + 40)}px;font-size:${f.fs}px"><em>${num(X.page, k + 1)}</em> ${esc(num(X.page, plain(it.text)))}</div>`;
    tl.push(enter(X, `#${id}t${k}`, ts[k], 0.45), `tl.fromTo("#${id}s${k}",{opacity:0,x:-40},{opacity:1,x:0,duration:.4,ease:"expo.out"},${r3(ts[k] + 0.08)});`);
    if (k < n - 1) tl.push(`tl.to("#${id}s${k}",{opacity:.5,duration:.25},${r3(ts[k + 1])});`, `tl.fromTo("#${id}c${k}",{scale:0},{scale:1,duration:.3,ease:"back.out(2.5)"},${r3(ts[k + 1])});`);
    sfx.push({ name: "pop", at: ts[k], vol: 0.24 });
  });
  if (n > 1) {
    tl.push(`tl.fromTo("#${id}p",{strokeDashoffset:1},{strokeDashoffset:0,duration:${r3(ts[n - 1] - ts[0])},ease:"none"},${r3(ts[0])});`,
      `gsap.set("#${id}k",{x:${nx - 18},y:${top - 18}});`, `tl.fromTo("#${id}k",{opacity:0},{opacity:1,duration:.15},${r3(ts[0])});`,
      `tl.to("#${id}k",{y:${top + step * (n - 1) - 18},duration:${r3(ts[n - 1] - ts[0])},ease:"none"},${r3(ts[0])});`);
    html += `<div class="packet" id="${id}k" style="left:0;top:0;opacity:0"></div>`;
  }
  return { html, tl, sfx };
};
SC.steps = SC.flow;
SC.timeline = SC.flow;

// two sides; the weaker one is struck and greys out, the winner grows and gets a tick
SC.compare = (sc, X, S, D) => {
  const id = X.id;
  const L = sc.left || sc.them || sc.before || {}, R = sc.right || sc.us || sc.after || {};
  const cw = 440, ch = 600, y = STAGE.cy - 40, xl = CX - cw / 2 - 10, xr = CX + cw / 2 + 10; // v29b: inside the frame at the opening zoom too
  const side = (s, x, cls) => {
    const txt = plain(s.text || (s.points || s.items || []).slice(0, 2).join(" · ")), f = fit(X, txt, cw - 70, 4, 64, 40, 230);
    return `<div class="side ${cls}" id="${id}${cls}" style="${at(x, y, cw, ch)}"><div class="hold rel" style="width:190px;height:190px">${tile(X, s.brand ? { brand: s.brand } : s.icon || A.idea(plain(s.label || txt), false) ? { icon: s.icon || s.label, text: txt } : { icon: cls === "old" ? "cross-mark" : "check-mark-button" }, 190, `${id}${cls}t`)}</div><b>${esc(num(X.page, plain(s.label)))}</b><p style="font-size:${f.fs}px">${esc(num(X.page, txt))}</p><i class="stamp">✕</i><i class="okb">✓</i></div>`;
  };
  const html = side(L, xl, "old") + side(R, xr, "new") + `<div class="vs" id="${id}vs" style="top:${y - 220}px">VS</div>`;
  const t2 = S + Math.max(1.1, D * 0.45);
  return {
    html,
    tl: [enter(X, `#${id}old`, S + 0.1, 0.5), `tl.fromTo("#${id}vs",{scale:0},{scale:1,duration:.35,ease:"back.out(2)"},${r3(S + 0.4)});`, enter(X, `#${id}new`, S + 0.55, 0.5),
      `tl.to("#${id}old",{opacity:.5,scale:.94,filter:"grayscale(1)",duration:.35},${r3(t2)});`, `tl.fromTo("#${id}old .stamp",{scale:2.4,opacity:0,rotation:-20},{scale:1,opacity:1,rotation:-12,duration:.3,ease:"power4.in"},${r3(t2)});`,
      `tl.to("#${id}new",{scale:1.02,duration:.35,ease:"back.out(2)"},${r3(t2 + 0.15)});`, `tl.fromTo("#${id}new .okb",{scale:0},{scale:1,duration:.35,ease:"back.out(2.5)"},${r3(t2 + 0.25)});`],
    sfx: [{ name: "pop", at: S + 0.1, vol: 0.25 }, { name: "pop", at: S + 0.55, vol: 0.25 }, { name: "hit", at: t2, vol: 0.35 }],
  };
};
SC.versus = SC.compare;

// an app screen in a phone: the question is typed, the answer arrives line by line
SC.chat = (sc, X, S, D) => {
  const id = X.id, pw = 600, phh = 800, y = STAGE.cy - 20;
  const app = A.element(sc.app ? { brand: sc.app } : { icon: "robot" });
  const answers = (sc.answer || sc.lines || sc.items || []).slice(0, 3).map(plain);
  const q = plain(sc.question || sc.prompt || sc.title || "");
  let html = `<div class="phone" id="${id}f" style="${at(CX, y, pw, phh)}"><div class="pbar"><span class="ai">${app.svg}</span><b>${esc(sc.app || "AI")}</b></div><div class="msgs">`;
  if (q) html += `<div class="bub me" id="${id}q"><span class="typed" data-full="${esc(num(X.page, q))}"></span></div>`;
  answers.forEach((a, k) => { html += `<div class="bub ai2" id="${id}a${k}">${esc(num(X.page, a))}</div>`; });
  html += `</div></div>`;
  const tq = S + 0.45, tqEnd = Math.min(S + D * 0.45, tq + [...q].length * 0.035), per = (S + D - 0.5 - tqEnd) / Math.max(1, answers.length);
  const tl = [`tl.fromTo("#${id}f",{opacity:0,y:140,rotationX:18,transformPerspective:1400},{opacity:1,y:0,rotationX:0,duration:.6,ease:"expo.out"},${r3(S + 0.05)});`];
  if (q) tl.push(`tl.fromTo("#${id}q",{opacity:0,scale:.9},{opacity:1,scale:1,duration:.25},${r3(tq - 0.1)});`, `typeOn("#${id}q .typed",${r3(tq)},${r3(Math.max(0.4, tqEnd - tq))});`);
  answers.forEach((_, k) => tl.push(`tl.fromTo("#${id}a${k}",{opacity:0,y:40},{opacity:1,y:0,duration:.35,ease:"expo.out"},${r3(tqEnd + 0.2 + k * per)});`));
  return { html, tl, sfx: [{ name: "whoosh", at: S + 0.05, vol: 0.2 }, ...answers.map((_, k) => ({ name: "pop", at: tqEnd + 0.2 + k * per, vol: 0.2 }))] };
};
SC.type = SC.chat;

// myth: the wrong belief gets a red stamp, the right one slides in under it
SC.myth = (sc, X, S, D) => {
  const id = X.id, wrong = plain(sc.wrong || sc.myth || ""), right = plain(sc.right || sc.truth || sc.text || "");
  // v27 (Dec 22 sample: as the opener the two cards sat small at the top over an empty lower half): larger words, and
  // the pair is centred on the stage
  const big = S === 0 ? 92 : 70, fw = fit(X, wrong, W - 2 * SIDE - 80, 3, big, 46), fr = fit(X, right, W - 2 * SIDE - 200, 3, big, 46);
  const t2 = S + Math.max(1.0, D * 0.45), hW = fw.h + 80, hR = Math.max(120, fr.h) + 80, top0 = Math.max(STAGE.top, Math.round(STAGE.cy - (hW + 80 + hR) / 2 - 30));
  const html = `<div class="mcard bad" id="${id}w" style="left:${SIDE}px;top:${top0}px;width:${W - 2 * SIDE}px"><span style="font-size:${fw.fs}px">${esc(num(X.page, wrong))}</span><i class="stamp">✕</i></div>` +
    `<div class="mcard good" id="${id}r" style="left:${SIDE}px;top:${top0 + hW + 80}px;width:${W - 2 * SIDE}px"><div class="hold rel" style="width:120px;height:120px">${tile(X, { icon: sc.icon || "check-mark-button" }, 120, `${id}t`)}</div><span style="font-size:${fr.fs}px">${esc(num(X.page, right))}</span></div>`;
  return {
    html,
    tl: [enter(X, `#${id}w`, S + 0.1, 0.45), `tl.fromTo("#${id}w .stamp",{scale:2.6,opacity:0,rotation:-25},{scale:1,opacity:1,rotation:-12,duration:.28,ease:"power4.in"},${r3(S + 0.75)});`,
      `tl.to("#${id}w",{opacity:.55,duration:.3},${r3(t2)});`, enter(X, `#${id}r`, t2, 0.5)],
    sfx: [{ name: "hit", at: S + 0.98, vol: 0.38 }, { name: "pop", at: t2, vol: 0.28 }],
  };
};

SC.end = (sc, X, S, D) => {
  const id = X.id, cue = sc.cue || sc.text || "", f = fit(X, cue, W - 2 * SIDE, 3, 116, 56, 330);
  const html = `<div class="hold" style="${at(CX, STAGE.top + 200, 300, 300)}">${tile(X, sc.brand ? { brand: sc.brand } : { icon: sc.icon || (/follow|ফলো/i.test(cue) ? "bell" : /save|সেভ/i.test(cue) ? "bookmark" : /comment|কমেন্ট/i.test(cue) ? "speech-balloon" : "outbox-tray") }, 300, `${id}t`)}</div>` +
    `<h2 class="cue" id="${id}q" style="top:${STAGE.top + 400}px;font-size:${f.fs}px">${rich(X, cue)}</h2>` +
    (X.handle ? `<div class="handle" id="${id}h" style="top:${STAGE.top + 420 + f.h + 50}px">${esc(X.handle)}</div>` : "");
  return {
    html,
    tl: [enter(X, `#${id}t`, S + 0.05, 0.5), shine(`#${id}t`, S + 0.5), `tl.fromTo("#${id}q",{opacity:0,y:50},{opacity:1,y:0,duration:.5,ease:"expo.out"},${r3(S + 0.25)});`,
      `tl.fromTo("#${id} .acc",{backgroundSize:"0% 100%",color:${J(X.P.fg)}},{backgroundSize:"100% 100%",color:${J(X.P.onA)},duration:.4},${r3(S + 0.7)});`, X.handle ? enter(X, `#${id}h`, S + 0.6, 0.4) : ""],
    sfx: [{ name: "pop", at: S + 0.05, vol: 0.3 }],
    noCaps: true,
  };
};

// proof (plan v12, round 3 Dec 13): the real page, filmed like an editor would. The window rises in at the top of
// the page, the page scrolls down fast (vertical motion blur, scrollbar moves), lands on the words, the camera zooms
// in to 1.6-2.8x and reads along each line while a highlighter sweeps it, the rest of the page dims, then the exact
// words lift out into a large card so they read on any phone. A sharp 6x capture fades in under the zoom.
SC.proof = (sc, X, S, D) => {
  const id = X.id, sh = sc._shot, d = sc._repo || {};
  if (!sh) return SC.logo({ brand: sc.kind === "repo" || sc.repo ? "github" : undefined, icon: "magnifying-glass-tilted-left", label: sc.label || sc.repo || "" }, X, S, D);
  // v20: a desktop capture is one whole browser screen (wider window, no scroll): it shows in full first, then the
  // camera moves in only as far as the marked line needs to read on a phone (1.3x to 2.2x, not 2.8x)
  const dk = !!sh.desktop;
  const fw = dk ? 1000 : 960, bar = 66, wx = (W - fw) / 2, k = fw / sh.w, ih = Math.round(sh.h * k);
  const wh = dk ? ih : 900, /* v29: 1000 reached y 1376 and hid the caption (top 1305) */ wy = dk ? Math.round(STAGE.cy - (ih + bar) / 2 - 40) : STAGE.top - 110;
  const vx = fw / 2, vy = wh * (dk ? 0.45 : 0.4);
  const K = (q) => ({ x: q.x * k, y: q.y * k, w: q.w * k, h: q.h * k });
  const B = sh.box ? K(sh.box) : null, lines = (sh.lines || []).slice(0, 4).map(K);
  const clampY = (ty, s) => Math.max(wh - s * ih, Math.min(0, ty)), clampX = (tx, s) => Math.max(fw - s * fw, Math.min(0, tx));
  const cam = (cx, cy, s) => ({ x: r3(clampX(vx - s * cx, s)), y: r3(clampY(vy - s * cy, s)), scale: r3(s) });
  const src = `data:image/png;base64,${sh.buf.toString("base64")}`;
  let html = `<svg width="0" height="0" style="position:absolute"><filter id="${id}mb" x="0" y="-5%" width="100%" height="110%"><feGaussianBlur id="${id}mbg" stdDeviation="0 0"/></filter></svg>
  <div class="pglow" id="${id}g" style="${at(CX, wy + (wh + bar) / 2, fw + 240, wh + 280)}"></div>
  <div class="pwin" id="${id}w" style="left:${wx}px;top:${wy}px;width:${fw}px;height:${wh + bar}px">
    <div class="pbar3"><i></i><i></i><i></i><span class="purl">${A.ui("lock-simple-fill")}<b>${esc(sh.host)}</b></span></div>
    <div class="pview" style="height:${wh}px"><div class="pzoom" id="${id}z" style="width:${fw}px;height:${ih}px"><img src="${src}" style="width:${fw}px;height:${ih}px">`;
  if (sh.detail) html += `<img class="pdet" id="${id}d" src="data:image/png;base64,${sh.detail.buf.toString("base64")}" style="left:0;top:${Math.round(sh.detail.y * k)}px;width:${fw}px;height:${Math.round(sh.detail.h * k)}px">`;
  if (B) {
    html += `<div class="pspot ${X.P.light ? "lt" : "dk"}" id="${id}s" style="left:${Math.round(B.x - 14)}px;top:${Math.round(B.y - 10)}px;width:${Math.round(B.w + 28)}px;height:${Math.round(B.h + 20)}px"></div>`;
    lines.forEach((l, j) => { html += `<div class="pfill ${X.P.light ? "lt" : "dk"}" id="${id}f${j}" style="left:${Math.round(l.x - 4)}px;top:${Math.round(l.y - 2)}px;width:${Math.round(l.w + 8)}px;height:${Math.round(l.h + 4)}px"></div>`; });
  }
  html += `</div><i class="pthumb" id="${id}b" style="height:${Math.max(60, Math.round((wh * wh) / ih))}px"></i></div><i class="psheen" id="${id}h"></i></div>`;

  const tl = [`tl.fromTo("#${id}w",{opacity:0,y:160,rotationX:10,scale:.94,transformPerspective:1800},{opacity:1,y:0,rotationX:0,scale:1,duration:.7,ease:"expo.out"},${r3(S + 0.05)});`,
    `tl.fromTo("#${id}g",{opacity:0,scale:.7},{opacity:1,scale:1,duration:1,ease:"power2.out"},${r3(S + 0.1)});`,
    `tl.fromTo("#${id}h",{xPercent:-140},{xPercent:260,duration:1.1,ease:"power2.inOut"},${r3(S + 0.35)});`];
  const sfx = [{ name: "whoosh", at: S + 0.05, vol: 0.22 }];
  // 1 scroll: page top -> the words
  // v27 (Dec 22 sample: a Meta help page whose line was not found showed an unrelated middle part): with no line found
  // the window shows the top of the page (its title), never a random middle
  const land = B ? clampY(vy - (B.y + B.h / 2), 1) : 0;
  // v19 (voice test Dec 15: the first second showed an unrelated part of the page): the window opens just above the
  // words and makes a short scroll down to them, so every frame shows the part of the page the reel is about
  const startY = Math.min(0, land + 300);
  const ts = S + 0.35, sd = r3(Math.min(1.5, Math.max(0.8, 0.6 + Math.abs(land - startY) / 4000)));
  const thumbY = (ty) => r3(((-ty) / Math.max(1, ih - wh)) * (wh - Math.max(60, (wh * wh) / ih)));
  tl.push(`gsap.set("#${id}z",{x:0,y:${r3(startY)},scale:1,transformOrigin:"0 0"});`,
    `tl.fromTo("#${id}z",{y:${r3(startY)}},{y:${r3(land)},duration:${sd},ease:"power3.inOut"},${r3(ts)});`,
    `tl.fromTo("#${id}b",{opacity:0,y:${thumbY(startY)}},{opacity:.7,y:${thumbY(startY)},duration:.15},${r3(ts - 0.1)});`,
    `tl.to("#${id}b",{y:${thumbY(land)},duration:${sd},ease:"power3.inOut"},${r3(ts)});`, `tl.to("#${id}b",{opacity:0,duration:.3},${r3(ts + sd + 0.2)});`,
    `tl.set("#${id}z",{filter:"url(#${id}mb)"},${r3(ts)});`, `tl.fromTo("#${id}mbg",{attr:{stdDeviation:"0 0"}},{attr:{stdDeviation:"0 5"},duration:${r3(sd * 0.45)},ease:"power2.in"},${r3(ts)});`,
    `tl.to("#${id}mbg",{attr:{stdDeviation:"0 0"},duration:${r3(sd * 0.5)},ease:"power2.out"},${r3(ts + sd * 0.45)});`, `tl.set("#${id}z",{filter:"none"},${r3(ts + sd)});`);
  if (Math.abs(land - startY) > 200) sfx.push({ name: "whoosh", at: ts, vol: 0.2 });
  let t = ts + sd + 0.12;
  // v23 (Dec 17 sample: with no marked words the slow 1.14x push cut the first letters of every line): the page keeps
  // its full width and the camera reads on by scrolling a little further down instead
  if (!B) { tl.push(`tl.to("#${id}z",{y:${r3(clampY(land - 180, 1))},duration:${r3(Math.max(0.6, S + D - t))},ease:"power1.inOut"},${r3(t)});`); return { html, tl, sfx }; }
  // 2 zoom in on the first line, sharp capture fades in
  const lh = Math.max(...lines.map((l) => l.h)) || B.h;
  // v20b (sample check): on a desktop screen the zoom stops where the whole marked passage still fits the window
  // width, so no line is cut at the edge and the camera does not pan along the lines
  // v23 (Dec 17, Abir: "main focus needs padding"): on a desktop screen the camera frames the whole text column the
  // marked words sit in, with a margin on both sides, so no word of the paragraph is cut at the window edge; the
  // marked lines stay the centre of attention through the highlighter and the dimmed page
  const C = dk && sh.col ? K(sh.col) : null;
  const ux0 = Math.min(B.x, ...lines.map((l) => l.x), C ? C.x : Infinity), ux1 = Math.max(B.x + B.w, ...lines.map((l) => l.x + l.w), C ? C.x + C.w : -Infinity);
  const Z = sc.zoom || (dk ? Math.max(1.0, Math.min(2.2, 52 / lh, (fw * 0.86) / Math.max(1, ux1 - ux0))) : Math.max(1.6, Math.min(2.8, 86 / lh)));
  const span = (l) => {
    if (dk) return [(ux0 + ux1) / 2, (ux0 + ux1) / 2];
    if (l.w * Z <= fw * 0.84) return [l.x + l.w / 2, l.x + l.w / 2];
    return [l.x + (fw * 0.4) / Z, l.x + l.w - (fw * 0.4) / Z];
  };
  const zd = 0.8, first = span(lines[0] || B);
  tl.push(`tl.to("#${id}z",{...${JSON.stringify(cam(first[0], (lines[0] || B).y + (lines[0] || B).h / 2, Z))},duration:${zd},ease:"expo.inOut"},${r3(t)});`);
  if (sh.detail) tl.push(`tl.fromTo("#${id}d",{opacity:0},{opacity:1,duration:.35},${r3(t + zd * 0.35)});`);
  tl.push(`tl.fromTo("#${id}s",{opacity:0},{opacity:1,duration:.45,ease:"power2.out"},${r3(t + zd * 0.6)});`);
  sfx.push({ name: "whoosh", at: t, vol: 0.16 });
  t += zd;
  // 3 read along: camera follows each line while the highlighter sweeps it; the sweeps share the time left
  // before the quote card, which keeps at least 2.4 s on screen
  const want = lines.map((l) => Math.max(0.5, Math.min(1.1, 0.3 + (l.w / fw) * 0.9)));
  const room = Math.max(0.5 * lines.length, S + D - 2.4 - t - 0.3 * (lines.length - 1)), fac = Math.min(1, room / want.reduce((x, y) => x + y, 0));
  lines.forEach((l, j) => {
    const [c0, c1] = span(l), cy = l.y + l.h / 2, sw = r3(Math.max(0.4, want[j] * fac));
    if (j > 0) { tl.push(`tl.to("#${id}z",{...${JSON.stringify(cam(c0, cy, Z))},duration:.3,ease:"power2.inOut"},${r3(t)});`); t += 0.3; }
    tl.push(`tl.fromTo("#${id}f${j}",{scaleX:0},{scaleX:1,duration:${sw},ease:"power1.inOut"},${r3(t)});`);
    if (c1 !== c0) tl.push(`tl.to("#${id}z",{...${JSON.stringify(cam(c1, cy, Z))},duration:${sw},ease:"power1.inOut"},${r3(t)});`);
    sfx.push({ name: "tick", at: t, vol: 0.24 });
    t += sw;
  });
  // 4 lift: the exact words in a large card; camera eases back so the whole passage shows
  // v26 (Dec 22 video check: "support doc text too small to read" in a 3.5 s proof scene that ended before the card):
  // the large quote card always gets the last 1.8 s of the scene, even if the read-along has not finished
  const tl4 = Math.min(t + 0.15, S + D - 1.8);
  let quote = plain(String(sc.quote || sh.text || "")).replace(/^./, (c) => c.toUpperCase());
  // audit fix (Dec 15): a long repo description used to overflow the card and show cut words ("remov").
  // Keep whole words only: drop words from the end until the quote fits 3 lines, then end it with an ellipsis.
  if (quote && !fit(X, quote, fw - 150, 3, 62, 42).ok) {
    const ws = quote.split(/\s+/);
    while (ws.length > 3 && !fit(X, ws.join(" ") + "…", fw - 150, 3, 62, 42).ok) ws.pop();
    quote = ws.join(" ").replace(/[,;:\-–—]+$/, "") + "…";
  }
  if (quote && S + D - tl4 > 1.2) {
    const f = fit(X, quote, fw - 150, 3, 62, 42), chH = Math.round(f.h + 120), cy0 = wy + bar + wh - 36 - chH;
    // the page's own words, as written there (no digit conversion); quote marks ride on the first and last word
    const qa = quote.split(/\s+/), words = qa.map((w, j) => `<span class="qw${/\d/.test(w) ? " qn" : ""}" id="${id}q${j}">${j === 0 ? "“" : ""}${esc(w)}${j === qa.length - 1 ? "”" : ""}</span>`).join(" ");
    html += `<div class="pquote" id="${id}c" style="left:${wx + 36}px;top:${cy0}px;width:${fw - 72}px;height:${chH}px"><em>${A.ui("lock-simple-fill")}${esc(sh.host)}</em><p style="font-size:${f.fs}px">${words}</p></div>`;
    X._qTop = cy0;
    const back = Math.max(1.25, Z * 0.72), bc = cam(B.x + B.w / 2, B.y + B.h / 2, back);
    bc.y = r3(clampY(bc.y - (chH * 0.45), back));
    tl.push(`tl.to("#${id}z",{...${JSON.stringify(bc)},duration:.7,ease:"power3.inOut"},${r3(tl4)});`,
      `tl.fromTo("#${id}c",{opacity:0,y:90,scale:.95},{opacity:1,y:0,scale:1,duration:.55,ease:"expo.out"},${r3(tl4 + 0.1)});`);
    quote.split(/\s+/).forEach((_, j) => tl.push(`tl.fromTo("#${id}q${j}",{opacity:0,y:26,filter:"blur(8px)"},{opacity:1,y:0,filter:"blur(0px)",duration:.32,ease:"power3.out"},${r3(tl4 + 0.3 + j * 0.055)});`));
    tl.push(`tl.to("#${id}z",{scale:${r3(back * 1.05)},duration:${r3(Math.max(0.5, S + D - tl4 - 0.8))},ease:"none"},${r3(tl4 + 0.75)});`);
    sfx.push({ name: "pop", at: tl4 + 0.1, vol: 0.28 });
  }
  if (d.stars != null) {
    const kv = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + "K" : String(n));
    const chip = (n, icon, cls, lbl, j) => `<span class="pchip" id="${id}c${j + 1}"><i class="${cls}">${A.ui(icon)}</i><span class="pnum"><b class="odo" id="${id}n${j + 1}" data-to="${kv(n)}">${kv(n)}</b><em>${esc(lbl)}</em></span><u class="pulse" id="${id}p${j + 1}"></u></span>`;
    // on the quote card's top edge, right side (or the window's bottom when there is no card)
    const chipTop = X._qTop ? X._qTop - 62 : wy + bar + wh - 130;
    html += `<div class="pchips" style="right:${W - (wx + fw - 36)}px;top:${chipTop}px">${chip(d.stars, "star-fill", "pst", X.page === "BN" ? "স্টার" : "stars", 0)}${d.forks != null ? chip(d.forks, "git-fork-bold", "pfk", X.page === "BN" ? "ফর্ক" : "forks", 1) : ""}</div>`;
    const tc = Math.min(tl4 + 0.5, S + D - 1.6);
    [1, 2].forEach((j) => {
      if (j === 2 && d.forks == null) return;
      const tt = tc + (j - 1) * 0.18;
      tl.push(`tl.fromTo("#${id}c${j}",{opacity:0,y:-50,scale:.8},{opacity:1,y:0,scale:1,duration:.5,ease:"back.out(1.8)"},${r3(tt)});`, `odo("#${id}n${j}",${r3(tt + 0.1)},1.1,"EN");`,
        `tl.fromTo("#${id}p${j}",{opacity:.9,scale:1},{opacity:0,scale:1.5,duration:.6,ease:"power2.out",immediateRender:false},${r3(tt + 1.25)});`);
      sfx.push({ name: "pop", at: tt, vol: 0.24 });
    });
  }
  return { html, tl, sfx };
};

// terminal: a dark shell window, each command types out after the prompt, a comment line says what it does,
// the camera nudges down with the active line. Use only real commands from the tool's own README.
SC.terminal = (sc, X, S, D) => {
  const id = X.id, cmds = (sc.lines || sc.commands || []).slice(0, 4).map((c) => (typeof c === "string" ? { cmd: c } : c));
  // v27: the window sits in the middle of the stage (as an opener it sat at the top over an empty lower half)
  const fw = 940, wx = (W - fw) / 2, rowH = 150, wh = 120 + cmds.length * rowH + 40, wy = Math.max(STAGE.top + 10, Math.round(STAGE.cy - wh / 2 - 40));
  let html = `<div class="pglow" id="${id}g" style="${at(CX, wy + wh / 2, fw + 200, wh + 240)}"></div><div class="term" id="${id}w" style="left:${wx}px;top:${wy}px;width:${fw}px;height:${wh}px">
    <div class="tbar"><i></i><i></i><i></i><span>${esc(sc.title || "terminal")}</span></div>`;
  cmds.forEach((c, j) => { html += `<div class="trow" style="top:${100 + j * rowH}px"><div class="tcmd" style="font-size:${Math.max(26, Math.min(50, Math.floor(852 / (0.62 * (String(c.cmd).length + 2)))))}px"><b>$</b> <span class="typed" id="${id}t${j}" data-full="${esc(c.cmd)}"></span><i class="tcur" id="${id}k${j}"></i></div>${c.note ? `<div class="tnote" id="${id}n${j}"># ${esc(num(X.page, plain(c.note)))}</div>` : ""}</div>`; });
  html += `</div>`;
  const tl = [`tl.fromTo("#${id}w",{opacity:0,y:140,scale:.94},{opacity:1,y:0,scale:1,duration:.6,ease:"expo.out"},${r3(S + 0.05)});`, `tl.fromTo("#${id}g",{opacity:0},{opacity:1,duration:.8},${r3(S + 0.1)});`];
  const sfx = [{ name: "whoosh", at: S + 0.05, vol: 0.2 }];
  const per = (D - 0.9) / Math.max(1, cmds.length);
  cmds.forEach((c, j) => {
    const t0 = S + 0.6 + j * per, ty = Math.min(per * 0.5, 0.06 * c.cmd.length + 0.2);
    tl.push(`tl.fromTo("#${id}k${j}",{opacity:0},{opacity:1,duration:.05},${r3(t0 - 0.05)});`, `typeOn("#${id}t${j}",${r3(t0)},${r3(ty)});`);
    if (j < cmds.length - 1) tl.push(`tl.to("#${id}k${j}",{opacity:0,duration:.05},${r3(t0 + per - 0.06)});`);
    if (c.note) tl.push(`tl.fromTo("#${id}n${j}",{opacity:0,x:-30},{opacity:1,x:0,duration:.35,ease:"expo.out"},${r3(t0 + ty + 0.1)});`);
    sfx.push({ name: "tick", at: t0 + ty, vol: 0.2 });
  });
  return { html, tl, sfx };
};
SC.shell = SC.terminal;

// kinetic (v16, Abir's references Dec 15): one idea at a time. A tiny line of connecting words, the key word huge
// with a glow, an optional pill underneath; the key word arrives from a blur on the spoken word and leaves in a blur.
// sc: { beats: [{ small, big, sub, say }] } or one beat as { small, big, sub }. Numbers in big count as the hero.
SC.kinetic = (sc, X, S, D) => {
  const id = X.id, tl = [], sfx = [];
  const bs = (sc.beats && sc.beats.length ? sc.beats : [sc]).slice(0, 3).filter((b) => plain(b.big || b.text));
  if (!bs.length) return SC.logo({ icon: sc.text || "light-bulb", label: sc.text || "" }, X, S, D);
  // when each key word lands: on its spoken word, but the screen is never empty (beat 1 starts with the scene, and
  // frame one of the reel already shows it) and every beat keeps at least 1.1 s on screen
  const said = syncBeats(X, S, D, bs.map((b) => ({ text: plain(b.say || b.big || b.text) })), 0.05, 0.5, Infinity);
  const ts = said.map((t, k) => (k === 0 ? S + 0.02 : Math.min(t - 0.3, S + D - 1.1 * (bs.length - k))));
  for (let k = 1; k < ts.length; k++) ts[k] = Math.max(ts[k], ts[k - 1] + 1.1);
  // v19 (voice test Dec 15: the opening word sat still for 3 s when the voice reached the second key word late): in the
  // reel's opener the second word lands by 1.7 s at the latest, so the screen changes twice inside the first 3 s;
  // the voice still punches it when it says the word
  if (S === 0 && ts.length > 1) ts[1] = Math.max(ts[0] + 1.1, Math.min(ts[1], 1.7));
  // v17 (frame audit Dec 15): the key word comes in with its beat, so the centre is never empty between beats;
  // the spoken word then lands as a punch on the word that is already there
  // v19: a later key word starts to come in while the one before blurs out, so no frame is empty between beats
  const bigAt = ts.map((t, k) => (S === 0 && k === 0 ? 0 : k > 0 ? t - 0.12 : t + 0.06));
  let html = S === 0 ? `<div class="kfl" id="${id}fl"></div>` : "";
  const maxW = W - 2 * 70;
  // v19 (voice test Dec 15): the frame check counts a slow push-in as standing still, so the opener changes the
  // picture clearly about every 0.6 s: a fast first push, an accent wash behind the word, the marker block, then the
  // second word; each of these moves a large part of the frame, not a few pixels
  const wash = (at) => tl.push(`tl.to("#${id}fl",{keyframes:[{opacity:.6,duration:.14,ease:"power2.out"},{opacity:0,duration:.6,ease:"power2.in"}]},${r3(at)});`);
  bs.forEach((b, k) => {
    const big = num(X.page, plain(b.big || b.text)), small = plain(b.small || ""), sub = plain(b.sub || "");
    const len = Math.max(1, [...big].length);
    // the opener's words get room for the push-in and the camera kick (v17; v19: 1.22x at most, both beats), so a
    // kicked word never touches the frame edge
    const op = S === 0;
    const fs = Math.max(120, Math.min(X.page === "BN" ? 250 : 290, Math.floor((op ? maxW / 1.24 : maxW) / (len * X.F.em * 1.02))));
    const two = fs < 150 && big.includes(" ");
    const bfs = two ? Math.min(X.page === "BN" ? 200 : 230, Math.floor(maxW / (Math.max(...big.split(" ").map((w) => [...w].length)) * X.F.em * 1.02))) : fs;
    const bh = Math.round(bfs * (two ? 2.1 : 1.1) * (X.page === "BN" ? 1.12 : 1)), cy = Math.round(H / 2); // the key word sits on the frame centre (50%)
    html += `<div class="kb" id="${id}b${k}">` +
      (small ? `<div class="ksm" id="${id}s${k}" style="bottom:${Math.round(H - (cy - bh / 2) + (X.page === "BN" ? 44 : 30))}px">${esc(num(X.page, small))}</div>` : "") +
      `<div class="kbig" id="${id}g${k}" style="top:${Math.round(cy - bh / 2)}px;font-size:${bfs}px">${esc(big)}</div>` +
      (S === 0 && k === 0 ? `<div class="kul" id="${id}u${k}" style="top:${Math.round(cy + bh / 2 - 6)}px;left:${Math.round((W - Math.min(W - 120, len * X.F.em * bfs * 1.02 + 40)) / 2)}px;width:${Math.round(Math.min(W - 120, len * X.F.em * bfs * 1.02 + 40))}px"></div><div class="kgl" id="${id}l${k}" style="top:${Math.round(cy - bh / 2)}px;height:${bh}px"></div>` : "") +
      (sub ? `<div class="ksub" id="${id}p${k}" style="top:${Math.round(cy + bh / 2 + 34)}px"><span>${esc(num(X.page, sub))}</span></div>` : "") +
      [0, 1, 2, 3, 4, 5].map((j) => { const a = (j / 6) * Math.PI * 2 + k, rx = 470, ry = bh / 2 + 70; const x = CX + Math.cos(a) * rx * (0.75 + (j % 2) * 0.2), y = cy + Math.sin(a) * ry; const z = 14 + ((j * 7 + k * 3) % 3) * 6; return `<i class="kpx" id="${id}x${k}_${j}" style="${at(x, y, z, z)}"></i>`; }).join("") +
      `</div>`;
    const t0 = ts[k], t1 = k < bs.length - 1 ? ts[k + 1] - 0.05 : S + D;
    tl.push(S === 0 && k === 0 ? `gsap.set("#${id}b${k}",{opacity:1});` : `tl.set("#${id}b${k}",{opacity:1},${r3(Math.min(t0 - 0.02, bigAt[k] - 0.02))});`);
    if (small) tl.push(S === 0 && k === 0 ? `gsap.set("#${id}s${k}",{opacity:1});` : `tl.fromTo("#${id}s${k}",{opacity:0,y:24,filter:"blur(8px)"},{opacity:1,y:0,filter:"blur(0px)",duration:.28,ease:"power3.out"},${r3(t0)});`);
    const tb = bigAt[k];
    if (tb <= 0) tl.push(`gsap.set("#${id}g${k}",{opacity:1});`);
    else tl.push(`tl.fromTo("#${id}g${k}",{opacity:0,scale:1.28,filter:"blur(22px)"},{opacity:1,scale:1,filter:"blur(0px)",duration:.38,ease:"expo.out"},${r3(tb)});`);
    if (S === 0 && k === 0) {
      // v17 hook (frame audit Dec 15: all 20 reels sat still for the first 3 s): frame one stays the readable
      // thumbnail, then within 1 s a light sweeps the key word, an accent bar draws under it and the camera pushes in
      // v17b (sample check): the push-in stays slow and steady to the end of the beat (it no longer stops at 1.2 s),
      // and a marker block grows behind the word at about 1.3 s, so something changes at least every 0.8 s
      const pe = Math.max(0.8, t1 - 0.08), hl = r3(Math.min(1.05, Math.max(0.8, t1 - 0.6)));
      wash(0.8);
      tl.push(`tl.fromTo("#${id}g${k}",{scale:1},{keyframes:[{scale:1.09,duration:.5,ease:"power3.out"},{scale:1.1,duration:.4,ease:"none"},{scale:1.22,duration:.22,ease:"power3.out"},{scale:1.18,duration:${r3(Math.max(0.2, pe - 1.12))},ease:"none"}]},0.08);`,
        `tl.to("#${id}u${k}",{scaleY:${r3((bh * 0.62) / 14)},opacity:.32,duration:.35,ease:"expo.out"},${hl});`,
        `tl.fromTo("#${id}l${k}",{xPercent:-120,opacity:1},{xPercent:120,duration:.7,ease:"power2.inOut"},0.25);`,
        `tl.fromTo("#${id}u${k}",{scaleX:0},{scaleX:1,duration:.45,ease:"expo.out"},0.45);`);
    } else if (S === 0) { wash(tb + 0.7); tl.push(`tl.to("#${id}g${k}",{keyframes:[{scale:1.06,duration:.3,ease:"power3.out"},{scale:1.18,duration:.22,ease:"power3.out"},{scale:1.13,duration:${r3(Math.max(0.3, t1 - tb - 0.92))},ease:"none"}]},${r3(tb + 0.4)});`); }
    else tl.push(`tl.to("#${id}g${k}",{scale:1.045,duration:${r3(Math.max(0.4, t1 - tb - 0.45))},ease:"none"},${r3(tb + 0.4)});`);
    // the spoken key word: a short punch and glow flash when the voice reaches it (skipped if it is said at once)
    const hit = said[k];
    if (Number.isFinite(hit) && hit > tb + 0.3 && hit < t1 - 0.25) tl.push(`tl.fromTo("#${id}g${k}",{filter:"brightness(1.35)"},{filter:"brightness(1)",duration:.35,ease:"power2.out"},${r3(hit - 0.04)});`,
      `tl.to("#${id}g${k}",{keyframes:[{y:-14,duration:.09,ease:"power2.out"},{y:0,duration:.22,ease:"back.out(3)"}]},${r3(hit - 0.04)});`);
    if (sub) tl.push(`tl.fromTo("#${id}p${k}",{opacity:0,y:36,scale:.86},{opacity:1,y:0,scale:1,duration:.4,ease:"back.out(2)"},${r3(tb + 0.25)});`);
    tl.push(`tl.fromTo("#${id}b${k} .kpx",{opacity:0,scale:0},{opacity:1,scale:1,duration:.18,stagger:.05,ease:"back.out(3)"},${r3(tb + 0.15)});`,
      `tl.to("#${id}b${k} .kpx",{opacity:.25,duration:.22,stagger:{each:.07,yoyo:true,repeat:3},ease:"sine.inOut"},${r3(tb + 0.55)});`);
    if (k < bs.length - 1) tl.push(`tl.to("#${id}b${k}",{opacity:0,scale:.92,filter:"blur(16px)",duration:.2,ease:"power2.in"},${r3(t1 - 0.2)});`);
    sfx.push({ name: k ? "pop" : "hit", at: Math.max(0, tb), vol: k ? 0.26 : 0.3 });
  });
  return { html, tl, sfx, noCaps: true };
};
SC.hero = SC.kinetic;

// notify (v16): app notifications drop in from the top and stack, the newest on top (e.g. payments arriving).
// sc: { brand | icon, app, items: [{ title, text }] } ; numbers in the text are lit in the accent colour.
SC.notify = (sc, X, S, D) => {
  const id = X.id, tl = [], sfx = [], items = (sc.items || []).slice(0, 4);
  if (!items.length) return SC.logo({ icon: sc.icon || "bell", label: sc.title || "" }, X, S, D);
  const el = sc.brand ? { brand: sc.brand } : { icon: sc.icon || "bell" };
  const e = A.element(el), ic = e.mono ? `<b style="color:var(--fg)">${e.svg}</b>` : `<b>${e.svg}</b>`;
  // v23 (Dec 17 samples: a notify opener stood small and still at the top for its first second): as the reel's
  // opener the cards are larger and centred, the first is on frame one, it buzzes like a phone and the second card
  // lands by 1 s, so the first second moves and reads at a glance
  const op = S === 0;
  const cw = op ? 940 : 920, ch = op ? 230 : 168, gap = 22; // v27: 1000 px cards cut at the frame edge once the pop and camera push scaled them
  const top = op ? Math.round(STAGE.cy - (Math.min(items.length, 3) * (ch + gap)) / 2) : STAGE.top + 60;
  const lit = (t) => esc(num(X.page, plain(t))).replace(/([$৳€£]?[0-9০-৯][0-9০-৯.,]*[%KkMm]?)/g, `<em>$1</em>`);
  const ts = syncBeats(X, S, D, items.map((it) => ({ text: it.title || it.text })), 0.15, 0.8);
  ts[0] = op ? S + 0.02 : Math.min(ts[0], S + 0.25); // the first card is there at once, so the screen is never empty
  if (op && ts.length > 1) ts[1] = Math.min(ts[1], 1.0);
  for (let k = 1; k < ts.length; k++) ts[k] = Math.max(ts[k], ts[k - 1] + 0.5);
  let html = op ? `<div class="kfl" id="${id}fl"></div>` : "";
  if (op) {
    tl.push(`tl.to("#${id}fl",{keyframes:[{opacity:.55,duration:.14,ease:"power2.out"},{opacity:0,duration:.6,ease:"power2.in"}]},0.04);`);
    tl.push(`tl.to("#${id}n0",{keyframes:[{x:-18,rotation:-1.2,duration:.06},{x:16,rotation:1.2,duration:.08},{x:-12,rotation:-.8,duration:.08},{x:8,rotation:.5,duration:.07},{x:0,rotation:0,duration:.08}]},0.5);`);
    sfx.push({ name: "pop", at: 0.5, vol: 0.18 });
  }
  items.forEach((it, k) => {
    html += `<div class="nt${op ? " big" : ""}" id="${id}n${k}" style="left:${(W - cw) / 2}px;top:${top}px;width:${cw}px;height:${ch}px">${ic}<div><p><strong>${esc(num(X.page, plain(it.app || sc.app || sc.brand || "")))}</strong><span>${esc(plain(it.when || (X.page === "BN" ? "এখন" : "now")))}</span></p><h4>${lit(it.title || "")}</h4>${it.text ? `<h5>${lit(it.text)}</h5>` : ""}</div></div>`;
  });
  items.forEach((it, k) => {
    tl.push(`tl.fromTo("#${id}n${k}",${op && k === 0 ? `{opacity:1,y:-40,scale:.92,filter:"blur(0px)"}` : `{opacity:0,y:-150,scale:.92,filter:"blur(10px)"}`},{opacity:1,y:0,scale:1,filter:"blur(0px)",duration:.45,ease:"back.out(1.6)"},${r3(ts[k])});`);
    for (let j = 0; j < k; j++) { const depth = k - j; tl.push(`tl.to("#${id}n${j}",{y:${depth * (ch + gap) - depth * 6},scale:${r3(1 - depth * 0.035)},opacity:${r3(Math.max(0.45, 1 - depth * 0.18))},duration:.4,ease:"expo.out"},${r3(ts[k])});`); }
    sfx.push({ name: "pop", at: ts[k], vol: 0.28 });
  });
  if (op) {
    // a beat about 0.7 s after the last card: the stack pops forward, the newest card buzzes and the accent washes,
    // so the opener never stands still before the next scene (frame check, Dec 17: 1.4-2.2 s too still)
    const lk = items.length - 1, at = r3(Math.min(S + D - 0.35, ts[lk] + 0.7));
    tl.push(`tl.to("#${id}n${lk}",{keyframes:[{x:-16,rotation:-1,duration:.06},{x:14,rotation:1,duration:.08},{x:-10,rotation:-.6,duration:.08},{x:0,rotation:0,duration:.08}]},${at});`);
    tl.push(`tl.to("#${id}fl",{keyframes:[{opacity:.5,duration:.14,ease:"power2.out"},{opacity:0,duration:.5,ease:"power2.in"}]},${at});`);
    for (let k = 0; k <= lk; k++) tl.push(`tl.to("#${id}n${k}",{scale:"+=0.06",duration:.35,ease:"back.out(2)"},${at});`);
    sfx.push({ name: "pop", at: +at, vol: 0.16 });
  }
  html += label(X, sc.label || sc.title || "", CX, top + items.length * (ch + gap) + 60, 900, `${id}l`, 58);
  if (sc.label || sc.title) tl.push(enter(X, `#${id}l`, ts[items.length - 1] + 0.35, 0.4));
  return { html, tl, sfx, noCaps: !!(sc.label || sc.title) };
};
SC.notifications = SC.notify;

// anything else: map to the nearest element scene
function route(sc) {
  if (SC[sc.type]) return SC[sc.type];
  if (sc.type === "punch") return (s, X, S, D) => SC.hook({ ...s, text: (s.words || []).join(" ") || s.text }, X, S, D);
  if (sc.type === "progress") return (s, X, S, D) => SC.compare({ left: { label: s.left, text: `${s.value}%`, icon: s.left }, right: { label: s.right, text: `${100 - s.value}%`, icon: s.right } }, X, S, D);
  if (["repo", "mock", "chat"].includes(sc.type)) return SC.chat;
  if (["rank", "tiles", "list"].includes(sc.type)) return (s, X, S, D) => SC.points({ title: s.title, brand: s.brand, items: s.items || [s.name || s.text] }, X, S, D);
  return (s, X, S, D) => SC.logo({ icon: s.icon || s.text || s.title, label: s.text || s.title }, X, S, D);
}

// ---------------------------------------------------------------- subtitles: the spoken words, active word lit
const FILLER_NONE = new Set();
function captions(X, words, windows) {
  const tl = [];
  let html = "";
  const groups = [];
  let cur = [];
  words.forEach((w, k) => {
    const blocked = windows.some(([a, b]) => w.start >= a - 0.02 && w.start < b);
    if (blocked) { if (cur.length) { groups.push(cur); cur = []; } return; }
    cur.push(w);
    const pause = words[k + 1] ? words[k + 1].start - w.end : 1;
    const next = words[k + 1] ? words[k + 1].text.length : 0;
    if (cur.length >= 3 || cur.reduce((n, x) => n + x.text.length + 1, 0) + next > 26 || pause > 0.22 || /[.,!?।:;]$/.test(w.text)) { groups.push(cur); cur = []; }
  });
  if (cur.length) groups.push(cur);
  groups.forEach((g, gi) => {
    const gid = `cg${gi}`;
    const a = r3(Math.max(0, g[0].start - 0.05));
    const b = r3(groups[gi + 1] ? Math.min(groups[gi + 1][0].start - 0.03, g[g.length - 1].end + 0.6) : g[g.length - 1].end + 0.5);
    html += `<div class="cg" id="${gid}">${g.map((w, j) => `<span class="cw" id="${gid}w${j}">${esc(num(X.page, plain(j === g.length - 1 ? w.text.replace(/[,;:،]+$/, "") : w.text)))}</span>`).join("")}</div>`;
    tl.push(`tl.fromTo("#${gid}",{opacity:0,y:18,scale:.96},{opacity:1,y:0,scale:1,duration:.14,ease:"power2.out"},${a});`, `tl.to("#${gid}",{opacity:0,duration:.08},${r3(Math.max(a + 0.15, b - 0.08))});`);
    g.forEach((w, j) => { tl.push(`tl.set("#${gid}w${j}",{className:"cw on"},${r3(Math.max(a, w.start - 0.02))});`, `tl.set("#${gid}w${j}",{className:"cw"},${r3(Math.max(a + 0.05, w.end))});`); });
  });
  return { html, tl };
}

// ---------------------------------------------------------------- page
function build(spec, dir, opts = {}) {
  const page = spec.page === "BN" ? "BN" : "EN";
  const st = pickStyle(spec.seed, spec.avoid || [], spec.style || {}, spec.post_type);
  const P = PALETTES[st.pal], F = FONTS[page][st.font % FONTS[page].length];
  const X0 = { page, F, P, tile: TILES[st.tile], entry: ENTRY[st.entry], handle: spec.handle };
  const scenes = spec.scenes || [];
  const starts = [];
  let t = 0;
  // v17 (frame audit Dec 15: the comment card sat 4-6 s at the end of every reel): the last end card lasts only
  // as long as its spoken line plus 0.5 s, at least 1.6 s
  const secs = scenes.map((sc) => Math.max(1.2, Number(sc.sec) || 3));
  { const k = scenes.length - 1, sc = scenes[k];
    if (sc && sc.type === "end") {
      const S0 = secs.slice(0, k).reduce((a, b) => a + b, 0);
      const last = (spec.captions || []).filter((w) => w.start >= S0 - 0.05).reduce((m, w) => Math.max(m, w.end), S0);
      secs[k] = r3(Math.min(secs[k], Math.max(1.6, last - S0 + 0.5)));
    } }
  for (const s of secs) { starts.push(r3(t)); t += s; }
  const total = r3(Math.max(t, (spec.captions?.at(-1)?.end || 0) + 0.6));
  const kinds = TRANS[st.trans];
  const tl = [], sfx = [], noCapWin = [];
  let html = "";
  scenes.forEach((sc, i) => {
    const S = starts[i], D = secs[i], E = r3(S + D);
    const X = { ...X0, id: `s${i}`, i, words: (spec.captions || []).filter((w) => w.start >= S - 0.05 && w.start < E) };
    const v = route(sc)(sc, X, S, D);
    // v27: a post type's own picture can open the reel (myth, counter, terminal, versus...); as the opener it gets the
    // hook's motion (accent wash ~0.6/1.5/2.3 s, a push-in kick at ~1.1 s and ~2.0 s), so the first 3 s never stand still
    if (i === 0 && !["hook", "kinetic", "hero", "notify", "punch"].includes(sc.type)) {
      // v30 (Dec 26 check: 11 opener types began on an empty frame): what enters in the first 0.35 s is already visible on
      // frame zero and only moves into place, because frame zero is what a person sees before the reel plays
      // (a rolling counter stays hidden: it would show a false "00")
      v.tl = v.tl.map((t) => {
        const m = /^tl\.fromTo\("([^"]+)",(\{[^{}]*\}),[\s\S]*,([\d.]+)\);?$/.exec(t || "");
        if (!m || +m[3] > 0.35 || (sc.type === "counter" && m[1] === "#s0g")) return t;
        return t.replace(m[2], m[2].replace(/\bopacity:0(?=[,}])/, "opacity:1").replace(/\by:90\b/, "y:24").replace(/blur\(\d+px\)/, "blur(0px)").replace(/\bscaleY:0(?=[,}])/, "scaleY:.3"));
      });
      v.html = `<div class="kfl" id="s0fl"></div><div id="s0op" style="position:absolute;inset:0;transform-origin:50% 45%">${v.html}</div>`;
      [0.6, 1.5, 2.3].filter((a) => a < D - 0.3).forEach((a) => v.tl.push(`tl.to("#s0fl",{keyframes:[{opacity:.55,duration:.14,ease:"power2.out"},{opacity:0,duration:.55,ease:"power2.in"}]},${a});`));
      v.tl.push(`tl.fromTo("#s0op",{scale:1},{keyframes:[{scale:1.07,duration:.35,ease:"power3.out"},{scale:1.03,duration:.55,ease:"power2.inOut"},{scale:1.09,duration:.3,ease:"power3.out"},{scale:1.06,duration:${r3(Math.max(0.3, D - 2.3))},ease:"none"}]},1.1);`);
    }
    html += `<div class="scene" id="s${i}"><div class="cam">${v.html}</div></div>`;
    tl.push(...v.tl.filter(Boolean));
    sfx.push(...(v.sfx || []));
    if (v.noCaps) noCapWin.push([S, E]);
    const d = i % 2 ? -1 : 1;
    tl.push(`tl.fromTo("#s${i} .cam",{scale:1,x:0},{scale:1.045,x:${d * 8},duration:${r3(D)},ease:"none"},${S});`);
    const kind = kinds[i % kinds.length];
    // scenes overlap by 0.15 s so a cut never shows an empty frame
    if (i === 0) tl.push(`gsap.set("#s0",{opacity:1});`);
    else {
      const from = { stripes: `{opacity:0}`, zoom: `{scale:.8,opacity:0,filter:"blur(14px)"}`, whip: `{x:${d * 420},opacity:0,filter:"blur(16px)"}`, rise: `{y:300,opacity:0,filter:"blur(12px)"}`, push: `{y:-320,opacity:0}`, flip: `{rotationY:${d * 26},transformPerspective:3000,scale:.94,opacity:0}`, iris: `{clipPath:"circle(0% at 50% 40%)",opacity:1}` }[kind];
      const to = kind === "stripes" ? `{opacity:1,duration:.01}` : kind === "iris" ? `{clipPath:"circle(110% at 50% 40%)",duration:.42,ease:"power3.out"}` : `{x:0,y:0,scale:1,rotationY:0,opacity:1,filter:"blur(0px)",duration:.36,ease:"expo.out"}`;
      if (kind === "stripes") {
        // v16 stripe wipe (Abir's references): accent bars sweep across, the new scene is under them when they leave
        tl.push(`tl.fromTo("#swp",{opacity:1,clipPath:"inset(0 100% 0 0)"},{clipPath:"inset(0 0% 0 0)",duration:.16,ease:"power2.in"},${r3(S - 0.2)});`,
          `tl.fromTo("#s${i}",${from},${to},${r3(S - 0.03)});`,
          `tl.fromTo("#swp",{clipPath:"inset(0 0% 0 0)"},{clipPath:"inset(0 0% 0 100%)",duration:.2,ease:"power2.out",immediateRender:false},${r3(S - 0.02)});`,
          `tl.set("#swp",{opacity:0},${r3(S + 0.2)});`);
      } else tl.push(`tl.fromTo("#s${i}",${from},${to},${r3(S - 0.15)});`);
      sfx.push({ name: "whoosh", at: Math.max(0, S - 0.2), vol: 0.22 });
    }
    if (i < scenes.length - 1) {
      const out = { stripes: `{opacity:0}`, zoom: `{scale:1.18,opacity:0,filter:"blur(12px)"}`, whip: `{x:${-d * 420},opacity:0,filter:"blur(16px)"}`, rise: `{y:-260,opacity:0,filter:"blur(10px)"}`, push: `{y:320,opacity:0}`, flip: `{rotationY:${-d * 26},transformPerspective:3000,scale:.94,opacity:0}`, iris: `{opacity:0}` }[kinds[(i + 1) % kinds.length]];
      tl.push(`tl.to("#s${i}",{...${out},duration:.2,ease:"power2.in"},${r3(E - 0.02)});`); // v29: was E - 0.12, which left an empty frame at every cut
    }
  });
  sfx.push({ name: "riser", at: Math.max(0, starts[starts.length - 1] - 0.9), vol: 0.18 });
  const cap = captions({ page }, spec.captions || [], noCapWin);
  tl.push(...cap.tl);
  // background drift (seek-safe, one move per layer)
  tl.push(`tl.fromTo("#bgp",{backgroundPosition:"0px 0px"},{backgroundPosition:"${BGS[st.bg] === "rays" ? "240px 0px" : "0px 240px"}",duration:${total},ease:"none"},0);`,
    `tl.fromTo("#g1",{x:0,y:0},{x:260,y:200,duration:${total},ease:"sine.inOut"},0);`, `tl.fromTo("#g2",{x:0,y:0},{x:-240,y:-260,duration:${total},ease:"sine.inOut"},0);`);

  // assets
  let faces = "";
  if (!opts.noAssets) {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(path.join(dir, "assets", "fonts"), { recursive: true });
    fs.copyFileSync(path.join(NM, "gsap", "dist", "gsap.min.js"), path.join(dir, "assets", "gsap.min.js"));
    for (const [file, w] of F.files) {
      const src = path.join(NM, "@fontsource", file);
      if (!fs.existsSync(src)) continue;
      const name = path.basename(file);
      fs.copyFileSync(src, path.join(dir, "assets", "fonts", name));
      faces += `@font-face{font-family:'${F.fam}';src:url('assets/fonts/${name}') format('woff2');font-weight:${w};font-display:block}\n`;
    }
  } else fs.mkdirSync(dir, { recursive: true });

  const L = !!P.light, capStyle = CAPS[st.cap];
  const bgPat = {
    grid: `background-image:linear-gradient(${P.edge} 2px,transparent 2px),linear-gradient(90deg,${P.edge} 2px,transparent 2px);background-size:110px 110px`,
    dots: `background-image:radial-gradient(${P.edge} 3px,transparent 3.5px);background-size:56px 56px`,
    glow: `background:none`,
    rays: `background-image:repeating-linear-gradient(115deg,${P.edge} 0 2px,transparent 2px 90px)`,
    mesh: `background-image:radial-gradient(circle at 20% 30%,${P.edge},transparent 40%),radial-gradient(circle at 80% 70%,${P.edge},transparent 40%)`,
  }[BGS[st.bg]];
  const tileCss = {
    card: `background:${P.card};box-shadow:0 30px 60px rgba(0,0,0,${L ? 0.14 : 0.5}),0 2px 0 rgba(255,255,255,${L ? 0.9 : 0.06}) inset,0 0 0 2px ${P.edge}`,
    glass: `background:linear-gradient(160deg,rgba(255,255,255,${L ? 0.95 : 0.16}),rgba(255,255,255,${L ? 0.65 : 0.04}));box-shadow:0 30px 70px rgba(0,0,0,${L ? 0.12 : 0.55}),0 0 0 2px rgba(255,255,255,${L ? 0.9 : 0.14}) inset`,
    outline: `background:${L ? "#FFFFFF" : P.card};box-shadow:0 0 0 4px ${P.a},0 0 40px ${P.edge},0 24px 50px rgba(0,0,0,${L ? 0.12 : 0.5})`,
  };
  const capCss = {
    pill: `.cg{gap:0}.cw{padding:.06em .22em;border-radius:.24em;margin:0 .06em}.cw.on{background:${P.a};color:${P.onA}}.cgbox{background:${L ? "rgba(255,255,255,.92)" : "rgba(0,0,0,.55)"}}`,
    color: `.cw{margin:0 .14em;-webkit-text-stroke:${L ? "0" : "8px rgba(0,0,0,.55)"};paint-order:stroke fill}.cw.on{color:${P.a}}`,
    underline: `.cw{margin:0 .14em;background:linear-gradient(${P.a},${P.a}) no-repeat 0 100%/0% .16em}.cw.on{background-size:100% .16em}`,
  }[capStyle];

  const doc = `<!doctype html>
<html lang="${page === "BN" ? "bn" : "en"}" data-resolution="portrait">
<head>
<meta charset="UTF-8" /><meta name="viewport" content="width=${W}, height=${H}" />
<!-- v10 style ${st.fp}: palette=${P.name} font=${F.name} bg=${BGS[st.bg]} tile=${TILES[st.tile]} caption=${capStyle} entry=${ENTRY[st.entry]} transitions=${kinds.join("/")} -->
<script src="assets/gsap.min.js"></script>
<style>
${faces}
:root{--bg:${P.bg};--bg2:${P.bg2};--fg:${P.fg};--dim:${P.dim};--a:${P.a};--b:${P.b};--good:${P.good};--bad:${P.bad};--onA:${P.onA};--edge:${P.edge};--card:${P.card}}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:var(--bg)}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:'${F.fam}',sans-serif;color:var(--fg);font-weight:${F.w}}
#bg{position:absolute;inset:0;background:radial-gradient(1200px 1000px at 50% 30%,var(--bg2),var(--bg) 75%)}
#bgp{position:absolute;inset:-300px;${bgPat};-webkit-mask-image:radial-gradient(ellipse at 50% 40%,#000 30%,transparent 75%);mask-image:radial-gradient(ellipse at 50% 40%,#000 30%,transparent 75%)}
.glow{position:absolute;width:1100px;height:1100px;border-radius:50%;opacity:${L ? 0.35 : 0.3}}
#g1{left:-520px;top:-260px;background:radial-gradient(closest-side,var(--a),transparent)}#g2{right:-560px;top:980px;background:radial-gradient(closest-side,var(--b),transparent)}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 58%,rgba(0,0,0,${L ? 0.08 : 0.5}))}
.scene{position:absolute;inset:0;opacity:0}
.cam{position:absolute;inset:0;transform-origin:50% 38%}
.hold{position:absolute}.hold.rel{position:relative;flex:none}
.tile{position:relative;overflow:hidden;opacity:1}.t-card{${tileCss.card}}.t-glass{${tileCss.glass}}.t-outline{${tileCss.outline}}
.ti{width:100%;height:100%;display:flex;align-items:center;justify-content:center}.ti svg{width:100%;height:100%;filter:drop-shadow(0 10px 14px rgba(0,0,0,.18))}
.shine{position:absolute;top:-20%;left:0;width:45%;height:140%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.65),transparent);transform:rotate(12deg) translateX(-160%)}
.halo,.ring{position:absolute;border-radius:50%}.halo{background:radial-gradient(closest-side,var(--a),transparent 70%);opacity:.5}.ring{border:6px solid var(--a)}
.lbl{position:absolute;text-align:center;font-weight:${F.w};line-height:${F.lh};letter-spacing:${F.track};color:var(--fg)}
.hk,.cue{position:absolute;left:${SIDE}px;width:${W - 2 * SIDE}px;text-align:center;text-wrap:balance;line-height:${F.lh};letter-spacing:${F.track};font-weight:${F.w}} /* v29: balanced lines, no word left alone */
.w{display:inline-block;margin:0 .14em}
.acc{background:linear-gradient(var(--a),var(--a)) no-repeat 0 0/100% 100%;color:var(--onA);padding:0 .14em;border-radius:.14em}
.acc+.acc{margin-left:-.16em;border-top-left-radius:0;border-bottom-left-radius:0}.acc:has(+.acc){border-top-right-radius:0;border-bottom-right-radius:0} /* one marked phrase, one block */
#swp{position:absolute;inset:0;opacity:0;pointer-events:none;background:repeating-linear-gradient(90deg,${P.a} 0 22px,${L ? "#FFFFFF" : "#05070C"} 22px 44px)}
.kb{position:absolute;inset:0;opacity:0}.ksm{position:absolute;left:${SIDE}px;width:${W - 2 * SIDE}px;text-align:center;font-size:76px;line-height:1.18;font-weight:700;color:var(--dim);letter-spacing:.02em}
.kbig{position:absolute;left:0;width:${W}px;text-align:center;line-height:1.02;font-weight:${Math.max(800, F.w)};letter-spacing:-0.02em;color:${L ? P.fg : P.a};text-shadow:0 0 ${L ? 0 : 28}px ${P.a},0 0 ${L ? 40 : 90}px color-mix(in srgb,${P.a} ${L ? 35 : 60}%,transparent),0 ${L ? 10 : 0}px ${L ? 30 : 0}px rgba(0,0,0,.12);white-space:normal;transform-origin:50% 55%}
.ksub{position:absolute;left:0;width:${W}px;text-align:center}.ksub span{display:inline-block;padding:.12em .6em .16em;border-radius:.6em;background:${P.a};color:${P.onA};font-size:62px;font-weight:${F.w};transform:rotate(-2deg);box-shadow:0 0 0 3px color-mix(in srgb,${P.a} 40%,transparent),0 0 46px color-mix(in srgb,${P.a} 55%,transparent)}
.kul{position:absolute;left:${(W - 520) / 2}px;width:520px;height:14px;border-radius:7px;background:${P.a};box-shadow:0 0 24px ${P.a};transform:scaleX(0);transform-origin:0 100%;z-index:0}.kbig{z-index:1}
.kfl{position:absolute;left:0;top:0;width:${W}px;height:${H}px;opacity:0;pointer-events:none;z-index:0;mix-blend-mode:screen;background:radial-gradient(ellipse 95% 60% at 50% 50%,${P.a},transparent 78%)}
.kgl{position:absolute;left:0;width:${W}px;opacity:0;pointer-events:none;mix-blend-mode:${L ? "soft-light" : "screen"};background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,${L ? 0.9 : 0.8}) 50%,transparent 65%)}
.kpx{position:absolute;background:${P.a};border-radius:3px;box-shadow:0 0 18px ${P.a};opacity:0}
.nt{position:absolute;display:flex;align-items:center;gap:26px;padding:0 34px;border-radius:40px;background:${L ? "rgba(255,255,255,.94)" : "rgba(30,32,40,.86)"};box-shadow:0 24px 60px rgba(0,0,0,${L ? 0.16 : 0.5}),0 0 0 2px ${L ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.08)"} inset;transform-origin:50% 0;color:${L ? "#16181D" : "#F2F4F8"}}
.nt>b{flex:0 0 92px;height:92px;border-radius:24px;display:flex;align-items:center;justify-content:center;background:${L ? "#F1F2F6" : "rgba(255,255,255,.1)"};padding:16px}.nt>b svg{width:100%;height:100%}
.nt.big{border-radius:48px;gap:30px;padding:0 40px}.nt.big>b{flex-basis:120px;height:120px;border-radius:30px}.nt.big p{font-size:36px}.nt.big h4{font-size:56px;white-space:normal;line-height:1.12;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.nt.big h5{font-size:42px}
.nt>div{flex:1;min-width:0}.nt p{display:flex;justify-content:space-between;font-size:30px;opacity:.7;margin-bottom:4px}.nt h4{font-size:40px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nt h5{font-size:34px;font-weight:600;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nt em{font-style:normal;color:${L ? "#0E9F4E" : "#3DDC84"}}
.giant{position:absolute;left:0;width:${W}px;text-align:center;font-size:260px;line-height:1;color:var(--a);letter-spacing:-0.03em;white-space:nowrap}
.wrong{position:absolute;left:0;width:${W}px;text-align:center;font-size:60px;color:var(--dim)}.wrong span{position:relative;display:inline-block}
.wrong i{position:absolute;left:-6%;right:-6%;top:50%;height:8px;border-radius:4px;background:var(--bad);transform-origin:0 50%}
.plot{position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:visible}
.dash{fill:none;stroke:var(--edge);stroke-width:8;stroke-dasharray:4 18;stroke-linecap:round}
.ln{fill:none;stroke:var(--a);stroke-width:10;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1}
.orb{fill:none;stroke:var(--edge);stroke-width:4;stroke-dasharray:1;stroke-dashoffset:1}
.packet{position:absolute;width:44px;height:44px;border-radius:50%;background:var(--a);box-shadow:0 0 0 10px color-mix(in srgb,var(--a) 30%,transparent),0 0 40px var(--a)}
.sat{position:absolute}
.badge{position:absolute;min-width:110px;height:110px;padding:0 24px;border-radius:55px;background:var(--b);color:#fff;font-size:64px;line-height:110px;text-align:center;box-shadow:0 14px 30px rgba(0,0,0,.25)}
.pt{position:absolute;display:flex;align-items:center;gap:40px;line-height:${F.lh};transform-origin:0 50%}
.trk{fill:none;stroke:var(--edge);stroke-width:44}.arc{fill:none;stroke:var(--a);stroke-width:44;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:100}
.pglow{position:absolute;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--a) 34%,transparent),transparent);filter:blur(30px)}
.pwin{position:absolute;border-radius:36px;overflow:hidden;background:var(--card);border:2px solid color-mix(in srgb,var(--a) 28%,var(--edge));box-shadow:0 60px 110px -36px rgba(0,0,0,.6),0 18px 36px -18px rgba(0,0,0,.45),0 0 0 10px color-mix(in srgb,var(--fg) 4%,transparent)}
.pbar3{height:66px;display:flex;align-items:center;gap:12px;padding:0 26px;border-bottom:2px solid var(--edge);background:color-mix(in srgb,var(--fg) 4%,var(--card))}
.pbar3 i{width:18px;height:18px;border-radius:50%;background:#FF5F57}.pbar3 i:nth-child(2){background:#FEBC2E}.pbar3 i:nth-child(3){background:#28C840}
.purl{margin-left:18px;flex:1;height:42px;border-radius:14px;display:flex;align-items:center;gap:10px;padding:0 16px;background:color-mix(in srgb,var(--fg) 7%,transparent);color:var(--dim);font-size:26px;font-weight:600;line-height:1;overflow:hidden;white-space:nowrap}.purl svg{width:22px;height:22px;flex:0 0 auto;color:var(--good)}.purl b{font-weight:600;color:var(--fg);opacity:.85}
.pview{position:relative;overflow:hidden}.pzoom{position:absolute;left:0}.pzoom img{display:block}
.psheen{position:absolute;top:0;left:0;width:40%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.16),transparent);pointer-events:none}
.pspot{position:absolute;border-radius:16px;border:4px solid var(--a);box-shadow:0 0 0 4000px rgba(0,0,0,.34),0 0 36px color-mix(in srgb,var(--a) 65%,transparent),inset 0 0 0 2px rgba(255,255,255,.25)}
.pspot.lt{box-shadow:0 0 0 4000px rgba(20,24,40,.2),0 0 36px color-mix(in srgb,var(--a) 55%,transparent)}.pspot.dk{box-shadow:0 0 0 4000px rgba(0,0,0,.5),0 0 36px color-mix(in srgb,var(--a) 65%,transparent)}
.pfill{position:absolute;border-radius:8px;transform-origin:0 50%;background:color-mix(in srgb,var(--a) 34%,transparent)}.pfill.lt{mix-blend-mode:multiply}.pfill.dk{mix-blend-mode:screen;background:color-mix(in srgb,var(--a) 26%,transparent)}
.pmark{position:absolute;height:8px;border-radius:6px;background:var(--a);transform-origin:0 50%;box-shadow:0 0 18px var(--a)}
.pdet{position:absolute;display:block;opacity:0}
.pthumb{position:absolute;right:10px;top:0;width:10px;border-radius:6px;background:color-mix(in srgb,var(--fg) 55%,transparent);opacity:0}
.pquote{position:absolute;z-index:6;box-sizing:border-box;padding:26px 40px 30px;border-radius:30px;border:2px solid transparent;background:linear-gradient(color-mix(in srgb,var(--card) 94%,transparent),color-mix(in srgb,var(--card) 94%,transparent)) padding-box,linear-gradient(135deg,var(--a),color-mix(in srgb,var(--b) 60%,transparent) 55%,transparent) border-box;box-shadow:0 40px 80px -30px rgba(0,0,0,.7);backdrop-filter:blur(14px)}
.pquote em{display:flex;align-items:center;gap:10px;font-style:normal;font-size:24px;font-weight:700;color:var(--dim);letter-spacing:.02em;margin-bottom:12px}.pquote em svg{width:22px;height:22px;color:var(--good)}
.pquote p{margin:0;font-weight:800;line-height:1.18;color:var(--fg);letter-spacing:-.01em}.qw{display:inline-block}.qn{color:var(--a)}
.term{position:absolute;border-radius:30px;overflow:hidden;background:#0D1117;border:2px solid color-mix(in srgb,var(--a) 35%,#30363d);box-shadow:0 60px 110px -36px rgba(0,0,0,.7)}
.tbar{height:64px;display:flex;align-items:center;gap:12px;padding:0 26px;background:#161B22;border-bottom:2px solid #30363d}.tbar i{width:18px;height:18px;border-radius:50%;background:#FF5F57}.tbar i:nth-child(2){background:#FEBC2E}.tbar i:nth-child(3){background:#28C840}.tbar span{margin-left:18px;color:#8B949E;font:600 26px/1 ${page === "BN" ? `'${F.fam}',` : ""}ui-monospace,"JetBrains Mono",monospace,'${F.fam}',sans-serif}
.trow{position:absolute;left:44px;right:44px}.tcmd{font:700 50px/1.2 "JetBrains Mono",ui-monospace,monospace,'${F.fam}',sans-serif;color:#E6EDF3;white-space:nowrap}.tcmd b{color:#3FB950}
.tcur{display:inline-block;width:26px;height:52px;margin-left:6px;vertical-align:-8px;background:var(--a);opacity:0}.tnote{margin-top:12px;font:600 34px/1.25 ${page === "BN" ? `'${F.fam}',` : ""}"JetBrains Mono",ui-monospace,monospace,'${F.fam}',sans-serif;color:#8B949E}
.pchips{position:absolute;display:flex;gap:20px;z-index:7}
.pchip{position:relative;display:flex;align-items:center;gap:16px;padding:16px 28px 16px 18px;border-radius:28px;border:2px solid transparent;background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(135deg,var(--a),color-mix(in srgb,var(--b) 70%,transparent) 60%,transparent) border-box;box-shadow:0 30px 50px -22px rgba(0,0,0,.6)}
.pchip>i{display:grid;place-items:center;width:70px;height:70px;border-radius:50%;background:color-mix(in srgb,currentColor 16%,transparent)}.pchip svg{width:40px;height:40px}.pst{color:#F5B301}.pfk{color:var(--a)}
.pnum{display:flex;flex-direction:column;gap:6px}.pnum b{font-size:58px;font-weight:800;line-height:1;color:var(--fg);letter-spacing:-.01em}.pnum em{font-style:normal;font-size:24px;font-weight:600;color:var(--dim);line-height:1}
.pulse{position:absolute;inset:-2px;border-radius:28px;border:3px solid var(--a);opacity:0;pointer-events:none}
.odo{display:inline-block}.odc{display:inline-block;height:1.15em;line-height:1.15em;overflow:hidden;vertical-align:top}.ods{display:flex;flex-direction:column}.ods span{display:block;height:1.15em;line-height:1.15em}.odx{display:inline-block;line-height:1.15em;vertical-align:top}
.burst{position:absolute;width:0;height:0}.burst i{position:absolute;left:-9px;top:-9px;width:18px;height:18px;border-radius:50%;background:var(--a);opacity:0}.burst i:nth-child(even){background:var(--b);width:12px;height:12px;left:-6px;top:-6px}
.axis{position:absolute;left:${SIDE}px;width:${W - 2 * SIDE}px;height:5px;border-radius:3px;background:var(--fg);opacity:.4}
.bar{position:absolute;border-radius:22px 22px 6px 6px;background:var(--dim);transform-origin:50% 100%}.bar.hi{background:linear-gradient(180deg,var(--a),var(--b))}
.val{position:absolute;text-align:center;font-size:62px;line-height:1}.xl{position:absolute;text-align:center;font-size:44px;color:var(--dim)}
.note{position:absolute;padding:20px 28px;border-radius:22px;background:var(--b);color:#fff;font-size:46px;line-height:1.2;text-align:center;box-shadow:0 20px 40px rgba(0,0,0,.25)}
.tick{position:absolute;right:-14px;bottom:-14px;width:64px;height:64px;border-radius:50%;background:var(--good);color:#fff;font-size:40px;line-height:64px;text-align:center;transform:scale(0)}
.step{position:absolute;display:flex;align-items:center;gap:.4em;line-height:${F.lh}}.step em{font-style:normal;color:var(--a)}
.side{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:30px 20px;border-radius:40px;text-align:center;${tileCss.card}}
.side b{font-size:50px;letter-spacing:.04em;text-transform:uppercase}.side.old b{color:var(--bad)}.side.new b{color:var(--good)}.side p{line-height:1.2;font-weight:600}.side .stamp{right:46px}
.stamp,.okb{position:absolute;font-style:normal;transform:scale(0)}.stamp{top:30px;right:30px;width:120px;height:120px;border-radius:50%;border:10px solid var(--bad);color:var(--bad);font-size:80px;line-height:100px;text-align:center}
.okb{top:-30px;right:24px;width:110px;height:110px;border-radius:50%;background:var(--good);color:#fff;font-size:64px;line-height:110px;text-align:center}
.vs{position:absolute;left:${CX - 70}px;width:140px;height:140px;border-radius:50%;background:var(--a);color:var(--onA);font-size:56px;line-height:140px;text-align:center;z-index:2}
.phone{position:absolute;border-radius:70px;padding:26px;background:${L ? "#111" : "#000"};box-shadow:0 40px 90px rgba(0,0,0,.35),0 0 0 3px rgba(255,255,255,.12) inset;overflow:hidden}
.phone .pbar{display:flex;align-items:center;gap:18px;height:110px;padding:0 30px;border-radius:44px 44px 0 0;background:#1A1C22;color:#fff;font-size:40px}
.phone .ai{width:64px;height:64px;display:inline-flex;padding:6px;border-radius:16px;background:#fff}.phone .ai svg{width:100%;height:100%}
.msgs{display:flex;flex-direction:column;gap:22px;padding:30px;height:calc(100% - 110px);overflow:hidden;background:#F4F5F8;border-radius:0 0 44px 44px}
.bub{max-width:86%;padding:22px 28px;border-radius:30px;font-size:38px;line-height:1.3;font-weight:600}.bub.me{align-self:flex-end;background:var(--a);color:var(--onA);min-height:80px}.bub.ai2{align-self:flex-start;background:#fff;color:#15171C;box-shadow:0 6px 16px rgba(0,0,0,.06)}
.mcard{position:absolute;display:flex;align-items:center;gap:30px;padding:40px 44px;border-radius:36px;line-height:${F.lh};${tileCss.card}}.mcard.bad{color:var(--dim)}.mcard .stamp{top:-30px;right:-20px}
.handle{position:absolute;left:0;width:${W}px;text-align:center;font-size:48px;color:var(--a)}
#caps{position:absolute;left:0;top:${CAP.top}px;width:${W}px;height:${CAP.h}px;z-index:30}
.cg{position:absolute;left:${CAP.side}px;width:${W - 2 * CAP.side}px;bottom:0;display:flex;flex-wrap:wrap;justify-content:center;font-size:${page === "BN" ? 62 : 66}px;line-height:${F.lh};opacity:0}
.cw{display:inline-block;color:var(--fg)}
${capCss}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
<div id="bgl" class="clip" data-start="0" data-duration="${total}" data-track-index="0"><div id="bg"></div><div class="glow" id="g1"></div><div class="glow" id="g2"></div><div id="bgp"></div><div id="vig"></div></div>
<div id="scenes" class="clip" data-start="0" data-duration="${total}" data-track-index="1">${html}</div>
<div id="caps" class="clip" data-start="0" data-duration="${total}" data-track-index="2">${cap.html}</div>
<div id="swpl" class="clip" data-start="0" data-duration="${total}" data-track-index="3"><div id="swp"></div></div>
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
function count(sel, at, dur, page) {
  var el = document.querySelector(sel); if (!el) return;
  var to = Number(el.dataset.to) || 0, dec = Number(el.dataset.dec) || 0, o = { v: 0 }, bn = "০১২৩৪৫৬৭৮৯";
  var put = function (v) { var s = v.toFixed(dec); el.textContent = page === "BN" ? s.replace(/[0-9]/g, function (d) { return bn[d]; }) : s; };
  put(0);
  tl.fromTo(o, { v: 0 }, { v: to, duration: dur, ease: "power2.out", onUpdate: function () { put(o.v); } }, at);
}
// rolling digits (odometer): each digit column spins once and stops on its value, the number pops when it lands
function odo(sel, at, dur, page) {
  var el = document.querySelector(sel); if (!el) return;
  var s = String(el.dataset.to || ""), bn = "০১২৩৪৫৬৭৮৯", ascii = "0123456789", D = page === "BN" ? bn : ascii, cols = [];
  el.textContent = "";
  for (var i = 0; i < s.length; i++) {
    var ch = s[i], d = ascii.indexOf(ch); if (d < 0) d = bn.indexOf(ch);
    if (d < 0) { var t = document.createElement("span"); t.className = "odx"; t.textContent = ch; el.appendChild(t); continue; }
    var c = document.createElement("span"); c.className = "odc"; var st = document.createElement("span"); st.className = "ods";
    for (var r = 0; r < 20; r++) { var q = document.createElement("span"); q.textContent = D[r % 10]; st.appendChild(q); }
    c.appendChild(st); el.appendChild(c); cols.push([st, d]);
  }
  // v21 (sample check: a BN "২x" counter showed "৮x" on its way): the leading digit only counts up to its value, so no
  // frame shows a bigger number than the real one; the other digits still spin once like an odometer
  cols.forEach(function (p, k) { var steps = k === 0 ? p[1] : p[1] + 10; tl.fromTo(p[0], { yPercent: 0 }, { yPercent: -steps * 5, duration: dur + k * 0.09, ease: k === 0 ? "power2.out" : "expo.out" }, at); });
  tl.fromTo(el, { scale: 1 }, { scale: 1.1, duration: .16, yoyo: true, repeat: 1, ease: "power2.out", transformOrigin: "50% 60%" }, at + dur + cols.length * 0.09 - 0.1);
}
// small dots flying out when a number lands
function burst(sel, at) {
  var dots = document.querySelectorAll(sel + " i");
  dots.forEach(function (e, k) { var a = (k / dots.length) * Math.PI * 2, r = 200 + (k % 3) * 60; tl.fromTo(e, { x: 0, y: 0, opacity: 1, scale: 1 }, { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7, opacity: 0, scale: .3, duration: .7, ease: "power3.out", immediateRender: false }, at); });
}
function typeOn(sel, at, dur) {
  var el = document.querySelector(sel); if (!el) return;
  var s = el.dataset.full || "", o = { n: 0 };
  tl.fromTo(o, { n: 0 }, { n: s.length, duration: dur, ease: "none", onUpdate: function () { el.textContent = s.slice(0, Math.round(o.n)); } }, at);
}
${tl.join("\n")}
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>`;
  fs.writeFileSync(path.join(dir, "index.html"), doc);
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({ name: "reel" }));
  return { total, sfx: sfx.filter((e) => e.at >= 0 && e.at < total).map((e) => ({ ...e, at: r3(e.at) })), style: st.fp, variant: `${P.name}/${F.name}/${BGS[st.bg]}/${TILES[st.tile]}/${capStyle}` };
}

module.exports = { build, pickStyle, PALETTES, SC };
