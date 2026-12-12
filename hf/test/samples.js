// Two sample reels used by the offline check and by the n8n test render (no voice; captions are fake timings).
const words = (lines, starts) => lines.flatMap((l, k) => {
  const ws = l.split(/\s+/), a = starts[k], b = starts[k + 1] ?? a + 3, d = (b - a - 0.3) / ws.length;
  return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.03).toFixed(3) }));
});
const secs = (sc) => { let t = 0; return sc.map((s) => { const a = t; t += s.sec; return a; }); };

const EN = {
  page: "EN", template: "data", seed: 3, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.2, text: "Meta cut your reach by [38%]", value: 38, suffix: "%" },
    { type: "chart", sec: 4, title: "Avg Reels reach per post", values: [12, 9.5, 7.4, 5.8], labels: ["Jan", "Apr", "Jul", "Oct"], unit: "k", highlight: 3, note: "Down every quarter" },
    { type: "chart", kind: "line", sec: 3.6, title: "Watch time decides reach", values: [20, 26, 41, 63], labels: ["1s", "3s", "5s", "10s"], unit: "%", highlight: 3 },
    { type: "stat", sec: 3, label: "Reels that get shared", value: 72, suffix: "%" },
    { type: "compare", sec: 3.4, title: "What to change", before: { label: "Old", text: "Long intro, logo first" }, after: { label: "New", text: "Answer in the first second" } },
    { type: "end", sec: 2, cue: "Send this to your [ad team]" },
  ],
};
EN.captions = words(["Meta cut your reach by 38 percent.", "Average reach fell from 12k to 5.8k this year.", "Reach follows watch time past five seconds.", "72 percent of shared reels hook in one second.", "So drop the logo intro and answer first.", "Send this to your ad team."], secs(EN.scenes));

const BN = {
  page: "BN", template: "howto", seed: 1, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.2, style: "strike", wrong: "বুস্ট বাটন", text: "৩ ধাপে [সঠিক] অ্যাড চালান" },
    { type: "steps", sec: 5.2, title: "সেটআপের ধাপ", items: ["পিক্সেল বসান", "কাস্টম অডিয়েন্স বানান", "৩টা ক্রিয়েটিভ টেস্ট করুন", "৫ দিন পর বাজেট বাড়ান"] },
    { type: "checklist", sec: 3.6, title: "চালুর আগে দেখুন", items: ["ল্যান্ডিং পেজ দ্রুত খোলে", "অফার এক লাইনে পরিষ্কার"] },
    { type: "progress", sec: 3, title: "বাজেট ভাগ", left: "টেস্ট", right: "স্কেল", value: 30 },
    { type: "punch", sec: 1.8, words: ["আগে", "টেস্ট,", "পরে", "খরচ"] },
    { type: "end", sec: 2, cue: "যে বুস্ট করে তাকে [পাঠান]" },
  ],
};
BN.captions = words(["বুস্ট বাটন না, ৩ ধাপে সঠিক অ্যাড চালান।", "প্রথমে পিক্সেল বসান, তারপর অডিয়েন্স বানান, ক্রিয়েটিভ টেস্ট করুন, আর পাঁচ দিন পর বাজেট বাড়ান।", "চালুর আগে পেজ আর অফার দেখে নিন।", "বাজেটের ৩০ ভাগ টেস্টে রাখুন।", "আগে টেস্ট, পরে খরচ।", "যে বুস্ট করে তাকে পাঠান।"], secs(BN.scenes));

module.exports = { EN, BN };
