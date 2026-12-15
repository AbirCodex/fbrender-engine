// Dec 15 2026 (Abir: "ভয়েস টেস্ট করো"): the v18 sample reels with the real voice. The two voices came from n8n's
// "TEST voice v18 (read-only)" (Gemini TTS, the live voice settings). Scene timing and captions follow the audio.
// Runs inside the renderer image: node hf/test/voiced/render_v18.js /out
const fs = require("fs");
const path = require("path");
const os = require("os");
const { renderReelHF } = require("../../../reelhf");
const S = require("../samples18");
const VO = {
  bn_tool: ["প্রোডাক্ট ছবির ব্যাকগ্রাউন্ড কাটতে আর সাবস্ক্রিপশন লাগবে না।", "গিটহাবে ছাব্বিশ দশমিক দুই কে স্টার পাওয়া রিমবিজি আপনার পিসিতেই কাজ করে।", "টার্মিনালে কমান্ড দিয়ে পুরো ফোল্ডারের ছবি স্বয়ংক্রিয়ভাবে কাটুন।", "টুলটি পাইথন কিংবা ডকার দিয়ে সরাসরি চালানো যায়।", "টুলটি এমআইটি লাইসেন্সে একদম ফ্রি ও সুরক্ষিত।", "আপনি দিনে কয়টা প্রোডাক্ট ছবি এডিট করেন?"],
  en_howto: ["Your local ads show outside your city, and you fix it in two minutes.", "Open Campaigns, open Locations, pick Presence, then click Save.", "Google Ads Help says targeting includes locations of interest by default.", "Check Search, Display and Demand Gen campaigns.", "Local should mean local.", "Which setting is yours on?"],
};
(async () => {
  const out = process.argv[2] || "/out";
  fs.mkdirSync(out, { recursive: true });
  let failed = 0;
  for (const name of Object.keys(VO)) {
    const wav = path.join(__dirname, `v18_${name}.wav`);
    if (!fs.existsSync(wav)) { console.log(name, "skipped: no voice file yet"); continue; }
    const work = fs.mkdtempSync(path.join(os.tmpdir(), name + "-"));
    try {
      const spec = { ...S[name], voiceover: VO[name], captions: undefined };
      const r = await renderReelHF({ spec, voiceWav: wav, work, out: path.join(out, `v18_voiced_${name}.mp4`) });
      console.log(name, "ok", JSON.stringify({ total: r.total, style: r.style, voice: r.voice }));
    } catch (e) { failed++; console.error(name, "failed:", String(e.stderr || e.message || e).slice(-3000)); }
  }
  process.exit(failed ? 1 : 0);
})();
