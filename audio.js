// Voice-over clean-up, line/word timing and the final mix, all with ffmpeg (no extra services).
const { execFileSync, spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ff = (args) => execFileSync("ffmpeg", ["-hide_banner", "-y", ...args], { stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64e6 });
// ffmpeg writes its analysis (silencedetect, ebur128) to stderr, also when it succeeds. Dec 13 2026: this used to
// return stdout on success, so pauses() always found none and align() split lines by character share alone.
const ffErr = (args) => String(spawnSync("ffmpeg", ["-hide_banner", ...args], { encoding: "utf8", maxBuffer: 64e6 }).stderr || "");
const duration = (file) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).trim());
const SFX = path.join(__dirname, "public", "sfx");

// Trim head/tail silence, de-rumble, gentle compression, broadcast loudness. Pauses inside the speech are kept as the
// voice said them, except a pause over 0.9 s, which is cut to 0.6 s with short fades at the joins (no clicks).
// Dec 13 2026: the old in-filter pause cap (silenceremove stop_periods=-1) squeezed far more on the renderer image's
// ffmpeg 5.1 than on newer builds, which rushed the voice (27.1 s of speech came out about 23.5 s, no breath between
// sentences). The pause cap is now done here, the same on every ffmpeg.
function cleanVoice(inWav, outWav) {
  const trimmed = outWav.replace(/\.wav$/, "") + ".trim.wav";
  ff(["-i", inWav, "-af", [
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05",
    "areverse", "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.2", "areverse",
  ].join(","), "-ar", "48000", "-ac", "1", trimmed]);
  const dur = duration(trimmed);
  const keep = [];
  let at = 0;
  for (const p of pauses(trimmed, 0.9)) {
    const mid = (p.start + p.end) / 2;
    keep.push([at, Math.min(mid, p.start + 0.3)]);
    at = Math.max(mid, p.end - 0.3);
  }
  keep.push([at, dur]);
  const chain = "highpass=f=75,acompressor=threshold=-21dB:ratio=2.5:attack=8:release=120:makeup=2,loudnorm=I=-16:TP=-1.5:LRA=8";
  if (keep.length === 1) ff(["-i", trimmed, "-af", chain, "-ar", "48000", "-ac", "1", outWav]);
  else {
    const parts = keep.map(([a, b], i) => `[0:a]atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=${Math.max(0, b - a - 0.015).toFixed(3)}:d=0.015[s${i}]`);
    ff(["-i", trimmed, "-filter_complex", `${parts.join(";")};${keep.map((_, i) => `[s${i}]`).join("")}concat=n=${keep.length}:v=0:a=1,${chain}[o]`, "-map", "[o]", "-ar", "48000", "-ac", "1", outWav]);
  }
  try { fs.unlinkSync(trimmed); } catch (e) {}
  return duration(outWav);
}

function pauses(wav, minSec = 0.16) {
  const log = ffErr(["-i", wav, "-af", `silencedetect=noise=-38dB:d=${minSec}`, "-f", "null", "-"]);
  const out = [];
  let s = null;
  for (const line of log.split("\n")) {
    const a = line.match(/silence_start: ([\d.]+)/); if (a) s = Number(a[1]);
    const b = line.match(/silence_end: ([\d.]+)/); if (b && s !== null) { out.push({ start: s, end: Number(b[1]) }); s = null; }
  }
  return out;
}

// Split the clean voice into the script's lines at the pauses nearest each line's share of the characters,
// then spread each line's words by character length. Good enough for 3-4 word caption groups.
function align(lines, wav) {
  const dur = duration(wav);
  const gaps = pauses(wav).filter((p) => p.start > 0.2 && p.end < dur - 0.2);
  const len = lines.map((l) => [...String(l)].length || 1);
  const totalLen = len.reduce((a, b) => a + b, 0);
  const bounds = [0];
  let acc = 0, used = -1;
  for (let k = 0; k < lines.length - 1; k++) {
    acc += len[k];
    const want = (acc / totalLen) * dur;
    let best = null;
    gaps.forEach((g, gi) => { if (gi > used && (!best || Math.abs((g.start + g.end) / 2 - want) < Math.abs(best.mid - want))) best = { mid: (g.start + g.end) / 2, g, gi }; });
    if (best && Math.abs(best.mid - want) < dur * 0.2) { used = best.gi; bounds.push(best.g.start, best.g.end); }
    else bounds.push(want, want);
  }
  bounds.push(dur);
  const out = [], words = [];
  for (let k = 0; k < lines.length; k++) {
    const a = bounds[2 * k], b = bounds[2 * k + 1];
    out.push({ start: +a.toFixed(3), end: +b.toFixed(3) });
    const ws = String(lines[k]).replace(/[\[\]]/g, "").split(/\s+/).filter(Boolean);
    const wl = ws.map((w) => [...w].length + 1), sum = wl.reduce((x, y) => x + y, 0) || 1;
    let t = a;
    ws.forEach((w, i) => { const d = ((b - a) * wl[i]) / sum; words.push({ text: w, start: +t.toFixed(3), end: +(t + d - 0.03).toFixed(3) }); t += d; });
  }
  return { duration: dur, lines: out, words };
}

// Telegram bot getFile caps downloads at 20 MB: copy small videos, re-encode big ones to ~3 Mbps (45 s ≈ 17 MB).
const vcodec = (v) => fs.statSync(v).size < 16e6 ? ["-c:v", "copy"]
  : ["-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-maxrate", "3M", "-bufsize", "6M", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];

// Final mix: video + clean voice + music bed ducked under the voice + timed SFX, loudness -14 LUFS (social).
// sfx: [{ name: "whoosh"|"pop"|"tick"|"hit"|"riser", at: seconds, vol }]
function mix({ video, voice, sfx = [], out, total, keepVideoAudio = false, voiceDelay = 0, bed: useBed = true }) {
  const inputs = ["-i", video, "-stream_loop", "-1", "-i", path.join(SFX, "bed.wav")];
  const fx = [];
  let n = 2;
  let voiceIdx = null;
  if (voice) { inputs.push("-i", voice); voiceIdx = n++; }
  const sfxLabels = [];
  for (const s of sfx.slice(0, 40)) {
    if (!fs.existsSync(path.join(SFX, `${s.name}.wav`))) continue;
    inputs.push("-i", path.join(SFX, `${s.name}.wav`));
    const ms = Math.max(0, Math.round(s.at * 1000));
    fx.push(`[${n}:a]adelay=${ms}|${ms},volume=${s.vol ?? 0.35}[x${n}]`);
    sfxLabels.push(`[x${n}]`);
    n++;
  }
  fx.push(`[1:a]atrim=0:${total},afade=t=in:d=0.6,afade=t=out:st=${Math.max(0, total - 1.2)}:d=1.2,volume=${useBed ? 0.22 : 0}[bed]`);
  let bed = "[bed]";
  const layers = [];
  if (voiceIdx !== null) {
    const d = Math.round(voiceDelay * 1000);
    fx.push(`[${voiceIdx}:a]adelay=${d}|${d},apad=whole_dur=${total},asplit=2[vo][vosc]`);
    fx.push(`${bed}[vosc]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=350[bedd]`);
    bed = "[bedd]"; layers.push("[vo]");
  }
  layers.unshift(bed);
  if (keepVideoAudio) layers.push("[0:a]");
  layers.push(...sfxLabels);
  fx.push(`${layers.join("")}amix=inputs=${layers.length}:normalize=0:duration=longest,apad=whole_dur=${total},atrim=0:${total},loudnorm=I=-14:TP=-1.5:LRA=9[aout]`);
  ff([...inputs, "-filter_complex", fx.join(";"), "-map", "0:v", "-map", "[aout]", ...vcodec(video), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", out]);
}

module.exports = { cleanVoice, align, mix, duration, pauses };
