// Proof-scene sample reels (plan fb-engine/reel-proof-plan-v12.md, Dec 13 2026). No voice: caption timings are
// spread over each scene. Facts come from the pages themselves (xtool README; Google Ads Help, RSA limits).
const words = (lines, starts, scenes) => lines.flatMap((l, k) => {
  const ws = l.split(/\s+/), a = starts[k], b = starts[k] + scenes[k].sec, d = (b - a - 0.35) / ws.length;
  return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
});
const secs = (sc) => { let t = 0; return sc.map((s) => { const a = t; t += s.sec; return a; }); };
const withCaps = (spec, lines) => ({ ...spec, captions: words(lines, secs(spec.scenes), spec.scenes) });

// EN, arc R2 tool demo: GitHub repo as proof right after the hook
const repo = withCaps({
  page: "EN", template: "v10", seed: 51, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.4, brand: "github", text: "Build iPhone apps [without a Mac]" },
    { type: "proof", sec: 4.2, kind: "repo", repo: "xtool-org/xtool" },
    { type: "logos", sec: 3.4, brands: [{ icon: "penguin", text: "Linux" }, { brand: "microsoft", text: "Windows" }, { brand: "apple", text: "macOS" }], label: "Works on all three" },
    { type: "points", sec: 4, items: [{ icon: "package", text: "Builds a SwiftPM package into an iOS app" }, { icon: "check-mark-button", text: "Signs and installs it on your iPhone" }] },
    { type: "end", sec: 2.2, cue: "Send this to an [iOS dev friend]" },
  ],
}, ["You can build iPhone apps without a Mac.", "xtool is open source, and thousands of developers starred it.", "It runs on Linux, Windows and macOS.", "It builds your Swift package into an iOS app, then signs and installs it.", "Send this to an iOS dev friend."]);

// BN, arc R1 news / fact: the official Google Ads Help page as proof
const page = withCaps({
  page: "BN", template: "v10", seed: 64, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.4, brand: "google ads", text: "Search অ্যাডে [১৫টা হেডলাইন] দিন" },
    { type: "proof", sec: 4.2, url: "https://support.google.com/google-ads/answer/7684791?hl=en", find: "you can provide up to 15 headlines and 4 descriptions" },
    { type: "counter", sec: 3, value: 15, icon: "pencil", label: "হেডলাইন, প্রতিটা ৩০ অক্ষরের মধ্যে" },
    { type: "points", sec: 3.8, items: [{ icon: "light-bulb", text: "৫টা কিওয়ার্ড দিয়ে" }, { icon: "money-bag", text: "৫টা লাভের কথা" }, { icon: "megaphone", text: "২টা অ্যাকশনের ডাক" }] },
    { type: "end", sec: 2.2, cue: "পুরো প্রম্পট [কমেন্টে]" },
  ],
}, ["Search অ্যাডে ১৫টা হেডলাইন দেওয়া যায়।", "Google Ads Help পেজেই এটা লেখা আছে।", "প্রতিটা হেডলাইন ৩০ অক্ষরের মধ্যে।", "কিওয়ার্ড, লাভ আর অ্যাকশন মিলিয়ে লিখুন।", "পুরো প্রম্পট কমেন্টে।"]);

module.exports = { repo, page };
