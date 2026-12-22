// v27 check (Dec 22 2026, Abir: "every reel starts the same, then points in the middle"): five post types, each with
// its own opener, middle and colour family, built only from facts already sourced in live rows. Test only, never
// published, no voice. Facts: news = BN-20261216-1341 (published), myth = EN-3-20261216 (Google Ads Help 9061546),
// github = EN-1-20261217 (TheMattBerman/meta-ads-kit README), howto = BN-5-20261222 (Google Ads Help 11182074,
// 16826168), mistake = BN-5-20261216 (Meta Business Help 938372127764391).
const words = (lines, scenes) => {
  let t = 0;
  return lines.flatMap((l, k) => {
    const a = t, sec = scenes[k].sec || 4; t += sec;
    const ws = String(l).split(/\s+/).filter(Boolean), d = (sec - 0.35) / ws.length;
    return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
  });
};
const spec = (page, post_type, look, scenes, vo) => ({ page, post_type, handle: "@adcodelab", engine: "hf", look, scenes, captions: words(vo, scenes) });

module.exports.news_bn = spec("BN", "news", "cinema", [
  { type: "notify", sec: 2.5, icon: "newspaper", app: "খবর", items: [{ title: "মার্কিন চিপ নিষেধাজ্ঞা", text: "এআই হার্ডওয়্যারে বদল" }, { title: "টেনসেন্ট ও আলিবাবা", text: "দেশীয় চিপের দিকে" }] },
  { type: "connect", sec: 3.5, from: { brand: "nvidia", label: "এনভিডিয়া বাজেট" }, to: { icon: "factory", label: "দেশীয় চিপ" } },
  { type: "orbit", sec: 4, center: { icon: "factory" }, label: "একই পথে", items: [{ icon: "office-building", text: "Tencent" }, { brand: "alibabacloud", text: "Alibaba" }, { brand: "bytedance", text: "ByteDance" }] },
  { type: "end", sec: 2, cue: "আপনার টিম কোন [এআই টুল] চালায়?" },
], [
  "মার্কিন চিপ নিষেধাজ্ঞার পরে এআই হার্ডওয়্যার বদলাচ্ছে টেনসেন্ট ও আলিবাবা।",
  "এনভিডিয়ার জন্য রাখা বাজেট এখন যাচ্ছে দেশীয় প্রযুক্তিতে।",
  "টেনসেন্ট, আলিবাবা এবং বাইটড্যান্স সবাই এই পথে হাঁটছে।",
  "আপনার টিম কোন এআই টুল চালায়?",
]);

module.exports.myth_en = spec("EN", "myth", "browser", [
  { type: "myth", sec: 3, wrong: "100% score means better ads", right: "Dismissing gets you 100% too" },
  { type: "shots", sec: 5.5, items: [{ url: "https://support.google.com/google-ads/answer/9061546?hl=en", find: "Your account can reach an optimization score of 100% by applying or dismissing all recommendations.", mark: "underline", label: "Google Ads Help" }] },
  { type: "versus", sec: 4, them: { label: "Apply all", points: ["Broad match swaps", "Higher budgets"] }, us: { label: "Review first", points: ["Fix real tracking", "Dismiss bad fits"] } },
  { type: "end", sec: 2, cue: "Score is [not] the goal" },
], [
  "A perfect Optimization Score does not mean better ads.",
  "Google's own Help Center says dismissing recommendations gets you to one hundred percent too.",
  "Apply all can swap in broad match and raise budgets, so review first.",
  "The score is not the goal.",
]);

module.exports.github_en = spec("EN", "github", "browser", [
  { type: "terminal", sec: 3, title: "meta-ads-kit", lines: ["git clone meta-ads-kit", "./install.sh"] },
  { type: "bars", sec: 3.5, before: { label: "Ads Manager", value: 20 }, after: { label: "Briefing", value: 2 }, suffix: " min" },
  { type: "orbit", sec: 4.5, center: { brand: "meta" }, items: [{ icon: "money-bag", text: "Spend pacing" }, { icon: "trophy", text: "Winners" }, { icon: "drop-of-blood", text: "Bleeders" }, { icon: "tired-face", text: "Creative fatigue" }] },
  { type: "end", sec: 2, cue: "Try [mock mode] first" },
], [
  "A free GitHub kit called Meta Ads Kit.",
  "It turns twenty minutes in Ads Manager into a two minute briefing.",
  "Spend pacing, winners, bleeders and creative fatigue, every morning.",
  "Try mock mode first.",
]);

module.exports.howto_bn = spec("BN", "howto", "paper", [
  { type: "counter", sec: 2.5, value: 60, suffix: " দিন", label: "ফেক ক্লিক তদন্তের সময়", icon: "magnifying-glass-tilted-left" },
  { type: "shots", sec: 5.5, items: [{ url: "https://support.google.com/google-ads/answer/16826168?hl=en", find: "Invalid Activity Credit Report is available for Search and Performance Max campaigns", mark: "Credit Report", label: "Google Ads Help" }] },
  { type: "steps", sec: 5, brand: "google ads", title: "৩ জায়গায় দেখুন", items: [{ icon: "bar-chart", text: "Columns > Invalid clicks" }, { icon: "page-facing-up", text: "Report Editor > Template" }, { icon: "credit-card", text: "Billing > Summary" }] },
  { type: "end", sec: 2, cue: "আজই [রিপোর্ট] খুলুন" },
], [
  "সন্দেহজনক ক্লিকের তদন্ত চাওয়া যায় ষাট দিনের মধ্যে।",
  "গুগলের নিজের পেজ বলছে, ক্রেডিট রিপোর্ট পাবেন Search আর Performance Max ক্যাম্পেইনে।",
  "Columns-এ Invalid clicks, Report Editor-এ টেমপ্লেট, আর Billing-এ ক্রেডিট দেখুন।",
  "আজই রিপোর্ট খুলুন।",
]);

module.exports.mistake_bn = spec("BN", "mistake", "clean", [
  { type: "versus", sec: 3, them: { label: "অনেকের ধারণা", points: ["Women দিলে শুধু নারীরা দেখবে"] }, us: { label: "আসল নিয়ম", points: ["বয়স ও জেন্ডার শুধু সাজেশন"] } },
  { type: "shots", sec: 5.5, items: [{ url: "https://www.facebook.com/business/help/938372127764391", find: "Suggestions don't always constrain your audience.", mark: "underline", label: "Meta Business Help Center" }] },
  { type: "orbit", sec: 4.5, center: { brand: "meta" }, label: "যা আসলেই লক থাকে", items: [{ icon: "round-pushpin", text: "Locations" }, { icon: "keycap-1", text: "Minimum age" }, { icon: "speech-balloon", text: "Languages" }, { icon: "no-entry", text: "Exclusions" }] },
  { type: "end", sec: 2, cue: "সাজেশন রাখাই [ভালো]?" },
], [
  "Women দিলেও মেটা পুরুষদের অ্যাড দেখাতে পারে।",
  "মেটার হেল্প সেন্টারেই লেখা আছে, এগুলো শুধু সাজেশন।",
  "শুধু লোকেশন, মিনিমাম এজ, ভাষা আর এক্সক্লুশন লক থাকে।",
  "আপনার পণ্যে সাজেশন রাখাই কি ভালো?",
]);
