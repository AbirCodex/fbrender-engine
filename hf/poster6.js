// poster6 · 4:5 feed image (1440x1800) for every A3 visual template, set in real fonts and auto-fitted in the browser.
// Owner (Dec 3): no AI art; headline 3-6 words + at most one short line; nothing else on the image but the content element.
// Same style director as the reels (build6.pickStyle): a post never repeats the previous look.
const fs = require("fs");
const path = require("path");
const { pickStyle, PALETTES, FONTSETS } = require("./build6");

const W = 1440, H = 1800, M = 130; // M: outer margin, keeps text clear of the feed crop and the brand line
const FONTS = path.join(__dirname, "..", "node_modules", "@fontsource");
const KEYS = ["accent", "pill", "marker", "accent"]; // sheen needs motion, so stills use accent instead
const BGS = ["aurora", "grid", "dots", "spot"];
const MONO = ["JetBrains Mono", "jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2", 500, "normal"];
// Topic chip: readers must know at a glance if this is Meta Ads, Google Ads or which AI (owner, Dec 3). Text only, no brand logos.
const GLYPH = {
  ads: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>',
  ai: '<svg viewBox="0 0 24 24"><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z" fill="currentColor" stroke="none"/></svg>',
  data: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
};
const glyphOf = (t) => (/ads?\b|meta|google|tiktok|campaign|roas|cpc/i.test(t) ? GLYPH.ads : /analytic|data|report|ga4|metric/i.test(t) ? GLYPH.data : GLYPH.ai);
const ALIGN = ['left', 'center', 'bottom']; // composition variants so two posts of the same template still differ
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const marks = (s, key) => esc(s).replace(/\[([^\]]+)\]/g, `<span class="k k-${key}">$1</span>`);
const bnNum = (page, s) => (page === "BN" ? String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]) : String(s));
const clip = (a, n) => (Array.isArray(a) ? a.filter(Boolean).slice(0, n) : []);

// One content element per template; everything else is the headline (+ optional sub line).
function body(v, page, key) {
  const t = v.template || "T20";
  if (t === "T01" && v.anchor) {
    const a = v.anchor;
    const pct = String(a.suffix || '').includes('%') ? Math.max(0, Math.min(100, Number(a.value) || 0)) : null;
    const ring = pct === null ? '' : `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="color-mix(in srgb,var(--fg) 10%,transparent)" stroke-width="3"/><circle cx="50" cy="50" r="46" fill="none" stroke="url(#rg)" stroke-width="3.4" stroke-linecap="round" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 50 50)"/><defs><linearGradient id="rg"><stop offset="0" stop-color="var(--a)"/><stop offset="1" stop-color="var(--b)"/></linearGradient></defs></svg>`;
    return `<div class="ringw">${ring}<div class="stat fit" data-max="240" data-min="120">${esc(a.prefix || "")}${bnNum(page, a.value)}${esc(a.suffix || "")}</div></div>${a.label ? `<div class="label fit" data-max="84" data-min="40">${marks(a.label, key)}</div>` : ""}`;
  }
  if ((t === "T05" || t === "T14") && v.items) {
    return `<div class="list">${clip(v.items, 4).map((x, i) => `<div class="row"><b class="${t === "T14" ? "x" : "n"}">${t === "T14" ? "✕" : bnNum(page, i + 1)}</b><span class="fit" data-max="84" data-min="38">${marks(x, key)}</span></div>`).join("")}</div>`;
  }
  if (t === "T03" && v.before && v.after) {
    const col = (s, c) => `<div class="col ${c}"><div class="cl">${esc(s.label)}</div>${clip(s.points, 3).map((x) => `<div class="pt fit" data-max="78" data-min="34">${esc(x)}</div>`).join("")}</div>`;
    return `<div class="vs">${col(v.before, "bef")}<div class="arrow">→</div>${col(v.after, "aft")}</div>`;
  }
  if (t === "T02" && v.prompt) {
    const lines = String(v.prompt).split("\n").filter(Boolean).slice(0, 7);
    return `<div class="ed"><div class="bar"><i></i><i></i><i></i></div><pre class="fit" data-max="56" data-min="26">${esc(lines.join("\n"))}</pre></div>`;
  }
  if (t === "T11" && (v.quote || v.headline)) return "";
  return "";
}

function html(v, opts = {}) {
  const page = v.page === "BN" ? "BN" : "EN";
  const st = pickStyle(opts.seed, opts.avoid || [], opts.style || {});
  const F = FONTSETS[page][st.font], P = PALETTES[st.pal], key = KEYS[st.key], bg = BGS[st.bg];
  const light = P.ink === "#fff";
  const t = v.template || "T20";
  const hero = !body(v, page, key); // headline-only layouts get the big type
  const faces = [...F.faces, MONO].map(([fam, file, w, sty]) => `@font-face{font-family:'${fam}';src:url('data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, file)).toString("base64")}') format('woff2');font-weight:${w};font-style:${sty}}`).join("\n");
  const head = t === "T11" ? `<span class="q">“</span>${marks(v.quote || v.headline, key)}` : marks(v.headline, key);
  const sub = v.sub || (t === "T20" ? v.micro_cue : ""); // one short supporting line at most
  // bottom-anchoring only suits a lone headline; content layouts stay left or centred
  const align = opts.align || (hero ? ALIGN : ALIGN.slice(0, 2))[(Number(opts.seed) || 0) % (hero ? 3 : 2)];
  const topic = String(v.topic || '').trim().slice(0, 22);
  const focus = String(v.focus || '').trim().slice(0, 44); // the exact sub-topic, e.g. "Facebook Reels · first 3 seconds"
  const badge = String(v.badge || '').trim().slice(0, 18); // one sticker at most (research: 2-3 elements, never more)
  const bgLayer = { aurora: `<div class="blob b1"></div><div class="blob b2"></div>`, grid: `<div class="pat grid"></div>`, dots: `<div class="pat dots"></div>`, spot: `<div class="blob b1"></div>` }[bg];
  return `<!doctype html><html lang="${page === "BN" ? "bn" : "en"}"><head><meta charset="utf-8"><style>
${faces}
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:${P.bg};--bg2:${P.bg2};--fg:${P.fg};--ink:${P.ink};--a:${P.a};--b:${P.b};--mark:${P.mark};--line:color-mix(in srgb,var(--fg) 14%,transparent)}
body{width:${W}px;height:${H}px;overflow:hidden;background:radial-gradient(1500px 1200px at 25% 15%,var(--bg2),var(--bg) 70%);font-family:${F.big};color:var(--fg)}
.blob{position:absolute;width:1500px;height:1500px;border-radius:50%;background:radial-gradient(closest-side,${P.glow},transparent);opacity:${light ? 0.6 : 0.45}}
.b1{left:-700px;top:-500px}.b2{right:-800px;bottom:-700px;background:radial-gradient(closest-side,var(--b),transparent);opacity:.2}
.pat{position:absolute;inset:0;-webkit-mask-image:radial-gradient(ellipse at 50% 35%,#000 25%,transparent 75%);mask-image:radial-gradient(ellipse at 50% 35%,#000 25%,transparent 75%)}
.grid{background-image:linear-gradient(var(--line) 2px,transparent 2px),linear-gradient(90deg,var(--line) 2px,transparent 2px);background-size:144px 144px}
.dots{background-image:radial-gradient(color-mix(in srgb,var(--fg) 20%,transparent) 4px,transparent 4.5px);background-size:72px 72px}
main{position:absolute;left:${M}px;top:${M + (topic ? 330 : 120)}px;width:${W - 2 * M}px;height:${H - 2 * M - (topic ? 370 : 160)}px;display:flex;flex-direction:column;justify-content:${align === 'bottom' ? 'flex-end' : 'center'};gap:56px;${align === 'center' ? 'align-items:center;text-align:center;' : ''}}
.topic{position:absolute;left:${M}px;right:${badge && align !== 'center' ? M + 230 : M}px;top:${M - 30}px;display:flex;flex-direction:column;gap:14px;${align === 'center' ? 'align-items:center;text-align:center;' : ''}}
.tname{display:flex;align-items:center;gap:26px;font:${F.wk} ${topic.length > 12 ? 92 : topic.length > 8 ? 108 : 124}px/1 ${F.big};white-space:nowrap;letter-spacing:${F.upper ? '.01em' : '-.02em'};text-transform:uppercase;color:var(--a)}
.tname svg{flex:0 0 auto;width:104px;height:104px;fill:none;stroke:var(--a);stroke-width:2.2;color:var(--a)}
.tfocus{font:600 60px/1.15 ${F.big};color:var(--fg);opacity:.92;padding-top:18px;border-top:4px solid var(--a);align-self:${align === 'center' ? 'center' : 'flex-start'}}
.badge{position:absolute;right:${M - 50}px;top:${M - 70}px;width:250px;height:250px;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px;transform:rotate(-10deg);background:var(--mark);color:#111;font:${F.wk} 46px/1.02 ${F.big};text-transform:uppercase;box-shadow:0 24px 60px -18px rgba(0,0,0,.55);z-index:3}
.grain{position:absolute;inset:0;opacity:${light ? 0.05 : 0.09};pointer-events:none;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence baseFrequency='.85' numOctaves='2' seed='4'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 40%,transparent 55%,rgba(0,0,0,${light ? 0.08 : 0.45}))}
.ringw{position:relative;flex:0 0 auto;width:600px;height:600px;display:flex;align-items:center;justify-content:center}
.ringw svg{position:absolute;inset:0;width:100%;height:100%}
.ringw .stat{max-width:440px;text-align:center}
.list,.vs,.ed{width:100%;text-align:left}
body{-webkit-font-smoothing:antialiased;text-rendering:geometricPrecision;font-feature-settings:'kern','liga'}
h1,.sub,.label,.row span,.pt{text-wrap:balance}
h1{font-weight:${F.wk};line-height:${F.lh};letter-spacing:${F.upper ? '0' : '-.02em'};${F.upper ? "text-transform:uppercase;" : ""}${hero ? "flex:0 1 auto;" : ""}}
.q{color:var(--a);font-family:Georgia,serif;margin-right:.05em}
.sub{font-family:${F.small};font-weight:${F.wn};opacity:.8;${F.smallItalic ? "font-style:italic;font-weight:400;" : ""}}
.k-accent{color:var(--a)}
.k-pill{background:var(--a);color:var(--ink);padding:0 .16em;border-radius:.14em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.k-marker{background:linear-gradient(transparent 74%,var(--mark) 74%)}
.stat{font-weight:${F.wk};line-height:.9;background:linear-gradient(120deg,var(--a),var(--b));-webkit-background-clip:text;background-clip:text;color:transparent}
.label{font-weight:${F.wn};line-height:1.25;border-left:10px solid var(--a);padding-left:36px;opacity:.92}
.list{display:flex;flex-direction:column;gap:30px}
.row{display:flex;align-items:center;gap:40px;padding:34px 44px;border-radius:32px;background:color-mix(in srgb,var(--fg) 6%,transparent);border:2px solid var(--line)}
.row b{flex:0 0 96px;height:96px;border-radius:26px;display:flex;align-items:center;justify-content:center;font-size:54px;background:linear-gradient(135deg,var(--a),var(--b));color:var(--ink)}
.row b.x{background:#E5484D;color:#fff}
.row span{font-weight:${F.wn};line-height:1.2;flex:1}
.vs{display:flex;align-items:stretch;gap:30px}
.col{flex:1;padding:44px;border-radius:36px;display:flex;flex-direction:column;gap:26px}
.bef{background:color-mix(in srgb,#E5484D 12%,transparent);border:2px solid color-mix(in srgb,#E5484D 45%,transparent)}
.aft{background:color-mix(in srgb,var(--a) 14%,transparent);border:2px solid color-mix(in srgb,var(--a) 55%,transparent)}
.cl{font:${F.wk} 60px ${F.big};${F.upper ? "text-transform:uppercase;" : ""}}
.bef .cl{color:#E5484D}.aft .cl{color:var(--a)}
.pt{font-weight:${F.wn};line-height:1.25;opacity:.92}
.arrow{align-self:center;font-size:84px;color:var(--a)}
.ed{border-radius:32px;overflow:hidden;background:#0B1020;border:2px solid color-mix(in srgb,var(--a) 40%,transparent);box-shadow:0 40px 100px -30px rgba(0,0,0,.6)}
.ed .bar{display:flex;gap:14px;padding:26px 34px;border-bottom:2px solid rgba(255,255,255,.08)}
.ed .bar i{width:22px;height:22px;border-radius:50%;background:#FF5F57}.ed .bar i+i{background:#FEBC2E}.ed .bar i+i+i{background:#28C840}
.ed pre{font-family:'JetBrains Mono',monospace;color:#E6EDF7;white-space:pre-wrap;line-height:1.5;padding:40px 44px;max-height:640px}
#brand{position:absolute;left:0;bottom:44px;width:${W}px;text-align:center;font:600 30px ${F.small};letter-spacing:.06em;opacity:.55}
</style></head><body>
${bgLayer}
${topic ? `<div class="topic"><div class="tname">${glyphOf(topic)}<span class="fit1">${esc(topic)}</span></div>${focus ? `<div class="tfocus">${marks(focus, key)}</div>` : ''}</div>` : ''}
${badge && align !== 'center' ? `<div class="badge">${esc(bnNum(page, badge))}</div>` : ''}
<main>
<h1 class="fit" data-max="${hero ? 230 : 120}" data-min="${hero ? 90 : 64}">${head}</h1>
${sub ? `<div class="sub fit" data-max="60" data-min="38">${marks(sub, key)}</div>` : ""}
${body(v, page, key)}
</main>
<div class="grain"></div><div class="vig"></div>
<div id="brand">${esc(opts.brand || "AdCode Lab")}</div>
<script>
// Each .fit element gets the largest size (data-min..data-max) that keeps it on its line budget and the page inside <main>.
document.fonts.ready.then(() => {
  const main = document.querySelector('main');
  const fits = [...document.querySelectorAll('.fit')].reverse(); // content first, then the headline takes the room left
  const ok = (el) => el.scrollWidth <= el.clientWidth + 1 && main.scrollHeight <= main.clientHeight + 1;
  for (const el of fits) { el.style.fontSize = el.dataset.min + 'px'; }
  for (const el of fits) {
    let lo = +el.dataset.min, hi = +el.dataset.max;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; el.style.fontSize = m + 'px'; ok(el) ? lo = m : hi = m; }
    el.style.fontSize = lo + 'px';
  }
  document.body.dataset.ready = main.scrollHeight <= main.clientHeight + 1 ? 'ok' : 'overflow';
});
</script></body></html>`;
}

async function render(v, out, opts = {}) {
  const puppeteer = require("puppeteer-core");
  const b = await puppeteer.launch({ executablePath: opts.browser || process.env.BROWSER || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
  try {
    const pg = await b.newPage();
    await pg.setViewport({ width: W, height: H });
    await pg.setContent(html(v, opts), { waitUntil: "load" });
    await pg.waitForSelector("body[data-ready]", { timeout: 20000 });
    const fit = await pg.$eval("body", (e) => e.dataset.ready);
    await pg.screenshot({ path: out, type: "png" });
    return { fit, style: pickStyle(opts.seed, opts.avoid || [], opts.style || {}).fp };
  } finally { await b.close(); }
}

module.exports = { html, render, W, H };
