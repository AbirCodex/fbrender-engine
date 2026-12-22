// v26 check (Dec 22 2026): the live BN-5-20261222 plan exactly as directed (video check: bottom text cut on frames 5-6,
// tiles scene lost its title and 3rd item, dangling comma in a subtitle). Test only, never published, no voice.
const words = (lines, scenes) => {
  let t = 0;
  return lines.flatMap((l, k) => {
    const a = t, sec = scenes[k].sec || 4; t += sec;
    const ws = String(l).split(/\s+/).filter(Boolean), d = (sec - 0.35) / ws.length;
    return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
  });
};
const p = {"look":"browser","scenes":[{"type":"kinetic","sec":2.5,"beats":[{"small":"ফেক","big":"ক্লিকে","say":"ক্লিকে"},{"small":"গুগল","big":"ক্রেডিট","say":"ক্রেডিট"}]},{"type":"punch","sec":2,"icon":"robot","words":["বট","ফেক ক্লিক"]},{"type":"shots","sec":3.5,"items":[{"url":"https://support.google.com/google-ads/answer/16826168?hl=en","find":"Invalid Activity Credit Report is available for Search and Performance Max campaigns","mark":"Credit Report","label":"Google Ads ক্রেডিট রিপোর্ট"}]},{"type":"steps","sec":3.5,"send":true,"brand":"google ads","title":"ক্লিক দেখার নিয়ম","items":["Columns","Invalid clicks"]},{"type":"tiles","sec":3.5,"brand":"google ads","title":"রিপোর্টের হিসাব","items":["Credited clicks","Credited amount","Adjusted cost"]},{"type":"punch","sec":2,"brand":"google ads","words":["Search","PMax"]},{"type":"end","sec":2,"cue":"আজই রিপোর্ট দেখুন"}],"voiceover":["ফেক ক্লিকে গুগল ক্রেডিট দেয়।","বট ফেক ক্লিক করে।","গুগল অ্যাডস ক্রেডিট রিপোর্ট দেয়।","ক্লিক দেখার নিয়মে Columns-এ Invalid clicks যোগ করুন।","রিপোর্টের হিসাবে Credited clicks, Credited amount, Adjusted cost থাকে।","এটি Search এবং PMax-এ পাবেন।","আজই রিপোর্ট দেখুন।"]};
module.exports.live_bn5_1222 = { page: "BN", handle: "@adcodelab", engine: "hf", look: p.look, scenes: p.scenes, captions: words(p.voiceover, p.scenes) };
