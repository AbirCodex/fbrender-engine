// Facts about a rendered reel for the n8n video QA agent: a contact sheet to look at plus measured numbers.
const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { duration } = require("./audio");

const run = (bin, args) => { const r = spawnSync(bin, args, { encoding: "utf8", maxBuffer: 64e6 }); return String(r.stdout || "") + String(r.stderr || ""); };

function inspect(mp4, work, times) {
  const dur = duration(mp4);
  const at = (times && times.length ? times : [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 0.97].map((f) => f * dur)).slice(0, 8);
  const frames = at.map((t, i) => {
    const f = path.join(work, `qa${i}.jpg`);
    run("ffmpeg", ["-v", "error", "-y", "-ss", String(Math.max(0, Math.min(dur - 0.05, t))), "-i", mp4, "-frames:v", "1", "-vf", "scale=360:-1", f]);
    return f;
  }).filter((f) => fs.existsSync(f));
  const sheet = path.join(work, "qa_sheet.jpg");
  run("ffmpeg", ["-v", "error", "-y", ...frames.flatMap((f) => ["-i", f]), "-filter_complex", `hstack=${frames.length}`, "-q:v", "4", sheet]);
  const probe = JSON.parse(spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height", "-of", "json", mp4], { encoding: "utf8" }).stdout || "{}");
  const loud = run("ffmpeg", ["-hide_banner", "-i", mp4, "-af", "ebur128", "-f", "null", "-"]);
  const lufs = Number([...loud.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1]); // last match = the summary
  const black = (run("ffmpeg", ["-hide_banner", "-i", mp4, "-vf", "blackdetect=d=0.4:pix_th=0.08", "-an", "-f", "null", "-"]).match(/black_start/g) || []).length;
  const frozen = (run("ffmpeg", ["-hide_banner", "-i", mp4, "-vf", "freezedetect=n=0.002:d=4", "-an", "-f", "null", "-"]).match(/freeze_start/g) || []).length;
  const silent = (run("ffmpeg", ["-hide_banner", "-i", mp4, "-af", "silencedetect=noise=-45dB:d=2.5", "-vn", "-f", "null", "-"]).match(/silence_start/g) || []).length;
  return {
    duration: +dur.toFixed(2),
    streams: (probe.streams || []).map((s) => `${s.codec_type}:${s.codec_name}${s.width ? ` ${s.width}x${s.height}` : ""}`),
    lufs: Number.isFinite(lufs) ? lufs : null,
    black_segments: black, frozen_segments_over_4s: frozen, silent_gaps_over_2_5s: silent,
    sheet_jpg_b64: fs.existsSync(sheet) ? fs.readFileSync(sheet).toString("base64") : null,
    sheet_times: at.map((t) => +t.toFixed(2)),
  };
}

module.exports = { inspect };
