// v19 check (Dec 15 2026): the live BN-5-20261215 reel's render got stuck twice for 41 min on renderer 7a87ae4 (logs
// lost when the container was replaced). This is its exact scene plan as W11 sent it ("directed": "kept", the
// director's plan failed twice), rendered without voice on GitHub to see whether the plan itself hangs. Test only.
const words = (lines, scenes) => {
  let t = 0;
  return lines.flatMap((l, k) => {
    const a = t, sec = scenes[k].sec; t += sec;
    const ws = String(l).split(/\s+/).filter(Boolean), d = (sec - 0.35) / ws.length;
    return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
  });
};
const scenes = [
  { type: "hook", sec: 3, text: "Creative fatigue মানেই খরচ [২ গুণ]", style: "punch" },
  { type: "shots", sec: 5, items: [{ url: "https://www.facebook.com/business/help/1346816142327858", find: "When cost per result is more than or equal to twice as much as ads you ran in the past, you will see a Creative fatigue status.", mark: "underline", label: "Meta Business Help Center" }] },
  { type: "stat", sec: 4, value: 2, suffix: "x", label: "আগের অ্যাডের চেয়ে cost per result" },
  { type: "compare", sec: 6, before: { label: "Creative limited", text: "খরচ আগের চেয়ে বেশি, তবে ২ গুণের নিচে" }, after: { label: "Creative fatigue", text: "খরচ আগের চেয়ে ২ গুণ বা তারও বেশি" } },
  { type: "steps", sec: 7, title: "সমাধানের ৩ উপায়", items: ["পুরোনো অ্যাড চালু রেখেই নতুন ভিন্ন অ্যাড যোগ", "অডিয়েন্স সাইজ বাড়িয়ে নতুন ক্রেতায় পৌঁছান", "একই ছবি অন্য ক্যাম্পেইনে কপি করা থামান"] },
  { type: "statement", sec: 5, text: "পেজের অন্য ক্যাম্পেইনের এক্সপোজারও Meta হিসাব করে" },
  { type: "end", sec: 4, cue: "পুরো চেকলিস্ট ও লিংক প্রথম কমেন্টে" },
];
const vo = ["ক্রিয়েটিভ ফ্যাটিগ দেখা মানেই খরচ দ্বিগুণ।", "মেটা হেল্প সেন্টারেই এই সরাসরি হিসাব দেওয়া আছে।", "আগের অ্যাডের চেয়ে খরচ দুই গুণ হলেই ফ্যাটিগ ওঠে।", "খরচ বাড়তে শুরু করলেই আগে ক্রিয়েটিভ লিমিটেড দেখায়।", "তখন পুরোনো অ্যাড বন্ধ না করে নতুন ভিজ্যুয়াল যোগ করুন।", "মনে রাখবেন, পেজের অন্য ক্যাম্পেইনের ভিউও মেটা হিসাব করে।", "সমাধানের পুরো ধাপ প্রথম কমেন্টে আছে।"];
module.exports = { bn5_live: { page: "BN", handle: "@adcodelab", engine: "hf", look: "cinema", scenes, captions: words(vo, scenes) } };
// v20 desktop screenshot check: the EN news sample from samples18 too (its proof is a Google Ads Help page)
module.exports.en_news = require("./samples18").en_news;
// v21 fault check: the rembg hook (dark GitHub mark on a dark tile) and the BN news reel (২x counter)
module.exports.bn_tool = require("./samples18").bn_tool;
module.exports.bn_news = require("./samples18").bn_news;
