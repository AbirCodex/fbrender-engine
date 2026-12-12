// v6 reel builder: beats -> one HyperFrames project.
// Layout follows the Reels safe zone (top 270 px, bottom 1250 px, sides 70 px): a visual zone on top,
// a kinetic-lockup zone below it (or one centred hero lockup when a beat has no visual).
// Lockups are the captions: each spoken word lands at its own time, grouped 2-4 words with size contrast
// (the owner's Dec 2026 reference reels). `hyperframes check --safe-zone reels` is the gate after build.
const fs = require("fs");
const path = require("path");

const W = 1080, H = 1920;
const NM = path.join(__dirname, "..", "node_modules");
const FONTS = path.join(NM, "@fontsource");
const ZONE = { visual: [300, 870], low: [890, 1190], hero: [520, 1200] };
const COL = 840, LX = 120; // text column 120-960: clear of the right-side action icons (skill: vertical safe band)

// ---------- style libraries (owner, Dec 3): no two reels share a look; one reel stays consistent ----------
// fg = text, ink = text on accent fills. Light palettes exist so the feed does not see "dark neon" every day.
const PALETTES = [
  { name: "violet", bg: "#05060D", bg2: "#11122B", fg: "#fff", ink: "#05060D", a: "#8FA8FF", b: "#C77DFF", glow: "#4C5CFF", mark: "#FFD166" },
  { name: "emerald", bg: "#03100C", bg2: "#0A2A22", fg: "#fff", ink: "#03100C", a: "#3EF0C4", b: "#B4F461", glow: "#0FB58A", mark: "#FFD166" },
  { name: "amber", bg: "#0E0804", bg2: "#2A1607", fg: "#fff", ink: "#0E0804", a: "#FFB000", b: "#FF6A3D", glow: "#C2410C", mark: "#7DD3FC" },
  { name: "crimson", bg: "#0D0407", bg2: "#2A0A14", fg: "#fff", ink: "#0D0407", a: "#FF5A7A", b: "#FFB3C1", glow: "#B0123A", mark: "#FFE066" },
  { name: "paper", bg: "#F2EEE4", bg2: "#FFFDF7", fg: "#15120E", ink: "#fff", a: "#2F54EB", b: "#E5482D", glow: "#C9D4FF", mark: "#E5482D" },
  { name: "mint", bg: "#E6F4EE", bg2: "#FAFFFC", fg: "#0B2A20", ink: "#fff", a: "#0E8F6A", b: "#3554D1", glow: "#BDEBD8", mark: "#F25C3B" },
];
const f = (fam, file, w, st = "normal") => [fam, file, w, st];
// em = average glyph width / font size, rounded up so estimates err on the safe side. wn/wk = normal/key weights.
const FONTSETS = {
  EN: [
    { name: "poppins", faces: [f("Poppins", "poppins/files/poppins-latin-700-normal.woff2", 700), f("Poppins", "poppins/files/poppins-latin-900-normal.woff2", 900), f("Instrument Serif", "instrument-serif/files/instrument-serif-latin-400-italic.woff2", 400, "italic")],
      big: "'Poppins', sans-serif", small: "'Instrument Serif', serif", smallItalic: true, wn: 700, wk: 900, em: 0.68, emSmall: 0.45, lh: 1.02 },
    { name: "anton", upper: true, faces: [f("Anton", "anton/files/anton-latin-400-normal.woff2", 400), f("Sora", "sora/files/sora-latin-600-normal.woff2", 600)],
      big: "'Anton', sans-serif", small: "'Sora', sans-serif", wn: 400, wk: 400, em: 0.56, emSmall: 0.62, lh: 1.04 },
    { name: "archivo", faces: [f("Archivo Black", "archivo-black/files/archivo-black-latin-400-normal.woff2", 400), f("JetBrains Mono", "jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2", 500)],
      big: "'Archivo Black', sans-serif", small: "'JetBrains Mono', monospace", wn: 400, wk: 400, em: 0.74, emSmall: 0.62, lh: 1.04 },
    { name: "sora", faces: [f("Sora", "sora/files/sora-latin-700-normal.woff2", 700), f("Sora", "sora/files/sora-latin-800-normal.woff2", 800), f("Instrument Serif", "instrument-serif/files/instrument-serif-latin-400-italic.woff2", 400, "italic")],
      big: "'Sora', sans-serif", small: "'Instrument Serif', serif", smallItalic: true, wn: 700, wk: 800, em: 0.7, emSmall: 0.45, lh: 1.04 },
  ],
  BN: [ // Bangla matras and conjuncts need more line height
    { name: "anek", faces: [f("Anek Bangla", "anek-bangla/files/anek-bangla-bengali-700-normal.woff2", 700), f("Anek Bangla", "anek-bangla/files/anek-bangla-bengali-800-normal.woff2", 800), f("Poppins", "poppins/files/poppins-latin-800-normal.woff2", 800)],
      big: "'Anek Bangla', 'Poppins', sans-serif", small: "'Anek Bangla', sans-serif", wn: 700, wk: 800, em: 0.7, emSmall: 0.62, lh: 1.3 },
    { name: "baloo", faces: [f("Baloo Da 2", "baloo-da-2/files/baloo-da-2-bengali-700-normal.woff2", 700), f("Baloo Da 2", "baloo-da-2/files/baloo-da-2-bengali-800-normal.woff2", 800), f("Baloo Da 2", "baloo-da-2/files/baloo-da-2-latin-800-normal.woff2", 800)],
      big: "'Baloo Da 2', sans-serif", small: "'Baloo Da 2', sans-serif", wn: 700, wk: 800, em: 0.72, emSmall: 0.64, lh: 1.32 },
    { name: "hind", faces: [f("Hind Siliguri", "hind-siliguri/files/hind-siliguri-bengali-700-normal.woff2", 700), f("Hind Siliguri", "hind-siliguri/files/hind-siliguri-latin-700-normal.woff2", 700), f("Hind Siliguri", "hind-siliguri/files/hind-siliguri-bengali-500-normal.woff2", 500)],
      big: "'Hind Siliguri', sans-serif", small: "'Hind Siliguri', sans-serif", wn: 700, wk: 700, em: 0.7, emSmall: 0.62, lh: 1.34 },
    { name: "atma", faces: [f("Atma", "atma/files/atma-bengali-700-normal.woff2", 700), f("Atma", "atma/files/atma-latin-700-normal.woff2", 700), f("Hind Siliguri", "hind-siliguri/files/hind-siliguri-bengali-600-normal.woff2", 600)],
      big: "'Atma', sans-serif", small: "'Hind Siliguri', sans-serif", wn: 700, wk: 700, em: 0.72, emSmall: 0.62, lh: 1.32 },
  ],
};
const HANDS = [["Caveat", "caveat/files/caveat-latin-700-normal.woff2", 700, 64], ["Caveat Brush", "caveat-brush/files/caveat-brush-latin-400-normal.woff2", 400, 60], ["Permanent Marker", "permanent-marker/files/permanent-marker-latin-400-normal.woff2", 400, 48]];
const ANIMS = ["blurslide", "rise", "punch", "flip"]; // how ordinary words land
const KEYS = ["sheen", "pill", "marker", "accent"]; // how the key word is set apart
const BGS = ["aurora", "grid", "dots", "spot"];
const TRANS = [["whip", "zoom", "rise"], ["push", "iris", "drop"], ["flip", "whip", "iris"], ["rise", "zoom", "push"]]; // 3 kinds per film (skill: 3-5)
const DIMS = { font: 4, anim: ANIMS.length, key: KEYS.length, pal: PALETTES.length, bg: BGS.length, trans: TRANS.length, hand: HANDS.length };

// Seeded pick per dimension; `avoid` = fingerprints of recent reels. A candidate is rejected if it shares more than
// 2 dimensions with any of them (oldest first), so consecutive reels differ in most of what a viewer notices.
function pickStyle(seed, avoid = [], force = {}) {
  const rnd = (s) => { s = (s ^ 0x9e3779b9) >>> 0; s = Math.imul(s ^ (s >>> 16), 0x85ebca6b) >>> 0; s = Math.imul(s ^ (s >>> 13), 0xc2b2ae35) >>> 0; return (s ^ (s >>> 16)) >>> 0; };
  const old = avoid.map((fp) => String(fp).split("."));
  let best = null, bestScore = 1e9;
  for (let k = 0; k < 400; k++) {
    let s = rnd((Number(seed) || 0) * 7919 + k);
    const st = {};
    for (const d of Object.keys(DIMS)) { s = rnd(s); st[d] = force[d] ?? s % DIMS[d]; }
    const fp = Object.keys(DIMS).map((d) => st[d]).join(".");
    const worst = Math.max(0, ...old.map((o) => fp.split(".").filter((x, i) => x === o[i]).length));
    const last = old[old.length - 1]; // font and palette are what a scroller notices first: never repeat the previous reel's
    const fresh = !last || (String(st.font) !== last[0] && String(st.pal) !== last[3]);
    if (worst <= 2 && fresh) return { ...st, fp };
    if (worst < bestScore) { bestScore = worst; best = { ...st, fp }; }
  }
  return best;
}
// (owner, Dec 3) show the key phrase of each sentence, not every word: filler is spoken but not shown.
const FILLER = { EN: new Set("a an the that this these those there's there it's its is are was were be been just really very so then also and but or of it that's which who".split(" ")),
  BN: new Set("তো যে একটা একটি এই ওই আর ও কি তা হলো হল তাহলে কিন্তু".split(" ")) };
const SMALL = new Set("a an the to of in on at for and or but is it's its it be by with from that this your you i we our my as are was".split(" "));
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const bare = (w) => w.replace(/[*]/g, "");
const r3 = (x) => +Number(x).toFixed(3);

// One script line -> word tokens with size classes. *word* marks the key word(s); otherwise the longest word is key.
function tokens(line, page) {
  const showAll = /^\s*!/.test(line); // a line starting with "!" shows every word (quotes, names)
  const raw = String(line).replace(/^\s*!/, "").split(/\s+/).filter(Boolean);
  const marked = raw.some((w) => /^\*.*\*[.,!?]*$/.test(w) || w.startsWith("*"));
  let longest = 0;
  raw.forEach((w, i) => { if (bare(w).length > bare(raw[longest]).length) longest = i; });
  let inMark = false;
  return raw.map((w, i) => {
    if (w.startsWith("*")) inMark = true;
    const key = marked ? inMark : i === longest;
    if (w.replace(/[.,!?]+$/, "").endsWith("*")) inMark = false;
    const t = bare(w);
    const lower = t.toLowerCase().replace(/[^a-z']/g, "");
    const size = key ? "xl" : page === "EN" && SMALL.has(lower) ? "s" : "m";
    const plainW = t.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");
    const filler = !showAll && !key && FILLER[page].has(plainW) && !/[?!]$/.test(t);
    return { text: (page === "BN" ? t.replace(/[0-9]/g, (d) => BN_DIGITS[d]) : t).replace(/^!/, ""), size, key, filler };
  });
}

// Words of one line -> groups of 2-4 words, breaking after punctuation.
function groupWords(ws) {
  const out = [];
  let cur = [];
  ws.forEach((w, i) => {
    cur.push(w);
    const punct = /[.,!?:;]$/.test(w.text);
    const left = ws.length - i - 1;
    const glued = w.key && ws[i + 1] && ws[i + 1].key && !punct; // never split a marked phrase
    if (!glued && ((cur.length >= 2 && punct) || (cur.length >= 4 && left !== 1))) { out.push(cur); cur = []; }
  });
  if (cur.length) { if (cur.length === 1 && out.length) out[out.length - 1].push(...cur); else out.push(cur); }
  return out;
}

const SIZES = { xl: 1, l: 0.72, m: 0.62, s: 0.46 };
// Greedy line breaking with estimated glyph widths; returns the scale that keeps the group inside the box.
function fitGroup(g, F, maxW, maxH, base) {
  for (let scale = 1; scale > 0.3; scale -= 0.04) {
    let lines = 1, x = 0, h = 0, lineH = 0;
    for (const w of g) {
      const fs = base * SIZES[w.size] * scale;
      const width = [...w.text].length * fs * (w.size === "s" ? F.emSmall : F.em) + fs * 0.3;
      if (x + width > maxW && x > 0) { lines++; h += lineH; x = 0; lineH = 0; }
      x += width; lineH = Math.max(lineH, fs * F.lh);
    }
    h += lineH;
    if (h <= maxH && lines <= 3) return scale;
  }
  return 0.3;
}

// Word timings: exact per-line boundaries from the voice; inside a line, spread by length (vowel-weighted).
function wordTimes(lines, segs) {
  const out = [];
  lines.forEach((ws, li) => {
    const { start, end } = segs[li];
    const weight = ws.map((w) => Math.max(1, [...w.text].length * 0.7 + 1.5));
    const sum = weight.reduce((a, b) => a + b, 0);
    let t = start;
    ws.forEach((w, i) => { const d = ((end - start) * weight[i]) / sum; out.push({ li, start: r3(t), end: r3(t + d) }); t += d; });
  });
  return out;
}

// ---------- visuals (each returns {html, tl[]}; times are absolute; zone box is ZONE.visual) ----------
const mark = (m, id) => {
  if (!m) return "";
  const { x, y, w, h } = m; // percent of the card
  if (m.type === "underline") return `<svg class="hw" id="${id}" style="left:${x}%;top:${y + h}%;width:${w}%;height:24px" viewBox="0 0 100 10" preserveAspectRatio="none"><path pathLength="1" d="M1 6 C 20 2, 40 9, 60 5 S 90 3, 99 6"/></svg>`;
  return `<svg class="hw" id="${id}" style="left:${x - 3}%;top:${y - 10}%;width:${w + 6}%;height:${h + 20}%" viewBox="0 0 100 100" preserveAspectRatio="none"><path pathLength="1" d="M8 52 C 6 18, 46 6, 74 10 C 98 14, 99 66, 80 84 C 60 99, 14 96, 5 70 C 1 56, 10 36, 30 26"/></svg>`;
};
const cursorSvg = `<svg viewBox="0 0 28 28" width="64" height="64"><path d="M4 2 L4 22 L9.5 17 L13.5 26 L17 24.5 L13 16 L21 16 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

const chatSvg = `<svg viewBox="0 0 24 24" width="56" height="56"><path d="M4 5h16v10H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>`;

function visual(v, b, i, A) {
  const id = `v${i}`, S = b.start, D = b.end - b.start, tl = [];
  if (!v) return { html: "", tl };
  if (v.type === "clicks") {
    const tiles = [0, 1, 2, 3, 4, 5].map((k) => `<div class="adt" style="left:${80 + (k % 3) * 300}px;top:${40 + Math.floor(k / 3) * 300}px"><i></i><b></b><b class="s"></b></div>`).join("");
    tl.push(`gsap.set("#${id} .cur",{x:980,y:700});`, `tl.fromTo("#${id} .adt",{y:60,opacity:0,scale:.9},{y:0,opacity:1,scale:1,duration:.4,ease:"expo.out",stagger:.06,immediateRender:false},${r3(S + 0.05)});`);
    [0, 1, 2].forEach((k) => {
      const t = r3(S + 0.55 + k * (D - 0.9) / 3), x = 250 + k * 300, y = 200 + (k % 2) * 300;
      tl.push(`tl.to("#${id} .cur",{x:${x},y:${y},duration:.32,ease:"power3.inOut"},${r3(t - 0.32)});`,
        `tl.to("#${id} .adt:nth-child(${[1, 5, 3][k]})",{opacity:.25,scale:.94,duration:.2,ease:"power2.out"},${t});`);
      A.sfx.push({ name: "tick", at: t, vol: 0.35 });
    });
    return { html: `<div class="vis" id="${id}"><div class="cam">${tiles}<div class="cur">${cursorSvg}</div></div></div>`, tl };
  }
  if (v.type === "chips") {
    const chips = v.items.map((c, k) => `<div class="chip c${k}">${esc(c)}</div>`).join("");
    v.items.forEach((_, k) => {
      const t = r3(S + 0.2 + k * Math.min(0.55, (D - 0.8) / v.items.length));
      tl.push(`tl.fromTo("#${id} .c${k}",{scale:.3,opacity:0,rotation:${k % 2 ? 8 : -8}},{scale:1,opacity:1,rotation:${[-3, 2, -1.5][k % 3]},duration:.45,ease:"expo.out"},${t});`);
      A.sfx.push({ name: "pop", at: t, vol: 0.3 });
    });
    return { html: `<div class="vis" id="${id}"><div class="cam chips">${chips}</div></div>`, tl };
  }
  if (v.type === "shots") {
    // Focused crops only, one at a time: each card is sized so its text reads (>=170 px tall, wider than the frame
    // if it has to), then the camera centres and pushes in on the marked part. Next card whips in over it.
    const n = v.items.length, per = (D - 0.2) / n, VH = ZONE.visual[1] - ZONE.visual[0];
    const html = v.items.map((c, k) => {
      const w = Math.min(Math.round(COL * 1.45), Math.max(COL, Math.round(150 / c.ratio))), h = Math.round(w * c.ratio);
      const fx = c.mark ? (c.mark.x + c.mark.w / 2) / 100 : 0.5, fy = c.mark ? (c.mark.y + c.mark.h / 2) / 100 : 0.5;
      // left edge so the focus point sits at the frame centre, clamped so the card never leaves a gap at the edges
      const left = w <= COL ? 70 : Math.round(Math.min(70, Math.max(W - 70 - w, W / 2 - fx * w)));
      const t = r3(S + 0.05 + k * per), out = r3(S + 0.05 + (k + 1) * per - 0.18);
      tl.push(`tl.fromTo("#${id} .k${k}",{x:${k % 2 ? 260 : -260},opacity:0,rotation:${k % 2 ? 2.5 : -2.5},filter:"blur(12px)"},{x:0,opacity:1,rotation:0,filter:"blur(0px)",duration:.42,ease:"expo.out"},${t});`,
        `tl.fromTo("#${id} .k${k}",{scale:1},{scale:${c.mark ? 1.18 : 1.06},duration:${r3(per - 0.4)},ease:"power2.inOut",immediateRender:false},${r3(t + 0.35)});`);
      if (k < n - 1) tl.push(`tl.to("#${id} .k${k}",{opacity:0,scale:.9,filter:"blur(10px)",duration:.18,ease:"power2.in"},${out});`);
      A.sfx.push({ name: "whoosh", at: t, vol: 0.2 });
      if (c.mark) {
        tl.push(`tl.fromTo("#${id}m${k} path",{strokeDashoffset:1},{strokeDashoffset:0,duration:.55,ease:"power2.inOut",immediateRender:false},${r3(t + 0.5)});`);
        A.sfx.push({ name: "pop", at: r3(t + 0.55), vol: 0.22 });
      }
      if (c.label) tl.push(`tl.fromTo("#${id} .l${k}",{scale:.4,opacity:0,rotation:-8},{scale:1,opacity:1,rotation:-4,duration:.35,ease:"back.out(2.5)",immediateRender:false},${r3(t + 0.9)});`);
      if (c.label && k < n - 1) tl.push(`tl.to("#${id} .l${k}",{opacity:0,duration:.15},${out});`);
      const lab = c.label ? `<div class="hwl l${k}" style="left:120px;top:${Math.round((VH + h * 1.18) / 2) + 26}px">${esc(c.label.text)}</div>` : "";
      return `<div class="card k${k}" style="left:${left}px;top:${Math.round((VH - h) / 2)}px;width:${w}px;height:${h}px;transform-origin:${(fx * 100).toFixed(1)}% ${(fy * 100).toFixed(1)}%"><img src="${esc(c.src)}"/>${mark(c.mark, `${id}m${k}`)}</div>${lab}`;
    }).join("");
    return { html: `<div class="vis" id="${id}"><div class="cam">${html}</div></div>`, tl };
  }
  if (v.type === "prompt") {
    const chars = [...v.text];
    const tStart = S + 0.25, tEnd = Math.min(S + D * 0.55, tStart + chars.length * 0.045);
    tl.push(`tl.fromTo("#${id} .bar",{y:80,opacity:0},{y:0,opacity:1,duration:.4,ease:"expo.out"},${r3(S)});`,
      `(function(){var el=document.querySelector("#${id} .typed"),s=${JSON.stringify(v.text)},o={n:0};tl.to(o,{n:s.length,duration:${r3(tEnd - tStart)},ease:"none",onUpdate:function(){el.textContent=s.slice(0,Math.round(o.n));}},${r3(tStart)});})();`,
      `tl.fromTo("#${id} .send",{scale:1},{scale:.82,duration:.08,yoyo:true,repeat:1},${r3(tEnd + 0.1)});`);
    A.sfx.push({ name: "tick", at: r3(tEnd + 0.1), vol: 0.35 });
    let extra = "";
    if (v.shot) {
      const c = v.shot, h = Math.round(c.w * c.ratio);
      extra = `<div class="card k0" style="top:250px;left:${(COL - c.w) / 2 + LX}px;width:${c.w}px;height:${h}px"><img src="${esc(c.src)}"/>${mark(c.mark, `${id}m0`)}</div>`;
      tl.push(`tl.fromTo("#${id} .k0",{y:120,opacity:0,scale:.92},{y:0,opacity:1,scale:1,duration:.5,ease:"expo.out"},${r3(tEnd + 0.3)});`);
      if (c.mark) tl.push(`tl.fromTo("#${id}m0 path",{strokeDashoffset:1},{strokeDashoffset:0,duration:.6,ease:"power2.inOut"},${r3(tEnd + 0.8)});`);
      A.sfx.push({ name: "whoosh", at: r3(tEnd + 0.3), vol: 0.2 });
    }
    return { html: `<div class="vis" id="${id}"><div class="cam"><div class="bar"><span class="typed"></span><span class="caret"></span><div class="send">↑</div></div>${extra}</div></div>`, tl };
  }
  if (v.type === "end") {
    tl.push(`tl.fromTo("#${id} .cm",{y:60,opacity:0,scale:.96},{y:0,opacity:1,scale:1,duration:.5,ease:"expo.out"},${r3(S + 0.25)});`,
      `tl.fromTo("#${id} .cm svg",{rotation:-12,y:6},{rotation:0,y:0,duration:.45,ease:"expo.out"},${r3(S + 0.45)});`);
    A.sfx.push({ name: "hit", at: r3(S + 0.1), vol: 0.3 });
    return { html: `<div class="vis" id="${id}"><div class="cam end"><div class="cm">${chatSvg}<span>${esc(v.cue || "")}</span></div></div></div>`, tl };
  }
  return { html: "", tl };
}

// Per-style motion (from, exit) for ordinary words, and per-kind beat transitions (in, out).
const WORD_IN = {
  blurslide: (d) => [`{opacity:0,x:${d * 150},skewX:${d * -14},filter:"blur(10px)"}`, `{opacity:1,x:0,skewX:0,filter:"blur(0px)",duration:.26,ease:"expo.out"}`, `{opacity:0,y:-36,filter:"blur(10px)"}`],
  rise: () => [`{opacity:0,y:70}`, `{opacity:1,y:0,duration:.3,ease:"power3.out"}`, `{opacity:0,y:-50}`],
  punch: () => [`{opacity:0,scale:.55}`, `{opacity:1,scale:1,duration:.22,ease:"power4.out"}`, `{opacity:0,scale:.9}`],
  flip: () => [`{opacity:0,rotationX:-85,transformPerspective:700,transformOrigin:"50% 100%"}`, `{opacity:1,rotationX:0,duration:.34,ease:"expo.out"}`, `{opacity:0,rotationX:60}`],
};
const BEAT_T = {
  whip: (d) => [`{x:${d * -420},opacity:0,filter:"blur(16px)"}`, `{x:${d * 420},opacity:0,filter:"blur(16px)"}`],
  zoom: () => [`{scale:.7,opacity:0,filter:"blur(16px)"}`, `{scale:1.35,opacity:0,filter:"blur(16px)"}`],
  rise: () => [`{y:260,opacity:0,filter:"blur(12px)"}`, `{y:-260,opacity:0,filter:"blur(12px)"}`],
  push: () => [`{y:-300,opacity:0}`, `{y:300,opacity:0}`],
  drop: () => [`{y:-120,scale:1.1,opacity:0}`, `{scale:.85,opacity:0}`],
  flip: () => [`{rotationY:75,transformPerspective:1400,opacity:0}`, `{rotationY:-75,transformPerspective:1400,opacity:0}`],
  iris: () => [`{clipPath:"circle(0% at 50% 50%)",opacity:1}`, `{clipPath:"circle(0% at 50% 50%)"}`],
};

function build(spec, dir) {
  const page = spec.page === "BN" ? "BN" : "EN";
  const st = pickStyle(spec.seed, spec.avoid || [], spec.style || {});
  const F = FONTSETS[page][st.font], P = PALETTES[st.pal], anim = ANIMS[st.anim], keyFx = KEYS[st.key], bg = BGS[st.bg], kinds = TRANS[st.trans], hand = HANDS[st.hand];
  const light = P.ink === "#fff";
  const segs = spec.timing.lines;
  const total = r3(segs[segs.length - 1].end + (spec.tail ?? 1.6));
  const lineToks = spec.beats.map((b) => tokens(b.say, page));
  const wt = wordTimes(lineToks, segs);
  const A = { sfx: [], brand: spec.brand || "AdCode Lab" };

  // beats span from their line start to the next line start (first from 0, last to the end)
  const beats = spec.beats.map((b, i) => ({ ...b, start: i ? segs[i].start - 0.08 : 0, end: i < segs.length - 1 ? segs[i + 1].start - 0.08 : total }));

  // lockups
  let wi = 0, lk = "";
  const tl = [];
  beats.forEach((b, bi) => {
    const hero = !b.visual;
    const [zt, zb] = hero ? ZONE.hero : ZONE.low;
    const base = hero ? 230 : 205;
    const allTimes = wt.slice(wi, wi + lineToks[bi].length);
    // b.show (from Gemini) = the exact on-screen phrase; it is spread over the spoken line. Otherwise filler is dropped.
    const shown = b.show
      ? (() => { const sw = tokens("!" + b.show, page); const tt = wordTimes([sw], [segs[bi]]); return sw.map((w, j) => ({ ...w, t: tt[j] })); })()
      : lineToks[bi].map((w, j) => ({ ...w, t: allTimes[j] })).filter((w) => !w.filler);
    const groups = groupWords(shown);
    const times = shown.map((w) => w.t);
    let k = 0;
    groups.forEach((g, gi) => {
      const gt = times.slice(k, k + g.length);
      k += g.length;
      const scale = fitGroup(g.map((w) => (w.key && keyFx === "pill" ? { ...w, text: w.text + "  " } : w)), F, COL, zb - zt, base);
      const gid = `g${bi}_${gi}`;
      const words = g.map((w, j) => {
        const fs = Math.round(base * SIZES[w.size] * scale);
        const small = w.size === "s";
        const style = `font-size:${fs}px;font-family:${small ? F.small : F.big};font-weight:${w.key ? F.wk : F.wn};${small && F.smallItalic ? "font-style:italic;font-weight:400;" : ""}`;
        return `<span class="w ${w.size}${w.key ? " key k-" + keyFx : ""}" id="${gid}w${j}" style="${style}">${esc(w.text)}</span>`;
      }).join("");
      lk += `<div class="lk" id="${gid}" style="top:${zt}px;height:${zb - zt}px">${words}</div>`;
      const d = (bi + gi) % 2 ? 1 : -1;
      const [from, to, exit] = WORD_IN[anim](d);
      const gEnd = gi < groups.length - 1 ? times[k].start - 0.04 : b.end - 0.06;
      const g0 = bi === 0 && gi === 0 ? 0 : r3(Math.max(b.start, gt[0].start - 0.06)); // the hook is on screen at frame 0 (thumbnail)
      g.forEach((w, j) => {
        const sel = `#${gid}w${j}`, t = r3(g0 + j * 0.07);
        const after = r3(g0 === 0 ? 0.4 : t + 0.28); // key emphasis lands just after the word
        if (g0 === 0) tl.push(`gsap.set("${sel}",{opacity:1});`);
        else if (w.key && keyFx !== "marker") tl.push(`tl.fromTo("${sel}",{opacity:0,scale:${keyFx === "pill" ? 0.7 : 1.35},filter:"blur(8px)"},{opacity:1,scale:1,filter:"blur(0px)",duration:.32,ease:"expo.out"},${t});`);
        else tl.push(`tl.fromTo("${sel}",${from},${to},${t});`);
        if (!w.key) return;
        if (keyFx === "sheen") tl.push(`tl.fromTo("${sel}",{backgroundPosition:"-150% 0"},{backgroundPosition:"250% 0",duration:.8,ease:"power2.inOut"},${after});`);
        if (keyFx === "pill" && g0 !== 0) tl.push(`tl.fromTo("${sel}",{clipPath:"inset(0% 100% 0% 0% round .18em)"},{clipPath:"inset(0% 0% 0% 0% round .18em)",duration:.3,ease:"power3.out"},${t});`);
        if (keyFx === "marker") tl.push(`tl.fromTo("${sel}",{backgroundSize:"0% 34%"},{backgroundSize:"100% 34%",duration:.36,ease:"power2.out"},${after});`);
      });
      tl.push(`tl.to("#${gid}",{...${exit},duration:.14,ease:"power2.in"},${r3(gEnd - 0.14)});`);
    });
    wi += lineToks[bi].length;
  });

  // visuals + beat transitions (3 kinds per film, picked by the style)
  let vis = "";
  beats.forEach((b, i) => {
    const v = visual(b.visual, b, i, A);
    vis += v.html;
    tl.push(...v.tl);
    if (!v.html) return;
    const kind = kinds[i % kinds.length], [inA, outA] = BEAT_T[kind](i % 2 ? 1 : -1);
    const toA = kind === "iris" ? `{clipPath:"circle(80% at 50% 50%)",opacity:1,duration:.45,ease:"power3.out"}` : `{x:0,y:0,scale:1,rotationY:0,opacity:1,filter:"blur(0px)",duration:.34,ease:"expo.out"}`;
    tl.push(`tl.fromTo("#v${i}",${inA},${toA},${r3(b.start)});`);
    if (i < beats.length - 1) tl.push(`tl.to("#v${i}",{...${outA},duration:.2,ease:"power3.in"},${r3(b.end - 0.2)});`);
    if (i) A.sfx.push({ name: "whoosh", at: r3(b.start - 0.12), vol: 0.26 });
  });
  A.sfx.push({ name: "riser", at: r3(Math.max(0, beats[beats.length - 1].start - 0.9)), vol: 0.2 });

  // ambient background motion (slow; one drift per layer, no loops)
  const bgHtml = { aurora: `<div class="blob" id="b1"></div><div class="blob" id="b2"></div>`, grid: `<div class="pat grid"></div>`, dots: `<div class="pat dots"></div>`, spot: `<div class="blob" id="b1"></div>` }[bg];
  if (bg === "aurora" || bg === "spot") tl.push(`tl.fromTo("#b1",{x:0,y:0},{x:${bg === "spot" ? 900 : 220},y:${bg === "spot" ? 500 : 160},duration:${total},ease:"sine.inOut"},0);`);
  if (bg === "aurora") tl.push(`tl.fromTo("#b2",{x:0,y:0},{x:-200,y:-240,duration:${total},ease:"sine.inOut"},0);`);
  if (bg === "grid" || bg === "dots") tl.push(`tl.fromTo("#bgfx .pat",{backgroundPosition:"0px 0px"},{backgroundPosition:"${bg === "dots" ? "120px 240px" : "0px 240px"}",duration:${total},ease:"none"},0);`);
  tl.push(`gsap.set("#brand",{opacity:1});`);

  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, "assets", "fonts"), { recursive: true });
  fs.copyFileSync(path.join(NM, "gsap", "dist", "gsap.min.js"), path.join(dir, "assets", "gsap.min.js"));
  let faces = "";
  for (const [fam, file, w, sty] of [...F.faces, [...hand.slice(0, 3), "normal"]]) {
    const name = path.basename(file);
    fs.copyFileSync(path.join(FONTS, file), path.join(dir, "assets", "fonts", name));
    faces += `@font-face{font-family:'${fam}';src:url('assets/fonts/${name}') format('woff2');font-weight:${w};font-style:${sty};font-display:block}\n`;
  }
  for (const a of spec.assets || []) fs.copyFileSync(a, path.join(dir, "assets", path.basename(a)));

  const html = `<!doctype html>
<html lang="${page === "BN" ? "bn" : "en"}" data-resolution="portrait">
<head>
<meta charset="UTF-8" /><meta name="viewport" content="width=${W}, height=${H}" />
<!-- style ${st.fp}: font=${F.name} anim=${anim} key=${keyFx} palette=${P.name} bg=${bg} transitions=${kinds.join("/")} hand=${hand[0]} -->
<script src="assets/gsap.min.js"></script>
<style>
${faces}
:root{--bg:${P.bg};--bg2:${P.bg2};--fg:${P.fg};--ink:${P.ink};--a:${P.a};--b:${P.b};--glow:${P.glow};--mark:${P.mark};--tsh:${light ? "none" : "0 6px 30px rgba(0,0,0,.45)"}}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:var(--bg)}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:${F.big};color:var(--fg)}
#bgfx{position:absolute;inset:0;background:radial-gradient(1100px 900px at 30% 20%,var(--bg2),var(--bg) 72%)}
.blob{position:absolute;width:1300px;height:1300px;border-radius:50%;background:radial-gradient(closest-side,var(--glow),transparent);opacity:${light ? 0.7 : 0.5}}
#b1{left:-600px;top:-200px}#b2{right:-650px;top:1000px;background:radial-gradient(closest-side,var(--b),transparent);opacity:.22}
.pat{position:absolute;inset:-260px;-webkit-mask-image:radial-gradient(ellipse at 50% 40%,#000 30%,transparent 75%);mask-image:radial-gradient(ellipse at 50% 40%,#000 30%,transparent 75%)}
.grid{background-image:linear-gradient(color-mix(in srgb,var(--fg) 9%,transparent) 2px,transparent 2px),linear-gradient(90deg,color-mix(in srgb,var(--fg) 9%,transparent) 2px,transparent 2px);background-size:120px 120px}
.dots{background-image:radial-gradient(color-mix(in srgb,var(--fg) 18%,transparent) 3px,transparent 3.5px);background-size:60px 60px}
#grain{position:absolute;inset:0;opacity:${light ? 0.05 : 0.08};background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence baseFrequency='.9' numOctaves='2' seed='3'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,${light ? 0.12 : 0.55}))}
#brand{position:absolute;left:0;width:${W}px;top:1862px;text-align:center;font:600 28px ${F.small};letter-spacing:.06em;color:var(--fg);opacity:0}
.lk{position:absolute;left:${LX}px;width:${COL}px;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;align-items:baseline;text-align:center}
.w{display:inline-block;margin:0 .13em;line-height:.98;color:var(--fg);opacity:0;text-shadow:var(--tsh);will-change:transform,filter${F.upper ? ";text-transform:uppercase" : ""}}
.w.s{opacity:0}
.k-sheen{background:linear-gradient(100deg,var(--a) 0%,var(--b) 40%,#fff 50%,var(--b) 60%,var(--a) 100%);background-size:250% 100%;background-position:-150% 0;-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 8px 26px rgba(0,0,0,${light ? 0.12 : 0.5}))}
.k-pill{background:var(--a);color:var(--ink);padding:.04em .2em .02em;border-radius:.18em;text-shadow:none}
.k-marker{background-image:linear-gradient(var(--mark),var(--mark));background-repeat:no-repeat;background-position:0 88%;background-size:0% 34%}
.k-accent{color:var(--a)}
.vis{position:absolute;left:0;top:${ZONE.visual[0]}px;width:${W}px;height:${ZONE.visual[1] - ZONE.visual[0]}px;opacity:0}
.cam{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:50% 50%}
.adt{position:absolute;width:260px;height:260px;border-radius:28px;background:color-mix(in srgb,var(--fg) 7%,transparent);border:1px solid color-mix(in srgb,var(--fg) 14%,transparent);opacity:0}
.adt i{position:absolute;left:18px;top:18px;right:18px;height:130px;border-radius:16px;background:linear-gradient(135deg,var(--glow),var(--a))}
.adt b{position:absolute;left:18px;top:166px;width:70%;height:18px;border-radius:9px;background:color-mix(in srgb,var(--fg) 35%,transparent)}
.adt b.s{top:198px;width:45%;background:color-mix(in srgb,var(--fg) 18%,transparent)}
.cur{position:absolute;left:0;top:0;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}
.chips{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px}
.chip{font:${F.wk} 76px/1 ${F.big};padding:26px 48px;border-radius:30px;color:var(--ink);background:linear-gradient(120deg,var(--a),var(--b));box-shadow:0 20px 50px rgba(0,0,0,${light ? 0.15 : 0.45});opacity:0${F.upper ? ";text-transform:uppercase" : ""}}
.chip.c1{background:var(--fg);color:var(--bg)}.chip.c2{background:transparent;color:var(--fg);border:4px solid var(--a)}
.card{position:absolute;border-radius:22px;overflow:visible;background:#fff;box-shadow:0 30px 70px rgba(0,0,0,${light ? 0.18 : 0.55}),0 0 0 1px color-mix(in srgb,var(--fg) 20%,transparent);opacity:0}
.card img{width:100%;height:100%;object-fit:cover;border-radius:22px;display:block}
.hw{position:absolute;overflow:visible}
.hw path{fill:none;stroke:var(--mark);stroke-width:5;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;vector-effect:non-scaling-stroke;filter:drop-shadow(0 2px 6px rgba(0,0,0,.35))}
.hwl{position:absolute;font:${hand[2]} ${hand[3]}px '${hand[0]}',cursive;color:var(--mark);white-space:nowrap;text-shadow:var(--tsh);opacity:0;transform-origin:0 50%}
.bar{position:absolute;left:${LX}px;top:60px;width:${COL}px;height:140px;border-radius:70px;background:color-mix(in srgb,var(--fg) 10%,transparent);border:2px solid color-mix(in srgb,var(--fg) 22%,transparent);display:flex;align-items:center;padding:0 130px 0 54px;font:${F.wn} 40px ${F.small};color:var(--fg);opacity:0}
.caret{display:inline-block;width:4px;height:52px;background:var(--a);margin-left:6px}
.send{position:absolute;right:20px;top:20px;width:100px;height:100px;border-radius:50%;background:linear-gradient(135deg,var(--a),var(--b));color:var(--ink);font:${F.wk} 54px/100px ${F.big};text-align:center}
.end{display:flex;flex-direction:column;align-items:center;justify-content:center}
.cm{display:flex;align-items:center;gap:22px;padding:26px 46px;border-radius:999px;background:color-mix(in srgb,var(--fg) 8%,transparent);border:3px solid var(--a);font:${F.wn} 50px ${F.big};color:var(--fg);opacity:0}
.cm svg{color:var(--a)}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
<div id="bgfx" class="clip" data-start="0" data-duration="${total}" data-track-index="0">${bgHtml}</div>
<div id="stage" class="clip" data-start="0" data-duration="${total}" data-track-index="1">${vis}</div>
<div id="lks" class="clip" data-start="0" data-duration="${total}" data-track-index="2">${lk}</div>
<div id="fx" class="clip" data-start="0" data-duration="${total}" data-track-index="3"><div id="grain"></div><div id="vig"></div><div id="brand" data-layout-allow-safe-zone>${esc(A.brand)}</div></div>
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
${tl.join("\n")}
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>`;
  fs.writeFileSync(path.join(dir, "index.html"), html);
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({ name: "reel" }));
  return { total, sfx: A.sfx, palette: P.name, style: st.fp };
}

module.exports = { build, tokens, groupWords, wordTimes, fitGroup, pickStyle, PALETTES, FONTSETS };
