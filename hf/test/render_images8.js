// Renders the image rulebook v4 samples (hf/test/samples8.js) to PNG plus one contact sheet per post.
// Runs inside the renderer image: node hf/test/render_images8.js /out
const fs = require("fs");
const path = require("path");
const poster8 = require("../poster8");
const S = require("./samples8");

function findChrome() {
  if (process.env.BROWSER_EXECUTABLE) return process.env.BROWSER_EXECUTABLE;
  const roots = [path.join(__dirname, "../../node_modules/.remotion/chrome-headless-shell"), path.join(process.env.HOME || "/root", ".cache")];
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
  return undefined;
}

(async () => {
  const out = process.argv[2] || "/out";
  fs.mkdirSync(out, { recursive: true });
  const browser = findChrome();
  const avoid = { EN: [], BN: [] }, avoidBg = { EN: [], BN: [] }, avoidHl = { EN: [], BN: [] };
  const last = {};
  let failed = 0;
  const report = {};
  let seed = 3;
  for (const [name, spec] of Object.entries(S)) {
    try {
      const r = await poster8.render(spec, path.join(out, `v6_${name}`), { seed: seed++, avoid: avoid[spec.page].slice(-2), avoidBg: avoidBg[spec.page].slice(-1), avoidHl: avoidHl[spec.page].slice(-1), lastFlip: last[spec.page], browser });
      avoid[spec.page].push(r.theme); avoidBg[spec.page].push(r.bg); avoidHl[spec.page].push(r.hl);
      last[spec.page] = r.flip;
      report[name] = r;
      const bad = r.slides.filter((s) => s.ready !== "ok" || !s.inSafe || s.minText < 34 || (s.repo !== undefined && !s.liveShot));
      console.log(name, bad.length ? "CHECK" : "ok", JSON.stringify(r));
      if (bad.length) failed++;
    } catch (e) {
      failed++;
      console.error(name, "failed:", String(e.stack || e).slice(-2000));
    }
  }
  fs.writeFileSync(path.join(out, "v6_report.json"), JSON.stringify(report, null, 2));
  process.exit(failed ? 1 : 0);
})();
