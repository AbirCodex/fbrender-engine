// v9 explainer reels (owner, Dec 12 2026): one template per post type, built so a viewer on mute understands
// what happens and in what order. Same scene JSON as hf/build.js (the W11 director's plan) plus spec.template.
// Layout per scene, top to bottom (all inside the Reels safe area, sides 108 px):
//   head 250-350   the scene's short title (what this part is about)
//   vis  380-1000  the explainer visual: a chart that builds, a process map with a moving token, a ring...
//   lock 1040-1330 the spoken key words, landing with the voice (filler words are spoken, not shown)
// Below 1330 stays empty for Facebook's caption and buttons.
// Templates so far: data (stats, numbers, charts) and howto (steps, processes). Each has 3 colour variants;
// the variant is chosen from the seed and never repeats the previous reel's (spec.avoid = last variants).
const fs = require("fs");
const path = require("path");

const W = 1080, H = 1920, LX = 108, COL = W - 2 * LX;
const Z = { head: [250, 350], vis: [380, 1000], lock: [1040, 1330] };
const NM = path.join(__dirname, "..", "node_modules");

const TEMPLATES = {
  data: {
    variants: [
      { name: "ink", bg: "#0B0E14", bg2: "#151B26", fg: "#F4F6FA", dim: "#8D96A8", line: "rgba(244,246,250,.12)", a: "#FFC53D", b: "#4F8CFF", good: "#3DDC97", bad: "#FF5D5D", onA: "#0B0E14" },
      { name: "chalk", bg: "#F4F1EA", bg2: "#FFFFFF", fg: "#14161B", dim: "#6B6F78", line: "rgba(20,22,27,.14)", a: "#2453FF", b: "#FF6B2C", good: "#0E9F6E", bad: "#E0352B", onA: "#FFFFFF" },
      { name: "teal", bg: "#061A1C", bg2: "#0C2B2E", fg: "#EFFAF8", dim: "#86A9A5", line: "rgba(239,250,248,.12)", a: "#2DE2C0", b: "#FFB347", good: "#2DE2C0", bad: "#FF6B6B", onA: "#061A1C" },
    ],
    bg: "dots",
    trans: ["wipe", "zoom", "slide"],
    font: { EN: ["Space Grotesk", 700], BN: ["Anek Bangla", 800] },
  },
  howto: {
    variants: [
      { name: "blueprint", bg: "#0A1A33", bg2: "#12284A", fg: "#F2F7FF", dim: "#8EA6C8", line: "rgba(242,247,255,.14)", a: "#5CC8FF", b: "#FFD166", good: "#5CE1A0", bad: "#FF7A7A", onA: "#0A1A33" },
      { name: "paper", bg: "#FAF7F0", bg2: "#FFFFFF", fg: "#1A1A1A", dim: "#6E6A62", line: "rgba(26,26,26,.14)", a: "#E4572E", b: "#2B59C3", good: "#1F9D63", bad: "#D7263D", onA: "#FFFFFF" },
      { name: "graphite", bg: "#111214", bg2: "#1C1E22", fg: "#F5F5F2", dim: "#9A9C9F", line: "rgba(245,245,242,.12)", a: "#B6F23A", b: "#7C9CFF", good: "#B6F23A", bad: "#FF6B6B", onA: "#111214" },
    ],
    bg: "grid",
    trans: ["slide", "rise", "wipe"],
    font: { EN: ["Sora", 800], BN: ["Anek Bangla", 800] },
  },
};
// post type (W11 director) -> template. Types without their own template yet use the nearest one.
const FOR_TYPE = { data: "data", news: "data", comparison: "data", myth: "data", list: "howto", how_to: "howto", tool_demo: "howto", story: "howto" };

const FONT_FILES = {
  "Space Grotesk": [["space-grotesk/files/space-grotesk-latin-700-normal.woff2", 700], ["space-grotesk/files/space-grotesk-latin-500-normal.woff2", 500]],
  Sora: [["sora/files/sora-latin-800-normal.woff2", 800]],
  Inter: [["inter/files/inter-latin-700-normal.woff2", 700], ["inter/files/inter-latin-800-normal.woff2", 800]],
  "JetBrains Mono": [["jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2", 500]],
  "Anek Bangla": [["anek-bangla/files/anek-bangla-bengali-700-normal.woff2", 700], ["anek-bangla/files/anek-bangla-bengali-800-normal.woff2", 800]],
  "Hind Siliguri": [["hind-siliguri/files/hind-siliguri-bengali-600-normal.woff2", 600], ["hind-siliguri/files/hind-siliguri-bengali-700-normal.woff2", 700]],
};
const TRANSITIONS = ["wipe", "zoom", "slide", "rise"];

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const num = (page, s) => (page === "BN" ? String(s ?? "").replace(/[0-9]/g, (d) => BN_DIGITS[d]) : String(s ?? ""));
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (s) => String(s ?? "").replace(/[\[\]*]/g, "").trim();
const r3 = (x) => +Number(x).toFixed(3);
const J = JSON.stringify;
// left edge of a box of width w centred on cx, kept inside the safe column
const inCol = (cx, w) => Math.round(Math.min(W - LX - w, Math.max(LX, cx - w / 2)));

// Estimated glyph width per font size (rounded up so estimates err on the safe side).
const EM = { EN: 0.6, BN: 0.64 };
// Largest size (base down to min) at which text fits maxW in maxLines lines.
function fit(page, text, maxW, maxLines, base, min = 45, lh = 1.15) {
  const words = plain(text).split(/\s+/).filter(Boolean);
  for (let fs = base; fs >= min; fs -= 2) {
    let lines = 1, x = 0;
    for (const w of words) {
      const ww = [...w].length * fs * EM[page];
      const sp = x ? fs * 0.3 : 0;
      if (x + sp + ww > maxW && x > 0) { lines++; x = ww; } else x += sp + ww;
      if (ww > maxW) lines += Math.ceil(ww / maxW) - 1;
    }
    if (lines <= maxLines) return { fs, lines, h: lines * fs * lh };
  }
  return { fs: min, lines: maxLines, h: maxLines * min * lh, over: true };
}
// "Cut [42%] of spend" -> spans; bracketed words get the accent.
function rich(page, text, cls) {
  let on = false;
  return String(text ?? "").split(/\s+/).filter(Boolean).map((w) => {
    if (w.startsWith("[")) on = true;
    const acc = on;
    if (w.includes("]")) on = false;
    return `<span class="${cls}${acc ? " acc" : ""}">${esc(num(page, plain(w)))}</span>`;
  }).join(" ");
}
const numeric = (v) => Number.isFinite(Number(v)) && String(v).trim() !== "";

function pickVariant(tpl, seed, avoid = []) {
  const n = TEMPLATES[tpl].variants.length;
  for (let k = 0; k < n; k++) {
    const v = (((Number(seed) || 0) % n) + n + k) % n;
    if (!avoid.includes(TEMPLATES[tpl].variants[v].name)) return v;
  }
  return ((Number(seed) || 0) % n + n) % n;
}

// ---------------------------------------------------------------- scene visuals
// Each returns { html, tl } with absolute times. S = scene start, D = scene length, X = shared context.
function head(sc, X, S) {
  const t = plain(sc.title || sc.label || "");
  if (!t) return { html: "", tl: [] };
  const f = fit(X.page, t, COL - 120, 1, 60, 45);
  const id = `${X.id}h`;
  return {
    html: `<div class="head" id="${id}"><i class="num">${num(X.page, String(X.i).padStart(2, "0"))}</i><span style="font-size:${f.fs}px">${esc(num(X.page, t))}</span><b class="rule"></b></div>`,
    tl: [`tl.fromTo("#${id}",{opacity:0,x:-40},{opacity:1,x:0,duration:.4,ease:"expo.out"},${r3(S + 0.05)});`,
      `tl.fromTo("#${id} .rule",{scaleX:0},{scaleX:1,duration:.6,ease:"power3.inOut"},${r3(S + 0.2)});`],
  };
}

function hook(sc, X, S) {
  const id = X.id, tl = [];
  const text = sc.text || sc.title || "";
  const f = fit(X.page, text, COL, 4, X.page === "BN" ? 128 : 140, 70, 1.12);
  let pre = "";
  if (sc.style === "strike" && sc.wrong) {
    pre = `<div class="wrong" id="${id}x"><span>${esc(num(X.page, plain(sc.wrong)))}</span><i></i></div>`;
    tl.push(`tl.fromTo("#${id}x i",{scaleX:0},{scaleX:1,duration:.3,ease:"power3.inOut"},${r3(S + 0.35)});`);
  }
  if (numeric(sc.value)) pre += `<div class="giant" id="${id}g">${esc(num(X.page, (sc.prefix || "") + sc.value + (sc.suffix || "")))}</div>`;
  // frame 0 is the thumbnail: everything is already on screen; the key word gets a sweep after the voice starts
  tl.push(`tl.fromTo("#${id} .acc",{backgroundSize:"0% 100%",color:"var(--fg)"},{backgroundSize:"100% 100%",color:"var(--onA)",duration:.45,ease:"power2.inOut"},${r3(S + 0.5)});`,
    `tl.fromTo("#${id} .hk",{scale:1.04},{scale:1,duration:1.2,ease:"power2.out"},${r3(S)});`);
  if (numeric(sc.value)) tl.push(`tl.fromTo("#${id}g",{scale:.92},{scale:1,duration:.5,ease:"back.out(2)"},${r3(S + 0.15)});`);
  return { html: `<div class="hookbox">${pre}<h1 class="hk" style="font-size:${f.fs}px">${rich(X.page, text, "w")}</h1></div>`, tl, noLock: true };
}

// Vertical bar chart that builds bar by bar; the highlighted bar gets the accent and a callout.
function chart(sc, X, S, D) {
  const id = X.id, tl = [];
  let vals, labels, hi;
  if (sc.type === "bars") {
    vals = [sc.before?.value, sc.after?.value].map(Number);
    labels = [sc.before?.label, sc.after?.label];
    hi = 1;
  } else {
    vals = (sc.values || []).slice(0, 6).map(Number);
    labels = (sc.labels || sc.lines || []).slice(0, 6);
    hi = Number.isInteger(sc.highlight) ? sc.highlight : vals.length - 1;
  }
  if (!vals.length || vals.some((v) => !Number.isFinite(v))) return panel(sc, X, S, D);
  if (sc.kind === "line") return line(sc, X, S, D, vals, labels, hi);
  const unit = sc.unit || "";
  const top = Z.vis[0] + 90, base = Z.vis[1] - 80, ph = base - top; // plot box (room for values above, labels below)
  const n = vals.length, gapW = n <= 3 ? 70 : 34, bw = Math.min(210, (COL - gapW * (n - 1)) / n);
  const x0 = LX + (COL - (bw * n + gapW * (n - 1))) / 2;
  const mx = Math.max(...vals.map(Math.abs), 1e-9);
  const per = Math.min(0.55, (D * 0.55) / n);
  let html = `<div class="axis" style="top:${base}px"></div>`;
  [0.25, 0.5, 0.75].forEach((g) => { html += `<div class="gridl" style="top:${Math.round(base - ph * g)}px"></div>`; });
  vals.forEach((v, k) => {
    const h = Math.max(8, Math.round((Math.abs(v) / mx) * ph)), x = Math.round(x0 + k * (bw + gapW));
    const lab = fit(X.page, labels[k] || "", bw + gapW - 10, 2, 44, 30);
    const dec = String(v).includes(".") ? String(v).split(".")[1].length : 0;
    html += `<div class="bar ${k === hi ? "hi" : ""}" id="${id}b${k}" style="left:${x}px;width:${Math.round(bw)}px;top:${base - h}px;height:${h}px"></div>`;
    html += `<div class="val" id="${id}v${k}" style="left:${inCol(x + bw / 2, Math.min(COL, Math.round(bw) + 80))}px;width:${Math.min(COL, Math.round(bw) + 80)}px;top:${base - h - 74}px"><span class="cnt" data-to="${v}" data-dec="${dec}">0</span>${esc(num(X.page, unit))}</div>`;
    html += `<div class="xl" style="left:${inCol(x + bw / 2, Math.round(bw + gapW - 10))}px;width:${Math.round(bw + gapW - 10)}px;top:${base + 16}px;font-size:${lab.fs}px">${esc(num(X.page, plain(labels[k])))}</div>`;
    const t = r3(S + 0.3 + k * per);
    tl.push(`tl.fromTo("#${id}b${k}",{scaleY:0},{scaleY:1,duration:.6,ease:"expo.out"},${t});`,
      `tl.fromTo("#${id}v${k}",{opacity:0,y:20},{opacity:1,y:0,duration:.3,ease:"power2.out"},${r3(t + 0.15)});`,
      `count("#${id}v${k} .cnt",${t},.6,${J(X.page)});`);
  });
  const tHi = r3(Math.min(S + D - 0.9, S + 0.45 + n * per));
  tl.push(`tl.to("#${id} .bar:not(.hi)",{opacity:.42,duration:.35},${tHi});`,
    `tl.fromTo("#${id}b${hi}",{filter:"brightness(1)"},{filter:"brightness(1.25)",duration:.25,yoyo:true,repeat:1},${tHi});`);
  if (sc.note) html += callout(X, plain(sc.note), x0 + hi * (bw + gapW) + bw / 2, base - Math.round((Math.abs(vals[hi]) / mx) * ph) - 80, tl, r3(tHi + 0.15), `${id}c`);
  return { html, tl };
}

// Line chart: the line draws itself, a dot rides along it, the last point gets a value tag.
function line(sc, X, S, D, vals, labels, hi) {
  const id = X.id, tl = [];
  const top = Z.vis[0] + 70, base = Z.vis[1] - 80, n = vals.length;
  const mn = Math.min(...vals), mx = Math.max(...vals), span = mx - mn || 1;
  const pts = vals.map((v, k) => [Math.round(LX + 40 + (k * (COL - 80)) / Math.max(1, n - 1)), Math.round(base - 20 - ((v - mn) / span) * (base - top - 40))]);
  const d = pts.map((p, k) => `${k ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
  const area = `${d} L${pts[n - 1][0]} ${base} L${pts[0][0]} ${base} Z`;
  const dur = Math.max(1, D * 0.55);
  let html = `<div class="axis" style="top:${base}px"></div><svg class="plot" viewBox="0 0 ${W} ${H}"><path class="area" id="${id}a" d="${area}"/><path class="ln" id="${id}l" pathLength="1" d="${d}"/></svg><div class="dot" id="${id}d"></div>`;
  labels.forEach((l, k) => { if (l) html += `<div class="xl" style="left:${inCol(pts[k][0], 180)}px;width:180px;top:${base + 16}px;font-size:40px">${esc(num(X.page, plain(l)))}</div>`; });
  tl.push(`tl.fromTo("#${id}l",{strokeDashoffset:1},{strokeDashoffset:0,duration:${r3(dur)},ease:"none"},${r3(S + 0.3)});`,
    `tl.fromTo("#${id}a",{opacity:0},{opacity:1,duration:.6},${r3(S + 0.3 + dur * 0.6)});`,
    `gsap.set("#${id}d",{x:${pts[0][0] - 18},y:${pts[0][1] - 18}});`,
    `tl.fromTo("#${id}d",{opacity:0},{opacity:1,duration:.15},${r3(S + 0.3)});`);
  pts.slice(1).forEach((p, k) => tl.push(`tl.to("#${id}d",{x:${p[0] - 18},y:${p[1] - 18},duration:${r3(dur / (n - 1))},ease:"none"},${r3(S + 0.3 + (k * dur) / (n - 1))});`));
  const p = pts[Math.min(n - 1, Math.max(0, hi))], dec = String(vals[hi]).includes(".") ? String(vals[hi]).split(".")[1].length : 0;
  const tagX = Math.min(W - LX - 260, Math.max(LX, p[0] - 130));
  html += `<div class="tag" id="${id}t" style="left:${tagX}px;top:${Math.max(Z.vis[0], p[1] - 130)}px"><span class="cnt" data-to="${vals[hi]}" data-dec="${dec}">0</span>${esc(num(X.page, sc.unit || ""))}</div>`;
  const t = r3(S + 0.35 + dur);
  tl.push(`tl.fromTo("#${id}t",{opacity:0,scale:.6},{opacity:1,scale:1,duration:.35,ease:"back.out(2)"},${t});`, `count("#${id}t .cnt",${t},.5,${J(X.page)});`);
  if (sc.note) html += callout(X, plain(sc.note), p[0], p[1] + 40, tl, r3(t + 0.4), `${id}c`, true);
  return { html, tl };
}

// A short note with a hand-drawn arrow pointing at (px, py).
function callout(X, text, px, py, tl, t, id, below) {
  const f = fit(X.page, text, 520, 2, 46, 40);
  const bx = Math.min(W - LX - 560, Math.max(LX, px - 280)), by = below ? Math.min(Z.vis[1] - f.h - 40, py + 60) : Math.max(Z.vis[0], py - f.h - 120);
  const ax = bx + 280, ay = below ? by : by + f.h + 34;
  tl.push(`tl.fromTo("#${id}",{opacity:0,y:${below ? -20 : 20}},{opacity:1,y:0,duration:.35,ease:"expo.out"},${t});`,
    `tl.fromTo("#${id}p",{strokeDashoffset:1},{strokeDashoffset:0,duration:.4,ease:"power2.inOut"},${r3(t + 0.2)});`);
  return `<div class="note" id="${id}" style="left:${bx}px;top:${by}px;width:560px;font-size:${f.fs}px">${esc(num(X.page, text))}</div>` +
    `<svg class="arrow" viewBox="0 0 ${W} ${H}"><path id="${id}p" pathLength="1" d="M${ax} ${ay} Q ${(ax + px) / 2 + 60} ${(ay + py) / 2} ${px} ${py}"/></svg>`;
}

// Ring gauge for a percent, or a big counting number with a rising spark line.
function stat(sc, X, S, D) {
  const id = X.id, tl = [];
  const v = Number(sc.value), pct = String(sc.suffix || "").trim() === "%" && v > 0 && v <= 100;
  const dec = String(sc.value).includes(".") ? String(sc.value).split(".")[1].length : 0;
  const cy = Math.round((Z.vis[0] + Z.vis[1]) / 2);
  let html;
  if (pct) {
    html = `<svg class="ring" viewBox="0 0 ${W} ${H}"><circle class="trk" cx="${W / 2}" cy="${cy}" r="250"/><circle class="arc" id="${id}r" cx="${W / 2}" cy="${cy}" r="250" pathLength="100" transform="rotate(-90 ${W / 2} ${cy})"/></svg>` +
      `<div class="ringv" style="top:${cy - 90}px"><span class="cnt" id="${id}c" data-to="${v}" data-dec="${dec}">0</span>${esc(num(X.page, "%"))}</div>`;
    tl.push(`tl.fromTo("#${id}r",{strokeDashoffset:100},{strokeDashoffset:${r3(100 - v)},duration:1.2,ease:"power3.out"},${r3(S + 0.3)});`);
  } else {
    html = `<div class="ringv big" style="top:${cy - 170}px">${esc(num(X.page, sc.prefix || ""))}<span class="cnt" id="${id}c" data-to="${numeric(v) ? v : 0}" data-dec="${dec}">0</span>${esc(num(X.page, sc.suffix || ""))}</div>` +
      `<svg class="plot" viewBox="0 0 ${W} ${H}"><path class="ln" id="${id}s" pathLength="1" d="M${LX + 40} ${cy + 220} C ${LX + 260} ${cy + 200}, ${LX + 420} ${cy + 240}, ${LX + 560} ${cy + 150} S ${W - LX - 120} ${cy + 70}, ${W - LX - 40} ${cy + 40}"/></svg>`;
    tl.push(`tl.fromTo("#${id}s",{strokeDashoffset:1},{strokeDashoffset:0,duration:1.1,ease:"power2.out"},${r3(S + 0.3)});`);
  }
  tl.push(`count("#${id}c",${r3(S + 0.3)},1.2,${J(X.page)});`);
  return { html, tl };
}

// Process map: nodes joined by a line; a token travels node to node in time with the voice,
// the current step lights up and finished steps get a tick. Used for steps, timeline, flow and checklist.
function flow(sc, X, S, D) {
  const id = X.id, tl = [];
  const items = (sc.items || sc.steps || []).slice(0, 5).map(plain).filter(Boolean);
  if (!items.length) return panel(sc, X, S, D);
  const n = items.length, top = Z.vis[0] + 50, bot = Z.vis[1] - 50, step = n > 1 ? (bot - top) / (n - 1) : 0;
  const nx = LX + 50, lx = LX + 130, maxW = W - LX - lx;
  const lines = n <= 3 ? 2 : 1;
  const per = (D - 0.7) / n;
  let html = `<svg class="plot" viewBox="0 0 ${W} ${H}"><path class="conn" d="M${nx} ${top} L${nx} ${top + step * (n - 1)}"/><path class="ln" id="${id}p" pathLength="1" d="M${nx} ${top} L${nx} ${top + step * (n - 1)}"/></svg>`;
  html += `<div class="ctr" id="${id}n"><b class="cur">${num(X.page, 1)}</b>/${num(X.page, n)}</div>`;
  items.forEach((t, k) => {
    const y = n > 1 ? top + step * k : (top + bot) / 2;
    const f = fit(X.page, t, maxW, lines, n <= 3 ? 62 : 54, 45);
    html += `<div class="node" id="${id}o${k}" style="left:${nx - 38}px;top:${y - 38}px"><span>${num(X.page, k + 1)}</span><svg viewBox="0 0 64 64"><path pathLength="1" d="M16 34 L28 45 L49 20"/></svg></div>`;
    html += `<div class="step" id="${id}t${k}" style="left:${lx}px;width:${maxW}px;top:${y - f.h / 2}px;font-size:${f.fs}px">${esc(num(X.page, t))}</div>`;
    const t0 = r3(S + 0.35 + k * per);
    tl.push(`tl.fromTo("#${id}o${k}",{scale:0,opacity:0},{scale:1,opacity:1,duration:.4,ease:"back.out(2)"},${t0});`,
      `tl.fromTo("#${id}t${k}",{opacity:0,x:-50,filter:"blur(8px)"},{opacity:1,x:0,filter:"blur(0px)",duration:.45,ease:"expo.out"},${r3(t0 + 0.08)});`,
      `tl.to("#${id}o${k}",{backgroundColor:"var(--a)",color:"var(--onA)",borderColor:"var(--a)",scale:1.12,duration:.25},${r3(t0 + 0.1)});`,
      `tl.call(function(){document.querySelector("#${id}n .cur").textContent=${J(num(X.page, k + 1))};},null,${r3(t0 + 0.1)});`);
    if (k < n - 1 || sc.type === "checklist") {
      const done = r3(k < n - 1 ? t0 + per : S + D - 0.5);
      tl.push(`tl.to("#${id}o${k}",{scale:1,backgroundColor:"var(--good)",borderColor:"var(--good)",duration:.25},${done});`,
        `tl.to("#${id}o${k} span",{opacity:0,duration:.1},${done});`,
        `tl.fromTo("#${id}o${k} path",{strokeDashoffset:1},{strokeDashoffset:0,duration:.3,ease:"power2.out"},${r3(done + 0.05)});`,
        `tl.to("#${id}t${k}",{opacity:.5,duration:.3},${done});`);
    }
  });
  if (n > 1) {
    tl.push(`tl.fromTo("#${id}p",{strokeDashoffset:1},{strokeDashoffset:0,duration:${r3(per * (n - 1))},ease:"none"},${r3(S + 0.45)});`,
      `gsap.set("#${id}k",{x:${nx - 16},y:${top - 16}});`,
      `tl.fromTo("#${id}k",{opacity:0},{opacity:1,duration:.15},${r3(S + 0.4)});`,
      `tl.to("#${id}k",{y:${top + step * (n - 1) - 16},duration:${r3(per * (n - 1))},ease:"none"},${r3(S + 0.45)});`);
    html += `<div class="token" id="${id}k"></div>`;
  }
  return { html, tl };
}

// Two sides: the old way dims and gets struck, the new way slides in with the accent.
function compare(sc, X, S, D) {
  const id = X.id, tl = [];
  const L = sc.type === "versus" ? sc.them : sc.before, R = sc.type === "versus" ? sc.us : sc.after;
  const txt = (s) => plain(s?.text || (s?.points || s?.items || []).slice(0, 2).join(" · "));
  const side = (s, cls, y) => {
    const f = fit(X.page, txt(s), COL - 80, 3, 54, 45);
    return `<div class="side ${cls}" id="${id}${cls}" style="top:${y}px"><b>${esc(num(X.page, plain(s?.label)))}</b><p style="font-size:${f.fs}px">${esc(num(X.page, txt(s)))}</p><i class="strike"></i></div>`;
  };
  const html = side(L, "old", Z.vis[0] + 10) + `<div class="vs" id="${id}vs" style="top:${Z.vis[0] + 268}px">↓</div>` + side(R, "new", Z.vis[0] + 360);
  const t2 = r3(S + Math.max(1.0, D * 0.45));
  tl.push(`tl.fromTo("#${id}old",{opacity:0,y:-40},{opacity:1,y:0,duration:.45,ease:"expo.out"},${r3(S + 0.25)});`,
    `tl.fromTo("#${id}old .strike",{scaleX:0},{scaleX:1,duration:.35,ease:"power3.inOut"},${r3(t2 - 0.3)});`,
    `tl.to("#${id}old",{opacity:.45,duration:.3},${t2});`,
    `tl.fromTo("#${id}vs",{opacity:0,y:-30},{opacity:1,y:0,duration:.3,ease:"back.out(2)"},${r3(t2 - 0.1)});`,
    `tl.fromTo("#${id}new",{opacity:0,y:60,scale:.96},{opacity:1,y:0,scale:1,duration:.5,ease:"back.out(1.4)"},${t2});`);
  return { html, tl };
}

// Split bar: "you 40% · AI 60%".
function split(sc, X, S) {
  const id = X.id, v = Math.max(0, Math.min(100, Number(sc.value) || 50)), y = Math.round((Z.vis[0] + Z.vis[1]) / 2) - 60;
  const lab = (t, p, cls) => `<div class="sl ${cls}"><b>${num(X.page, p)}%</b><span>${esc(num(X.page, plain(t)))}</span></div>`;
  return {
    html: `<div class="splitb" style="top:${y}px"><i id="${id}a" style="width:${v}%"></i><i id="${id}b" style="width:${100 - v}%"></i></div><div class="splitl" style="top:${y + 150}px">${lab(sc.left, v, "l")}${lab(sc.right, 100 - v, "r")}</div>`,
    tl: [`tl.fromTo("#${id}a",{scaleX:0},{scaleX:1,duration:.8,ease:"power3.out"},${r3(S + 0.35)});`, `tl.fromTo("#${id}b",{scaleX:0},{scaleX:1,duration:.8,ease:"power3.out"},${r3(S + 0.85)});`],
  };
}

function punch(sc, X, S) {
  const id = X.id, words = (sc.words || String(sc.text || "").split(/\s+/)).map(plain).filter(Boolean).slice(0, 5);
  const f = fit(X.page, words.join(" "), COL, 3, 170, 80, 1.05);
  return {
    html: `<h1 class="punch" style="font-size:${f.fs}px">${words.map((w, k) => `<span class="w ${k === words.length - 1 ? "acc2" : ""}" id="${id}w${k}">${esc(num(X.page, w))}</span>`).join(" ")}</h1>`,
    tl: words.map((_, k) => `tl.fromTo("#${id}w${k}",{opacity:0,scale:1.8,filter:"blur(10px)"},{opacity:1,scale:1,filter:"blur(0px)",duration:.22,ease:"power4.out"},${r3(S + k * 0.27)});`),
    noLock: true,
  };
}

function end(sc, X, S) {
  const id = X.id, cue = sc.cue || sc.text || "";
  const f = fit(X.page, cue, COL, 3, 96, 56);
  return {
    html: `<div class="endbox"><h2 style="font-size:${f.fs}px">${rich(X.page, cue, "w")}</h2><div class="send" id="${id}s"><svg viewBox="0 0 24 24"><path d="M3 11 L21 3 L13 21 L11 13 Z"/></svg><span>${esc(X.handle || "")}</span></div></div>`,
    tl: [`tl.fromTo("#${id} .endbox h2",{opacity:0,y:40},{opacity:1,y:0,duration:.5,ease:"expo.out"},${r3(S + 0.1)});`,
      `tl.fromTo("#${id}s",{opacity:0,scale:.7},{opacity:1,scale:1,duration:.45,ease:"back.out(2)"},${r3(S + 0.5)});`,
      `tl.fromTo("#${id}s svg",{rotation:-25,x:-10},{rotation:0,x:0,duration:.5,ease:"expo.out"},${r3(S + 0.7)});`],
    noLock: true,
  };
}

// Anything else (chat, terminal, mock, repo, rank, tiles, type): a clean window whose lines arrive one by one.
function panel(sc, X, S, D) {
  const id = X.id;
  const lines = [sc.question, ...(sc.answer || []), ...(sc.lines || []), ...(sc.items || []), sc.desc, sc.prompt, sc.text, sc.name].map(plain).filter(Boolean).slice(0, 5);
  const per = Math.min(0.5, (D - 1) / Math.max(1, lines.length));
  const mono = ["terminal", "type", "repo"].includes(sc.type);
  return {
    html: `<div class="win" id="${id}w"><div class="bar3"><i></i><i></i><i></i></div>${lines.map((t, k) => `<p class="${mono ? "mono" : ""}" id="${id}l${k}">${esc(mono ? t : num(X.page, t))}</p>`).join("")}</div>`,
    tl: [`tl.fromTo("#${id}w",{opacity:0,y:60,scale:.96},{opacity:1,y:0,scale:1,duration:.5,ease:"expo.out"},${r3(S + 0.15)});`,
      ...lines.map((_, k) => `tl.fromTo("#${id}l${k}",{opacity:0,x:-30},{opacity:1,x:0,duration:.3,ease:"power2.out"},${r3(S + 0.5 + k * per)});`)],
  };
}

const VISUAL = { hook, stat, bars: chart, chart, steps: flow, checklist: flow, timeline: flow, flow, compare, versus: compare, progress: split, punch, end };

// ---------------------------------------------------------------- spoken key words (lock zone)
const FILLER = {
  EN: new Set("a an the that this these those it's its is are was were be been just really very so then also and but or of it that's which who to in on at for with you your we our i my".split(" ")),
  BN: new Set("তো যে একটা একটি এই ওই আর ও কি তা হলো হল তাহলে কিন্তু এবং যা এটা সেটা".split(" ")),
};
function lockups(X, words, S, E, keyHint) {
  const tl = [];
  const shown = words.filter((w) => w.start >= S - 0.05 && w.start < E - 0.1).map((w) => ({ ...w, text: plain(w.text) }))
    .filter((w) => w.text && !FILLER[X.page].has(w.text.toLowerCase().replace(/[^\p{L}\p{N}'%]/gu, "")));
  if (!shown.length) return { html: "", tl };
  const keyW = keyHint ? plain(keyHint).toLowerCase() : null;
  let best = 0;
  shown.forEach((w, k) => { if (/\d/.test(w.text) || [...w.text].length > [...shown[best].text].length) best = /\d/.test(shown[best].text) ? best : k; });
  const groups = [];
  let cur = [];
  shown.forEach((w, k) => {
    cur.push({ ...w, key: keyW ? w.text.toLowerCase().includes(keyW) : k === best });
    if (cur.length >= 3 || /[.,!?।:;]$/.test(w.text)) { groups.push(cur); cur = []; }
  });
  if (cur.length) groups.push(cur);
  let html = "";
  groups.forEach((g, gi) => {
    const gid = `${X.id}g${gi}`;
    const f = fit(X.page, g.map((w) => w.text).join(" "), COL, 2, X.page === "BN" ? 104 : 112, 60, X.page === "BN" ? 1.3 : 1.05);
    html += `<div class="lk" id="${gid}">${g.map((w, j) => `<span class="w${w.key ? " key" : ""}" id="${gid}w${j}" style="font-size:${w.key ? Math.round(f.fs * 1.08) : f.fs}px">${esc(num(X.page, w.text.replace(/[,;:]$/, "")))}</span>`).join(" ")}</div>`;
    const a = r3(Math.max(S + 0.02, g[0].start - 0.06));
    const b = r3(gi < groups.length - 1 ? groups[gi + 1][0].start - 0.08 : E - 0.12);
    tl.push(`tl.fromTo("#${gid}",{opacity:0},{opacity:1,duration:.01},${a});`);
    g.forEach((w, j) => tl.push(w.key
      ? `tl.fromTo("#${gid}w${j}",{opacity:0,scale:1.35,filter:"blur(8px)"},{opacity:1,scale:1,filter:"blur(0px)",duration:.3,ease:"expo.out"},${r3(Math.max(a, w.start - 0.04))});`
      : `tl.fromTo("#${gid}w${j}",{opacity:0,y:50},{opacity:1,y:0,duration:.28,ease:"power3.out"},${r3(Math.max(a, w.start - 0.04))});`));
    tl.push(`tl.to("#${gid}",{opacity:0,y:-30,filter:"blur(8px)",duration:.12,ease:"power2.in"},${r3(Math.max(a + 0.2, b - 0.12))});`);
  });
  return { html, tl };
}

// ---------------------------------------------------------------- page
function build(spec, dir, opts = {}) {
  const page = spec.page === "BN" ? "BN" : "EN";
  const tplName = TEMPLATES[spec.template] ? spec.template : FOR_TYPE[spec.post_type] || "data";
  const T = TEMPLATES[tplName];
  const P = T.variants[pickVariant(tplName, spec.seed, spec.avoid || [])];
  const light = P.name === "chalk" || P.name === "paper";
  const [fam, fw] = T.font[page];
  const body = page === "BN" ? "'Hind Siliguri','Anek Bangla',sans-serif" : "'Inter',sans-serif";
  const scenes = spec.scenes || [];
  const starts = [];
  let t = 0;
  for (const sc of scenes) { starts.push(r3(t)); t += Math.max(1.2, Number(sc.sec) || 3); }
  const total = r3(Math.max(t, (spec.captions?.at(-1)?.end || 0) + 0.6));
  const words = spec.captions || [];

  const tl = [];
  let html = "";
  scenes.forEach((sc, i) => {
    const S = starts[i], D = Math.max(1.2, Number(sc.sec) || 3), E = r3(S + D);
    const X = { id: `s${i}`, i, page, handle: spec.handle };
    const fn = VISUAL[sc.type] || panel;
    const v = fn(sc, X, S, D);
    const h = ["hook", "punch", "end"].includes(sc.type) ? { html: "", tl: [] } : head(sc, X, S);
    const lk = v.noLock ? { html: "", tl: [] } : lockups(X, words, S, E, sc.key);
    html += `<div class="scene" id="s${i}"><div class="cam">${h.html}${v.html}</div>${lk.html}</div>`;
    tl.push(...h.tl, ...v.tl, ...lk.tl);
    // camera keeps moving: slow push in, alternating drift
    const d = i % 2 ? -1 : 1;
    tl.push(`tl.fromTo("#s${i} .cam",{scale:1,x:0},{scale:1.04,x:${d * 10},duration:${r3(D)},ease:"none"},${S});`);
    // scene in/out
    const kind = T.trans[i % T.trans.length];
    if (i === 0) tl.push(`gsap.set("#s0",{opacity:1});`);
    else {
      const from = { wipe: `{clipPath:"inset(0% 0% 0% 100%)",opacity:1}`, zoom: `{scale:.82,opacity:0,filter:"blur(14px)"}`, slide: `{x:${d * 320},opacity:0,filter:"blur(12px)"}`, rise: `{y:240,opacity:0,filter:"blur(12px)"}` }[kind];
      const to = kind === "wipe" ? `{clipPath:"inset(0% 0% 0% 0%)",duration:.4,ease:"power3.inOut"}` : `{x:0,y:0,scale:1,opacity:1,filter:"blur(0px)",duration:.36,ease:"expo.out"}`;
      tl.push(`tl.fromTo("#s${i}",${from},${to},${S});`);
    }
    if (i < scenes.length - 1) tl.push(`tl.to("#s${i}",{opacity:0,filter:"blur(10px)",duration:.2,ease:"power2.in"},${r3(E - 0.2)});`);
  });
  if (T.bg === "grid") tl.push(`tl.fromTo("#bgp",{backgroundPosition:"0px 0px"},{backgroundPosition:"0px 240px",duration:${total},ease:"none"},0);`);
  else tl.push(`tl.fromTo("#bgp",{backgroundPosition:"0px 0px"},{backgroundPosition:"120px 240px",duration:${total},ease:"none"},0);`);
  tl.push(`tl.fromTo("#glow",{x:0,y:0},{x:260,y:180,duration:${total},ease:"sine.inOut"},0);`);

  // fonts and GSAP
  let faces = "";
  if (!opts.noAssets) {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(path.join(dir, "assets", "fonts"), { recursive: true });
    fs.copyFileSync(path.join(NM, "gsap", "dist", "gsap.min.js"), path.join(dir, "assets", "gsap.min.js"));
    const fams = [fam, page === "BN" ? "Hind Siliguri" : "Inter", "JetBrains Mono"];
    for (const fm of fams) for (const [file, w] of FONT_FILES[fm]) {
      const name = path.basename(file);
      fs.copyFileSync(path.join(NM, "@fontsource", file), path.join(dir, "assets", "fonts", name));
      faces += `@font-face{font-family:'${fm}';src:url('assets/fonts/${name}') format('woff2');font-weight:${w};font-display:block}\n`;
    }
  } else fs.mkdirSync(dir, { recursive: true });

  const lh = page === "BN" ? 1.3 : 1.08;
  const doc = `<!doctype html>
<html lang="${page === "BN" ? "bn" : "en"}" data-resolution="portrait">
<head>
<meta charset="UTF-8" /><meta name="viewport" content="width=${W}, height=${H}" />
<!-- explainer template=${tplName} variant=${P.name} -->
<script src="assets/gsap.min.js"></script>
<style>
${faces}
:root{--bg:${P.bg};--bg2:${P.bg2};--fg:${P.fg};--dim:${P.dim};--line:${P.line};--a:${P.a};--b:${P.b};--good:${P.good};--bad:${P.bad};--onA:${P.onA}}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:var(--bg)}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:${body};color:var(--fg)}
#bg{position:absolute;inset:0;background:radial-gradient(1100px 900px at 30% 25%,var(--bg2),var(--bg) 72%)}
#glow{position:absolute;left:-500px;top:-300px;width:1300px;height:1300px;border-radius:50%;background:radial-gradient(closest-side,var(--a),transparent);opacity:${light ? 0.1 : 0.14}}
#bgp{position:absolute;inset:-300px;-webkit-mask-image:radial-gradient(ellipse at 50% 40%,#000 25%,transparent 72%);mask-image:radial-gradient(ellipse at 50% 40%,#000 25%,transparent 72%);${T.bg === "grid"
    ? "background-image:linear-gradient(var(--line) 2px,transparent 2px),linear-gradient(90deg,var(--line) 2px,transparent 2px);background-size:120px 120px"
    : "background-image:radial-gradient(var(--line) 3px,transparent 3.5px);background-size:60px 60px"}}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,${light ? 0.1 : 0.5}))}
.scene{position:absolute;inset:0;opacity:0}
.cam{position:absolute;inset:0;transform-origin:50% 35%}
.head{position:absolute;left:${LX}px;width:${COL}px;top:${Z.head[0]}px;height:${Z.head[1] - Z.head[0]}px;display:flex;align-items:center;gap:22px;font-family:'${fam}',${body};font-weight:${fw};line-height:1.1}
.head .num{font-style:normal;font-family:'JetBrains Mono',monospace;font-size:34px;color:var(--a);border:3px solid var(--a);border-radius:12px;padding:4px 12px}
.head .rule{position:absolute;left:0;bottom:0;width:180px;height:6px;border-radius:3px;background:var(--a);transform-origin:0 50%}
.hookbox{position:absolute;left:${LX}px;width:${COL}px;top:${Z.vis[0]}px;height:${Z.lock[1] - Z.vis[0]}px;display:flex;flex-direction:column;justify-content:center;gap:30px}
.hk{font-family:'${fam}',${body};font-weight:${fw};line-height:${page === "BN" ? 1.28 : 1.06};letter-spacing:${page === "BN" ? "0" : "-0.02em"}}
.hk .w,.endbox .w{display:inline-block}
.acc{background:linear-gradient(var(--a),var(--a)) no-repeat 0 0/100% 100%;color:var(--onA);padding:0 .12em;border-radius:.1em}
.giant{font-family:'${fam}',${body};font-weight:${fw};font-size:260px;line-height:1;color:var(--a)}
.wrong{position:relative;align-self:flex-start;font-size:66px;font-weight:700;color:var(--dim)}
.wrong i{position:absolute;left:-8px;right:-8px;top:52%;height:9px;background:var(--bad);transform-origin:0 50%}
.axis{position:absolute;left:${LX}px;width:${COL}px;height:4px;background:var(--fg);opacity:.5}
.gridl{position:absolute;left:${LX}px;width:${COL}px;height:2px;background:var(--line)}
.bar{position:absolute;border-radius:14px 14px 4px 4px;background:var(--dim);transform-origin:50% 100%}
.bar.hi{background:linear-gradient(180deg,var(--a),var(--b))}
.val{position:absolute;text-align:center;font-family:'${fam}',${body};font-weight:${fw};font-size:58px;line-height:1;color:var(--fg)}
.xl{position:absolute;text-align:center;font-weight:700;line-height:1.15;color:var(--dim)}
.plot,.arrow,.ring{position:absolute;left:0;top:0;width:${W}px;height:${H}px;overflow:visible}
.ln{fill:none;stroke:var(--a);stroke-width:12;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1}
.area{fill:var(--a);opacity:0;fill-opacity:.14}
.conn{fill:none;stroke:var(--line);stroke-width:10;stroke-linecap:round}
.dot,.token{position:absolute;left:0;top:0;width:36px;height:36px;border-radius:50%;background:var(--fg);box-shadow:0 0 0 10px color-mix(in srgb,var(--a) 35%,transparent),0 0 40px var(--a);opacity:0}
.token{width:32px;height:32px}
.tag{position:absolute;padding:14px 26px;border-radius:18px;background:var(--a);color:var(--onA);font-family:'${fam}',${body};font-weight:${fw};font-size:64px;line-height:1}
.note{position:absolute;padding:18px 26px;border-radius:18px;border:3px solid var(--b);background:color-mix(in srgb,var(--bg) 85%,transparent);font-weight:700;line-height:1.2}
.arrow path{fill:none;stroke:var(--b);stroke-width:6;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1}
.ring .trk{fill:none;stroke:var(--line);stroke-width:46}
.ring .arc{fill:none;stroke:var(--a);stroke-width:46;stroke-linecap:round;stroke-dasharray:100;stroke-dashoffset:100}
.ringv{position:absolute;left:0;width:${W}px;text-align:center;font-family:'${fam}',${body};font-weight:${fw};font-size:170px;line-height:1}
.ringv.big{font-size:240px;color:var(--a)}
.node{position:absolute;width:76px;height:76px;border-radius:50%;border:5px solid var(--dim);background:var(--bg);display:grid;place-items:center;font-family:'JetBrains Mono',monospace;font-size:36px;font-weight:500;color:var(--fg)}
.node span,.node svg{grid-area:1/1}
.node svg{width:54px;height:54px}.node path{fill:none;stroke:var(--onA);stroke-width:8;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1}
.step{position:absolute;display:flex;align-items:center;font-weight:700;line-height:1.15}
.ctr{position:absolute;right:${LX}px;top:${Z.head[0] + 18}px;font-family:'JetBrains Mono',monospace;font-size:40px;color:var(--dim)}
.ctr .cur{color:var(--a);font-size:56px}
.side{position:absolute;left:${LX}px;width:${COL}px;padding:30px 38px;border-radius:26px;border:4px solid var(--line);background:color-mix(in srgb,var(--fg) 5%,transparent)}
.side b{display:block;font-size:34px;letter-spacing:.06em;text-transform:uppercase;margin-bottom:10px;color:var(--bad)}
.side.new{border-color:var(--good)}.side.new b{color:var(--good)}
.side p{font-weight:700;line-height:1.2}
.side .strike{position:absolute;left:30px;right:30px;top:58%;height:8px;border-radius:4px;background:var(--bad);transform-origin:0 50%;transform:scaleX(0)}
.side.new .strike{display:none}
.vs{position:absolute;left:0;width:${W}px;text-align:center;font-size:80px;color:var(--a);line-height:1}
.splitb{position:absolute;left:${LX}px;width:${COL}px;height:120px;border-radius:24px;overflow:hidden;display:flex;gap:8px}
.splitb i{display:block;height:100%}.splitb i:first-child{background:var(--a);transform-origin:0 50%}.splitb i:last-child{background:var(--b);transform-origin:100% 50%}
.splitl{position:absolute;left:${LX}px;width:${COL}px;display:flex;justify-content:space-between;font-weight:700;font-size:48px}
.sl b{display:block;font-family:'${fam}',${body};font-size:110px;line-height:1}.sl.l b{color:var(--a)}.sl.r{text-align:right}.sl.r b{color:var(--b)}
.punch{position:absolute;left:${LX}px;width:${COL}px;top:${Z.vis[0]}px;height:${Z.lock[1] - Z.vis[0]}px;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:0 .25em;text-align:center;font-family:'${fam}',${body};font-weight:${fw};line-height:${lh}}
.punch .w{display:inline-block}.acc2{color:var(--a)}
.endbox{position:absolute;left:${LX}px;width:${COL}px;top:${Z.vis[0]}px;height:${Z.lock[1] - Z.vis[0]}px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:60px}
.endbox h2{font-family:'${fam}',${body};font-weight:${fw};line-height:${lh}}
.send{display:flex;align-items:center;gap:22px;padding:24px 40px;border-radius:999px;background:var(--a);color:var(--onA);font-size:48px;font-weight:700}
.send svg{width:56px;height:56px}.send path{fill:var(--onA)}
.win{position:absolute;left:${LX}px;width:${COL}px;top:${Z.vis[0] + 20}px;max-height:${Z.vis[1] - Z.vis[0] - 40}px;overflow:hidden;padding:34px 40px;border-radius:28px;background:${light ? "#FFFFFF" : "#0D1016"};border:2px solid var(--line);box-shadow:0 30px 70px rgba(0,0,0,${light ? 0.12 : 0.4})}
.win p{font-size:48px;font-weight:700;line-height:1.3;margin-top:16px;color:${light ? "#15171C" : "#EEF1F6"}}
.win p.mono{font-family:'JetBrains Mono',monospace;font-size:38px;font-weight:500}
.bar3{display:flex;gap:12px}.bar3 i{width:18px;height:18px;border-radius:50%;background:var(--dim);opacity:.5}
.lk{position:absolute;left:${LX}px;width:${COL}px;top:${Z.lock[0]}px;height:${Z.lock[1] - Z.lock[0]}px;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:0 .26em;text-align:center;opacity:0;font-family:'${fam}',${body};font-weight:${fw};line-height:${lh}}
.lk .w{display:inline-block;opacity:0;text-shadow:${light ? "none" : "0 6px 28px rgba(0,0,0,.45)"}}
.lk .key{color:var(--a)}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
<div id="bgl" class="clip" data-start="0" data-duration="${total}" data-track-index="0"><div id="bg"></div><div id="glow"></div><div id="bgp"></div><div id="vig"></div></div>
<div id="scenes" class="clip" data-start="0" data-duration="${total}" data-track-index="1">${html}</div>
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
// count a number up from 0 in step with the timeline (seek-safe)
function count(sel, at, dur, page) {
  var el = document.querySelector(sel); if (!el) return;
  var to = Number(el.dataset.to) || 0, dec = Number(el.dataset.dec) || 0, o = { v: 0 }, bn = "০১২৩৪৫৬৭৮৯";
  var put = function (v) { var s = v.toFixed(dec); el.textContent = page === "BN" ? s.replace(/[0-9]/g, function (d) { return bn[d]; }) : s; };
  put(0);
  tl.fromTo(o, { v: 0 }, { v: to, duration: dur, ease: "power2.out", onUpdate: function () { put(o.v); } }, at);
}
${tl.join("\n")}
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>`;
  fs.writeFileSync(path.join(dir, "index.html"), doc);
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({ name: "reel" }));
  return { total, template: tplName, variant: P.name };
}

module.exports = { build, TRANSITIONS, TEMPLATES, FOR_TYPE, fit, Z };
