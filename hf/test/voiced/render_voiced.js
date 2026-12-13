// Dec 13 2026 (Abir asked for one voiced sample reel, made through n8n): the voice came from n8n's
// "FB Engine · TEST sample reel voice" (Gemini TTS, BN designed voice, listener 10/10/10/9).
// Renders the samples13 BN brief with that voice so scene timing and captions follow the real audio.
// Runs inside the renderer image: node hf/test/voiced/render_voiced.js /out
const fs = require("fs");
const path = require("path");
const os = require("os");
const { renderReelHF } = require("../../../reelhf");
const { live_bn } = require("../samples13");

const voiceover = [
  "সার্চ অ্যাডে পনেরোটা হেডলাইন দেওয়া যায়।",
  "গুগল অ্যাডসের হেল্প পেজেই লেখা, প্রতিটা হেডলাইন সর্বোচ্চ তিরিশ অক্ষরের হতে পারে। তাই প্রতিটা লাইন ছোট আর পরিষ্কার রাখুন।",
  "তিরিশ অক্ষরের মধ্যে একটাই কথা বলুন, বাড়তি শব্দ বাদ দিন।",
  "পাঁচটা লাইনে কিওয়ার্ড দিন, পাঁচটায় ক্রেতার লাভের কথা, আর দুটোয় পরিষ্কার অ্যাকশনের ডাক।",
  "হেডলাইন কম দিলে গুগল কম কম্বিনেশন টেস্ট করতে পারে, তাই সবগুলো ঘর ভরে দিন।",
  "পুরো প্রম্পট কমেন্টে দিলাম।",
];

(async () => {
  const out = process.argv[2] || "/out";
  fs.mkdirSync(out, { recursive: true });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "voiced-"));
  const spec = { ...live_bn, voiceover, captions: undefined };
  const r = await renderReelHF({ spec, voiceWav: path.join(__dirname, "bn_sample.wav"), work, out: path.join(out, "sample_bn_voiced_v2.mp4") });
  fs.copyFileSync(path.join(work, "vo.wav"), path.join(out, "vo_clean_v2.wav"));
  console.log("ok", JSON.stringify({ total: r.total, style: r.style, voice: r.voice }));
})().catch((e) => { console.error(String(e.stderr || e.message || e).slice(-3000)); process.exit(1); });
