// poster7 · 4:5 feed image (1440x1800). Owner (Dec 3, round 2):
// - topic named big, 3-4 words; the whole image ~10 words max, fewer is better: it must make people open the post.
// - the visual follows the content (no fixed template); premium fonts; badges/arrows only where they earn attention.
// Text is minimal by design; the graphic carries the idea and the caption carries the detail.
const fs = require("fs");
const path = require("path");
// Palettes copied from build6 (the reel style director) so the image renderer ships as one file.
const PALETTES = [{"name":"violet","bg":"#05060D","bg2":"#11122B","fg":"#fff","ink":"#05060D","a":"#8FA8FF","b":"#C77DFF","glow":"#4C5CFF","mark":"#FFD166"},{"name":"emerald","bg":"#03100C","bg2":"#0A2A22","fg":"#fff","ink":"#03100C","a":"#3EF0C4","b":"#B4F461","glow":"#0FB58A","mark":"#FFD166"},{"name":"amber","bg":"#0E0804","bg2":"#2A1607","fg":"#fff","ink":"#0E0804","a":"#FFB000","b":"#FF6A3D","glow":"#C2410C","mark":"#7DD3FC"},{"name":"crimson","bg":"#0D0407","bg2":"#2A0A14","fg":"#fff","ink":"#0D0407","a":"#FF5A7A","b":"#FFB3C1","glow":"#B0123A","mark":"#FFE066"},{"name":"paper","bg":"#F2EEE4","bg2":"#FFFDF7","fg":"#15120E","ink":"#fff","a":"#2F54EB","b":"#E5482D","glow":"#C9D4FF","mark":"#E5482D"},{"name":"mint","bg":"#E6F4EE","bg2":"#FAFFFC","fg":"#0B2A20","ink":"#fff","a":"#0E8F6A","b":"#3554D1","glow":"#BDEBD8","mark":"#F25C3B"}];

const W = 1440, H = 1800, M = 120;
const FONTS = path.join(__dirname, "..", "node_modules", "@fontsource");
const f = (fam, file, w = 400, sty = "normal") => [fam, file, w, sty];
// Premium pairs: display face + quiet support face. BN sets keep a Latin display face first for words like "META ADS".
const FONTSETS = {
  EN: [
    { faces: [f("Bricolage Grotesque", "bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2", 800), f("Manrope", "manrope/files/manrope-latin-700-normal.woff2", 700)], big: "'Bricolage Grotesque'", small: "'Manrope'", wk: 800, ws: 700, ls: "-.035em", lh: 0.95 },
    { faces: [f("Fraunces", "fraunces/files/fraunces-latin-800-normal.woff2", 800), f("Manrope", "manrope/files/manrope-latin-800-normal.woff2", 800)], big: "'Fraunces'", small: "'Manrope'", wk: 800, ws: 800, ls: "-.03em", lh: 0.98, topicSmall: true },
    { faces: [f("Unbounded", "unbounded/files/unbounded-latin-700-normal.woff2", 700), f("Manrope", "manrope/files/manrope-latin-700-normal.woff2", 700)], big: "'Unbounded'", small: "'Manrope'", wk: 700, ws: 700, ls: "-.03em", lh: 1.02 },
    { faces: [f("Sora", "sora/files/sora-latin-800-normal.woff2", 800), f("Instrument Serif", "instrument-serif/files/instrument-serif-latin-400-italic.woff2", 400, "italic")], big: "'Sora'", small: "'Sora'", wk: 800, ws: 800, ls: "-.04em", lh: 0.98, accentFace: "'Instrument Serif'" },
  ],
  BN: [
    { faces: [f("Anek Bangla", "anek-bangla/files/anek-bangla-bengali-800-normal.woff2", 800), f("Bricolage Grotesque", "bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff2", 800)], big: "'Bricolage Grotesque','Anek Bangla'", small: "'Bricolage Grotesque','Anek Bangla'", wk: 800, ws: 800, ls: "-.01em", lh: 1.22 },
    { faces: [f("Noto Serif Bengali", "noto-serif-bengali/files/noto-serif-bengali-bengali-800-normal.woff2", 800), f("Fraunces", "fraunces/files/fraunces-latin-800-normal.woff2", 800)], big: "'Fraunces','Noto Serif Bengali'", small: "'Fraunces','Noto Serif Bengali'", wk: 800, ws: 800, ls: "-.01em", lh: 1.25 },
    { faces: [f("Baloo Da 2", "baloo-da-2/files/baloo-da-2-bengali-800-normal.woff2", 800), f("Unbounded", "unbounded/files/unbounded-latin-700-normal.woff2", 700)], big: "'Unbounded','Baloo Da 2'", small: "'Unbounded','Baloo Da 2'", wk: 800, ws: 700, ls: "-.01em", lh: 1.22 },
    { faces: [f("Hind Siliguri", "hind-siliguri/files/hind-siliguri-bengali-700-normal.woff2", 700), f("Sora", "sora/files/sora-latin-800-normal.woff2", 800)], big: "'Sora','Hind Siliguri'", small: "'Sora','Hind Siliguri'", wk: 700, ws: 700, ls: "-.01em", lh: 1.25 },
  ],
};
// Fixed reading order (owner, Dec 3): topic, then hook, then visual, as one block centred slightly above the middle
// (optical centre), with fixed gaps, so text never drifts too high or too low.
// split/center are only used where they suit the graphic; nothing sits at the bottom edge.
const LAYOUTS = ["stack", "split", "center", "stack"];
const BADGES = ["sticker", "tape", "stamp", "ribbon"];
const BGS = ["mesh", "grid", "dots", "beam"];

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const marks = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<em class="k">$1</em>');
const bn = (page, s) => (page === "BN" ? String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]) : String(s));
const words = (s) => String(s || "").replace(/[\[\]]/g, "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// Every word printed on the image, so the 10-word budget can be checked before render.
function countWords(v) {
  const x = v.visual || {};
  return (v.title ? words(v.title) : words(v.topic) + words(v.hook)) + words(v.badge) + words(x.label) + words(x.bad) + words(x.good);
}

// Style pick: seeded per dimension; reject a candidate sharing >2 dims (or the layout/font) with the previous post.
function pickStyle(seed, avoid = []) {
  const dims = [LAYOUTS.length, 4, PALETTES.length, BGS.length, BADGES.length];
  let s = (Number(seed) || 1) * 2654435761 % 4294967296;
  const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  for (let tries = 0; tries < 200; tries++) {
    const c = dims.map((n) => Math.floor(rnd() * n));
    const clash = avoid.some((fp) => { const p = fp.split(".").map(Number); return c.filter((x, i) => x === p[i]).length > 2 || c[0] === p[0] || c[1] === p[1]; });
    if (!clash || tries === 199) return { layout: c[0], font: c[1], pal: c[2], bg: c[3], badge: c[4], fp: c.join(".") };
  }
}

// The graphic that carries the idea. Almost wordless; detail stays in the caption.
function visual(v, page) {
  const x = v.visual || {};
  if (x.kind === "number") {
    const pct = String(x.suffix || "").includes("%") ? Math.max(0, Math.min(100, Number(x.value) || 0)) : null;
    const ring = pct === null ? "" : `<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--line)" stroke-width="5"/><circle cx="50" cy="50" r="45" fill="none" stroke="url(#g)" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 50 50)"/><defs><linearGradient id="g"><stop offset="0" stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/></linearGradient></defs></svg>`;
    return `<div class="v num${ring ? " hasring" : ""}">${ring}<b>${esc(x.prefix || "")}${bn(page, x.value)}<small>${esc(x.suffix || "")}</small></b>${x.label ? `<i>${marks(x.label)}</i>` : ""}</div>`;
  }
  if (x.kind === "timer") { // a seconds bar: the danger zone is where viewers leave
    const to = Number(x.to) || 3, hot = Number(x.hot ?? to);
    const ticks = Array.from({ length: to + 1 }, (_, i) => `<span style="left:${(i / to) * 100}%"><u></u>${bn(page, i)}${i === to ? esc(x.unit || "s") : ""}</span>`).join("");
    return `<div class="v timer"><div class="track"><div class="hot" style="width:${(hot / to) * 100}%"></div><div class="cut" style="left:${(Number(x.cut ?? hot - 1) / to) * 100}%"></div></div><div class="ticks">${ticks}</div></div>`;
  }
  if (x.kind === "teaser") { // numbered cards with blurred lines: the answer is in the post
    const n = Math.max(2, Math.min(5, Number(x.count) || 3));
    return `<div class="v teaser">${Array.from({ length: n }, (_, i) => `<div class="card" style="--i:${i}"><b>${bn(page, i + 1)}</b><span><s style="width:${88 - ((i * 17) % 30)}%"></s><s style="width:${56 - ((i * 11) % 20)}%"></s></span></div>`).join("")}</div>`;
  }
  if (x.kind === "vs") {
    return `<div class="v vs"><div class="bad"><b>✕</b>${x.bad ? `<i>${esc(x.bad)}</i>` : ""}</div><div class="good"><b>✓</b>${x.good ? `<i>${esc(x.good)}</i>` : ""}</div></div>`;
  }
  if (x.kind === "window") { // a prompt/app window, text redacted
    const n = Math.max(3, Math.min(7, Number(x.lines) || 5));
    return `<div class="v win"><div class="bar"><i></i><i></i><i></i>${x.label ? `<em>${esc(x.label)}</em>` : ""}</div><div class="lines">${Array.from({ length: n }, (_, i) => `<s style="width:${[92, 74, 86, 58, 80, 66, 48][i]}%"></s>`).join("")}<span class="cur"></span></div></div>`;
  }
  // Picture scenes (owner, Dec 3): the idea must be clear from the drawing alone, before any word is read.
  if (x.kind === "dropoff") { // audience retention: people stay, then fall off at the cut second
    const to = Number(x.to) || 3, cut = Number(x.cut ?? 2), cx = 80 + (cut / to) * 1040;
    const people = Array.from({ length: 9 }, (_, i) => { const px = 120 + i * 120, gone = px > cx; return `<g transform="translate(${px} ${gone ? 150 + (i % 3) * 60 : 70})" opacity="${gone ? 0.28 : 1}"><circle cy="-34" r="22"/><path d="M-34 30 a34 34 0 0 1 68 0z"/></g>`; }).join("");
    const ticks = Array.from({ length: to + 1 }, (_, i) => `<text x="${80 + (i / to) * 1040}" y="600" text-anchor="middle">${bn(page, i)}${i === to ? esc(x.unit || "s") : ""}</text>`).join("");
    return `<div class="v scene"><svg viewBox="0 0 1200 620"><g class="ppl">${people}</g><path class="curve" d="M80 250 L${cx - 40} 262 C ${cx} 270, ${cx + 10} 470, ${cx + 90} 500 L1120 520"/><line class="cutl" x1="${cx}" y1="130" x2="${cx}" y2="540"/><line class="axis" x1="80" y1="545" x2="1120" y2="545"/><g class="tk">${ticks}</g></svg></div>`;
  }
  if (x.kind === "leak") { // a wallet/bucket losing coins through N holes
    const n = Math.max(1, Math.min(4, Number(x.count) || 3)), cur = page === "BN" ? "৳" : "$";
    const holes = Array.from({ length: n }, (_, i) => { const hx = n === 1 ? 600 : 450 + i * (300 / (n - 1)); return `<circle class="hole" cx="${hx}" cy="430" r="16"/><g class="drop" transform="translate(${hx} ${500 + (i % 2) * 70})"><circle r="40"/><text y="14" text-anchor="middle">${cur}</text></g>`; }).join("");
    return `<div class="v scene"><svg viewBox="0 0 1200 720"><path class="bucket" d="M330 120 H870 L820 440 Q600 470 380 440 Z"/><ellipse class="rim" cx="600" cy="120" rx="270" ry="40"/><g class="coins"><g transform="translate(520 80)"><circle r="44"/><text y="15" text-anchor="middle">${cur}</text></g><g transform="translate(650 60)"><circle r="44"/><text y="15" text-anchor="middle">${cur}</text></g></g>${holes}</svg></div>`;
  }
  if (x.kind === "faster") { // before vs after time bars with stopwatches
    const watch = (cx, cy) => `<g transform="translate(${cx} ${cy})"><circle r="56" class="sw"/><rect x="-14" y="-82" width="28" height="18" rx="5" class="swk"/><path d="M0 0 V-34 M0 0 L24 14" class="swh"/></g>`;
    const k = Math.max(0.1, Math.min(0.9, Number(x.ratio) || 0.5));
    return `<div class="v scene"><svg viewBox="0 0 1200 520">${watch(80, 130)}<rect class="slow" x="170" y="96" width="980" height="68" rx="34"/><text class="xm" x="1110" y="146" text-anchor="end">✕</text>${watch(80, 380)}<rect class="fast" x="170" y="346" width="${980 * k}" height="68" rx="34"/><text class="ck" x="${170 + 980 * k + 30}" y="398">✓</text></svg></div>`;
  }
  if (x.kind === "transform") { // one short input becomes a full output
    return `<div class="v scene"><svg viewBox="0 0 1200 640"><rect class="box" x="20" y="230" width="380" height="160" rx="30"/><rect class="ln" x="60" y="290" width="230" height="22" rx="11"/><rect class="curs" x="305" y="278" width="14" height="46" rx="4"/><path class="arr" d="M450 310 H690 M640 260 L700 310 L640 360"/><g transform="translate(790 70)"><rect class="pg p3" x="60" y="0" width="330" height="430" rx="28"/><rect class="pg p2" x="30" y="40" width="330" height="430" rx="28"/><rect class="pg" x="0" y="80" width="330" height="430" rx="28"/><rect class="ln" x="40" y="130" width="200" height="20" rx="10"/><rect class="bar1" x="40" y="330" width="50" height="130" rx="10"/><rect class="bar1" x="110" y="280" width="50" height="180" rx="10"/><rect class="bar1" x="180" y="220" width="50" height="240" rx="10"/><circle class="okc" cx="270" cy="170" r="36"/><path class="okm" d="M252 170 l12 12 l24 -26"/></g></svg></div>`;
  }
  if (x.kind === "spot") { // a chart with a magnifier on the drop nobody noticed
    return `<div class="v scene"><svg viewBox="0 0 1200 640"><line class="axis" x1="60" y1="580" x2="1140" y2="580"/>${[120, 150, 140, 175, 165, 300, 330].map((y, i) => `<rect class="bar1" x="${90 + i * 150}" y="${y}" width="96" height="${580 - y}" rx="14" opacity="${i >= 5 ? 1 : 0.45}"/>`).join("")}<g transform="translate(900 300)"><circle class="lens" r="150"/><line class="handle" x1="106" y1="106" x2="200" y2="200"/><circle class="dot" cx="-10" cy="10" r="18"/></g></svg></div>`;
  }
  if (x.kind === "funnel") { // many people in, few out; the leaking stage is marked
    const st = Math.max(0, Math.min(2, Number(x.stage ?? 1)));
    const lv = [[160, 1040, 150], [260, 940, 300], [370, 830, 450]];
    const bands = lv.map(([l, r, y], i) => `<path class="fb${i === st ? " leakb" : ""}" d="M${l} ${y - 120} H${r} L${r - 50} ${y} H${l + 50} Z"/>`).join("");
    const dots = [180, 300, 420, 540, 660, 780, 900, 1020].map((dx, i) => `<circle class="pd" cx="${dx}" cy="-40" r="22" opacity="${1 - i * 0.04}"/>`).join("");
    const y = lv[st][2] - 60;
    return `<div class="v scene" style="margin-top:40px"><svg viewBox="0 0 1200 640">${dots}${bands}<rect class="fspout" x="540" y="450" width="120" height="70" rx="10"/><circle class="pd" cx="600" cy="580" r="22"/><g transform="translate(${lv[st][1] + 40} ${y})"><path class="leakarr" d="M0 0 C 60 0, 90 40, 100 100"/><circle class="pd lost" cx="110" cy="140" r="20"/><circle class="pd lost" cx="60" cy="170" r="20"/></g></svg></div>`;
  }
  if (x.kind === "checklist") { // a clipboard: steps done, one missing
    const n = Math.max(2, Math.min(5, Number(x.count) || 4)), miss = Math.max(0, Math.min(n - 1, Number(x.miss ?? n - 1)));
    const rows = Array.from({ length: n }, (_, i) => `<g transform="translate(320 ${230 + i * 100})"><rect class="cb${i === miss ? " cbx" : ""}" width="62" height="62" rx="14"/>${i === miss ? '<path class="cbxm" d="M16 16 L46 46 M46 16 L16 46"/>' : '<path class="cbm" d="M14 32 l12 12 l24 -26"/>'}<rect class="ln" x="100" y="20" width="${[400, 330, 380, 300, 350][i]}" height="22" rx="11"/></g>`).join("");
    return `<div class="v scene"><svg viewBox="0 0 1200 ${280 + n * 100}"><rect class="clip" x="250" y="120" width="700" height="${160 + n * 100}" rx="40"/><rect class="clipk" x="480" y="90" width="240" height="70" rx="20"/>${rows}</svg></div>`;
  }
  if (x.kind === "phone") { // a reel on a phone: the thumb swipes away before the hook lands
    const s = Number(x.sec) || 3;
    return `<div class="v scene"><svg viewBox="0 0 1200 720"><rect class="ph" x="380" y="20" width="400" height="690" rx="60"/><rect class="phs" x="404" y="60" width="352" height="610" rx="40"/><path class="play" d="M545 300 L635 365 L545 430 Z"/><rect class="pbar" x="430" y="620" width="300" height="12" rx="6"/><rect class="pfill" x="430" y="620" width="${300 * Math.min(1, s / 15)}" height="12" rx="6"/><text class="sec" x="580" y="600" text-anchor="middle">${bn(page, s)}${esc(x.unit || "s")}</text><path class="swipe" d="M880 560 C 900 420, 900 300, 880 160 M840 210 L880 150 L920 210"/><g class="thumb" transform="translate(880 600)"><rect x="-38" y="-20" width="76" height="130" rx="38"/></g></svg></div>`;
  }
  if (x.kind === "chat") { // an AI chat: the user's questions numbered 1..N, the ad card appears right after question N
    const n = Math.max(2, Math.min(5, Number(x.at) || 4)), gap = n > 4 ? 92 : 108;
    const rows = Array.from({ length: n }, (_, i) => `<g transform="translate(${i % 2 ? 300 : 180} ${20 + i * gap})"><text class="qn" x="-60" y="52" text-anchor="middle">${bn(page, i + 1)}</text><rect class="${i === n - 1 ? "qb" : "ab"}" width="${[620, 540, 660, 580, 600][i]}" height="74" rx="37"/><rect class="ln" x="40" y="27" width="${[380, 300, 420, 340, 360][i]}" height="20" rx="10"/></g>`).join("");
    const y = 20 + n * gap + 20;
    return `<div class="v scene"><svg viewBox="0 0 1200 ${y + 180}">${rows}<g transform="translate(300 ${y})"><rect class="adc" width="720" height="150" rx="28"/><rect class="adt" x="30" y="30" width="90" height="40" rx="10"/><text class="adl" x="75" y="60" text-anchor="middle">Ad</text><rect class="ln" x="150" y="40" width="400" height="22" rx="11"/><rect class="ln" x="150" y="88" width="280" height="22" rx="11"/></g></svg></div>`;
  }
  if (x.kind === "learn") { // a path of steps up to a cap: training, course, new skill
    const n = Math.max(3, Math.min(5, Number(x.steps) || 4));
    const steps = Array.from({ length: n }, (_, i) => { const sx = 60 + i * (900 / n), sy = 520 - i * (360 / n); return `<rect class="stp" x="${sx}" y="${sy}" width="${900 / n + 2}" height="${600 - sy}" rx="10" opacity="${0.45 + i * 0.12}"/><text class="stn" x="${sx + 450 / n}" y="${sy + 70}" text-anchor="middle">${bn(page, i + 1)}</text>`; }).join("");
    return `<div class="v scene"><svg viewBox="0 0 1200 640">${steps}<g transform="translate(1060 120)"><path class="cap" d="M-120 0 L0 -60 L120 0 L0 60 Z"/><path class="cap2" d="M-70 30 V95 Q0 135 70 95 V30"/><path class="tassel" d="M110 5 V90"/><circle class="tassel2" cx="110" cy="98" r="12"/></g></svg></div>`;
  }
  if (x.kind === "launch") { // something new just shipped: a rocket with a burst
    return `<div class="v scene"><svg viewBox="0 0 1200 660"><g class="burst">${Array.from({ length: 12 }, (_, i) => `<line x1="600" y1="300" x2="${600 + Math.cos(i * Math.PI / 6) * 300}" y2="${300 + Math.sin(i * Math.PI / 6) * 300}"/>`).join("")}</g><circle class="halo" cx="600" cy="300" r="190"/><g transform="translate(600 300) rotate(35)"><path class="rk" d="M0 -170 C 60 -110, 70 -20, 50 80 H-50 C -70 -20, -60 -110, 0 -170 Z"/><circle class="rkw" cy="-50" r="34"/><path class="fin" d="M-50 30 L-105 105 L-50 80 Z M50 30 L105 105 L50 80 Z"/><path class="flame" d="M-30 85 Q0 200 30 85 Z"/></g></svg></div>`;
  }
  if (x.kind === "toggle") { // a setting to switch: off (red) -> on (accent)
    const sw = (y, on) => `<g transform="translate(0 ${y})"><rect class="ln" x="60" y="44" width="${on ? 420 : 360}" height="30" rx="15"/><rect class="${on ? "ton" : "toff"}" x="760" y="0" width="300" height="120" rx="60"/><circle class="knob" cx="${on ? 1000 : 820}" cy="60" r="46"/></g>`;
    return `<div class="v scene"><svg viewBox="0 0 1200 520">${sw(30, false)}${sw(200, false)}${sw(370, true)}<path class="arr2" d="M680 250 C 640 330, 650 380, 720 420" /><path class="arr2" d="M688 395 L724 424 L740 380"/></svg></div>`;
  }
  if (x.kind === "chart") {
    const up = x.trend !== "down", h = up ? [28, 38, 34, 52, 64, 90] : [90, 72, 76, 54, 40, 26];
    return `<div class="v chart">${h.map((y, i) => `<i style="height:${y}%;--i:${i}"></i>`).join("")}<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${up ? "M2 80 L30 62 L52 66 L98 8" : "M2 10 L40 30 L58 26 L98 86"}" vector-effect="non-scaling-stroke"/></svg></div>`;
  }
  return "";
}

const ARROW = '<svg class="arrow" viewBox="0 0 200 160"><path d="M14 22 C 70 10, 150 30, 170 118" /><path d="M140 104 L172 126 L184 88"/></svg>';

function html(v, opts = {}) {
  const page = v.page === "BN" ? "BN" : "EN";
  const st = pickStyle(opts.seed, opts.avoid || []);
  const F = FONTSETS[page][st.font], P = PALETTES[st.pal], bg = BGS[st.bg];
  // side-by-side only suits compact graphics; wide ones (timer, list, window, vs) need the full width
  const kind0 = (v.visual || {}).kind;
  const want = LAYOUTS[st.layout];
  const layout = want === "split" && !["number", "chart"].includes(kind0) ? "stack" : want === "center" && !["number", "vs", "timer", undefined].includes(kind0) ? "stack" : want;
  const light = P.ink === "#fff";
  const vis = visual(v, page);
  const kind = (v.visual || {}).kind;
  const showArrow = ["number", "timer", "chart"].includes(kind) && layout !== "center" && (Number(opts.seed) || 0) % 2 === 0;
  const badge = v.badge ? `<div class="badge b-${BADGES[st.badge]}">${esc(bn(page, v.badge))}</div>` : "";
  const faces = F.faces.concat(F.accentFace ? [f("Instrument Serif", "instrument-serif/files/instrument-serif-latin-400-italic.woff2", 400, "italic")] : [])
    .map(([fam, file, w, sty]) => `@font-face{font-family:'${fam}';src:url('data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, file)).toString("base64")}') format('woff2');font-weight:${w};font-style:${sty}}`).join("\n");
  const bgLayer = { mesh: '<div class="blob b1"></div><div class="blob b2"></div>', grid: '<div class="pat grid"></div><div class="blob b1"></div>', dots: '<div class="pat dots"></div>', beam: '<div class="beam"></div><div class="blob b2"></div>' }[bg];
  return `<!doctype html><html lang="${page === "BN" ? "bn" : "en"}"><head><meta charset="utf-8"><style>
${faces}
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:${P.bg};--bg2:${P.bg2};--fg:${P.fg};--ink:${P.ink};--a:${P.a};--b:${P.b};--mark:${P.mark};--line:color-mix(in srgb,var(--fg) 13%,transparent)}
body{width:${W}px;height:${H}px;overflow:hidden;background:radial-gradient(1600px 1300px at 20% 10%,var(--bg2),var(--bg) 72%);color:var(--fg);font-family:${F.big},sans-serif;-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision;font-feature-settings:'kern','liga','ss01'}
.blob{position:absolute;width:1500px;height:1500px;border-radius:50%;background:radial-gradient(closest-side,${P.glow},transparent);opacity:${light ? 0.55 : 0.42}}
.b1{left:-650px;top:-520px}.b2{right:-760px;bottom:-640px;background:radial-gradient(closest-side,var(--b),transparent);opacity:.22}
.pat{position:absolute;inset:0;-webkit-mask-image:radial-gradient(ellipse at 60% 45%,#000 20%,transparent 72%)}
.grid{background-image:linear-gradient(var(--line) 2px,transparent 2px),linear-gradient(90deg,var(--line) 2px,transparent 2px);background-size:120px 120px}
.dots{background-image:radial-gradient(color-mix(in srgb,var(--fg) 22%,transparent) 3.5px,transparent 4px);background-size:60px 60px}
.beam{position:absolute;left:-200px;top:-300px;width:900px;height:2600px;transform:rotate(-28deg);background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--a) 22%,transparent),transparent);filter:blur(40px)}
.grain{position:absolute;inset:0;opacity:${light ? 0.05 : 0.08};pointer-events:none;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence baseFrequency='.85' numOctaves='2' seed='4'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 42%,transparent 55%,rgba(0,0,0,${light ? 0.07 : 0.45}))}
#page{position:absolute;inset:${M}px ${M}px ${M + 70}px;grid-auto-rows:auto;display:grid;column-gap:64px;${{
    stack: "grid-template-rows:auto auto;row-gap:72px;align-content:center;padding:${v.title ? '0 0 40px' : '230px 0 40px'};",
    split: "grid-template-columns:1fr 1fr;grid-template-rows:auto;align-items:center;align-content:center;padding:${v.title ? '0 0 40px' : '230px 0 40px'};",
    center: "grid-template-rows:auto auto;row-gap:72px;align-content:center;padding:${v.title ? '0 0 40px' : '230px 0 40px'};justify-items:center;text-align:center;",
  }[layout]}}
.topic{position:absolute;top:0;left:0;right:${v.badge && BADGES[st.badge] !== 'ribbon' ? 330 : 0}px;${layout === 'center' ? 'text-align:center;' : ''}font:${F.wk} ${F.topicSmall ? 96 : 112}px/1 ${F.big},sans-serif;letter-spacing:${F.ls};text-transform:uppercase;color:var(--a);white-space:nowrap}
.topic::after{content:"";display:block;width:140px;height:12px;border-radius:6px;margin-top:30px;background:linear-gradient(90deg,var(--a),var(--b));${layout === "center" ? "margin-inline:auto;" : ""}}
h1{font:${F.wk} 150px/${F.lh} ${F.big},sans-serif;letter-spacing:${F.ls};text-wrap:balance;max-width:100%}
h1 .k{font-style:normal;color:var(--a)${F.accentFace ? `;font-family:${F.accentFace};font-style:italic;font-weight:400;letter-spacing:0` : ""}}
${layout === "split" ? "h1{grid-column:1;grid-row:1}.v{grid-column:2;grid-row:1}" : ""}
.v{position:relative;width:100%;align-self:center}
.v::before{content:"";position:absolute;inset:-12%;z-index:-1;background:radial-gradient(closest-side,color-mix(in srgb,var(--a) 16%,transparent),transparent);pointer-events:none}
.num{display:flex;flex-direction:column;align-items:${layout === "center" ? "center" : "flex-start"};gap:20px}
.num b{font:${F.wk} 360px/.86 ${F.big},sans-serif;letter-spacing:-.05em;background:linear-gradient(120deg,var(--a),var(--b));-webkit-background-clip:text;background-clip:text;color:transparent}
.num b small{font-size:.45em}
.num i{font:${F.ws} 54px/1.2 ${F.small},sans-serif;font-style:normal;opacity:.85}
.num.hasring{width:620px;height:620px;justify-content:center;align-items:center;justify-self:center}
.num.hasring b{font-size:200px}.ring{position:absolute;inset:0;width:100%;height:100%}
.timer{padding:40px 0 20px}
.track{position:relative;height:120px;border-radius:60px;background:color-mix(in srgb,var(--fg) 8%,transparent);border:3px solid var(--line);overflow:hidden}
.hot{height:100%;background:linear-gradient(90deg,var(--a),var(--b))}
.cut{position:absolute;top:-10px;bottom:-10px;width:10px;margin-left:-5px;background:#FF4D5E;box-shadow:0 0 40px #FF4D5E}
.ticks{position:relative;height:90px;margin-top:22px}
.ticks span{position:absolute;transform:translateX(-50%);font:${F.ws} 52px/1 ${F.small},sans-serif;opacity:.85;display:flex;flex-direction:column;align-items:center;gap:12px}
.ticks span:first-child{transform:none}.ticks span:last-child{transform:translateX(-100%)}
.ticks u{width:4px;height:22px;background:var(--line)}
.teaser{display:flex;flex-direction:column;gap:26px}
.card{display:flex;align-items:center;gap:36px;padding:34px 40px;border-radius:34px;background:color-mix(in srgb,var(--fg) 6%,transparent);border:2px solid var(--line);transform:translateX(calc(var(--i) * ${layout === "split" ? 0 : 26}px))}
.card b{flex:0 0 100px;height:100px;border-radius:28px;display:grid;place-items:center;font:${F.wk} 58px ${F.big},sans-serif;background:linear-gradient(135deg,var(--a),var(--b));color:var(--ink)}
.card span{flex:1;display:flex;flex-direction:column;gap:18px}
.card s,.lines s{display:block;height:26px;border-radius:13px;background:color-mix(in srgb,var(--fg) 30%,transparent);filter:blur(5px)}
.vs{display:grid;grid-template-columns:1fr 1fr;gap:30px}
.vs>div{aspect-ratio:1;border-radius:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px}
.vs b{font:900 220px/1 system-ui,sans-serif}.vs i{font:${F.ws} 58px/1.1 ${F.small},sans-serif;font-style:normal;text-align:center;padding:0 20px}
.bad{background:color-mix(in srgb,#FF4D5E 14%,transparent);border:3px solid color-mix(in srgb,#FF4D5E 55%,transparent);color:#FF6B78}
.good{background:color-mix(in srgb,var(--a) 16%,transparent);border:3px solid color-mix(in srgb,var(--a) 60%,transparent);color:var(--a)}
.win{border-radius:36px;overflow:hidden;background:#0B1020;border:2px solid color-mix(in srgb,var(--a) 45%,transparent);box-shadow:0 50px 120px -30px rgba(0,0,0,.65)}
.win .bar{display:flex;align-items:center;gap:14px;padding:28px 36px;border-bottom:2px solid rgba(255,255,255,.08)}
.win .bar i{width:24px;height:24px;border-radius:50%;background:#FF5F57}.win .bar i+i{background:#FEBC2E}.win .bar i+i+i{background:#28C840}
.win .bar em{margin-left:auto;font:700 40px ${F.small},sans-serif;font-style:normal;color:#E6EDF7;opacity:.85}
.lines{padding:46px 44px;display:flex;flex-direction:column;gap:30px}.lines s{background:rgba(230,237,247,.35)}
.cur{width:22px;height:54px;background:var(--a);border-radius:4px}
.scene svg{display:block;width:100%;height:auto;overflow:visible}
.scene text{font-family:${F.small},sans-serif;font-weight:800;fill:var(--fg)}
.ppl g{fill:var(--a)}
.curve{fill:none;stroke:url(#none);stroke:var(--a);stroke-width:16;stroke-linecap:round}
.cutl{stroke:#FF4D5E;stroke-width:8;stroke-dasharray:4 18;stroke-linecap:round}
.axis{stroke:var(--line);stroke-width:5}
.tk text{font-size:44px;opacity:.8}
.bucket{fill:color-mix(in srgb,var(--fg) 10%,transparent);stroke:var(--fg);stroke-width:10;stroke-linejoin:round}
.rim{fill:color-mix(in srgb,var(--fg) 6%,transparent);stroke:var(--fg);stroke-width:10}
.coins circle,.drop circle{fill:#F5B83D;stroke:#B9851F;stroke-width:5}
.coins text,.drop text{font-size:46px;fill:#111}
.hole{fill:#FF4D5E}
.sw{fill:none;stroke:var(--fg);stroke-width:10}.swk{fill:var(--fg)}.swh{fill:none;stroke:var(--a);stroke-width:10;stroke-linecap:round}
.slow{fill:color-mix(in srgb,#FF4D5E 70%,transparent)}.fast{fill:var(--a)}
.xm,.ck{font:900 64px system-ui,sans-serif!important}.xm{fill:#fff!important}.ck{fill:var(--a)!important}
.box{fill:color-mix(in srgb,var(--fg) 8%,transparent);stroke:var(--fg);stroke-width:6}
.ln{fill:color-mix(in srgb,var(--fg) 45%,transparent)}.curs{fill:var(--a)}
.arr{fill:none;stroke:var(--a);stroke-width:16;stroke-linecap:round;stroke-linejoin:round}
.pg{fill:var(--bg2);stroke:var(--fg);stroke-width:6}.p2{opacity:.7}.p3{opacity:.4}
.bar1{fill:var(--a)}
.okc{fill:var(--a)}.okm{fill:none;stroke:var(--ink);stroke-width:9;stroke-linecap:round;stroke-linejoin:round}
.lens{fill:color-mix(in srgb,var(--bg) 35%,transparent);stroke:var(--fg);stroke-width:14}
.handle{stroke:var(--fg);stroke-width:30;stroke-linecap:round}
.dot{fill:#FF4D5E}
.fb{fill:color-mix(in srgb,var(--a) 22%,transparent);stroke:var(--a);stroke-width:6;stroke-linejoin:round}
.leakb{fill:color-mix(in srgb,#FF4D5E 22%,transparent);stroke:#FF4D5E}
.fspout{fill:color-mix(in srgb,var(--a) 22%,transparent);stroke:var(--a);stroke-width:6}
.pd{fill:var(--fg)}.lost{fill:#FF4D5E;opacity:.75}
.leakarr{fill:none;stroke:#FF4D5E;stroke-width:10;stroke-linecap:round;stroke-dasharray:2 22}
.clip{fill:color-mix(in srgb,var(--fg) 7%,transparent);stroke:var(--fg);stroke-width:8}.clipk{fill:var(--a)}
.cb{fill:var(--a)}.cbm{fill:none;stroke:var(--ink);stroke-width:9;stroke-linecap:round;stroke-linejoin:round}
.cbx{fill:none;stroke:#FF4D5E;stroke-width:8;stroke-dasharray:14 10}.cbxm{stroke:#FF4D5E;stroke-width:9;stroke-linecap:round}
.ph{fill:#0B1020;stroke:var(--fg);stroke-width:8}.phs{fill:color-mix(in srgb,var(--a) 30%,#0B1020)}
.play{fill:#fff;opacity:.9}.pbar{fill:rgba(255,255,255,.3)}.pfill{fill:#FF4D5E}
.sec{font-size:56px;fill:#fff!important}
.swipe{fill:none;stroke:var(--mark);stroke-width:14;stroke-linecap:round;stroke-linejoin:round}
.thumb rect{fill:color-mix(in srgb,var(--fg) 25%,transparent);stroke:var(--fg);stroke-width:6}
.qb{fill:color-mix(in srgb,var(--a) 28%,transparent)}.ab{fill:color-mix(in srgb,var(--fg) 10%,transparent)}
.qn{font-size:40px;fill:var(--a)!important}
.adc{fill:var(--mark);filter:drop-shadow(0 20px 40px rgba(0,0,0,.35))}.adc~.ln,.adc+rect+text+.ln{fill:rgba(0,0,0,.35)}
.adt{fill:#111}.adl{font-size:30px;fill:var(--mark)!important}
.arr2{fill:none;stroke:var(--fg);stroke-width:10;stroke-linecap:round;stroke-linejoin:round}
.stp{fill:var(--a)}.stn{font-size:56px;fill:var(--ink)!important}
.cap{fill:var(--fg)}.cap2{fill:var(--fg);opacity:.85}.tassel{stroke:var(--mark);stroke-width:8}.tassel2{fill:var(--mark)}
.burst line{stroke:color-mix(in srgb,var(--a) 45%,transparent);stroke-width:8;stroke-linecap:round;stroke-dasharray:6 30}
.halo{fill:color-mix(in srgb,var(--a) 18%,transparent)}
.rk{fill:var(--fg)}.rkw{fill:var(--a)}.fin{fill:var(--a)}.flame{fill:var(--mark)}
.toff{fill:color-mix(in srgb,#FF4D5E 55%,transparent)}.ton{fill:var(--a)}.knob{fill:#fff;filter:drop-shadow(0 6px 12px rgba(0,0,0,.3))}
.chart{height:620px;display:flex;align-items:flex-end;gap:28px;padding:20px 10px 0;border-bottom:4px solid var(--line)}
.chart i{flex:1;border-radius:22px 22px 0 0;background:linear-gradient(180deg,var(--a),color-mix(in srgb,var(--b) 50%,transparent));opacity:calc(.45 + var(--i) * .11)}
.chart svg{position:absolute;inset:0;width:100%;height:100%}.chart path{fill:none;stroke:var(--fg);stroke-width:9;stroke-linecap:round;stroke-linejoin:round}
.arrow{position:absolute;width:240px;height:190px;right:${M + 20}px;top:760px;fill:none;stroke:var(--mark);stroke-width:9;stroke-linecap:round;stroke-linejoin:round;transform:rotate(${layout === "split" ? -60 : 12}deg);opacity:.95;z-index:2}
.badge{position:absolute;z-index:3;font:${F.wk} 46px/1.02 ${F.big},sans-serif;text-transform:uppercase;letter-spacing:.01em;text-align:center}
.b-sticker{right:${M - 30}px;top:${M - 40}px;width:240px;height:240px;border-radius:50%;display:grid;place-items:center;padding:30px;background:var(--mark);color:#111;transform:rotate(-12deg);box-shadow:0 24px 60px -18px rgba(0,0,0,.55)}
.b-tape{right:${M - 10}px;top:${M - 30}px;padding:22px 42px;background:var(--mark);color:#111;transform:rotate(4deg);clip-path:polygon(2% 0,100% 6%,98% 100%,0 94%)}
.b-stamp{right:${M}px;top:${M - 30}px;padding:20px 34px;border:6px solid var(--mark);color:var(--mark);border-radius:18px;transform:rotate(-8deg)}
.b-ribbon{right:-120px;top:120px;width:560px;padding:20px 0;background:var(--mark);color:#111;transform:rotate(45deg)}
#brand{position:absolute;left:0;bottom:40px;width:${W}px;text-align:center;font:600 28px ${F.small},sans-serif;letter-spacing:.08em;opacity:.5}
</style></head><body>
${bgLayer}
<div id="page">
${v.title ? "" : `<div class="topic fit" data-max="${F.topicSmall ? 96 : 112}" data-min="60">${esc(v.topic)}</div>`}
<h1 class="fit" data-max="${vis ? 150 : 210}" data-min="72">${marks(v.title || v.hook)}</h1>
${vis}
</div>
${showArrow ? ARROW : ""}${badge}
<div class="grain"></div><div class="vig"></div>
<div id="brand">${esc(opts.brand || "AdCode Lab")}</div>
<script>
// Each .fit gets the largest size that keeps it inside its box and the whole page inside #page.
document.fonts.ready.then(() => {
  const pg = document.getElementById('page');
  const ok = (el) => el.scrollWidth <= el.clientWidth + 1 && pg.scrollHeight <= pg.clientHeight + 1;
  const fits = [...document.querySelectorAll('.fit')];
  for (const el of fits) el.style.fontSize = el.dataset.min + 'px';
  for (const el of fits) {
    let lo = +el.dataset.min, hi = +el.dataset.max;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; el.style.fontSize = m + 'px'; ok(el) ? lo = m : hi = m; }
    el.style.fontSize = lo + 'px';
  }
  const r = (q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; };
  const h = r('h1'), t = r('.topic') || h, v = r('.v');
  // left and right edges of everything that carries meaning: each title line, the topic, the picture and its parts
  const xs = [];
  for (const e of document.querySelectorAll('h1,.topic')) { const rg = document.createRange(); rg.selectNodeContents(e); for (const b of rg.getClientRects()) if (b.width) xs.push(b.left, b.right); }
  for (const e of document.querySelectorAll('.v,.v > *,.ring')) { const b = e.getBoundingClientRect(); if (b.width) xs.push(b.left, b.right); }
  document.body.dataset.geo = JSON.stringify({ topicTop: Math.round(t.top), hookTop: Math.round(h.top), hookBottom: Math.round(h.bottom), visTop: v && Math.round(v.top), visBottom: v && Math.round(v.bottom), xMin: Math.round(Math.min(...xs)), xMax: Math.round(Math.max(...xs)) });
  document.body.dataset.ready = pg.scrollHeight <= pg.clientHeight + 1 ? 'ok' : 'overflow';
});
</script></body></html>`;
}

async function render(v, out, opts = {}) {
  const n = countWords(v);
  if (n > 10) throw new Error(`image has ${n} words; the owner's cap is 10`);
  const puppeteer = require("puppeteer-core");
  const b = await puppeteer.launch({ executablePath: opts.browser || process.env.BROWSER || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  try {
    const pg = await b.newPage();
    await pg.setViewport({ width: W, height: H });
    await pg.setContent(html(v, opts), { waitUntil: "load" });
    await pg.waitForSelector("body[data-ready]", { timeout: 20000 });
    const fit = await pg.$eval("body", (e) => e.dataset.ready);
    const geo = JSON.parse(await pg.$eval("body", (e) => e.dataset.geo));
    // position rules: inside the margins, nothing in the bottom 8% (brand line), more room below than above, hook in the top half
    const top = geo.topicTop, bot = Math.max(geo.hookBottom, geo.visBottom || 0);
    const above = geo.hookTop - M, below = H - M - bot; // title mode: one block, a little above the optical centre
    const sides = geo.xMin >= M - 1 && geo.xMax <= W - M + 1; // nothing may run off the left or right (EN-1714 Dec 16: ring cut)
    const pos = sides && top >= M - 1 && bot <= H * 0.92 && geo.hookTop <= H * 0.5 && (!v.title || (below >= above && below - above <= 180)) ? "ok" : "bad";
    await pg.screenshot({ path: out, type: "png" });
    return { fit, pos, geo, words: n, style: pickStyle(opts.seed, opts.avoid || []).fp };
  } finally { await b.close(); }
}

module.exports = { html, render, countWords, pickStyle, W, H };
