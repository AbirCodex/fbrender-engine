// Offline check for hf/build10.js (no browser): builds the v10 samples, runs their timeline code against a
// recording stub, and checks targets, times, numbers, safe-area boxes, a visual element in every scene,
// and that the three styles differ. Run: node hf/test/v10_test.js [outdir]
const fs = require("fs");
const path = require("path");
const { build } = require("../build10");
const S = require("./samples10");

function check(name, spec, out) {
  const dir = path.join(out, name);
  const r = build(spec, dir, { noAssets: true });
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  const errs = [];
  if (/NaN|undefined|Infinity/.test(html)) errs.push("NaN/undefined/Infinity in the page");
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const code = html.split("<script>\nwindow.__timelines")[1].split("</script>")[0];
  const calls = [];
  const rec = (kind) => (sel, ...a) => { calls.push({ kind, sel, a }); return tl; };
  const tl = { fromTo: rec("fromTo"), to: rec("to"), set: rec("set"), seek() {} };
  const mk = () => ({ dataset: { to: "1", dec: "0", full: "x" }, textContent: "", className: "", appendChild() {} });
  const el = mk();
  const doc = { querySelector: (s) => (ids.has(s.replace(/^#/, "").split(/[ .:]/)[0]) ? el : null), querySelectorAll: () => [], createElement: mk };
  const gsapStub = { timeline: () => tl, set: (sel, v) => calls.push({ kind: "gset", sel, a: [v] }) };
  try { new Function("window", "gsap", "document", "window.__timelines" + code)({}, gsapStub, doc); } catch (e) { errs.push("script: " + e.message); }
  for (const c of calls) {
    if (typeof c.sel === "string" && c.sel.startsWith("#")) {
      const idd = c.sel.slice(1).split(/[ .:,]/)[0];
      if (!ids.has(idd)) errs.push(`missing target ${c.sel}`);
    }
    const at = c.a[c.a.length - 1];
    if (c.kind !== "gset" && typeof at === "number" && (at < -0.01 || at > r.total + 0.01)) errs.push(`time ${at} outside 0-${r.total} for ${c.sel}`);
    for (const v of c.a || []) if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (typeof x === "number" && !Number.isFinite(x)) errs.push(`${k} not a number on ${c.sel}`);
  }
  // element boxes (left/top/width/height) must sit inside the frame and above the subtitle band
  for (const m of html.matchAll(/class="([^"]*)" style="left:(-?[\d.]+)px;top:(-?[\d.]+)px;width:([\d.]+)px;height:([\d.]+)px/g)) {
    if (/\bup\b/.test(m[1])) continue; // orbit satellites are placed inside their ring
    const [l, t, w, h] = m.slice(2).map(Number);
    // v16: stage moved to the frame centre (420-1250); captions start at 1420, so boxes end by 1390
    if (l < 40 || l + w > 1040 || t < 270 || t + h > 1390) errs.push(`box outside stage: left ${l} top ${t} w ${w} h ${h}`);
  }
  for (const m of html.matchAll(/class="lbl" id="[^"]+" style="left:(-?[\d.]+)px;top:(-?[\d.]+)px;width:([\d.]+)px/g)) {
    const [l, t, w] = m.slice(1).map(Number);
    if (l < 60 || l + w > 1020 || t > 1270) errs.push(`label outside stage: left ${l} top ${t} w ${w}`);
  }
  // every scene must carry a picture (logo/icon svg or a diagram), not only words
  const scenes = html.split('<div class="scene"').slice(1);
  scenes.forEach((s, i) => { if (!/<svg|class="bar|class="phone|class="giant/.test(s)) errs.push(`scene ${i} has no visual element`); });
  if (!r.sfx.length) errs.push("no sound effects planned");
  console.log(`${name}: style=${r.style} (${r.variant}) total=${r.total}s scenes=${scenes.length} calls=${calls.length} sfx=${r.sfx.length} ${errs.length ? "FAIL\n  " + [...new Set(errs)].slice(0, 20).join("\n  ") : "OK"}`);
  return { bad: errs.length, style: r.style };
}

const out = process.argv[2] || path.join(require("os").tmpdir(), "v10-test");
const avoid = [];
let bad = 0;
for (const [name, spec] of Object.entries(S)) {
  const r = check("v10_" + name, { ...spec, avoid: [...avoid] }, out);
  bad += r.bad;
  if (avoid.includes(r.style)) { console.log("style repeated:", r.style); bad++; }
  avoid.push(r.style);
}
process.exit(bad ? 1 : 0);
