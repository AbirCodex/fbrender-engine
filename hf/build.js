// HyperFrames reel builder: the same scene JSON the Remotion reel uses -> a HyperFrames project folder.
// Motion rules follow HyperFrames' own motion reference (Apache-2.0): long-tail arrivals, shorter exits,
// varied entrances, 3-5 transition kinds per film, titles dead still once landed.
const fs = require("fs");
const path = require("path");

const W = 1080, H = 1920;
const FONTS = path.join(__dirname, "..", "node_modules", "@fontsource");
const GSAP = path.join(__dirname, "..", "node_modules", "gsap", "dist", "gsap.min.js");

const LOOKS = {
  EN: {
    clean: { bg: "#071631", bg2: "#0E2A52", glow: "#3B82F6", hero: "#C6F432", onHero: "#0B1F3A", alert: "#FF5A4E", good: "#C6F432", text: "#F5F7FA", dim: "#9FB0C8", line: "rgba(245,247,250,0.12)" },
    cinema: { bg: "#04060C", bg2: "#0A1226", glow: "#1E6BFF", hero: "#FFB000", onHero: "#1A0E00", alert: "#FF5A4E", good: "#3BE38B", text: "#F5F7FB", dim: "#AAB6CC", line: "rgba(255,255,255,0.10)" },
    paper: { bg: "#F3EFE6", bg2: "#E9E2D3", glow: "#FFE14D", hero: "#FFE14D", onHero: "#141414", alert: "#E3262E", good: "#0E9F6E", text: "#141414", dim: "#4A4A4A", line: "rgba(20,20,20,0.16)" },
  },
  BN: {
    clean: { bg: "#052B2A", bg2: "#0B4744", glow: "#14C9A0", hero: "#FFB020", onHero: "#0A3533", alert: "#FF6B5B", good: "#4BE3A6", text: "#F7F3EA", dim: "#A9C7C2", line: "rgba(247,243,234,0.12)" },
  },
};
LOOKS.BN.cinema = LOOKS.EN.cinema;
LOOKS.BN.paper = LOOKS.EN.paper;
// Style families from the owner's reference reels (Dec 2026): ranking countdown, kinetic word + UI mockup,
// paper browser card, dark app window. Same palette on both Pages; only type differs.
const FAMILY = {
  rank: { bg: "#0A0A0C", bg2: "#1C0D14", glow: "#7A1230", hero: "#E8254A", onHero: "#FFFFFF", alert: "#E8254A", good: "#3BE38B", text: "#FFFFFF", dim: "#8A8F98", line: "rgba(255,255,255,0.10)" },
  kinetic: { bg: "#000000", bg2: "#101010", glow: "#3A1A08", hero: "#FF6A1A", onHero: "#000000", alert: "#FF4D4D", good: "#FF6A1A", text: "#FFFFFF", dim: "#9A9A9A", line: "rgba(255,255,255,0.14)" },
  browser: { bg: "#F6F1E4", bg2: "#EFE7D2", glow: "#FFD84D", hero: "#2F6BFF", onHero: "#FFFFFF", alert: "#E3262E", good: "#1FAF6A", text: "#111111", dim: "#55524B", line: "rgba(17,17,17,0.18)" },
  // Neo-tech dark (owner's chosen main look, Dec 2026): aurora light, perspective grid, 3D glass cards, gradient accent.
  neo: { bg: "#04060C", bg2: "#0A0F22", glow: "#4C5CFF", hero: "#8FA8FF", hero2: "#C77DFF", onHero: "#04060C", alert: "#FF5A6E", good: "#3EF0C4", text: "#F4F6FB", dim: "#9AA6C2", line: "rgba(255,255,255,0.16)" },
  app: { bg: "#06080B", bg2: "#0D141B", glow: "#0F3D24", hero: "#22C55E", onHero: "#04130A", alert: "#F87171", good: "#22C55E", text: "#F3F6F9", dim: "#8B97A6", line: "rgba(255,255,255,0.09)" },
};
Object.assign(LOOKS.EN, FAMILY);
Object.assign(LOOKS.BN, FAMILY);
const WINDOWED = ["browser", "app"]; // content sits inside a window frame, so type runs smaller
const TYPE = {
  EN: { display: "'Archivo Black', 'Inter', sans-serif", body: "'Inter', sans-serif", dw: 400, track: "-0.02em", base: 132 },
  BN: { display: "'Noto Sans Bengali', 'Hind Siliguri', 'Inter', sans-serif", body: "'Hind Siliguri', 'Noto Sans Bengali', 'Inter', sans-serif", dw: 800, track: "0em", base: 112 },
};
const LATIN_FONTS = [
  ["Archivo Black", "archivo-black/files/archivo-black-latin-400-normal.woff2", 400],
  ["Anton", "anton/files/anton-latin-400-normal.woff2", 400],
  ["Inter", "inter/files/inter-latin-700-normal.woff2", 700],
  ["Inter", "inter/files/inter-latin-800-normal.woff2", 800],
  ["JetBrains Mono", "jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2", 500],
  ["Sora", "sora/files/sora-latin-800-normal.woff2", 800],
  ["Space Grotesk", "space-grotesk/files/space-grotesk-latin-500-normal.woff2", 500],
  ["Space Grotesk", "space-grotesk/files/space-grotesk-latin-700-normal.woff2", 700],
];
const BN_FONTS = [
  ["Noto Sans Bengali", "noto-sans-bengali/files/noto-sans-bengali-bengali-800-normal.woff2", 800],
  ["Hind Siliguri", "hind-siliguri/files/hind-siliguri-bengali-600-normal.woff2", 600],
  ["Hind Siliguri", "hind-siliguri/files/hind-siliguri-bengali-700-normal.woff2", 700],
  ["Anek Bangla", "anek-bangla/files/anek-bangla-bengali-700-normal.woff2", 700],
  ["Anek Bangla", "anek-bangla/files/anek-bangla-bengali-800-normal.woff2", 800],
];
const TRANSITIONS = ["zoom", "whipx", "blurswap", "whipy", "flood", "zoom", "dip"];
// v5: list items arrive in step with the voice, spread across the scene instead of all in the first second.
const gap = (sc, n) => Math.min(1.6, Math.max(0.25, ((Number(sc.sec) || 4) - 1.6) / Math.max(1, n)));
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const num = (page, s) => (page === "BN" ? String(s).replace(/[0-9]/g, (d) => BN_DIGITS[d]) : String(s));
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (s) => String(s ?? "").replace(/[\[\]]/g, "");

// "Cut [42% of spend] now" -> word spans; bracketed words get the accent marker.
function words(page, text, cls) {
  let accent = false;
  return String(text ?? "").split(/\s+/).filter(Boolean).map((w) => {
    if (w.startsWith("[")) accent = true;
    const on = accent;
    if (w.includes("]")) accent = false;
    return `<span class="${cls}${on ? " acc" : ""}">${esc(num(page, plain(w)))}</span>`;
  }).join(" ");
}
// Shrink type for long lines instead of overflowing the 760 px column (cut words in the script, never below 52 px).
const fit = (text, base, perLine = 14) => {
  const n = plain(text).length;
  return Math.max(52, Math.min(base, Math.floor(base * Math.sqrt((perLine * 2.2) / Math.max(n, perLine * 2.2)) * 1.15)));
};

// Each scene returns { html, tl } where tl is a list of timeline calls relative to the scene start.
function scene(sc, i, page, T) {
  const id = `s${i}`;
  const big = fit(sc.text || sc.title || (sc.words || []).join(" "), T.base);
  const title = (t, size = big) => `<h1 class="ttl" style="font-size:${size}px">${words(page, t, `w ${id}-w`)}</h1>`;
  const rows = (items, check) => (items || []).slice(0, 4).map((t, k) => `
      <div class="row ${id}-r">${check ? `<svg class="tick" viewBox="0 0 64 64"><path class="${id}-tk" d="M14 34 L27 46 L50 19" /></svg>` : `<span class="n">${num(page, k + 1)}</span>`}<span>${esc(num(page, plain(t)))}</span></div>`).join("");
  const tl = [];
  const wordsIn = (sel, at = 0.05, kind = i % 3) => tl.push(i === 0
    ? `tl.fromTo("${sel}", {scale:1.06}, {scale:1, duration:0.6, stagger:0.05, ease:"expo.out"}, S+0);`
    : kind === 0
    ? `tl.fromTo("${sel}", {opacity:0, filter:"blur(8px)"}, {opacity:1, filter:"blur(0px)", duration:0.16, stagger:0.07, ease:"power2.out"}, S+${at});`
    : kind === 1
      ? `tl.fromTo("${sel}", {opacity:0, y:46}, {opacity:1, y:0, duration:0.5, stagger:0.08, ease:"expo.out"}, S+${at});`
      : `tl.fromTo("${sel}", {opacity:0, scale:1.35, filter:"blur(6px)"}, {opacity:1, scale:1, filter:"blur(0px)", duration:0.35, stagger:0.09, ease:"power4.out"}, S+${at});`);
  const rowsIn = (at) => tl.push(`tl.fromTo(".${id}-r", {opacity:0, x:-70, scale:0.96${T.neo ? ", rotationY:-38, transformOrigin:'0% 50%'" : ""}}, {opacity:1, x:0, scale:1${T.neo ? ", rotationY:0" : ""}, duration:${T.neo ? 0.7 : 0.5}, stagger:${gap(sc, Math.min(4, (sc.items || []).length)).toFixed(3)}, ease:"expo.out"}, S+${at});`);
  // the accent marker sweeps in while the scene plays (frame 0 of the hook keeps it on for the thumbnail)
  if (i > 0 && !T.plainAcc) tl.push(`tl.fromTo("#${id} .acc", {backgroundSize:"0% 100%", color:"var(--text)"}, {backgroundSize:"100% 100%", color:"var(--onhero)", duration:0.45, stagger:0.12, ease:"power2.inOut"}, S+0.7);`);
  let body = "";
  switch (sc.type) {
    case "hook":
      if (sc.style === "strike" && sc.wrong) {
        body = `<div class="wrong"><span class="${id}-x">${esc(num(page, plain(sc.wrong)))}</span><i class="${id}-line"></i></div>${title(sc.text)}`;
        tl.push(`tl.fromTo(".${id}-x", {opacity:0}, {opacity:1, duration:0.12}, S+0);`, `tl.fromTo(".${id}-line", {scaleX:0}, {scaleX:1, duration:0.3, ease:"power3.inOut"}, S+0.35);`);
        wordsIn(`.${id}-w`, 0.7, 2);
      } else { body = title(sc.text, big + 10); wordsIn(`.${id}-w`, 0, sc.style === "punch" ? 2 : 0); }
      break;
    case "stat": {
      const pct = String(sc.suffix || "").trim() === "%" && Number(sc.value) > 0 && Number(sc.value) <= 100 ? Number(sc.value) : 0;
      body = `<div class="big"><span>${esc(num(page, sc.prefix || ""))}</span><span class="${id}-c" data-to="${Number(sc.value) || 0}" data-dec="${sc.decimals || 0}">0</span><span>${esc(num(page, sc.suffix || ""))}</span></div><p class="lbl ${id}-l">${esc(num(page, plain(sc.label)))}</p>${pct ? `<div class="meter"><i class="${id}-m" style="width:${pct}%"></i></div>` : ""}`;
      tl.push(`count(".${id}-c", S+0.1, 1.1, "${page}");`, `tl.fromTo(".${id}-l", {opacity:0, y:24}, {opacity:1, y:0, duration:0.5, ease:"expo.out"}, S+0.7);`);
      if (pct) tl.push(`tl.fromTo(".${id}-m", {scaleX:0}, {scaleX:1, duration:1.1, ease:"power3.out"}, S+0.1);`);
      break;
    }
    case "steps": case "checklist":
      body = `${title(sc.title, Math.min(big, T.base - 16))}<div class="rows">${rows(sc.items, sc.type === "checklist")}</div>`;
      wordsIn(`.${id}-w`, 0, 1); rowsIn(0.45);
      if (sc.type === "checklist") tl.push(`tl.fromTo(".${id}-tk", {strokeDashoffset:80}, {strokeDashoffset:0, duration:0.3, stagger:${gap(sc, Math.min(4, (sc.items || []).length)).toFixed(3)}, ease:"power2.out"}, S+0.8);`);
      break;
    case "compare":
      body = `${sc.title ? title(sc.title, Math.min(big, T.base - 20)) : ""}
      <div class="card bad ${id}-a"><b>${esc(num(page, sc.before?.label))}</b><p>${esc(num(page, plain(sc.before?.text)))}</p></div>
      <div class="card good ${id}-b"><b>${esc(num(page, sc.after?.label))}</b><p>${esc(num(page, plain(sc.after?.text)))}</p></div>`;
      wordsIn(`.${id}-w`, 0, 0);
      tl.push(`tl.fromTo(".${id}-a", {opacity:0, x:-80${T.neo ? ", rotationY:-30" : ""}}, {opacity:1, x:0${T.neo ? ", rotationY:0" : ""}, duration:0.6, ease:"expo.out"}, S+0.35);`, `tl.fromTo(".${id}-b", {opacity:0, x:80${T.neo ? ", rotationY:30" : ""}}, {opacity:1, x:0${T.neo ? ", rotationY:0" : ""}, duration:0.6, ease:"expo.out"}, S+${Math.max(1.0, (sc.sec || 4) * 0.45)});`, `tl.to(".${id}-a", {opacity:0.45, scale:0.97, duration:0.4, ease:"power2.out"}, S+${Math.max(1.0, (sc.sec || 4) * 0.45)});`);
      break;
    case "versus": {
      const col = (side, cls) => `<div class="card ${cls} ${id}-${cls}"><b>${esc(num(page, side?.label))}</b>${(side?.points || side?.items || []).slice(0, 3).map((t) => `<p>${esc(num(page, plain(t)))}</p>`).join("")}</div>`;
      body = `${title(sc.title, Math.min(big, T.base - 20))}${col(sc.them, "bad")}${col(sc.us, "good")}`;
      wordsIn(`.${id}-w`, 0, 2);
      tl.push(`tl.fromTo(".${id}-bad", {opacity:0, y:60}, {opacity:1, y:0, duration:0.5, ease:"expo.out"}, S+0.35);`, `tl.fromTo(".${id}-good", {opacity:0, y:60, scale:0.96}, {opacity:1, y:0, scale:1, duration:0.55, ease:"back.out(1.4)"}, S+${Math.max(1.0, (sc.sec || 4) * 0.45)});`, `tl.to(".${id}-bad", {opacity:0.45, scale:0.97, duration:0.4, ease:"power2.out"}, S+${Math.max(1.0, (sc.sec || 4) * 0.45)});`);
      break;
    }
    case "bars": {
      const mx = Math.max(sc.before?.value || 0, sc.after?.value || 0, 1);
      const bar = (b, cls) => `<div class="bar"><span>${esc(num(page, b?.label))}</span><div class="track"><i class="${id}-${cls} ${cls}" style="width:${Math.round(((b?.value || 0) / mx) * 100)}%"></i></div><em>${esc(num(page, (b?.value ?? "") + (sc.unit || "")))}</em></div>`;
      body = `${title(sc.title, Math.min(big, T.base - 20))}${bar(sc.before, "bb")}${bar(sc.after, "bg")}`;
      wordsIn(`.${id}-w`, 0, 1);
      tl.push(`tl.fromTo(".${id}-bb", {scaleX:0}, {scaleX:1, duration:0.8, ease:"power3.out"}, S+0.4);`, `tl.fromTo(".${id}-bg", {scaleX:0}, {scaleX:1, duration:0.8, ease:"power3.out"}, S+1.0);`);
      break;
    }
    case "type": {
      const prompt = esc(String(sc.prompt || "").slice(0, 220));
      body = `${title(sc.title, Math.min(big, T.base - 24))}<div class="chat"><div class="bar3"><i></i><i></i><i></i></div><p class="mono ${id}-p" data-full="${prompt}"></p></div>`;
      wordsIn(`.${id}-w`, 0, 0);
      tl.push(`typeOn(".${id}-p", S+0.4, ${Math.max(1.2, (sc.sec || 4) - 1.4).toFixed(2)});`);
      break;
    }
    case "chat": {
      body = `<div class="chat tall"><div class="bubble me ${id}-q">${esc(num(page, plain(sc.question)))}</div>${(sc.answer || []).slice(0, 4).map((t) => `<div class="bubble ai ${id}-a">${esc(num(page, plain(t)))}</div>`).join("")}</div>`;
      tl.push(`tl.fromTo(".${id}-q", {opacity:0, y:40, scale:0.9}, {opacity:1, y:0, scale:1, duration:0.4, ease:"back.out(1.4)"}, S+0.1);`, `tl.fromTo(".${id}-a", {opacity:0, y:30}, {opacity:1, y:0, duration:0.4, stagger:${Math.min(0.9, (sc.sec || 5) / 6)}, ease:"expo.out"}, S+0.9);`);
      break;
    }
    case "terminal": {
      body = `${sc.title ? title(sc.title, Math.min(big, T.base - 24)) : ""}<div class="chat term"><div class="bar3"><i></i><i></i><i></i></div>${(sc.lines || []).slice(0, 6).map((t, k) => `<p class="mono ${id}-t">${k === 0 ? "<em>$</em> " : ""}${esc(t)}</p>`).join("")}</div>`;
      if (sc.title) wordsIn(`.${id}-w`, 0, 0);
      tl.push(`tl.fromTo(".${id}-t", {opacity:0}, {opacity:1, duration:0.05, stagger:${Math.min(0.6, (sc.sec || 4) / 8)}}, S+0.4);`);
      break;
    }
    case "repo": {
      body = `<div class="card repo ${id}-c"><p class="mono dim">github.com/${esc(sc.name)}</p><h2>${esc(String(sc.name || "").split("/").pop())}</h2><p>${esc(num(page, plain(sc.desc)))}</p><div class="meta"><span>★ <b class="${id}-st" data-to="${Number(sc.stars) || 0}" data-dec="0">0</b></span><span>${esc(sc.license || "")}</span></div></div>`;
      tl.push(`tl.fromTo(".${id}-c", {opacity:0, y:80, rotationX:18}, {opacity:1, y:0, rotationX:0, duration:0.7, ease:"expo.out"}, S+0.05);`, `count(".${id}-st", S+0.5, 1.0, "EN");`);
      break;
    }
    case "rank": { // countdown item: "#3", a monogram tile (never a real logo), name, one stat pill, progress dots
      const name = plain(sc.name || sc.text || "");
      const mono = name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase() || "#";
      const hue = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
      const dots = Array.from({ length: Math.max(1, sc._ranks) }, (_, k) => `<i class="${k < sc._rank ? "done" : k === sc._rank ? "on" : ""}"></i>`).join("");
      body = `<div class="rk"><div class="rkn ${id}-n"><em>#</em>${esc(num(page, sc.n ?? ""))}</div>
        <div class="tile ${id}-t" style="background:hsl(${hue} 70% 46%)">${esc(mono)}</div>
        <h2 class="rkname ${id}-h">${esc(num(page, name))}</h2>${sc.sub ? `<p class="mono dim ${id}-h">${esc(sc.sub)}</p>` : ""}
        ${sc.value ? `<span class="pill ${id}-p">${esc(num(page, plain(sc.value)))}</span>` : ""}</div><div class="dots ${id}-d">${dots}</div>`;
      tl.push(`tl.fromTo(".${id}-n", {opacity:0, scale:1.5, filter:"blur(10px)"}, {opacity:1, scale:1, filter:"blur(0px)", duration:0.4, ease:"expo.out"}, S+0);`,
        `tl.fromTo(".${id}-t", {opacity:0, scale:0.6, rotation:-8}, {opacity:1, scale:1, rotation:0, duration:0.5, ease:"back.out(1.7)"}, S+0.15);`,
        `tl.fromTo(".${id}-h", {opacity:0, y:30}, {opacity:1, y:0, duration:0.4, stagger:0.08, ease:"expo.out"}, S+0.35);`,
        `tl.fromTo(".${id}-p", {opacity:0, scale:0.8}, {opacity:1, scale:1, duration:0.35, ease:"back.out(2)"}, S+0.6);`,
        `tl.fromTo(".${id}-d i", {opacity:0, y:10}, {opacity:1, y:0, duration:0.2, stagger:0.03}, S+0.2);`);
      break;
    }
    case "mock": { // a UI object the voice talks about: folder | doc | chart | code | list
      const lines = (sc.lines || []).slice(0, 5).map((t) => esc(num(page, plain(t))));
      const k = sc.kind || "doc";
      let obj;
      if (k === "folder") obj = `<div class="mk folder ${id}-o"><div class="tab"></div><div class="fbody"></div><p class="mono">${lines[0] || ""}</p></div>`;
      else if (k === "chart") {
        const vals = (sc.values || []).slice(0, 5).map(Number), mx = Math.max(1, ...vals);
        obj = `<div class="mk chart ${id}-o">${vals.map((v, j) => `<div class="col"><i class="${id}-c${j === vals.length - 1 ? " last" : ""}" style="height:${Math.round((v / mx) * 100)}%"></i><span>${lines[j] || ""}</span></div>`).join("")}</div>`;
        tl.push(`tl.fromTo(".${id}-c", {scaleY:0}, {scaleY:1, duration:0.6, stagger:0.12, ease:"power3.out"}, S+0.4);`);
      } else if (k === "code") obj = `<div class="mk code ${id}-o">${lines.map((t) => `<p class="mono ${id}-l">${t}</p>`).join("")}</div>`;
      else obj = `<div class="mk doc ${id}-o"><h3>${esc(num(page, plain(sc.title || "")))}</h3>${lines.map((t) => `<p class="${id}-l">${t}</p>`).join("")}<div class="rule"></div></div>`;
      body = `${sc.text ? title(sc.text, Math.min(big, T.base - 10)) : ""}${obj}`;
      if (sc.text) wordsIn(`.${id}-w`, 0, 1);
      tl.push(`tl.fromTo(".${id}-o", {opacity:0, y:90, rotation:${i % 2 ? 3 : -3}}, {opacity:1, y:0, rotation:0, duration:0.6, ease:"expo.out"}, S+0.15);`,
        `tl.fromTo(".${id}-l", {opacity:0, x:-24}, {opacity:1, x:0, duration:0.3, stagger:0.12, ease:"power2.out"}, S+0.5);`);
      break;
    }
    case "timeline": { // vertical stops; the active stop is the point of the scene
      const items = (sc.items || []).slice(0, 5);
      const act = Math.min(items.length - 1, Number.isInteger(sc.active) ? sc.active : items.length - 1);
      body = `${title(sc.title, Math.min(big, T.base - 16))}<div class="tline">${items.map((t, j) => `<div class="stop ${id}-s${j === act ? " on" : ""}"><b></b><span>${esc(num(page, plain(t)))}</span></div>`).join("")}</div>`;
      wordsIn(`.${id}-w`, 0, 1);
      tl.push(`tl.fromTo(".${id}-s", {opacity:0, x:-30}, {opacity:1, x:0, duration:0.35, stagger:${gap(sc, (sc.items || []).length).toFixed(3)}, ease:"expo.out"}, S+0.4);`,
        `tl.fromTo(".${id}-s.on span", {backgroundSize:"0% 100%"}, {backgroundSize:"100% 100%", duration:0.4, ease:"power2.out"}, S+${Math.max(1, (sc.sec || 4) * 0.55).toFixed(2)});`);
      break;
    }
    case "progress": { // a split bar: "you 40% · AI 60%"
      const v = Math.max(0, Math.min(100, Number(sc.value) || 50));
      body = `${sc.title ? title(sc.title, Math.min(big, T.base - 16)) : ""}<div class="split"><i class="${id}-a" style="width:${v}%"></i><i class="${id}-b" style="width:${100 - v}%"></i></div>
        <div class="splitl"><span>${esc(num(page, plain(sc.left || "")))} <b>${num(page, v)}%</b></span><span>${esc(num(page, plain(sc.right || "")))} <b>${num(page, 100 - v)}%</b></span></div>`;
      if (sc.title) wordsIn(`.${id}-w`, 0, 0);
      tl.push(`tl.fromTo(".${id}-a", {scaleX:0}, {scaleX:1, duration:0.8, ease:"power3.out"}, S+0.4);`, `tl.fromTo(".${id}-b", {scaleX:0}, {scaleX:1, duration:0.8, ease:"power3.out"}, S+0.9);`);
      break;
    }
    case "tiles": { // grid of up to 9 short labels that light up one by one
      const items = (sc.items || []).slice(0, 9);
      body = `${sc.title ? title(sc.title, Math.min(big, T.base - 20)) : ""}<div class="tiles">${items.map((t) => `<div class="tl ${id}-g"><span class="mono">${esc(num(page, plain(t)))}</span></div>`).join("")}</div>`;
      if (sc.title) wordsIn(`.${id}-w`, 0, 2);
      tl.push(`tl.fromTo(".${id}-g", {opacity:0, scale:0.85}, {opacity:1, scale:1, duration:0.3, stagger:0.06, ease:"back.out(1.6)"}, S+0.3);`,
        `tl.to(".${id}-g", {borderColor:"var(--hero)", color:"var(--hero)", duration:0.15, stagger:${gap(sc, items.length).toFixed(3)}}, S+1.0);`);
      break;
    }
    case "punch":
      body = `<h1 class="ttl punch" style="font-size:${fit((sc.words || []).join(" "), T.base + 40, 8)}px">${(sc.words || []).map((w) => `<span class="w ${id}-w">${esc(num(page, plain(w)))}</span>`).join(" ")}</h1>`;
      tl.push(`tl.fromTo(".${id}-w", {opacity:0, scale:1.8}, {opacity:1, scale:1, duration:0.22, stagger:0.27, ease:"power4.out"}, S+0);`);
      break;
    case "end":
      body = `${title(sc.cue, Math.min(big, T.base - 10))}<div class="handle ${id}-h"><i></i>${esc(sc.handle || "")}</div>`;
      wordsIn(`.${id}-w`, 0, 1);
      tl.push(`tl.fromTo(".${id}-h", {opacity:0, y:30}, {opacity:1, y:0, duration:0.5, ease:"expo.out"}, S+0.6);`);
      break;
    default: // statement
      body = title(sc.text);
      wordsIn(`.${id}-w`, 0.05, i % 3);
  }
  return { body, tl };
}

// Captions: groups of 3-4 words, one visible at a time, current word in the accent colour.
function captions(page, cap) {
  if (!cap?.length) return { html: "", tl: [] };
  const groups = [];
  let g = [];
  cap.forEach((w, k) => {
    g.push(w);
    const pause = cap[k + 1] ? cap[k + 1].start - w.end : 1;
    if (g.length >= 4 || pause >= 0.15 || /[.!?।]$/.test(w.text)) { groups.push(g); g = []; }
  });
  if (g.length) groups.push(g);
  const tl = [];
  const html = groups.map((grp, gi) => {
    const a = Math.max(0.1, grp[0].start), b = grp[grp.length - 1].end + 0.08;
    tl.push(`tl.fromTo("#cg${gi}", {opacity:0, y:14}, {opacity:1, y:0, duration:0.12, ease:"power2.out"}, ${a.toFixed(3)});`,
      `tl.to("#cg${gi}", {opacity:0, duration:0.08}, ${(b - 0.08).toFixed(3)});`, `tl.set("#cg${gi}", {visibility:"hidden"}, ${b.toFixed(3)});`);
    grp.forEach((w, wi) => tl.push(`tl.fromTo("#cg${gi}w${wi}", {scale:1.18}, {scale:1, duration:0.18, ease:"back.out(3)", immediateRender:false}, ${w.start.toFixed(3)});`, `tl.set("#cg${gi}w${wi}", {color:"var(--cap)"}, ${w.start.toFixed(3)});`, `tl.set("#cg${gi}w${wi}", {color:"var(--text)"}, ${w.end.toFixed(3)});`));
    return `<div class="cg" id="cg${gi}">${grp.map((w, wi) => `<span id="cg${gi}w${wi}">${esc(num(page, w.text))}</span>`).join(" ")}</div>`;
  }).join("");
  return { html, tl };
}

// spec: { page, look, seed, handle, scenes:[{type, sec, ...}], captions:[{text,start,end}] }
function build(spec, dir) {
  const page = spec.page === "BN" ? "BN" : "EN";
  const C = LOOKS[page][spec.look] || LOOKS[page].clean;
  // rank scenes know their place in the countdown (for the progress dots)
  const ranks = (spec.scenes || []).filter((x) => x.type === "rank").length;
  const look = LOOKS[page][spec.look] ? spec.look : "clean";
  const T = { ...TYPE[page] };
  if (look === "kinetic" && page === "EN") Object.assign(T, { display: "'Anton', 'Archivo Black', sans-serif", dw: 400, track: "0.01em", base: 128 });
  if (WINDOWED.includes(look)) T.base -= 8; // window fills the stage (below), so type only drops a little
  T.plainAcc = ["kinetic", "app", "neo"].includes(look);
  T.neo = look === "neo";
  if (look === "neo") Object.assign(T, page === "BN"
    ? { display: "'Anek Bangla', 'Noto Sans Bengali', sans-serif", body: "'Anek Bangla', 'Hind Siliguri', sans-serif", dw: 800, track: "0em", base: 124 }
    : { display: "'Sora', 'Inter', sans-serif", body: "'Space Grotesk', 'Inter', sans-serif", dw: 800, track: "-0.03em", base: 128 });
  const seed = Number(spec.seed) || 0;
  const scenes = spec.scenes || [];
  const starts = [];
  let t = 0;
  for (const sc of scenes) { starts.push(t); t += Math.max(1.2, Number(sc.sec) || 3); }
  const total = +Math.max(t, (spec.captions?.at(-1)?.end || 0) + 0.6).toFixed(2);

  fs.mkdirSync(path.join(dir, "assets", "fonts"), { recursive: true });
  fs.copyFileSync(GSAP, path.join(dir, "assets", "gsap.min.js"));
  let faces = "";
  for (const [fam, file, w] of [...LATIN_FONTS, ...(page === "BN" ? BN_FONTS : [])]) {
    const name = path.basename(file);
    fs.copyFileSync(path.join(FONTS, file), path.join(dir, "assets", "fonts", name));
    faces += `@font-face{font-family:'${fam}';src:url('assets/fonts/${name}') format('woff2');font-weight:${w};}\n`;
  }

  let rk = 0;
  const parts = scenes.map((sc, i) => scene({ ...sc, handle: spec.handle, _rank: sc.type === "rank" ? rk++ : -1, _ranks: ranks }, i, page, T));
  const frame = (body) => !WINDOWED.includes(look) ? body
    : `<div class="win"><div class="chrome"><i></i><i></i><i></i><span class="url">${esc(look === "app" ? "workflow" : (spec.url || "adcode-lab.com/playbook"))}</span></div><div class="pane">${body}</div></div>`;
  const cap = captions(page, spec.captions);
  const lines = [];
  parts.forEach((p, i) => {
    const S = starts[i], D = Math.max(1.2, Number(scenes[i].sec) || 3), kind = TRANSITIONS[(seed + i) % TRANSITIONS.length];
    lines.push(`S=${S.toFixed(3)};`, ...p.tl);
    // v5 camera: every scene keeps moving (slow push + drift, alternating direction), so nothing sits still for seconds.
    const dir = i % 2 ? -1 : 1;
    lines.push(`tl.fromTo("#s${i} .cam", {scale:1, x:0, y:0, rotation:0}, {scale:1.075, x:${dir * 14}, y:-18, rotation:${(dir * 0.6).toFixed(1)}, duration:${D.toFixed(3)}, ease:"none"}, S);`);
    if (i < parts.length - 1) {
      const o = (S + D).toFixed(3);
      if (kind === "zoom") lines.push(`tl.to("#s${i} .stage", {scale:1.3, opacity:0, filter:"blur(12px)", duration:0.24, ease:"power3.in"}, ${o}-0.24);`, `tl.fromTo("#s${i + 1} .stage", {scale:0.8, filter:"blur(12px)"}, {scale:1, filter:"blur(0px)", duration:0.36, ease:"power3.out"}, ${o});`);
      else if (kind === "whipx") lines.push(`tl.to("#s${i} .stage", {x:-260, opacity:0, filter:"blur(14px)", duration:0.22, ease:"power3.in"}, ${o}-0.22);`, `tl.fromTo("#s${i + 1} .stage", {x:260, filter:"blur(14px)"}, {x:0, filter:"blur(0px)", duration:0.3, ease:"power3.out"}, ${o});`);
      else if (kind === "whipy") lines.push(`tl.to("#s${i} .stage", {y:-220, opacity:0, filter:"blur(12px)", duration:0.22, ease:"power3.in"}, ${o}-0.22);`, `tl.fromTo("#s${i + 1} .stage", {y:220, filter:"blur(12px)"}, {y:0, filter:"blur(0px)", duration:0.3, ease:"power3.out"}, ${o});`);
      else if (kind === "flood") lines.push(`tl.to("#flood", {opacity:0.9, duration:0.2, ease:"power2.inOut"}, ${o}-0.2);`, `tl.to("#flood", {opacity:0, duration:0.25, ease:"power2.inOut"}, ${o});`);
      else if (kind === "dip") lines.push(`tl.to("#s${i} .stage", {opacity:0.55, duration:0.1}, ${o}-0.1);`);
      else lines.push(`tl.to("#s${i} .stage", {opacity:0, filter:"blur(8px)", duration:0.16, ease:"power2.in"}, ${o}-0.16);`, `tl.fromTo("#s${i + 1} .stage", {filter:"blur(8px)"}, {filter:"blur(0px)", duration:0.14}, ${o});`);
    }
  });
  lines.push(...cap.tl);

  const html = `<!doctype html>
<html lang="${page === "BN" ? "bn" : "en"}">
<head>
<meta charset="UTF-8" /><meta name="viewport" content="width=${W}, height=${H}" />
<script src="assets/gsap.min.js"></script>
<style>
${faces}
:root{--hero2:${C.hero2 || C.hero};--cap:${look === "paper" ? "#C2410C" : C.hero};--bg:${C.bg};--bg2:${C.bg2};--glow:${C.glow};--hero:${C.hero};--onhero:${C.onHero};--alert:${C.alert};--good:${C.good};--text:${C.text};--dim:${C.dim};--line:${C.line};}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:var(--bg)}
body{font-family:${T.body};color:var(--text)}
#bgfx{position:absolute;inset:0;background:radial-gradient(1200px 900px at 20% 15%,var(--bg2),var(--bg) 70%)}
.blob{position:absolute;width:1400px;height:1400px;border-radius:50%;opacity:.55;background:radial-gradient(closest-side,var(--glow),transparent)}
#b1{left:-560px;top:-100px}#b2{right:-640px;top:900px;background:radial-gradient(closest-side,var(--hero),transparent);opacity:.18}
#grain{position:absolute;inset:0;opacity:.07;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence baseFrequency='.9' numOctaves='2' seed='3'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.pt{position:absolute;border-radius:50%;background:var(--hero);opacity:.22;filter:blur(1px)}
#flood{position:absolute;inset:0;background:var(--hero);opacity:0;z-index:40}
#prog{position:absolute;left:0;top:0;height:10px;width:${W}px;background:var(--hero);transform-origin:0 50%;z-index:41}
.scene{position:absolute;inset:0;z-index:10}
.cam{position:absolute;inset:0;transform-origin:50% 38%}
.stage{position:absolute;left:96px;right:150px;top:250px;bottom:700px;display:flex;flex-direction:column;justify-content:center;gap:34px}
.ttl{font-family:${T.display};font-weight:${T.dw};letter-spacing:${T.track};line-height:1.12;text-align:left}
.ttl .w{display:inline-block}.ttl{word-spacing:.1em}
.acc{background:linear-gradient(var(--hero),var(--hero)) no-repeat 0 0/100% 100%;color:var(--onhero);padding:0 .14em;border-radius:.12em}
.punch{text-align:center;line-height:1.05}
.big{font-family:${T.display};font-weight:${T.dw};font-size:250px;line-height:1;color:var(--hero);font-variant-numeric:tabular-nums;white-space:nowrap}
.meter{height:46px;border-radius:999px;background:var(--line);overflow:hidden}.meter i{display:block;height:100%;background:var(--hero);border-radius:999px;transform-origin:0 50%}
.lbl{font-size:66px;font-weight:700;line-height:1.25}
.rows{display:flex;flex-direction:column;gap:22px}
.row{display:flex;align-items:center;gap:26px;font-size:58px;font-weight:700;line-height:1.2;padding:30px 34px;border-radius:22px;background:rgba(255,255,255,.06);border:2px solid var(--line)}
.row .n{flex:none;width:68px;height:68px;border-radius:50%;background:var(--hero);color:var(--onhero);display:grid;place-items:center;font-weight:900}
.tick{flex:none;width:64px;height:64px}.tick path{fill:none;stroke:var(--good);stroke-width:8;stroke-linecap:round;stroke-dasharray:80;stroke-dashoffset:0}
.card{border-radius:28px;padding:38px 42px;border:3px solid var(--line);background:rgba(255,255,255,.06);font-size:56px;font-weight:700;line-height:1.28}
.card b{display:block;font-size:30px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px}
.card.bad b{color:var(--alert)}.card.good{border-color:var(--good)}.card.good b{color:var(--good)}
.card.bad p{opacity:.75}
.bar{display:grid;grid-template-columns:1fr;gap:12px;font-size:46px;font-weight:700}
.track{height:64px;border-radius:16px;background:rgba(255,255,255,.08);overflow:hidden}
.track i{display:block;height:100%;transform-origin:0 50%}.bb{background:var(--alert)}.bg{background:var(--good)}
.bar em{font-style:normal;font-family:${T.display};font-size:60px;color:var(--hero)}
.chat{border-radius:28px;background:#0C0F14;border:2px solid rgba(255,255,255,.12);padding:30px;color:#E8EDF4;box-shadow:0 40px 80px rgba(0,0,0,.35)}
.chat.tall{display:flex;flex-direction:column;gap:22px;background:rgba(12,15,20,.92)}
.bar3{display:flex;gap:12px;margin-bottom:20px}.bar3 i{width:18px;height:18px;border-radius:50%;background:#3A414C}
.mono{font-family:'JetBrains Mono','IBM Plex Mono',monospace;font-size:40px;line-height:1.45;white-space:pre-wrap;word-break:break-word}
.term em{color:${C.good};font-style:normal}
.bubble{max-width:88%;padding:28px 32px;border-radius:30px;font-size:48px;line-height:1.32;font-weight:600}
.bubble.me{align-self:flex-end;background:var(--hero);color:var(--onhero);border-bottom-right-radius:8px}
.bubble.ai{align-self:flex-start;background:#1B212B;border-bottom-left-radius:8px}
.repo h2{font-family:${T.display};font-size:84px;line-height:1.05;margin:10px 0 14px}
.repo .meta{display:flex;gap:36px;margin-top:22px;font-size:40px;color:var(--hero)}
.dim{color:var(--dim)}
.wrong{position:relative;align-self:flex-start;font-size:64px;font-weight:800;color:var(--dim)}
.wrong i{position:absolute;left:-6px;right:-6px;top:52%;height:9px;background:var(--alert);transform-origin:0 50%}
.handle{display:flex;align-items:center;gap:18px;font-size:48px;font-weight:700;color:var(--dim)}
.handle i{width:22px;height:22px;border-radius:50%;background:var(--hero)}
#caps{position:absolute;left:0;right:0;top:1270px;height:200px;z-index:30}
.cg{position:absolute;left:80px;right:150px;top:0;text-align:center;font-family:${T.display};font-weight:${T.dw};font-size:${page === "BN" ? 70 : 74}px;line-height:1.12;color:var(--text);-webkit-text-stroke:9px rgba(0,0,0,.62);paint-order:stroke fill;opacity:0}
.cg{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;column-gap:.3em}.cg span{display:inline-block}
/* new scene types */
.rk{display:flex;flex-direction:column;align-items:center;gap:22px;text-align:center}
.rkn{font-family:${T.display};font-weight:${T.dw};font-size:170px;line-height:1}.rkn em{color:var(--hero);font-style:normal;font-size:.6em;vertical-align:.45em;margin-right:6px}
.tile{width:230px;height:230px;border-radius:52px;display:grid;place-items:center;font-family:${T.display};font-size:96px;color:#fff;box-shadow:0 30px 60px rgba(0,0,0,.45),inset 0 0 0 4px rgba(255,255,255,.15)}
.rkname{font-family:${T.display};font-weight:${T.dw};font-size:76px;line-height:1.1}
.pill{background:var(--hero);color:var(--onhero);font-weight:800;font-size:40px;padding:12px 30px;border-radius:999px}
.dots{display:flex;justify-content:center;gap:14px;margin-top:20px}.dots i{width:26px;height:26px;border-radius:8px;border:3px solid var(--line)}.dots i.done{background:var(--dim)}.dots i.on{border-color:var(--hero);background:var(--hero)}
.mk{align-self:center;width:100%;border-radius:26px}
.mk.doc{background:#F4EFE4;color:#151515;padding:48px 46px;box-shadow:18px 18px 0 rgba(0,0,0,.35)}.mk.doc h3{font-family:${T.display};font-size:72px;line-height:1.05;margin-bottom:24px}.mk.doc p{font-size:42px;font-weight:700;line-height:1.5;border-bottom:2px dashed rgba(0,0,0,.2)}.mk.doc .rule{height:8px;background:var(--hero);margin-top:26px;border-radius:4px}
.mk.folder{position:relative;height:430px}.mk.folder .tab{position:absolute;left:40px;top:0;width:280px;height:70px;border-radius:22px 22px 0 0;background:#1E1E1E;border:4px solid var(--hero);border-bottom:0}.mk.folder .fbody{position:absolute;left:0;right:0;top:62px;bottom:90px;border-radius:26px;background:#141414;border:4px solid var(--hero)}.mk.folder p{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:46px;color:var(--text)}
.mk.chart{display:flex;align-items:flex-end;gap:26px;height:560px;padding:0 10px}.mk.chart .col{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:12px}.mk.chart i{display:block;width:100%;border-radius:14px 14px 4px 4px;background:var(--line);transform-origin:50% 100%}.mk.chart i.last{background:var(--hero)}.mk.chart span{font-size:30px;color:var(--dim);text-align:center;font-weight:700}
.mk.code{background:#0C0F14;border:2px solid rgba(255,255,255,.12);padding:36px;color:#D7E0EA}.mk.code .mono{font-size:36px}
.tline{display:flex;flex-direction:column;gap:48px;position:relative;padding-left:14px}.tline:before{content:"";position:absolute;left:35px;top:30px;bottom:30px;width:5px;background:var(--line)}
.stop{display:flex;align-items:center;gap:30px;font-size:60px;font-weight:700;position:relative}.stop b{flex:none;width:46px;height:46px;border-radius:50%;border:6px solid var(--text);background:var(--bg)}
.stop.on b{border-color:var(--hero);background:var(--hero)}.stop.on span{background-image:linear-gradient(var(--hero),var(--hero));background-repeat:no-repeat;background-size:100% 100%;color:var(--onhero);padding:2px 14px;border-radius:8px}
.split{display:flex;height:44px;border-radius:999px;overflow:hidden;background:var(--line)}.split i{display:block;height:100%}.split i:first-child{background:#3B82F6;transform-origin:0 50%}.split i:last-child{background:var(--hero);transform-origin:100% 50%}
.splitl{display:flex;justify-content:space-between;font-size:38px;color:var(--dim);font-weight:700}.splitl b{color:var(--text)}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.tiles .tl{height:128px;border-radius:22px;border:3px solid var(--line);display:grid;place-items:center;text-align:center;padding:10px;color:var(--dim)}.tiles .mono{font-size:30px;line-height:1.2}
/* window frame (browser / app families) */
.win{flex:1;border-radius:30px;overflow:hidden;display:flex;flex-direction:column}
.chrome{display:flex;align-items:center;gap:12px;padding:20px 26px}.chrome i{width:20px;height:20px;border-radius:50%}
.url{margin-left:14px;font-family:'JetBrains Mono',monospace;font-size:26px;padding:8px 22px;border-radius:999px}
.pane{flex:1;padding:44px 40px 50px;display:flex;flex-direction:column;justify-content:center;gap:34px}
${look === "paper" ? `.cg{-webkit-text-stroke:0;color:#141414}` : ""}
${look === "browser" ? `
#bgfx{background-color:var(--bg);background-image:linear-gradient(rgba(17,17,17,.06) 2px,transparent 2px),linear-gradient(90deg,rgba(17,17,17,.06) 2px,transparent 2px);background-size:64px 64px}.blob{display:none}#grain{opacity:.04}
.win{background:#FFFFFF;border:5px solid #111;box-shadow:18px 18px 0 #111}.chrome{border-bottom:4px solid #111}.chrome i{border:3px solid #111}.chrome i:nth-child(2){background:#B9A7FF}.chrome i:nth-child(3){background:#56B8FF}
.url{border:3px solid #111;background:#F6F1E4}.cg{-webkit-text-stroke:0;color:#111}.row,.card{background:#FFF8E1;border-color:#111}.row .n{border:3px solid #111}.cg{color:#111;text-shadow:none}.ttl .acc{background:var(--hero);color:#fff}` : ""}
${look === "app" ? `
.win{background:#0D1117;border:2px solid rgba(255,255,255,.10);box-shadow:0 50px 100px rgba(0,0,0,.6)}.chrome{border-bottom:2px solid rgba(255,255,255,.07)}.chrome i{background:#30363D}.chrome i:first-child{background:#F87171}.chrome i:nth-child(2){background:#FBBF24}.chrome i:nth-child(3){background:#22C55E}
.url{color:var(--dim);background:rgba(255,255,255,.05)}.acc{background:none;color:var(--hero);padding:0}.row,.card{background:rgba(255,255,255,.035)}` : ""}
${look === "kinetic" ? `
.blob{display:none}#grain{opacity:.05}.ttl{text-transform:uppercase;text-align:center;line-height:1.02}.acc{background:none;color:var(--hero);padding:0}
.cg{font-family:${T.display};text-transform:uppercase;font-size:${page === "BN" ? 62 : 76}px;letter-spacing:.01em}` : ""}
${look === "neo" ? `
#bgfx{background:var(--bg)}.blob{opacity:.6;filter:blur(30px)}#b1{background:radial-gradient(closest-side,#4C5CFF,transparent)}#b2{background:radial-gradient(closest-side,#9B3DFF,transparent);opacity:.45}
#floor{position:absolute;left:-500px;right:-500px;top:1180px;height:1000px;background-image:linear-gradient(rgba(255,255,255,.08) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.08) 2px,transparent 2px);background-size:96px 96px;transform:perspective(700px) rotateX(64deg);transform-origin:50% 0;-webkit-mask-image:linear-gradient(#000,transparent 75%)}
.ttl{line-height:1.04}.acc{background:linear-gradient(90deg,var(--hero),var(--hero2));-webkit-background-clip:text;background-clip:text;color:transparent;padding:0}
.row,.card,.chat,.mk.code{background:rgba(255,255,255,.07);border:1.5px solid rgba(255,255,255,.18);box-shadow:0 50px 100px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.22);border-radius:30px}
.row .n{background:linear-gradient(135deg,var(--good),#5B7CFF);color:#04110E;border-radius:22px}
.big{background:linear-gradient(90deg,var(--hero),var(--hero2));-webkit-background-clip:text;background-clip:text;color:transparent}
.meter i,.track i.bg{background:linear-gradient(90deg,#5B7CFF,#B26BFF);box-shadow:0 0 34px rgba(140,110,255,.8)}
.card.good{border-color:var(--good);box-shadow:0 50px 100px rgba(0,0,0,.55),0 0 60px rgba(62,240,196,.25)}
.stage{perspective:1600px}
.cg{font-family:${T.display}}` : ""}
${look === "rank" ? `#b2{opacity:.10}.cg{font-size:${page === "BN" ? 54 : 56}px;font-weight:700}` : ""}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
  <div id="bgfx"><div class="blob" id="b1"></div><div class="blob" id="b2"></div>${Array.from({ length: 14 }, (_, k) => `<i class="pt" id="pt${k}" style="left:${(k * 137 + seed * 53) % 1000 + 30}px;top:${(k * 251 + seed * 97) % 1700 + 100}px;width:${6 + (k % 4) * 3}px;height:${6 + (k % 4) * 3}px"></i>`).join("")}${look === "neo" ? '<div id="floor"></div>' : ""}<div id="grain"></div></div>
${parts.map((p, i) => `  <div id="s${i}" class="scene clip" data-start="${starts[i].toFixed(3)}" data-duration="${Math.max(1.2, Number(scenes[i].sec) || 3).toFixed(3)}" data-track-index="1"><div class="cam"><div class="stage">${frame(p.body)}</div></div></div>`).join("\n")}
  <div id="caps" class="clip" data-start="0" data-duration="${total}" data-track-index="2">${cap.html}</div>
  <div id="flood"></div><div id="prog"></div>
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
const BN = "০১২৩৪৫৬৭৮৯";
function count(sel, at, dur, page) {
  document.querySelectorAll(sel).forEach((el) => {
    const to = Number(el.dataset.to), dec = Number(el.dataset.dec), o = { v: 0 };
    const show = () => { const s = o.v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }); el.textContent = page === "BN" ? s.replace(/[0-9]/g, (d) => BN[d]) : s; };
    show();
    tl.to(o, { v: to, duration: dur, ease: "power3.out", onUpdate: show }, at);
  });
}
function typeOn(sel, at, dur) {
  const el = document.querySelector(sel), full = el.dataset.full, o = { n: 0 };
  tl.to(o, { n: full.length, duration: dur, ease: "none", onUpdate: () => { el.textContent = full.slice(0, Math.round(o.n)); } }, at);
}
let S = 0;
tl.fromTo("#prog", { scaleX: 0 }, { scaleX: 1, duration: ${total}, ease: "none" }, 0);
tl.fromTo("#b1", { x: 0, y: 0 }, { x: 260, y: -180, duration: ${total}, ease: "sine.inOut" }, 0);
tl.fromTo("#b2", { x: 0, y: 0 }, { x: -220, y: -260, duration: ${total}, ease: "sine.inOut" }, 0);
${look === "neo" ? `tl.fromTo("#floor", { backgroundPosition: "0px 0px" }, { backgroundPosition: "0px ${Math.round(total * 60)}px", duration: ${total}, ease: "none" }, 0);
document.querySelectorAll(".row,.card").forEach((el) => { gsap.set(el, { transformPerspective: 1400 }); });` : ""}
document.querySelectorAll(".pt").forEach((el, k) => tl.fromTo(el, { y: 0, x: 0 }, { y: -(180 + (k % 5) * 70), x: (k % 2 ? 1 : -1) * (30 + k * 4), duration: ${total}, ease: "none" }, 0));
${lines.join("\n")}
window.__timelines["main"] = tl;
</script>
</body>
</html>`;
  fs.writeFileSync(path.join(dir, "index.html"), html);
  fs.writeFileSync(path.join(dir, "hyperframes.json"), JSON.stringify({ name: "reel" }));
  return { total, starts };
}

module.exports = { build, TRANSITIONS, gap };
