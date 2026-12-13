// Renders the three v10 sample reels (hf/test/samples10.js) to MP4 without a voice, each passing the earlier
// reels' style fingerprints so no two look alike. Runs inside the renderer image: node hf/test/render_samples10.js /out
const fs = require("fs");
const path = require("path");
const os = require("os");
const { renderReelHF } = require("../../reelhf");
const SET = process.argv[3] || "samples10";
const S = require("./" + SET);
const PFX = SET === "samples10" ? "v10" : SET.replace("samples", "v");

(async () => {
  const out = process.argv[2] || "/out";
  fs.mkdirSync(out, { recursive: true });
  const avoid = [];
  let failed = 0;
  for (const [name, spec] of Object.entries(S)) {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), name + "-"));
    try {
      const r = await renderReelHF({ spec: { ...spec, avoid: [...avoid] }, voiceWav: null, work, out: path.join(out, `${PFX}_${name}.mp4`) });
      avoid.push(r.style);
      console.log(name, "ok", JSON.stringify({ total: r.total, style: r.style, variant: r.variant }));
    } catch (e) {
      failed++;
      console.error(name, "failed:", String(e.stderr || e.message || e).slice(-3000));
    }
  }
  process.exit(failed ? 1 : 0);
})();
