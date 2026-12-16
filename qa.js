// Facts about a rendered reel for the n8n video QA agent: a contact sheet to look at plus measured numbers.
const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { duration } = require("./audio");

const run = (bin, args) => { const r = spawnSync(bin, args, { encoding: "utf8", maxBuffer: 64e6 }); return String(r.stdout || "") + String(r.stderr || ""); };

// v22 frame check (Dec 15), the same tests as scripts/frame_qa.sh, run on the server for every reel so W11 can hold a
// bad reel before it posts. Faults are measured, never guessed:
//  - size: the video must be 1080x1920 (owner's rule, Dec 15)
//  - flat frames: a frame that is almost one colour (light range under 40 levels), sampled 4 times a second; only a run
//    of 2+ samples (0.5 s or more) counts, so a single transition frame does not fail a reel
//  - still opening: some 0.8 s window inside the first 3 s where the picture never changes clearly (change under 4.5,
//    calibrated Dec 15: the v16 still sample 2.7, old live opener 1.1, v19 openers 5.5-10.2)
function stillOpening(mp4) {
  const Wd = 270, Hd = 480, FPS = 10, WIN = 8, px = Wd * Hd;
  const r = spawnSync("ffmpeg", ["-nostdin", "-v", "error", "-t", "3.0", "-i", mp4, "-vf", `fps=${FPS},scale=${Wd}:${Hd},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 64 << 20 });
  const raw = r.stdout || Buffer.alloc(0), n = Math.floor(raw.length / px);
  if (n <= WIN) return null;
  const diff = (i, j) => { let s = 0; const a = i * px, b = j * px; for (let k = 0; k < px; k++) s += Math.abs(raw[a + k] - raw[b + k]); return s / px; };
  let worst = Infinity, at = 0;
  for (let i = 0; i + WIN < n; i++) { let m = 0; for (let j = i + 1; j <= i + WIN; j++) m = Math.max(m, diff(i, j)); if (m < worst) { worst = m; at = i / FPS; } }
  return { change: +worst.toFixed(1), at: +at.toFixed(1) };
}
function frames(mp4, probeStreams) {
  const faults = [];
  const v = (probeStreams || []).find((s) => s.codec_type === "video") || {};
  const size = v.width ? `${v.width}x${v.height}` : "unknown";
  if (size !== "1080x1920") faults.push(`size ${size}, must be 1080x1920`);
  const log = run("ffmpeg", ["-nostdin", "-v", "error", "-i", mp4, "-vf", "fps=4,signalstats,metadata=print:file=-", "-f", "null", "-"]);
  const flat = []; let t = 0, mn = 0;
  for (const line of log.split("\n")) {
    if (line.includes("pts_time:")) t = Number(line.split("pts_time:")[1]);
    else if (line.includes("YMIN=")) mn = Number(line.split("=")[1]);
    else if (line.includes("YMAX=") && Number(line.split("=")[1]) - mn < 40) flat.push(t);
  }
  const runs = []; // groups of consecutive flat samples (0.25 s apart)
  for (const x of flat) { const r = runs[runs.length - 1]; if (r && x - r[1] < 0.3) r[1] = x; else runs.push([x, x]); }
  const longFlat = runs.filter((r) => r[1] - r[0] >= 0.24);
  for (const r of longFlat.slice(0, 3)) faults.push(`empty one-colour frame ${r[0].toFixed(1)}-${(r[1] + 0.25).toFixed(1)} s`);
  const op = stillOpening(mp4);
  if (op && op.change < 4.5) faults.push(`opening does not move ${op.at}-${(op.at + 0.8).toFixed(1)} s (change ${op.change}, need 4.5)`);
  return { pass: !faults.length, faults, size, opening_change: op ? op.change : null, flat_runs: longFlat.length };
}

function inspect(mp4, work, times) {
  const dur = duration(mp4);
  const at = (times && times.length ? times : [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 0.97].map((f) => f * dur)).slice(0, 8);
  const shots = at.map((t, i) => {
    const f = path.join(work, `qa${i}.jpg`);
    run("ffmpeg", ["-v", "error", "-y", "-ss", String(Math.max(0, Math.min(dur - 0.05, t))), "-i", mp4, "-frames:v", "1", "-vf", "scale=360:-1", f]);
    return f;
  }).filter((f) => fs.existsSync(f));
  const sheet = path.join(work, "qa_sheet.jpg");
  run("ffmpeg", ["-v", "error", "-y", ...shots.flatMap((f) => ["-i", f]), "-filter_complex", `hstack=${shots.length}`, "-q:v", "4", sheet]);
  const probe = JSON.parse(spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height", "-of", "json", mp4], { encoding: "utf8" }).stdout || "{}");
  const loud = run("ffmpeg", ["-hide_banner", "-i", mp4, "-af", "ebur128", "-f", "null", "-"]);
  const lufs = Number([...loud.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[1]); // last match = the summary
  const black = (run("ffmpeg", ["-hide_banner", "-i", mp4, "-vf", "blackdetect=d=0.4:pix_th=0.08", "-an", "-f", "null", "-"]).match(/black_start/g) || []).length;
  const frozen = (run("ffmpeg", ["-hide_banner", "-i", mp4, "-vf", "freezedetect=n=0.002:d=4", "-an", "-f", "null", "-"]).match(/freeze_start/g) || []).length;
  const silent = (run("ffmpeg", ["-hide_banner", "-i", mp4, "-af", "silencedetect=noise=-45dB:d=2.5", "-vn", "-f", "null", "-"]).match(/silence_start/g) || []).length;
  return {
    duration: +dur.toFixed(2),
    // Dec 16: the frame check must never fail a render (a local variable named "frames" once hid this function).
    frames: (() => { try { return frames(mp4, probe.streams); } catch (e) { return { pass: null, faults: [], error: String(e.message || e).slice(0, 160) }; } })(),
    streams: (probe.streams || []).map((s) => `${s.codec_type}:${s.codec_name}${s.width ? ` ${s.width}x${s.height}` : ""}`),
    lufs: Number.isFinite(lufs) ? lufs : null,
    black_segments: black, frozen_segments_over_4s: frozen, silent_gaps_over_2_5s: silent,
    sheet_jpg_b64: fs.existsSync(sheet) ? fs.readFileSync(sheet).toString("base64") : null,
    sheet_times: at.map((t) => +t.toFixed(2)),
  };
}

module.exports = { inspect, frames };
