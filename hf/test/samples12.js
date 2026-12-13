// Proof-scene sample reels, round 3 (plan fb-engine/reel-proof-plan-v12.md, Dec 13 2026): 30-35 s each, the length
// Abir asked for. No voice: caption timings are spread over each scene. Facts come from the pages themselves
// (xtool repo About + README command list; Google Ads Help "About responsive search ads").
const words = (lines, starts, scenes) => lines.flatMap((l, k) => {
  const ws = l.split(/\s+/), a = starts[k], b = starts[k] + scenes[k].sec, d = (b - a - 0.35) / ws.length;
  return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
});
const secs = (sc) => { let t = 0; return sc.map((s) => { const a = t; t += s.sec; return a; }); };
const withCaps = (spec, lines) => ({ ...spec, captions: words(lines, secs(spec.scenes), spec.scenes) });

// EN, arc R2 tool demo: GitHub repo as proof right after the hook, then the real commands
const repo = withCaps({
  page: "EN", template: "v10", seed: 51, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.6, brand: "github", text: "Build iPhone apps [without a Mac]" },
    { type: "proof", sec: 7.2, kind: "repo", repo: "xtool-org/xtool" },
    { type: "logos", sec: 3.6, brands: [{ icon: "penguin", text: "Linux" }, { brand: "microsoft", text: "Windows" }, { brand: "apple", text: "macOS" }], label: "Works on all three" },
    { type: "terminal", sec: 6, title: "xtool", lines: [{ cmd: "xtool setup", note: "get this machine ready for iOS" }, { cmd: "xtool new", note: "start a SwiftPM project" }, { cmd: "xtool dev", note: "build it and launch it" }] },
    { type: "compare", sec: 4.5, left: { label: "Xcode", brand: "apple", text: "Needs a Mac" }, right: { label: "xtool", icon: "hammer-and-wrench", text: "Linux, Windows or macOS" } },
    { type: "points", sec: 4.6, items: [{ icon: "package", text: "Builds iOS apps with SwiftPM" }, { icon: "mobile-phone", text: "Installs and launches them on your iPhone" }] },
    { type: "end", sec: 3, cue: "Send this to an [iOS dev friend]" },
  ],
}, ["You can build iPhone apps without a Mac.", "xtool calls itself a cross-platform Xcode replacement, and thousands of developers starred it.", "It runs on Linux, Windows and macOS.", "Three commands: setup, new, and dev to build and launch.", "Xcode needs a Mac. xtool does not.", "It builds with SwiftPM and installs the app on your iPhone.", "Send this to an iOS dev friend."]);

// BN, arc R1 news / fact: the official Google Ads Help page as proof
const page = withCaps({
  page: "BN", template: "v10", seed: 64, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.6, brand: "google ads", text: "Search অ্যাডে [১৫টা হেডলাইন] দিন" },
    { type: "proof", sec: 7.4, url: "https://support.google.com/google-ads/answer/7684791?hl=en", find: "you can provide up to 15 headlines and 4 descriptions" },
    { type: "counter", sec: 3.4, value: 15, icon: "pencil", label: "হেডলাইন, প্রতিটা ৩০ অক্ষরের মধ্যে" },
    { type: "flow", sec: 5.5, items: [{ icon: "pencil", text: "আপনি ১৫টা হেডলাইন লেখেন" }, { brand: "google ads", text: "Google মিলিয়ে অনেক কম্বিনেশন বানায়" }, { icon: "trophy", text: "সময়ের সাথে সেরাটা শিখে নেয়" }] },
    { type: "myth", sec: 4, wrong: "হেডলাইন যত কম, তত ভালো", right: "বেশি হেডলাইন দিলে Google বেশি কম্বিনেশন টেস্ট করতে পারে" },
    { type: "points", sec: 5.4, items: [{ icon: "light-bulb", text: "৫টা কিওয়ার্ড দিয়ে" }, { icon: "money-bag", text: "৫টা লাভের কথা" }, { icon: "megaphone", text: "২টা অ্যাকশনের ডাক" }] },
    { type: "end", sec: 3, cue: "পুরো প্রম্পট [কমেন্টে]" },
  ],
}, ["Search অ্যাডে ১৫টা হেডলাইন দেওয়া যায়।", "Google Ads Help পেজেই লেখা আছে, ১৫টা হেডলাইন আর ৪টা ডেসক্রিপশন।", "প্রতিটা হেডলাইন ৩০ অক্ষরের মধ্যে।", "Google এগুলো মিলিয়ে কম্বিনেশন বানায়, আর কোনটা ভালো চলে শিখে নেয়।", "তাই কম হেডলাইন দিলে টেস্টও কম হয়।", "কিওয়ার্ড, লাভ আর অ্যাকশন মিলিয়ে লিখুন।", "পুরো প্রম্পট কমেন্টে।"]);

module.exports = { repo, page };
