// v29: brand lookup, line shares with digits, and the shrink rule. node hf/test/v29_test.js
const assert = require("assert"), A = require("../assets"), { shrink } = require("../layoutfix");
assert.equal(A.element("কার্ড ছাড়া [৩ ফ্রি] AI").kind, "idea");
assert.equal(A.element("Shopify").kind, "brand");
assert.ok(A.brandText("ElevenLabs") && A.brandText("Google AI Studio") && A.brandText("n8n"));
assert.ok(!A.brandText("Target") && !A.brandText("Free plan") && !A.brandText("আগে ফ্রি"));
assert.equal(shrink({ l: 100, r: 980, fs: 100 }), null);
const f = shrink({ l: -4, r: 1115, fs: 170 }); assert.ok(f < 170 && f >= 34 && (1119 / 2) * (f / 170) <= 494);
// v30: an opener is on screen at frame zero, and a rolling counter is not shown as "00"
const fs = require("fs"), dir = fs.mkdtempSync(require("path").join(require("os").tmpdir(), "op-"));
const { build } = require("../build10"), cta = { type: "end", sec: 3, text: "Try it" };
const from = (sc, id) => { build({ page: "EN", scenes: [sc, cta] }, dir); return fs.readFileSync(dir + "/index.html", "utf8").split(`fromTo("#s0${id}",`)[1].split("}")[0]; };
assert.ok(from({ type: "terminal", sec: 3, lines: ["npm i"] }, "w").includes("opacity:1"));
assert.ok(from({ type: "notify", sec: 3, items: [{ app: "News", title: "Hi" }] }, "n0").includes("opacity:1"));
assert.ok(from({ type: "counter", sec: 3, to: 37, label: "days left" }, "g").includes("opacity:0"));
console.log("v30 ok");
