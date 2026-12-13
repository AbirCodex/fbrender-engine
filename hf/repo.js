// GitHub repo posts (owner asked Dec 13): when a post is about a GitHub repository, the image shows the real repo
// page (a live screenshot taken at render time) plus the repo's public numbers from the GitHub API.
// Public pages and the public REST API only: no login, no token. If the screenshot fails, the poster falls back to a
// card built from the API data; if the API fails too, the caller gets null and renders without numbers.
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function parse(repo) {
  const m = String(repo || "").match(/(?:github\.com\/)?([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/);
  return m ? { owner: m[1], name: m[2].replace(/\.git$/, "") } : null;
}

async function get(url, ms = 15000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "User-Agent": "fb-render", Accept: "application/vnd.github+json" }, signal: c.signal });
    if (!r.ok) throw new Error(`${url} -> ${r.status}`);
    return r;
  } finally { clearTimeout(t); }
}

// 17874 -> "17.9K", 629 -> "629"
function short(n) {
  if (n == null) return "";
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n);
}

async function data(repo) {
  const p = parse(repo);
  if (!p) return null;
  try {
    const j = await (await get(`https://api.github.com/repos/${p.owner}/${p.name}`)).json();
    let avatar = null;
    try {
      const r = await get(`${j.owner.avatar_url}${j.owner.avatar_url.includes("?") ? "&" : "?"}s=200`);
      avatar = `data:${r.headers.get("content-type") || "image/png"};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
    } catch {}
    return {
      full: j.full_name, owner: j.owner.login, name: j.name, desc: j.description || "", url: j.html_url,
      stars: j.stargazers_count, forks: j.forks_count, lang: j.language, license: j.license && j.license.spdx_id,
      topics: (j.topics || []).slice(0, 3), archived: !!j.archived, pushed: j.pushed_at, avatar,
      starsShort: short(j.stargazers_count), forksShort: short(j.forks_count),
    };
  } catch (e) {
    return null;
  }
}

// Live screenshot of the repo page, cut from the repo header down (name, tabs, files, About), in the same light or
// dark mode as the poster. Returns the picture and where the About text and the star counter sit inside it.
async function shot(browser, repo, { dark = true, width = 1280, height = 660 } = {}) {
  const p = parse(repo);
  if (!p) return null;
  const pg = await browser.newPage();
  try {
    await pg.setUserAgent(UA);
    await pg.setViewport({ width, height: 1100, deviceScaleFactor: 2 });
    await pg.emulateMediaFeatures([{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }]);
    await pg.goto(`https://github.com/${p.owner}/${p.name}`, { waitUntil: "networkidle2", timeout: 45000 });
    await pg.waitForSelector("#repository-container-header", { timeout: 20000 });
    // the signed-out site header, banners and pop-ups are not part of the repo page
    await pg.addStyleTag({ content: "header.HeaderMktg,.js-header-wrapper,#js-flash-container,.flash-full,.js-notice,.signup-prompt-bg,[data-testid=cookie-consent],.cookie-consent-banner{display:none!important}" });
    await new Promise((r) => setTimeout(r, 400));
    const geo = await pg.evaluate(() => {
      const box = (...qs) => { for (const q of qs) { const e = document.querySelector(q); if (e) { const r = e.getBoundingClientRect(); if (r.width && r.height) return { x: r.x, y: r.y + scrollY, w: r.width, h: r.height }; } } return null; };
      return {
        head: box("#repository-container-header"),
        stars: box("#repo-stars-counter-star", ".js-social-count"),
        about: box(".Layout-sidebar .BorderGrid-cell p.f4", ".Layout-sidebar p.f4", ".Layout-sidebar .BorderGrid-cell p"),
      };
    });
    const top = Math.max(0, (geo.head ? geo.head.y : 64) - 8);
    const clip = { x: 0, y: top, width, height };
    const buf = await pg.screenshot({ type: "png", clip });
    const rel = (b) => (b ? { x: b.x, y: b.y - top, w: b.w, h: b.h } : null);
    const inside = (b) => b && b.y >= 0 && b.y + b.h <= height ? b : null;
    return { src: `data:image/png;base64,${Buffer.from(buf).toString("base64")}`, w: width, h: height, about: inside(rel(geo.about)), stars: inside(rel(geo.stars)) };
  } catch (e) {
    return null;
  } finally { await pg.close().catch(() => {}); }
}

module.exports = { parse, data, shot, short };
