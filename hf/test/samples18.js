// v18 director-rules samples (Dec 15 2026, Abir asked "আমাকে কিছু স্যাম্পল দাও"). Test only, never published.
// bn_tool, en_news and bn_news are the scene plans Gemini wrote under the draft v18 rules in the read-only n8n test
// (execution 46871), copied as they came. en_howto is hand-made from the same Google post to show the v18 how_to
// order with the two-word kinetic opener, which the test posts did not need. No voice: caption timings are spread
// over each scene, so word sync is approximate.
const words = (lines, scenes) => {
  let t = 0;
  return lines.flatMap((l, k) => {
    const a = t, sec = scenes[k].sec; t += sec;
    const ws = String(l).split(/\s+/).filter(Boolean), d = (sec - 0.35) / ws.length;
    return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
  });
};
const reel = (page, scenes, voiceover, style) => ({ page, handle: "@adcodelab", template: "v10", scenes, captions: words(voiceover, scenes), ...(style ? { style } : {}) });

// BN-3-20261215, tool_demo (passed every v18 check)
const bn_tool = reel("BN", [
  { type: "hook", sec: 3, text: "সাবস্ক্রিপশন ছাড়াই\n[ব্যাকগ্রাউন্ড রিমুভ]", brand: "github" },
  { type: "proof", sec: 8, kind: "repo", repo: "danielgatis/rembg" },
  { type: "terminal", sec: 6, send: true, title: "rembg কমান্ড", lines: [
    { cmd: "pip install \"rembg[cpu,cli]\"", note: "পিসিতে ইনস্টল করতে" },
    { cmd: "rembg p -w in out", note: "অটো কাটবে" },
    { cmd: "rembg p -dc in out", note: "কিনারার রঙ সাফ" }] },
  { type: "logos", sec: 5, label: "যাতে চলে", brands: [{ brand: "python", text: "Python" }, { brand: "docker", text: "Docker" }, { icon: "robot", text: "CLI" }] },
  { type: "points", sec: 6, items: [{ text: "পুরো ফোল্ডারের ব্যাকগ্রাউন্ড মুছুন", icon: "folder" }, { text: "এমআইটি লাইসেন্সে একদম ফ্রি", icon: "light bulb" }] },
  { type: "end", sec: 3, cue: "আপনি দিনে কয়টা ছবি এডিট করেন?" },
], ["প্রোডাক্ট ছবির ব্যাকগ্রাউন্ড কাটতে আর সাবস্ক্রিপশন লাগবে না।", "গিটহাবে ছাব্বিশ দশমিক দুই কে স্টার পাওয়া রিমবিজি আপনার পিসিতেই কাজ করে।", "টার্মিনালে কমান্ড দিয়ে পুরো ফোল্ডারের ছবি স্বয়ংক্রিয়ভাবে কাটুন।", "টুলটি পাইথন কিংবা ডকার দিয়ে সরাসরি চালানো যায়।", "টুলটি এমআইটি লাইসেন্সে একদম ফ্রি ও সুরক্ষিত।", "আপনি দিনে কয়টা প্রোডাক্ট ছবি এডিট করেন?"]);

// EN-3-20261214, news (order and screenshot right; 3 labels and 3 voice lines were over the limits, kept as written)
const en_news = reel("EN", [
  { type: "hook", sec: 3, text: "Local Google Ads reach\n[outside your city]", brand: "google ads" },
  { type: "proof", sec: 7, url: "https://support.google.com/google-ads/answer/1722038?hl=en", find: "By default, location targeting includes both physical locations and locations of interest", label: "Google Ads Help" },
  { type: "compare", sec: 5, before: { label: "Presence or Interest", text: "Shows ads to people outside your area", brand: "google ads" }, after: { label: "Presence", text: "Takes two minutes to switch", brand: "google ads" } },
  { type: "flow", sec: 5, items: [{ text: "Search", brand: "google ads" }, { text: "Display", brand: "google ads" }, { text: "Demand Gen", brand: "google ads" }] },
  { type: "steps", sec: 6, title: "Switch to Presence", items: ["Open Campaigns and Settings", "Open Locations drop down", "Switch to Presence and save"], send: true },
  { type: "punch", sec: 3, words: ["Check", "Location", "Settings"] },
  { type: "end", sec: 3, cue: "Are your campaigns on Presence or default?" },
], ["If you run local Google Ads, check this default location setting today.", "Google Ads Help confirms location targeting includes physical locations and locations of interest by default.", "Google defaults Search, Display, and Demand Gen to Presence or Interest, showing ads to people outside your area.", "Switching to Presence takes two minutes.", "Open Campaigns in the left menu, open the Locations drop down panel, switch to Presence, and click Save.", "Check your location settings today.", "Are your campaigns on Presence or default?"]);

// BN-5-20261215, news (Meta help page screenshot; the code check could not find the line on that page)
const bn_news = reel("BN", [
  { type: "hook", sec: 3, brand: "meta", text: "Creative fatigue\nমানেই [২ গুণ খরচ]" },
  { type: "proof", sec: 7, url: "https://www.facebook.com/business/help/1346816142327858", find: "When cost per result is more than or equal to twice as much", label: "Meta Business Help Center" },
  { type: "counter", sec: 4, value: 2, suffix: "x", label: "Cost Per Result বৃদ্ধি", icon: "warning" },
  { type: "compare", sec: 6, before: { label: "Creative limited", text: "খরচ বাড়লেও এখনো দুই গুণের নিচে", brand: "meta" }, after: { label: "Creative fatigue", text: "খরচ আগের চেয়ে দুই গুণ বা বেশি", icon: "warning" } },
  { type: "points", sec: 6, send: true, items: [{ text: "পুরোনো অ্যাড না থামিয়ে নতুন ভিজ্যুয়াল", icon: "light bulb" }, { text: "অডিয়েন্স সাইজ কিছুটা বড় করা", icon: "rocket" }, { text: "অন্য ক্যাম্পেইনে ছবি কপি না করা", icon: "warning" }] },
  { type: "punch", sec: 4, words: ["ডুপ্লিকেট", "নয়", "ভিন্ন", "ক্রিয়েটিভ"] },
  { type: "end", sec: 3, cue: "আপনার কি দুই গুণ খরচ হচ্ছে?" },
], ["মেটা অ্যাডসে ক্রিয়েটিভ ফ্যাটিগ মানেই খরচ দ্বিগুণ।", "মেটার বিজনেস হেল্প সেন্টার সরাসরি এই নিয়মের ব্যাখ্যা দিয়েছে।", "আগের অ্যাডের চেয়ে খরচ দুই গুণ বাড়লেই এই স্ট্যাটাস আসে।", "খরচ বাড়তে শুরু করলে ক্রিয়েটিভ লিমিটেড আর দ্বিগুণ হলে ক্রিয়েটিভ ফ্যাটিগ দেখায়।", "পুরোনো অ্যাড চালু রেখেই নতুন ভিজ্যুয়াল দিন আর অডিয়েন্স সাইজ বড় করুন।", "ক্যাম্পেইন ডুপ্লিকেট করলে ফ্যাটিগ কাটে না, প্রয়োজন একদম নতুন ক্রিয়েটিভ।", "আপনার ক্যাম্পেইনেও কি খরচ দ্বিগুণ হচ্ছে?"]);

// hand-made: the same Google post as a v18 how_to with the two-word kinetic opener
const en_howto = reel("EN", [
  { type: "kinetic", sec: 3.2, beats: [{ small: "Your local ads show", big: "OUTSIDE", say: "outside" }, { small: "fix it in", big: "2 MIN", sub: "Presence only", say: "two" }] },
  { type: "flow", sec: 5, items: [{ text: "Open Campaigns", brand: "google ads" }, { text: "Open Locations", icon: "map" }, { text: "Pick Presence", icon: "bullseye" }, { text: "Click Save", icon: "check mark" }] },
  { type: "proof", sec: 7, url: "https://support.google.com/google-ads/answer/1722038?hl=en", find: "By default, location targeting includes both physical locations and locations of interest", label: "Google Ads Help" },
  { type: "checklist", sec: 5, title: "Check every campaign", items: ["Search", "Display", "Demand Gen"], send: true },
  { type: "punch", sec: 3, words: ["Local", "means", "local"] },
  { type: "end", sec: 2.6, cue: "Which setting is yours on?" },
], ["Your local ads show outside your city, and you fix it in two minutes.", "Open Campaigns, open Locations, pick Presence, then click Save.", "Google Ads Help says targeting includes locations of interest by default.", "Check Search, Display and Demand Gen campaigns.", "Local should mean local.", "Which setting is yours on?"]);

module.exports = { bn_tool, en_news, bn_news, en_howto };
