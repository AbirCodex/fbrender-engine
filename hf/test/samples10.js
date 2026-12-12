// Three v10 sample reels for the visual check (no voice; caption timings are spread over each scene).
// Each one uses the scene kinds a director would pick for its post type, and passes the previous reels' style
// fingerprints in `avoid`, the way the live system will, so the three never share a look.
const words = (lines, starts, scenes) => lines.flatMap((l, k) => {
  const ws = l.split(/\s+/), a = starts[k], b = starts[k] + scenes[k].sec, d = (b - a - 0.35) / ws.length;
  return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
});
const secs = (sc) => { let t = 0; return sc.map((s) => { const a = t; t += s.sec; return a; }); };
const withCaps = (spec, lines) => ({ ...spec, captions: words(lines, secs(spec.scenes), spec.scenes) });

// AI news explainer (like the "Meta ads plugin" reference): logos, a hub, a chat screen
const A = withCaps({
  page: "EN", template: "v10", seed: 11, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.4, brand: "claude", text: "Claude now runs your [Meta ads]" },
    { type: "connect", sec: 3.6, from: { brand: "claude", text: "Claude" }, to: { brand: "meta", text: "Ads Manager" }, label: "One connector, full account access" },
    { type: "orbit", sec: 4.2, center: { brand: "claude" }, count: 7, items: [{ icon: "magnifying-glass-tilted-left" }, { icon: "money-bag" }, { icon: "bullseye" }, { icon: "bar-chart" }, { icon: "busts-in-silhouette" }, { icon: "light-bulb" }, { icon: "test-tube" }], label: "7 agents on one account" },
    { type: "chat", sec: 4.2, app: "claude", question: "Why did my CPA jump this week?", answer: ["Frequency hit 4.1 on your best ad set", "Two creatives are fatigued", "Move 20% budget to the new hook"] },
    { type: "points", sec: 4, items: [{ icon: "magnifying-glass-tilted-left", text: "Audits in 2 minutes" }, { icon: "money-bag", text: "Finds wasted spend" }, { icon: "warning", text: "You still approve changes" }] },
    { type: "end", sec: 2.2, cue: "Follow for the [setup guide]" },
  ],
}, ["Claude can now run your Meta ads.", "It connects straight to Ads Manager.", "Seven agents work on one account at once.", "Ask why your CPA jumped and it shows you.", "Audits take two minutes, but you still approve every change.", "Follow for the setup guide."]);

// Bangla how-to: process flow, counter, myth
const B = withCaps({
  page: "BN", template: "v10", seed: 23, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.4, icon: "rocket", wrong: "বুস্ট বাটন", text: "৩ ধাপে [সঠিক] অ্যাড চালান" },
    { type: "logos", sec: 3.2, brands: [{ brand: "facebook", text: "ফেসবুক" }, { brand: "instagram", text: "ইনস্টাগ্রাম" }, { brand: "whatsapp", text: "হোয়াটসঅ্যাপ" }], label: "একই অ্যাডে তিন জায়গায় মানুষ" },
    { type: "flow", sec: 5.4, items: [{ icon: "gear", text: "পিক্সেল বসান" }, { icon: "busts-in-silhouette", text: "অডিয়েন্স বানান" }, { icon: "test-tube", text: "৩টা ক্রিয়েটিভ টেস্ট" }, { icon: "chart-increasing", text: "৫ দিন পর বাজেট বাড়ান" }] },
    { type: "counter", sec: 3.2, value: 30, suffix: "%", icon: "money-bag", label: "বাজেটের এই অংশ শুধু টেস্টে" },
    { type: "myth", sec: 3.6, wrong: "বেশি বাজেট দিলেই বেশি বিক্রি", right: "আগে কোন অ্যাড কাজ করে সেটা খুঁজুন" },
    { type: "end", sec: 2.2, cue: "যে বুস্ট করে তাকে [পাঠান]" },
  ],
}, ["বুস্ট বাটন না, ৩ ধাপে সঠিক অ্যাড চালান।", "একটা অ্যাড ফেসবুক, ইনস্টাগ্রাম আর হোয়াটসঅ্যাপে যায়।", "পিক্সেল বসান, অডিয়েন্স বানান, তিনটা ক্রিয়েটিভ টেস্ট করুন, পাঁচ দিন পর বাজেট বাড়ান।", "বাজেটের ৩০ ভাগ শুধু টেস্টে রাখুন।", "বেশি বাজেট মানেই বেশি বিক্রি না।", "যে বুস্ট করে তাকে পাঠান।"]);

// Data comparison: chart, compare, counter
const C = withCaps({
  page: "EN", template: "v10", seed: 37, handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.4, value: "38", suffix: "%", text: "Your Reels reach [dropped]. Here's why" },
    { type: "chart", sec: 4.2, icon: "chart-decreasing", title: "Avg Reels reach per post", values: [12, 9.5, 7.4, 5.8], labels: ["Jan", "Apr", "Jul", "Oct"], unit: "k", highlight: 3, note: "Down every quarter" },
    { type: "compare", sec: 4, left: { brand: "google ads", label: "Search", text: "People already looking" }, right: { brand: "meta", label: "Reels", text: "You must stop the scroll" } },
    { type: "counter", sec: 3.2, value: 3, suffix: "s", icon: "stopwatch", label: "Time you get before they swipe" },
    { type: "points", sec: 4, items: [{ icon: "eye", text: "Show the answer in frame one" }, { icon: "speaker-high-volume", text: "Make it work on mute" }, { icon: "link", text: "End with a reason to share" }] },
    { type: "end", sec: 2.2, cue: "Send this to your [ad team]" },
  ],
}, ["Your Reels reach dropped 38 percent. Here's why.", "Average reach fell from 12k to 5.8k this year.", "On Google people are already searching. On Reels you have to stop them.", "You get about three seconds.", "Answer in frame one, work on mute, give a reason to share.", "Send this to your ad team."]);

module.exports = { A, B, C };
