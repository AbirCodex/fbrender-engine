// Live-brief check (Dec 13 2026): briefs written in the live director's scene words (skill v8 06-visuals 2.6),
// no spec.template, so the server's new default (v10 + proof page) has to take them as they come today.
const words = (lines, scenes) => { let t = 0; return lines.flatMap((l, k) => {
  const ws = l.split(/\s+/), a = t, d = (scenes[k].sec - 0.35) / ws.length; t += scenes[k].sec;
  return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
}); };
const mk = (spec) => ({ ...spec, captions: words(spec.voiceover, spec.scenes) });

// EN: skill v8 gold post 1 (Meta originality update), visual exactly as the writer saves it
const live_en = mk({
  page: "EN", look: "cinema", handle: "@adcodelab",
  scenes: [{ type: "hook", sec: 2.4, text: "Captions don't make it\n[yours] anymore", style: "stack" }, { type: "shots", sec: 6, items: [{ url: "https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/", find: "Rewarding Original Creators on Facebook", mark: "underline", label: "Meta newsroom, Mar 13 2026" }] }, { type: "versus", sec: 3.5, them: { label: "Low-value edits", points: ["Captions on a repost", "Borders and speed"] }, us: { label: "Rewarded", points: ["You filmed it", "Your face or screen"] } }, { type: "checklist", sec: 3.5, send: true, title: "Before you post", items: ["Did I film it?", "Am I in it?", "What did I add?"] }, { type: "punch", sec: 2.5, words: ["Film", "it", "yourself"] }, { type: "end", sec: 2.2, cue: "One rough clip beats reposts" }],
  voiceover: ["Captions don't make a repost yours.", "Meta said it in its own newsroom.", "Borders, captions and speed changes count as low-value edits.", "Check these three before you post anything.", "Film it yourself, even if rough.", "One rough clip beats five reposts."],
});

// BN: old words only (stat, steps, statement, terminal-free), Google Ads Help facts
const live_bn = mk({
  page: "BN", look: "paper", handle: "@adcodelab",
  scenes: [{ type: "hook", sec: 2.4, text: "Search অ্যাডে\n[১৫টা হেডলাইন]", style: "stack" }, { type: "shots", sec: 6.5, items: [{ url: "https://support.google.com/google-ads/answer/7684791?hl=en", find: "The headline fields for responsive search ads support up to 30 characters", label: "Google Ads Help" }] }, { type: "stat", sec: 3.2, value: 30, suffix: " অক্ষর", label: "প্রতিটা হেডলাইনের সীমা" }, { type: "steps", sec: 4, send: true, title: "লেখার নিয়ম", items: ["৫টা কিওয়ার্ড দিয়ে", "৫টা লাভের কথা", "২টা অ্যাকশনের ডাক"] }, { type: "statement", sec: 2.8, text: "কম হেডলাইন মানে কম টেস্ট" }, { type: "end", sec: 2.2, cue: "পুরো প্রম্পট কমেন্টে" }],
  voiceover: ["Search অ্যাডে ১৫টা হেডলাইন দেওয়া যায়।", "প্রতিটা হেডলাইন ৩০ অক্ষর পর্যন্ত, Google নিজেই লিখেছে।", "তাই ছোট আর পরিষ্কার লিখুন।", "কিওয়ার্ড, লাভ আর অ্যাকশন মিলিয়ে লিখুন।", "কম হেডলাইন দিলে টেস্টও কম হয়।", "পুরো প্রম্পট কমেন্টে।"],
});

module.exports = { live_en, live_bn };
