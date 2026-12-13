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

// any public page: scroll to the element that holds `find`, crop a tall window around it
// opened at phone width (430 px, 3x pixels): pages lay out for phones there, so text stays readable at 9:16
async function pageShot(browser, url, find, { dark = false, width = 430, height = 860 } = {}) {
  if (!/^https:\/\//.test(url) || BLOCKED.test(url)) return null;
  const pg = await browser.newPage();
  try {
    await pg.setUserAgent(UA);
    await pg.setViewport({ width, height: 1400, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await pg.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }]);
    await pg.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    await new Promise((r) => setTimeout(r, 2500));
    // cookie and sign-up layers are not part of the page's content
    await pg.addStyleTag({ content: "[id*=cookie i],[class*=cookie i],[id*=consent i],[class*=consent i],[aria-modal=true]{display:none!important}" });
    // the exact words: a text Range over the page's text nodes, so the marker sits under those words only
    const hit = await pg.evaluate((want) => {
      const norm = (x) => String(x || "").replace(/\s+/g, " ").toLowerCase();
      const w = norm(want).trim();
      if (!w) return null;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = []; let all = "";
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || !el.offsetParent && getComputedStyle(el).position !== "fixed") continue;
        nodes.push({ n, at: all.length }); all += norm(n.nodeValue);
      }
      const i = all.indexOf(w);
      if (i < 0) return null;
      const pos = (k) => { let j = nodes.length - 1; while (j > 0 && nodes[j].at > k) j--; return { node: nodes[j].n, off: Math.min(k - nodes[j].at, nodes[j].n.nodeValue.length) }; };
      const a = pos(i), b = pos(i + w.length);
      const r = document.createRange();
      try { r.setStart(a.node, a.off); r.setEnd(b.node, b.off); } catch (e) { return null; }
      const rs = [...r.getClientRects()].filter((q) => q.width > 2 && q.height > 2);
      if (!rs.length) return null;
      const x0 = Math.min(...rs.map((q) => q.left)), y0 = Math.min(...rs.map((q) => q.top)), x1 = Math.max(...rs.map((q) => q.right)), y1 = Math.max(...rs.map((q) => q.bottom));
      return { x: x0, y: y0 + scrollY, w: x1 - x0, h: y1 - y0, last: { x: rs[rs.length - 1].left, w: rs[rs.length - 1].width } };
    }, find);
    const docH = await pg.evaluate(() => document.documentElement.scrollHeight);
    const top = hit ? Math.max(0, Math.min(hit.y - height * 0.38, docH - height)) : 0;
    const buf = await pg.screenshot({ type: "png", clip: { x: 0, y: top, width, height: Math.min(height, Math.max(400, docH - top)) } });
    const box = hit ? { x: hit.x, y: hit.y - top, w: hit.w, h: hit.h } : null;
    return { buf: Buffer.from(buf), w: width, h: Math.min(height, Math.max(400, docH - top)), box, host: new URL(url).hostname.replace(/^www\./, ""), found: !!hit };
  } catch (e) {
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
      if (s.kind === "repo" || (!s.url && s.repo)) {
        const shot = await repoKit.shot(b, s.repo, { dark, width: 430, height: 860, mobile: true });
        s._repo = await repoKit.data(s.repo);
        if (shot) {
          s._shot = { buf: Buffer.from(shot.src.split(",")[1], "base64"), w: shot.w, h: shot.h, box: shot.about, host: `github.com/${repoKit.parse(s.repo).owner}/${repoKit.parse(s.repo).name}`, found: !!shot.about };
          if (!s._repo && shot.stars != null) s._repo = { stars: shot.stars, forks: shot.forks };
        }
      } else {
        s._shot = await pageShot(b, s.url, s.find, { dark });
      }
      out.push(s);
    }
    return out;
  } finally { await b.close(); }
}

module.exports = { prepare, pageShot };
