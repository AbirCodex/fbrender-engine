// Audit-fix check (Dec 15 2026): the three defects found in the live BN-3 reel of Dec 15.
//  1 Bangla words in the terminal title and comment lines showed as empty boxes (monospace font had no Bangla)
//  2 an icon asked as "lock" / "offline" / "light bulb" fell back to a light bulb
//  3 a long repo description overflowed the quote card and showed a cut word
// No voice: caption timings are spread over each scene. The repo facts come from the repo's own page.
const words = (lines, starts, scenes) => lines.flatMap((l, k) => {
  const ws = l.split(/\s+/), a = starts[k], b = starts[k] + scenes[k].sec, d = (b - a - 0.35) / ws.length;
  return ws.map((w, i) => ({ text: w, start: +(a + 0.15 + i * d).toFixed(3), end: +(a + 0.15 + (i + 1) * d - 0.04).toFixed(3) }));
});
const secs = (sc) => { let t = 0; return sc.map((s) => { const a = t; t += s.sec; return a; }); };
const withCaps = (spec, lines) => ({ ...spec, captions: words(lines, secs(spec.scenes), spec.scenes) });

const bnfix = withCaps({
  page: "BN", handle: "@adcodelab",
  scenes: [
    { type: "hook", sec: 2.6, text: "ইন্টারনেট ছাড়াই\n[নিজের AI]", style: "stack" },
    {
      type: "proof", sec: 7.5, kind: "repo", repo: "ollama/ollama",
      quote: "Get up and running with large language models on your own computer, keep every prompt private, work fully offline and remove the need for any cloud account or monthly bill",
    },
    { type: "terminal", sec: 6, title: "আপনার কম্পিউটারে", lines: [{ cmd: "ollama run llama3.2", note: "মডেল নামাবে আর চালু করবে" }, { cmd: "ollama list", note: "কোন কোন মডেল আছে দেখাবে" }] },
    { type: "points", sec: 5.2, items: [{ icon: "lock", text: "ডেটা আপনার কম্পিউটারেই থাকে" }, { icon: "offline", text: "অফলাইনেও কাজ করে" }, { icon: "light bulb", text: "ফ্রি, মাসিক বিল নেই" }] },
    { type: "end", sec: 3, cue: "সেটআপ গাইড [কমেন্টে]" },
  ],
}, ["ইন্টারনেট ছাড়াই নিজের AI চালান।", "Ollama এর GitHub পেজেই লেখা আছে, নিজের কম্পিউটারে চলে।", "দুইটা কমান্ড দিলেই মডেল চালু।", "ডেটা বাইরে যায় না, অফলাইনেও চলে, বিল নেই।", "সেটআপ গাইড কমেন্টে।"]);

module.exports = { bnfix };
