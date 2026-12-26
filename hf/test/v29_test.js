// v29: brand lookup, line shares with digits, and the shrink rule. node hf/test/v29_test.js
const assert = require("assert"), A = require("../assets"), { shrink } = require("../layoutfix");
assert.equal(A.element("কার্ড ছাড়া [৩ ফ্রি] AI").kind, "idea");
assert.equal(A.element("Shopify").kind, "brand");
assert.ok(A.brandText("ElevenLabs") && A.brandText("Google AI Studio") && A.brandText("n8n"));
assert.ok(!A.brandText("Target") && !A.brandText("Free plan") && !A.brandText("আগে ফ্রি"));
assert.equal(shrink({ l: 100, r: 980, fs: 100 }), null);
const f = shrink({ l: -4, r: 1115, fs: 170 }); assert.ok(f < 170 && f >= 34 && (1119 / 2) * (f / 170) <= 494);
console.log("v29 ok");
