// Proof scenes for reels (plan fb-engine/reel-proof-plan-v12.md, Dec 13 2026): before a v10 reel is built, every
// scene of type "proof" gets a live screenshot of the real page it names, so the reel can show the page itself.
//   { type: "proof", kind: "repo", repo: "owner/name" }            GitHub repo page + live star / fork counts
//   { type: "proof", url: "https://...", find: "exact words" }      any public page, cropped around the words
// Public pages only, no login. If a page can't be opened the scene keeps no picture and the builder draws a
// fallback, so the reel still renders.
const repoKit = require("./repo");
const fs = require("fs");
const path = require("path");

const UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const UA_DESK = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const BLOCKED = /searchengineland\.com/i; // sites that turn robots away (same list as the writer rules)

function findChrome() {
  if (process.env.BROWSER_EXECUTABLE) return process.env.BROWSER_EXECUTABLE;
  const roots = [path.join(__dirname, "..", "node_modules", ".remotion", "chrome-headless-shell"), path.join(process.env.HOME || "/root", ".cache")];
  const walk = (d, n = 0) => {
    if (n > 6 || !fs.existsSync(d)) return null;
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      let st; try { st = fs.statSync(p); } catch { continue; }
      if ((f === "chrome-headless-shell" || f === "chrome") && st.isFile()) return p;
      if (st.isDirectory()) { const r = walk(p, n + 1); if (r) return r; }
    }
    return null;
  };
  for (const r of roots) { const c = walk(r); if (c) return c; }
  return "/usr/bin/google-chrome";
}

// any public page, captured for a scroll + zoom shot (round 3, Dec 13: page text has to read on a phone):
//   strip   the page from up to 1500 css px above the words down to 650 below, at 3x, so the reel can scroll it
//   detail  the band around the words again at 6x, so the zoomed lines stay sharp at 2-3x camera zoom
//   lines   one box per visual line of the exact words, so the camera and highlighter can follow line by line
// v24 (Dec 20: Meta help pages came out in Malay/Indonesian, because the server's location picks the language):
// every page is asked for in English, and Meta and Google help pages get their English address
async function inEnglish(pg, url) {
  await pg.setExtraHTTPHeaders({ "Accept-Language": "en-US,en;q=0.9" });
  try {
    const u = new URL(url);
    if (/(^|\.)facebook\.com$/.test(u.hostname) && !u.searchParams.has("locale")) u.searchParams.set("locale", "en_US");
    if (/(^|\.)google\.com$/.test(u.hostname) && /^support\./.test(u.hostname) && !u.searchParams.has("hl")) u.searchParams.set("hl", "en");
    return u.toString();
  } catch (e) { return url; }
}
// opened at phone width (390 px): pages lay out for phones there
async function pageShot(browser, url, find, { dark = false, width = 390, view = 820 } = {}) {
  if (!/^https:\/\//.test(url) || BLOCKED.test(url)) return null;
  const pg = await browser.newPage();
  try {
    await pg.setUserAgent(UA);
    await pg.setViewport({ width, height: view, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await pg.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }]);
    await pg.goto(await inEnglish(pg, url), { waitUntil: "domcontentloaded", timeout: 45000 });
    await new Promise((r) => setTimeout(r, 2500));
    // v13: wait for web fonts and lazy images in view, so text is never caught in a fallback font or half loaded
    await pg.evaluate(() => Promise.race([document.fonts ? document.fonts.ready : null, new Promise((r) => setTimeout(r, 4000))])).catch(() => {});
    await pg.evaluate(() => Promise.race([Promise.all([...document.images].filter((i) => !i.complete && i.getBoundingClientRect().top < innerHeight * 3).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))), new Promise((r) => setTimeout(r, 3000))])).catch(() => {});
    // cookie and sign-up layers, chat bubbles, newsletter pop-ups, sticky bars: not part of the page's content
    await pg.addStyleTag({ content: "[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[aria-modal=true],[role=dialog],[id*=onetrust i],[class*=onetrust i],#CybotCookiebotDialog,[id*=intercom i],[class*=intercom i],[id*=drift-widget i],#hubspot-messages-iframe-container,.crisp-client,[class*=newsletter-popup i],[class*=modal-backdrop i]{display:none!important}html,body{overflow:visible!important}*{caret-color:transparent!important}" });
    if (/(^|\.)github\.com$/.test(new URL(url).hostname)) await pg.addStyleTag({ content: "header.HeaderMktg,.js-header-wrapper,#js-flash-container,.flash-full,.js-notice,.signup-prompt-bg{display:none!important}" });
    await pg.evaluate(() => { for (const el of document.querySelectorAll("body *")) { const p = getComputedStyle(el).position; if (p === "fixed" || p === "sticky") el.style.setProperty("position", "static", "important"); } });
    if (find === "@og") find = await pg.evaluate(() => ((document.querySelector('meta[property="og:description"]') || {}).content || "").replace(/\s+-\s+\S+\/\S+$/, "").split(/(?<=\.)\s/)[0]);
    const counts = await pg.evaluate(() => ({ stars: (document.querySelector("#repo-stars-counter-star") || {}).title || null, forks: (document.querySelector("#repo-network-counter") || {}).title || null }));
    const locate = (want) => pg.evaluate((want) => {
      // raw page text, lower case, same length as the nodes (so offsets map back exactly); the wanted words may sit
      // across any run of whitespace
      const ws = String(want || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
      if (!ws.length) return null;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = []; let all = "";
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || !el.offsetParent) continue;
        nodes.push({ n, at: all.length }); all += n.nodeValue.toLowerCase();
      }
      const re = new RegExp(ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"));
      const m = re.exec(all);
      if (!m) return null;
      const i = m.index, len = m[0].length;
      const pos = (k, end) => { let j = nodes.length - 1; while (j > 0 && (end ? nodes[j].at >= k : nodes[j].at > k)) j--; return { node: nodes[j].n, off: Math.min(k - nodes[j].at, nodes[j].n.nodeValue.length) }; };
      const a = pos(i, false), b = pos(i + len, true);
      // rects from the text nodes only (a range across elements would also return whole element boxes)
      const rs = [];
      const ia = nodes.findIndex((x) => x.n === a.node), ib = nodes.findIndex((x) => x.n === b.node);
      for (let j = ia; j <= ib && j >= 0; j++) {
        const nd = nodes[j].n, r = document.createRange();
        try { r.setStart(nd, j === ia ? a.off : 0); r.setEnd(nd, j === ib ? b.off : nd.nodeValue.length); } catch (e) { continue; }
        for (const q of r.getClientRects()) if (q.width > 2 && q.height > 2) rs.push(q);
      }
      if (!rs.length) return null;
      // merge rects that sit on the same visual line
      const lines = [];
      for (const q of rs.sort((u, v) => u.top - v.top || u.left - v.left)) {
        const L = lines.find((l) => Math.abs(l.cy - (q.top + q.height / 2)) < q.height * 0.5);
        if (L) { L.x0 = Math.min(L.x0, q.left); L.x1 = Math.max(L.x1, q.right); L.y0 = Math.min(L.y0, q.top); L.y1 = Math.max(L.y1, q.bottom); }
        else lines.push({ cy: q.top + q.height / 2, x0: q.left, x1: q.right, y0: q.top, y1: q.bottom });
      }
      const fs = parseFloat(getComputedStyle(a.node.parentElement).fontSize) || 16;
      const L = lines.map((l) => ({ x: l.x0, y: l.y0 + scrollY, w: l.x1 - l.x0, h: l.y1 - l.y0 }));
      const x0 = Math.min(...L.map((l) => l.x)), y0 = Math.min(...L.map((l) => l.y)), x1 = Math.max(...L.map((l) => l.x + l.w)), y1 = Math.max(...L.map((l) => l.y + l.h));
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, lines: L, fs };
    }, want);
    // lazy content: walk down to the words and back so images and late blocks are in place
    let hit = await locate(find);
    if (hit) { await pg.evaluate(async (y) => { for (let t = 0; t <= y; t += 600) { scrollTo(0, t); await new Promise((r) => setTimeout(r, 90)); } scrollTo(0, 0); }, hit.y); await new Promise((r) => setTimeout(r, 900)); hit = (await locate(find)) || hit; }
    const docH = await pg.evaluate(() => document.documentElement.scrollHeight);
    const top = hit ? Math.max(0, Math.round(hit.y - 1500)) : 0;
    const bottom = hit ? Math.min(docH, Math.round(hit.y + hit.h + 650)) : Math.min(docH, top + 1600);
    const h = Math.max(400, bottom - top);
    const buf = await pg.screenshot({ type: "png", clip: { x: 0, y: top, width, height: h }, captureBeyondViewport: true });
    let detail = null;
    if (hit) {
      const dy = Math.max(top, Math.round(hit.y - 170)), dh = Math.min(top + h - dy, Math.round(hit.h + 340));
      await pg.setViewport({ width, height: view, deviceScaleFactor: 6, isMobile: true, hasTouch: true });
      await new Promise((r) => setTimeout(r, 600));
      const hit2 = await locate(find);
      // only when the layout did not move between the two captures
      if (hit2 && Math.abs(hit2.y - hit.y) < 2) {
        const dbuf = await pg.screenshot({ type: "png", clip: { x: 0, y: dy, width, height: dh }, captureBeyondViewport: true });
        detail = { buf: Buffer.from(dbuf), x: 0, y: dy - top, w: width, h: dh };
      }
    }
    const rel = (q) => ({ x: q.x, y: q.y - top, w: q.w, h: q.h });
    const box = hit ? rel(hit) : null;
    const n = (t) => (t ? Number(String(t).replace(/[^0-9]/g, "")) || null : null);
    return { buf: Buffer.from(buf), w: width, h, box, lines: hit ? hit.lines.map(rel) : [], fs: hit ? hit.fs : 16, detail, text: find, host: new URL(url).hostname.replace(/^www\./, ""), found: !!hit, stars: n(counts.stars), forks: n(counts.forks) };
  } catch (e) {
    if (process.env.SHOT_DEBUG) console.error("pageShot", url, e.message);
    return null;
  } finally { await pg.close().catch(() => {}); }
}

// v20 (Abir, Dec 15: "the text can't be read and it zooms in too much; take the whole browser screenshot, zoom the
// page 125-150% as needed, then mark the words"): the page as a real desktop browser shows it. One viewport
// (1280x1000 css px) at 3x pixels, the page zoomed 100/125/150% by its own text size so body text is large, the
// words placed at about 40% of the screen. The reel first shows this whole screen, then moves in only as far as
// the marked line needs to read on a phone.
async function desktopShot(browser, url, find, { dark = false } = {}) {
  if (!/^https:\/\//.test(url) || BLOCKED.test(url)) return null;
  const VW = 1280, VH = 1000; // v20b: a taller screen fills more of the 9:16 frame
  const pg = await browser.newPage();
  try {
    await pg.setUserAgent(UA_DESK);
    await pg.setViewport({ width: VW, height: VH, deviceScaleFactor: 3 });
    await pg.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }]);
    await pg.goto(await inEnglish(pg, url), { waitUntil: "domcontentloaded", timeout: 45000 });
    await new Promise((r) => setTimeout(r, 2500));
    await pg.evaluate(() => Promise.race([document.fonts ? document.fonts.ready : null, new Promise((r) => setTimeout(r, 4000))])).catch(() => {});
    await pg.addStyleTag({ content: "[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[aria-modal=true],[role=dialog],[id*=onetrust i],[class*=onetrust i],#CybotCookiebotDialog,[id*=intercom i],[class*=intercom i],[id*=drift-widget i],#hubspot-messages-iframe-container,.crisp-client,[class*=newsletter-popup i],[class*=modal-backdrop i]{display:none!important}*{caret-color:transparent!important}" });
    const find1 = (want) => pg.evaluate((want) => {
      const ws = String(want || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
      if (!ws.length) return null;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = []; let all = "";
      for (let n = walker.nextNode(); n; n = walker.nextNode()) { const el = n.parentElement; if (!el || !el.offsetParent) continue; nodes.push({ n, at: all.length }); all += n.nodeValue.toLowerCase(); }
      const re = new RegExp(ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s+"));
      const m = re.exec(all);
      if (!m) return null;
      const i = m.index, len = m[0].length;
      const pos = (k, end) => { let j = nodes.length - 1; while (j > 0 && (end ? nodes[j].at >= k : nodes[j].at > k)) j--; return { node: nodes[j].n, off: Math.min(k - nodes[j].at, nodes[j].n.nodeValue.length), j }; };
      const a = pos(i, false), b = pos(i + len, true);
      const rs = [];
      for (let j = a.j; j <= b.j; j++) {
        const nd = nodes[j].n, r = document.createRange();
        try { r.setStart(nd, j === a.j ? a.off : 0); r.setEnd(nd, j === b.j ? b.off : nd.nodeValue.length); } catch (e) { continue; }
        for (const q of r.getClientRects()) if (q.width > 2 && q.height > 2) rs.push(q);
      }
      if (!rs.length) return null;
      const lines = [];
      for (const q of rs.sort((u, v) => u.top - v.top || u.left - v.left)) {
        const L = lines.find((l) => Math.abs(l.cy - (q.top + q.height / 2)) < q.height * 0.5);
        if (L) { L.x0 = Math.min(L.x0, q.left); L.x1 = Math.max(L.x1, q.right); L.y0 = Math.min(L.y0, q.top); L.y1 = Math.max(L.y1, q.bottom); }
        else lines.push({ cy: q.top + q.height / 2, x0: q.left, x1: q.right, y0: q.top, y1: q.bottom });
      }
      const fs = parseFloat(getComputedStyle(a.node.parentElement).fontSize) || 16;
      // the text column the words sit in (nearest block box): the camera keeps all of it in frame, so the unmarked
      // words before and after the marked ones are never cut at the window edge (Dec 17 reels: "hat your account")
      let blk = a.node.parentElement;
      while (blk && blk.parentElement && /^inline/.test(getComputedStyle(blk).display)) blk = blk.parentElement;
      const cr = blk ? blk.getBoundingClientRect() : null;
      const col = cr && cr.width > 2 ? { x: Math.max(0, cr.left), w: Math.min(innerWidth, cr.right) - Math.max(0, cr.left) } : null;
      return { lines: lines.map((l) => ({ x: l.x0, y: l.y0, w: l.x1 - l.x0, h: l.y1 - l.y0 })), fs, col, docY: lines[0].y0 + scrollY };
    }, want);
    let hit = await find1(find);
    if (!hit) return null;
    // page zoom by the words' own size: small text 150%, normal 125%, already large 100% (at most the page width)
    const z = hit.fs < 15 ? 1.5 : hit.fs < 19 ? 1.25 : 1;
    if (z !== 1) { await pg.evaluate((z) => { document.documentElement.style.zoom = String(z); }, z); await new Promise((r) => setTimeout(r, 500)); }
    hit = (await find1(find)) || hit;
    // put the words at about 40% of the screen, then read their place again in the screen's own coordinates
    await pg.evaluate((y) => scrollTo(0, Math.max(0, y - innerHeight * 0.4)), hit.docY);
    await new Promise((r) => setTimeout(r, 900));
    // v29: the page's own fades kept hidden bars and the help panel half visible in the picture
    await pg.addStyleTag({ content: "*,*::before,*::after{transition:none!important}" });
    await pg.evaluate(() => { for (const el of document.querySelectorAll("body *")) { const p = getComputedStyle(el).position; if (p === "fixed" || p === "sticky") el.style.setProperty("visibility", "hidden", "important"); } });
    // v27 (Dec 22 sample: a blank grey box sat over part of a Google help page): embedded frames, feedback and survey
    // panels that have not drawn yet are hidden; the article text itself is never touched
    // v29 (Dec 26 sample: the whole page came out white): Google wraps the article itself in "inline-feedback__container",
    // so a box that holds more than a fifth of the page's words is never hidden
    await pg.evaluate(() => { const most = document.body.innerText.length * 0.2; for (const el of document.querySelectorAll("iframe,[class*=feedback i],[class*=survey i],[id*=feedback i],[id*=survey i]")) if ((el.innerText || "").length <= most) el.style.setProperty("visibility", "hidden", "important"); });
    hit = await find1(find);
    if (!hit || hit.lines.some((l) => l.y < 0 || l.y + l.h > VH)) return null;
    const buf = await pg.screenshot({ type: "png" });
    const L = hit.lines, x0 = Math.min(...L.map((l) => l.x)), y0 = Math.min(...L.map((l) => l.y)), x1 = Math.max(...L.map((l) => l.x + l.w)), y1 = Math.max(...L.map((l) => l.y + l.h));
    return { buf: Buffer.from(buf), w: VW, h: VH, desktop: true, zoom: z, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, col: hit.col, lines: L, fs: hit.fs, detail: null, text: find, host: new URL(url).hostname.replace(/^www\./, ""), found: true };
  } catch (e) {
    if (process.env.SHOT_DEBUG) console.error("desktopShot", url, e.message);
    return null;
  } finally { await pg.close().catch(() => {}); }
}

// fills sc._shot (and sc._repo for GitHub) on every proof scene; `dark` follows the reel's palette
async function prepare(scenes, { dark = false } = {}) {
  if (!scenes.some((s) => s.type === "proof")) return scenes;
  const puppeteer = require("puppeteer-core");
  const b = await puppeteer.launch({ executablePath: findChrome(), args: ["--no-sandbox"] });
  try {
    const out = [];
    for (const sc of scenes) {
      if (sc.type !== "proof") { out.push(sc); continue; }
      const s = { ...sc };
      // v21: one page may take at most 90 s; a page that hangs becomes the plain logo scene, never a stuck reel
      // A page capture may take at most 90 s; the timer is cleared when the capture ends, so it never logs a false give-up.
      const cap = (p) => { let tm; return Promise.race([p, new Promise((r) => { tm = setTimeout(() => { console.log("page screenshot gave up after 90 s:", s.url || s.repo); r(null); }, 90000); })]).finally(() => clearTimeout(tm)); };
      if (s.kind === "repo" || (!s.url && s.repo)) {
        const p = repoKit.parse(s.repo);
        s._repo = await repoKit.data(s.repo);
        const desc = s._repo && s._repo.desc ? s._repo.desc.trim() : "", first = desc ? (desc.length <= 140 ? desc : desc.split(/(?<=\.)\s/)[0]) : "@og";
        s._shot = p ? await cap(pageShot(b, `https://github.com/${p.owner}/${p.name}`, s.find || first, { dark })) : null;
        if (s._shot) s._shot.host = `github.com/${p.owner}/${p.name}`;
        if (!s._repo && s._shot && s._shot.stars != null) s._repo = { stars: s._shot.stars, forks: s._shot.forks };
      } else {
        // v20: a page proof is the desktop browser screen; the phone-width strip stays as the fallback
        s._shot = (s.view !== "mobile" && (await cap(desktopShot(b, s.url, s.find, { dark })))) || (await cap(pageShot(b, s.url, s.find, { dark })));
      }
      out.push(s);
    }
    return out;
  } finally { await b.close(); }
}

module.exports = { prepare, pageShot, desktopShot, findChrome };
