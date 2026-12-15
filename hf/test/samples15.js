// v16 kinetic text check (Dec 15 2026, Abir's pick "Sharp + skill + kinetic"): the key word huge with a glow,
// connecting words tiny, a pill underneath, blur-in on the spoken word; stacked notifications; stripe wipe.
// Test only, never published. No voice: caption timings are spread over each scene.
const words = (lines, starts, scenes) => lines.flatMap((l, k) => {
  const ws = l.split(/\s+/), a = starts[k], b = starts[k] + scenes[k].sec, d = (b - a - 0.35) / ws.length;
  return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
});
const secs = (sc) => { let t = 0; return sc.map((s) => { const a = t; t += s.sec; return a; }); };
const withCaps = (spec, lines) => ({ ...spec, captions: words(lines, secs(spec.scenes), spec.scenes) });

const kin_en = withCaps({
  page: "EN", handle: "@adcodelab", style: { trans: 1 },
  scenes: [
    { type: "kinetic", sec: 3.2, beats: [{ small: "Stop boosting", big: "POSTS", say: "posts" }, { small: "start running", big: "ADS", sub: "with a real goal", say: "ads" }] },
    { type: "logos", sec: 3.4, brands: [{ brand: "meta", text: "Ads Manager" }, { icon: "bullseye", text: "Sales goal" }], label: "Pick the goal first" },
    { type: "kinetic", sec: 3, beats: [{ small: "Boosts optimise for", big: "LIKES", say: "likes" }, { small: "Campaigns optimise for", big: "SALES", say: "sales" }] },
    { type: "notify", sec: 4.2, brand: "shopify", app: "Shopify", items: [{ title: "New order #1043", text: "$129.00 from Chicago" }, { title: "New order #1044", text: "$84.50 from Austin" }, { title: "New order #1045", text: "$212.00 from Denver" }] },
    { type: "kinetic", sec: 3, big: "2026", small: "the boost button is a trap in", sub: "test it yourself", say: "2026" },
    { type: "end", sec: 2.6, cue: "Full setup [in comments]" },
  ],
}, ["Stop boosting posts. Start running ads.", "In Ads Manager, pick the sales goal first.", "Boosts chase likes. Campaigns chase sales.", "That's how orders start coming in.", "In 2026 the boost button is a trap.", "Full setup in the comments."]);

const kin_bn = withCaps({
  page: "BN", handle: "@adcodelab", style: { trans: 3 },
  scenes: [
    { type: "kinetic", sec: 3.2, beats: [{ small: "বুস্ট না করে", big: "ক্যাম্পেইন", sub: "চালান", say: "ক্যাম্পেইন" }] },
    { type: "kinetic", sec: 3.4, beats: [{ small: "বুস্ট খোঁজে", big: "লাইক", say: "লাইক" }, { small: "ক্যাম্পেইন খোঁজে", big: "বিক্রি", say: "বিক্রি" }] },
    { type: "points", sec: 4.4, items: [{ icon: "bullseye", text: "সেলস গোল বেছে নিন" }, { icon: "busts-in-silhouette", text: "সঠিক অডিয়েন্স" }, { icon: "chart-increasing", text: "৩ দিন টেস্ট" }] },
    { type: "kinetic", sec: 3, big: "৫০০ টাকা", small: "দিনে মাত্র", sub: "দিয়েই শুরু", say: "৫০০" },
    { type: "end", sec: 2.6, cue: "পুরো সেটআপ [কমেন্টে]" },
  ],
}, ["বুস্ট না করে ক্যাম্পেইন চালান।", "বুস্ট খোঁজে লাইক, ক্যাম্পেইন খোঁজে বিক্রি।", "সেলস গোল, সঠিক অডিয়েন্স, আর তিন দিন টেস্ট।", "দিনে মাত্র ৫০০ টাকা দিয়েই শুরু করা যায়।", "পুরো সেটআপ কমেন্টে।"]);

module.exports = { kin_en, kin_bn };
