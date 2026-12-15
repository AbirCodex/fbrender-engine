// v17 frame-audit check (Dec 15 2026, Abir's pick "renderer samples on GitHub"): the same two v16 reels, with the
// end line timed like a real voice (1.4 s) so the shorter end card shows, and a 3.6 s end scene from the director.
// Test only, never published. No voice: caption timings are spread over each scene.
const { kin_en, kin_bn } = require("./samples15.js");
const endFix = (spec) => {
  const scenes = spec.scenes.map((s) => (s.type === "end" ? { ...s, sec: 3.6 } : s));
  const S0 = scenes.slice(0, -1).reduce((a, s) => a + s.sec, 0);
  const caps = spec.captions.filter((w) => w.start < S0 - 0.05);
  const endWords = spec.captions.filter((w) => w.start >= S0 - 0.05).map((w) => w.text);
  const d = 1.4 / endWords.length;
  endWords.forEach((text, i) => caps.push({ text, start: +(S0 + 0.15 + i * d).toFixed(3), end: +(S0 + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
  return { ...spec, scenes, captions: caps };
};
const { A, B } = require("./samples10.js");
// plus two reels in the live director's shape (hook scene first) to check the hook scene's first 3 s
module.exports = { en: endFix(kin_en), bn: endFix(kin_bn), hook_en: A, hook_bn: B };
