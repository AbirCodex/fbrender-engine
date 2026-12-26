// v29 (Dec 23, Abir: "nothing may leave the frame, every position perfect"): text widths in build10.js are estimates
// (average letter width), so a word in capitals or a wide Bangla word could still cross the edge. Before the render this
// opens the finished page in Chrome, steps through the whole reel, measures every visible text with the real font, and
// makes the ones that come too close to an edge smaller. What it changed and what is left goes into the job result.
const fs = require("fs");
const path = require("path");
const EDGE = 48, W = 1080, STEP = 0.1;

// runs in the page: per text block, the furthest left/right it reaches while its scene is up (cuts are skipped)
function measure(secs, total, STEP) {
  const st = []; let a = 0; secs.forEach((s) => { st.push(a); a += s; });
  const T = window.__timelines.main, B = new Map(), empty = [];
  const SEL = ".hk,.cue,.lbl,.pt span,.step span,.side p,.side b,.kbig,.ksm,.ksub,.giant,.mcard span,.handle,.wrong,.val,.xl,.note,.cg";
  const els = [...document.querySelectorAll(SEL)].filter((e) => e.textContent.trim());
  const shown = (e) => { let o = 1; for (let x = e; x && x.id !== "root" && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === "hidden" || c.display === "none") return 0; o *= +c.opacity; } return o; };
  const css = (e) => { const p = []; let x = e; while (x && !x.id) { p.unshift(":nth-child(" + ([...x.parentElement.children].indexOf(x) + 1) + ")"); x = x.parentElement; } return "#" + x.id + (p.length ? ">" + p.join(">") : ""); };
  for (let t = 0; t < total; t += STEP) {
    T.seek(t);
    let k = 0; while (k + 1 < st.length && t >= st[k + 1]) k++;
    const cut = (k > 0 && t < st[k] + 0.3) || (k < st.length - 1 && t > st[k] + secs[k] - 0.2); // the next scene starts to arrive 0.15 s early
    let any = false;
    for (const e of els) {
      if (shown(e) < 0.5) continue;
      if (!e.classList.contains("cg")) any = true;
      if (cut && !e.classList.contains("cg")) continue;
      const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); if (!r.width) continue;
      const m = B.get(e) || { l: 1e9, r: -1e9, t: 1e9, b: -1e9 };
      B.set(e, { l: Math.min(m.l, r.left), r: Math.max(m.r, r.right), t: Math.min(m.t, r.top), b: Math.max(m.b, r.bottom) });
    }
    if (!any && !document.querySelector(".tile,.pwin,.term,.phone,.nt")) empty.push(+t.toFixed(1));
  }
  T.seek(0);
  return { empty, items: [...B].map(([e, m]) => ({ css: css(e), text: e.textContent.trim().slice(0, 30), fs: parseFloat(getComputedStyle(e).fontSize), roll: !!e.querySelector(".odc"), ...m })) };
}
const over = (x) => Math.max(EDGE - x.l, x.r - (W - EDGE));
// new font size for one measured text, or null when it already fits
function shrink(x) {
  if (over(x) <= 0) return null;
  const c = (x.l + x.r) / 2, half = (x.r - x.l) / 2, room = Math.min(c - EDGE, W - EDGE - c);
  return Math.max(34, Math.floor(x.fs * Math.min(0.97, room > 0 ? room / half : 0.8)));
}

async function layoutFix(dir, secs, total, browser) {
  const own = !browser;
  if (own) browser = await require("puppeteer-core").launch({ executablePath: require("./proofshot").findChrome(), args: ["--no-sandbox", "--allow-file-access-from-files"] });
  const file = path.join(dir, "index.html"), fixed = {};
  let p;
  try {
    p = await browser.newPage();
    await p.setViewport({ width: W, height: 1920, deviceScaleFactor: 0.1 });
    await p.goto("file://" + (path.sep === "\\" ? "/" : "") + path.resolve(file).replace(/\\/g, "/"));
    await p.evaluate(() => document.fonts.ready.then(() => 1));
    let left = [];
    for (let round = 0; round < 4; round++) {
      const m = await p.evaluate(measure, secs, total, STEP);
      const bad = m.items.map((x) => ({ ...x, to: shrink(x) })).filter((x) => x.to);
      left = bad.map((x) => `${x.text} ${Math.round(x.l)}..${Math.round(x.r)}`);
      if (!bad.length || round === 3) break;
      bad.forEach((x) => { fixed[x.css] = { text: x.text, from: fixed[x.css] ? fixed[x.css].from : x.fs, to: x.to }; });
      const style = Object.entries(fixed).map(([k, v]) => `${k}{font-size:${v.to}px!important}`).join("\n");
      await p.evaluate((s) => { let e = document.getElementById("fit"); if (!e) { e = document.createElement("style"); e.id = "fit"; document.head.appendChild(e); } e.textContent = s; }, style);
      const html = fs.readFileSync(file, "utf8").replace(/<style id="fit">[\s\S]*?<\/style>\n/, "");
      fs.writeFileSync(file, html.replace("</head>", `<style id="fit">${style}</style>\n</head>`));
    }
    return { fixed: Object.values(fixed), left };
  } finally { if (p) await p.close().catch(() => {}); if (own) await browser.close().catch(() => {}); }
}
module.exports = { layoutFix, measure, shrink };
