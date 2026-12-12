// Offline check for hf/explainer.js (no browser needed): builds sample reels and runs their timeline code
// against a recording stub, then checks that every target exists, every time is inside the reel, and no
// number is NaN. Run: node hf/test/explainer_test.js [outdir]
const fs = require("fs");
const path = require("path");
const { build } = require("../explainer");

const { EN, BN } = require("./samples");

function check(name, spec, out) {
  const dir = path.join(out, name);
  const r = build(spec, dir, { noAssets: true });
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  const errs = [];
  if (/NaN|undefined|Infinity/.test(html)) errs.push("NaN/undefined/Infinity in the page");
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
  const code = html.split("<script>")[1].split("</script>")[0];
  const calls = [];
  const rec = (kind) => (sel, ...a) => { calls.push({ kind, sel, a }); return tlStub; };
  const tlStub = { fromTo: rec("fromTo"), to: rec("to"), set: rec("set"), call: (fn, p, at) => { calls.push({ kind: "call", at }); return tlStub; }, seek() {} };
  const el = { dataset: { to: "1", dec: "0" }, textContent: "" };
  const doc = { querySelector: (s) => (ids.has(s.replace(/^#/, "").split(/[ .:]/)[0]) ? el : null) };
  const gsapStub = { timeline: () => tlStub, set: (sel, v) => calls.push({ kind: "gset", sel, a: [v] }) };
  try { new Function("window", "gsap", "document", code)({}, gsapStub, doc); } catch (e) { errs.push("script: " + e.message); }
  for (const c of calls) {
    if (typeof c.sel === "string" && c.sel.startsWith("#")) {
      const idd = c.sel.slice(1).split(/[ .:]/)[0];
      if (!ids.has(idd)) errs.push(`missing target ${c.sel}`);
    }
    const at = c.kind === "call" ? c.at : c.a[c.a.length - 1];
    if (c.kind !== "gset" && c.kind !== "set" && typeof at === "number" && (at < 0 || at > r.total + 0.01)) errs.push(`time ${at} outside 0-${r.total} for ${c.sel}`);
    for (const v of c.a || []) if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (typeof x === "number" && !Number.isFinite(x)) errs.push(`${k} not a number on ${c.sel}`);
  }
  // every scene's text must stay in the safe column and above 1330 px
  for (const m of html.matchAll(/style="left:(-?[\d.]+)px;width:(-?[\d.]+)px;top:(-?[\d.]+)px/g)) {
    const [l, w, t] = m.slice(1).map(Number);
    if (l < 100 || l + w > 980 || t < 240 || t > 1330) errs.push(`box out of safe area: left ${l} width ${w} top ${t}`);
  }
  console.log(`${name}: template=${r.template} variant=${r.variant} total=${r.total}s calls=${calls.length} ${errs.length ? "FAIL\n  " + [...new Set(errs)].join("\n  ") : "OK"}`);
  return errs.length;
}

const out = process.argv[2] || path.join(require("os").tmpdir(), "explainer-test");
const bad = check("en_data", EN, out) + check("bn_howto", BN, out);
process.exit(bad ? 1 : 0);
