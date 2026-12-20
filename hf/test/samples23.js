// v23 check (Dec 17 2026, Abir "Build it" + "text goes outside the frame"): test only, never published, no voice.
// 1) two real live plans from Dec 16 (EN-3, BN-5) to look for text or elements that leave the frame;
// 2) two v17 short reels (15-22 s, moving first second, beat every 2-3 s, loop ending) with real facts from
//    EN-1-20261217 (TheMattBerman/meta-ads-kit README) and BN-4-20261217 (Meta Business Help Center 1292598407460746);
// 3) one stress reel with every text field near its skill limit.
const words = (lines, scenes) => {
  let t = 0;
  return lines.flatMap((l, k) => {
    const a = t, sec = scenes[k].sec || 4; t += sec;
    const ws = String(l).split(/\s+/).filter(Boolean), d = (sec - 0.35) / ws.length;
    return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
  });
};
const live = {"BN-20261216-1341": {"scenes": [{"type": "hook", "sec": 3, "text": "চিপ নিষেধাজ্ঞার [পরে] বদল", "style": "stack"}, {"type": "timeline", "title": "বাজেট পরিবর্তন", "items": ["মার্কিন নিষেধাজ্ঞা", "এনভিডিয়া বাজেট কম", "দেশীয় চিপ ব্যবহার"], "active": 2}, {"type": "compare", "before": {"label": "আগে", "text": "এনভিডিয়া চিপ নির্ভরতা"}, "after": {"label": "এখন", "text": "দেশীয় চিপ ও হার্ডওয়্যার"}}, {"type": "tiles", "title": "বড় কোম্পানি", "items": ["টেনসেন্ট", "আলিবাবা", "বাইটড্যান্স"]}, {"type": "end", "cue": "সোর্স কমেন্টে দেখুন"}], "voiceover": ["মার্কিন চিপ নিষেধাজ্ঞার পরে এআই হার্ডওয়্যার বদলাচ্ছে টেনসেন্ট ও আলিবাবা।", "আমেরিকার কড়াকড়ির কারণে টেক জায়ান্টগুলো তাদের কৌশল পাল্টাতে বাধ্য হলো।", "এনভিডিয়ার জন্য রাখা বাজেট এখন সরিয়ে নেওয়া হচ্ছে দেশীয় প্রযুক্তিতে।", "টেনসেন্ট, আলিবাবা এবং বাইটড্যান্স সবাই এই একই পথে হাঁটছে।", "পুরো আপডেট এবং সোর্স লিংক প্রথম কমেন্টে পেয়ে যাবেন।"]}, "BN-5-20261216": {"look": "clean", "scenes": [{"type": "hook", "sec": 3, "text": "Advantage+ বয়স ও জেন্ডার [লক থাকে না]", "style": "punch"}, {"type": "shots", "sec": 5, "items": [{"url": "https://www.facebook.com/business/help/938372127764391", "find": "You can suggest Age, Gender, Detailed targeting and Custom audiences to include. Suggestions don't always constrain your audience.", "mark": "underline", "label": "Meta Business Help Center"}]}, {"type": "versus", "sec": 6, "them": {"label": "অনেকের ধারণা", "points": ["Women দিলে শুধু নারীরাই অ্যাড দেখবে", "বয়স দিলে তার বাইরে টাকা যাবে না"]}, "us": {"label": "আসল নিয়ম", "points": ["বয়স ও জেন্ডার শুধু সাজেশন", "দরকার মনে করলে Meta বাইরেও দেখায়"]}}, {"type": "checklist", "sec": 6, "title": "যে ৪টা আসলেই লক থাকে", "items": ["Locations আর Languages", "Minimum age (সর্বনিম্ন বয়স)", "Custom audiences to exclude"]}, {"type": "steps", "sec": 6, "title": "লক করার ৩ ধাপ", "items": ["Further limit your audience-এ যান", "Age বা Gender কন্ট্রোল হিসেবে নিন", "Use as a suggestion আনচেক করুন"]}, {"type": "statement", "sec": 4, "text": "শুধু নির্দিষ্ট ক্রেতার পণ্যেই লক ব্যবহার করুন"}, {"type": "end", "sec": 4, "cue": "পুরো চেকলিস্ট ও লিংক প্রথম কমেন্টে"}], "voiceover": ["অ্যাডভান্টেজ প্লাসে বয়স আর জেন্ডার লক থাকে না।", "মেটার হেল্প সেন্টারেই পরিষ্কার লেখা আছে, এগুলো শুধু সাজেশন।", "নারীদের প্রোডাক্টে ওমেন দিলেও মেটা পুরুষদের অ্যাড দেখাতে পারে।", "শুধু লোকেশন, মিনিমাম এজ, ভাষা আর এক্সক্লুশন লক থাকে।", "লক করতে ফারদার লিমিট অপশনে গিয়ে সাজেশন বক্স আনচেক করুন।", "সবার কেনার মতো পণ্য হলে সাজেশন রাখাই ভালো।", "পুরো চেকলিস্ট আর লিংক প্রথম কমেন্টে আছে।"]}, "EN-3-20261216": {"look": "cinema", "scenes": [{"type": "hook", "sec": 3, "text": "Chasing 100% [Optimization Score] wastes budget", "style": "punch"}, {"type": "shots", "sec": 5, "items": [{"url": "https://support.google.com/google-ads/answer/9061546?hl=en", "find": "Your account can reach an optimization score of 100% by applying or dismissing all recommendations.", "mark": "underline", "label": "Google Ads Help"}]}, {"type": "compare", "sec": 6, "before": {"label": "THE MISTAKE", "text": "Clicking Apply all to chase 100%"}, "after": {"label": "THE TRUTH", "text": "Dismissing hits 100% without spending more"}}, {"type": "statement", "sec": 5, "text": "Optimization Score is not used by Quality Score"}, {"type": "steps", "sec": 6, "title": "Audit Recommendations Fast", "items": ["Open Recommendations in Google Ads", "Check Repairs for real tracking fixes", "Click X or Dismiss all on bad fits"]}, {"type": "checklist", "sec": 5, "title": "Never Blindly Apply", "items": ["Broad match keyword swaps", "Daily budget increases", "Bid strategy switches"]}, {"type": "end", "sec": 4, "cue": "Full checklist in the first comment"}], "voiceover": ["Chasing a perfect Optimization Score wastes real budget.", "Google's own Help Center admits dismissing hits one hundred percent too.", "Clicking Apply All can expand keywords and raise spend overnight.", "And Google confirms Optimization Score is not used by Quality Score.", "Open Recommendations, fix real tracking issues first, and dismiss the rest.", "Never auto-accept broad match swaps, budget hikes, or bid changes blindly.", "Save this and check the first comment."]}};
const spec = (page, look, scenes, vo, style) => ({ page, handle: "@adcodelab", engine: "hf", look, style, scenes, captions: words(vo, scenes) });

const en3 = live["EN-3-20261216"], bn5 = live["BN-5-20261216"];
module.exports.live_en3 = spec("EN", en3.look || "browser", en3.scenes, en3.voiceover);
module.exports.live_bn5 = spec("BN", bn5.look || "cinema", bn5.scenes, bn5.voiceover);

const enS = [
  { type: "kinetic", sec: 2, beats: [{ small: "20 min of Ads Manager", big: "2 MIN", sub: "free GitHub kit", say: "two" }] },
  { type: "shots", sec: 4.5, items: [{ url: "https://github.com/TheMattBerman/meta-ads-kit", find: "Replace 20 min of Ads Manager with a 2-min briefing.", mark: "underline", label: "GitHub: meta-ads-kit (MIT)" }] },
  { type: "terminal", sec: 3.5, title: "meta-ads-kit", lines: ["git clone meta-ads-kit", "./install.sh"] },
  { type: "tiles", sec: 3, send: true, title: "Your 2-min briefing", items: ["Spend pacing", "Winners", "Bleeders", "Creative fatigue"] },
  { type: "end", sec: 2, cue: "Read-only [first]" },
];
module.exports.v17_en_github = spec("EN", "browser", enS, [
  "Meta Ads check in two minutes.",
  "It's a free GitHub kit called Meta Ads Kit.",
  "Clone it, run the install, try mock mode first.",
  "Spend, winners, bleeders and tired ads, every morning.",
  "So your next Meta Ads check takes two minutes.",
], { trans: 1 });

const bnS = [
  { type: "notify", sec: 2.5, brand: "meta", app: "Events Manager", items: [{ title: "Automatic events", text: "৩০ দিন পর নিজে চালু" }, { title: "নতুন Purchase ইভেন্ট", text: "দাম আর কারেন্সি ছাড়া" }] },
  { type: "shots", sec: 4.5, items: [{ url: "https://www.facebook.com/business/help/1292598407460746", find: "Meta turns it on after 30 days' notice unless you opt out before then.", mark: "underline", label: "Meta Business Help Center" }] },
  { type: "kinetic", sec: 2.5, beats: [{ small: "অটো Purchase-এ", big: "দাম নেই", sub: "কারেন্সিও নেই", say: "দাম" }] },
  { type: "steps", sec: 3.5, send: true, title: "বন্ধ করার ৩ ধাপ", items: ["Events Manager > Datasets", "Settings > Event setup", "Automatic events অফ"] },
  { type: "end", sec: 2, cue: "আজই [চেক করুন]" },
];
module.exports.v17_bn_news = spec("BN", "cinema", bnS, [
  "পিক্সেলে নিজে নিজে ইভেন্ট চালু।",
  "মেটার হেল্প পেজ বলছে, ত্রিশ দিনের নোটিশেই চালু হবে।",
  "অটো পারচেজ ইভেন্টে দাম বা কারেন্সি থাকে না।",
  "ডেটাসেটস, সেটিংস, তারপর অটোমেটিক ইভেন্টস অফ করুন।",
  "নাহলে পিক্সেল নিজেই ইভেন্ট চালু করে দেবে।",
], { trans: 3 });

// stress: every text field at or near the skill's character limit (20-scenes.md §1)
const stS = [
  { type: "hook", sec: 2.5, style: "stack", brand: "google ads", text: "গুগল অ্যাডসে বাজেট নষ্ট\n[সার্চ টার্মে] লুকিয়ে" },
  { type: "kinetic", sec: 2.5, beats: [{ small: "অপ্টিমাইজেশন স্কোর ১০০%", big: "ভুল লক্ষ্য", sub: "আসল লক্ষ্য লাভ", say: "ভুল" }] },
  { type: "compare", sec: 3, before: { label: "আগের ক্যাম্পেইন সেটআপ", text: "ব্রড ম্যাচে সব সার্চ টার্মে খরচ হচ্ছিল প্রতিদিন" }, after: { label: "নতুন ক্যাম্পেইন সেটআপ", text: "নেগেটিভ কিওয়ার্ড দিয়ে শুধু কেনার ইচ্ছার সার্চে" } },
  { type: "checklist", sec: 3, title: "প্রতি সপ্তাহে যা দেখবেন", items: ["সার্চ টার্ম রিপোর্ট খুলুন", "অপ্রাসঙ্গিক শব্দ বাদ দিন", "কনভার্শন ছাড়া খরচ দেখুন"] },
  { type: "end", sec: 2, cue: "আপনার সবচেয়ে বড় [খরচের শব্দ]?" },
];
module.exports.stress_bn = spec("BN", "paper", stS, [
  "বাজেট নষ্ট হয় সার্চ টার্মে।",
  "অপ্টিমাইজেশন স্কোর একশো মানেই লাভ না।",
  "ব্রড ম্যাচ বনাম নেগেটিভ কিওয়ার্ড, তফাতটা দেখুন।",
  "প্রতি সপ্তাহে তিনটা জিনিস চেক করুন।",
  "আপনার সবচেয়ে বড় খরচের শব্দ কোনটা?",
], { trans: 2 });

// v24 check (Dec 20, Abir "make a reel and check it"): the live BN-5-20261220 plan, whose video check failed on a
// Malay help-page screenshot and on missing steps / checklist titles
const bn1220 = {"look":"browser","scenes":[{"type":"hook","sec":3.5,"style":"stack","brand":"Meta Ads","text":"আপনার অ্যাডের পাশেই\n[অন্য পেজের অ্যাড!]"},{"type":"punch","sec":3.5,"words":["বাই","ডিফল্ট","[চালু!]"]},{"type":"shots","sec":7.5,"items":[{"url":"https://www.facebook.com/business/help/1024826868233885","find":"Multi-advertiser ads may be turned on automatically for existing ads","mark":"turned on automatically","label":"Meta Business Help Center"}]},{"type":"versus","sec":5.5,"send":true,"them":{"label":"চালু থাকলে","points":["অন্য পেজের পাশে অ্যাড","ছবি ক্রপ হয়ে যেতে পারে"]},"us":{"label":"বন্ধ রাখলে","points":["অ্যাড থাকবে একাই ফ্রেমে","ডিজাইন থাকবে একদম ঠিক"]}},{"type":"steps","sec":6,"title":"Ads Manager-এ বন্ধের ৩ ধাপ","items":["১. Ad setup সেকশনে যান","২. বক্সের টিক তুলে দিন","৩. Publish বাটনে ক্লিক"]},{"type":"checklist","sec":5.5,"title":"বন্ধ করার আগে ২ কথা","items":["নতুন অ্যাডে আগে টিক তুলুন","চলতি অ্যাড এডিটে রি-রিভিউ"]},{"type":"end","sec":3,"cue":"আজ রাতেই Ad setup চেক করুন"}],"voiceover":["টাকা দিচ্ছেন আপনি, পাশেই অন্য পেজের অ্যাড!","কারণ Multi-advertiser ads অপশনটা নিজেই চালু থাকে।","Meta-র হেল্প ডকেই লেখা, পুরনো অ্যাডেও এটা নিজে থেকে চালু হতে পারে, আর বুস্টেও ডিফল্ট।","চালু থাকলে আপনার অ্যাড অন্য পেজের পাশে বসে, ছবিও ক্রপ হয়।","বন্ধ করতে Ad level-এ গিয়ে Ad setup থেকে Multi-advertiser ads-এর টিক তুলে দিন।","তবে চলতি অ্যাড এডিট করলে আবার রিভিউতে যায়, তাই নতুন অ্যাডেই বন্ধ করুন।","আজ রাতেই আপনার Ad setup-টা চেক করুন।"]};
module.exports.live_bn5_1220 = spec("BN", bn1220.look, bn1220.scenes, bn1220.voiceover);

// v25 check (Dec 21): the live EN-6-20261220 plan, whose two renders scored 6/10 for missing tile/checklist titles
const en1220 = {"look":"clean","scenes":[{"type":"hook","sec":3,"style":"stack","brand":"Google Ads","text":"Google's free [MCP]\nconnects AI to Ads"},{"type":"shots","sec":6,"items":[{"url":"https://developers.google.com/google-ads/api/docs/developer-toolkit/mcp-server","find":"retrieve and analyze account data, create assets, upload videos","mark":"retrieve and analyze account data","label":"Google Ads MCP Docs"}]},{"type":"terminal","sec":5,"title":"google-ads-mcp","lines":["pipx install google-ads-mcp","google-ads-mcp"]},{"type":"tiles","sec":6,"send":true,"title":"What It Can Do","items":["GAQL reports","Negative lists","Create assets","Upload videos"]},{"type":"punch","sec":4,"words":["Can't","touch","[budgets]"]},{"type":"checklist","sec":6,"title":"2026 Setup Notes","items":["No developer token needed","Needs Google Cloud API","Lock read-only in YAML"]},{"type":"end","sec":3,"cue":"Try pipx install google-ads-mcp"}],"voiceover":["Google built a free official Ads MCP.","It lets Claude or Cursor query Google Ads data using plain English.","Install it locally with one command and skip third-party ad wrappers.","Pull GAQL reports, manage negative keyword sets, create assets, and upload videos.","Best part: it cannot change bids, budgets, or campaigns.","Google sunset developer tokens in September. Use Cloud OAuth and lock YAML read-only.","Grab the full setup in comment one."]};
module.exports.live_en6_1220 = spec("EN", en1220.look, en1220.scenes, en1220.voiceover);
// render only the two live plans in this CI run
for (const k of Object.keys(module.exports)) if (!["live_bn5_1220", "live_en6_1220"].includes(k)) delete module.exports[k];
