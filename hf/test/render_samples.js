// Renders the two sample explainer reels (hf/test/samples.js) to MP4 without a voice, for a visual check.
// Runs inside the renderer image (it needs HyperFrames' Chrome and ffmpeg): node hf/test/render_samples.js /out
const fs = require("fs");
const path = require("path");
const os = require("os");
const { renderReelHF } = require("../../reelhf");
const { EN, BN } = require("./samples");

(async () => {
  const out = process.argv[2] || "/out";
  fs.mkdirSync(out, { recursive: true });
  let failed = 0;
  for (const [name, spec] of [["en_data", EN], ["bn_howto", BN]]) {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), name + "-"));
    try {
      const r = await renderReelHF({ spec, voiceWav: null, work, out: path.join(out, name + ".mp4") });
      console.log(name, "ok", JSON.stringify({ total: r.total, template: r.template, variant: r.variant }));
    } catch (e) {
      failed++;
      console.error(name, "failed:", String(e.stderr || e.message || e).slice(-2000));
    }
  }
  process.exit(failed ? 1 : 0);
})();
