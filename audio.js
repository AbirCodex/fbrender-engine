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

// v13 (Dec 14 2026): word-level forced alignment. A CTC speech model (Bangla or English, Apache-2.0, int8 ONNX in
// /models) matches the known script to the voice and returns when every word starts and ends, so captions highlight
// the word being said and elements land on the spoken word. If the aligner is missing, fails or looks unreliable,
// the older pause-based estimate below is used, so a reel never waits on it.
const ALIGNER = path.join(__dirname, "aligner", "align.py");
function alignWords(lines, wav, lang) {
  if (process.env.ALIGN === "off" || !fs.existsSync(ALIGNER)) return null;
  const tmp = path.join(require("os").tmpdir(), `align-${process.pid}-${Date.now()}.json`);
  try {
    fs.writeFileSync(tmp, JSON.stringify(lines));
    const r = spawnSync("python3", [ALIGNER, wav, tmp, lang === "en" ? "en" : "bn"], { encoding: "utf8", timeout: 180000, maxBuffer: 16e6 });
    const j = JSON.parse(String(r.stdout || "{}"));
    if (!j.ok || !Array.isArray(j.words) || !j.words.length) return null;
    // reliability: most words heard, timings in order, every line placed inside the voice
    const heard = j.words.length - (j.guessed || 0);
    const ordered = j.words.every((w, i) => i === 0 || w.start >= j.words[i - 1].start - 0.001);
    const inside = j.lines.every((l) => l && l.end > l.start && l.end <= j.duration + 0.05);
    if (heard / j.words.length < 0.7 || (j.mean_score || 0) < 0.3 || !ordered || !inside) return null;
    return j;
  } catch (e) { return null; } finally { try { fs.unlinkSync(tmp); } catch (e) {} }
}

function align(lines, wav, lang) {
  const exact = alignWords(lines, wav, lang);
  if (exact) {
    const dur = exact.duration;
    // a line runs from its first word to the start of the next line (the breath belongs to the line it follows)
    const out = exact.lines.map((l, k) => ({ start: +l.start.toFixed(3), end: +(k + 1 < exact.lines.length ? exact.lines[k + 1].start : dur).toFixed(3), spoken_end: +l.end.toFixed(3) }));
    const words = exact.words.map((w) => ({ text: w.text, line: w.line, start: w.start, end: w.end, score: w.score }));
    return { duration: dur, lines: out, words, method: "ctc", score: exact.mean_score, guessed: exact.guessed };
  }
  const est = alignEstimate(lines, wav);
  return { ...est, method: "estimate" };
}

// Older estimate: split the clean voice into the script's lines at the pauses nearest each line's share of the
// characters, then spread each line's words by character length.
function alignEstimate(lines, wav) {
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
    ws.forEach((w, i) => { const d = ((b - a) * wl[i]) / sum; words.push({ text: w, line: k, start: +t.toFixed(3), end: +(t + d - 0.03).toFixed(3) }); t += d; });
  }
  return { duration: dur, lines: out, words };
}

// Telegram bot getFile caps downloads at 20 MB: copy small videos; re-encode big ones to the highest bitrate that
// still lands under ~18.5 MB for this length (audit fix Dec 15: a flat 3 Mbps "veryfast" made small page text mushy,
// and Facebook compresses again on top). Slower preset = sharper text at the same size.
const vcodec = (v, total) => {
  if (fs.statSync(v).size < 16e6) return ["-c:v", "copy"];
  const dur = Math.max(5, Number(total) || 35);
  const br = Math.max(3e6, Math.min(8e6, Math.floor((18e6 * 8) / dur - 220e3)));
  const k = (n) => `${Math.round(n / 1000)}k`;
  return ["-c:v", "libx264", "-preset", "medium", "-tune", "animation", "-b:v", k(br), "-maxrate", k(br * 1.15), "-bufsize", k(br * 2), "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
};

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
  fx.push(`[1:a]atrim=0:${total},afade=t=in:d=0.6,afade=t=out:st=${Math.max(0, total - 1.2)}:d=1.2,volume=${useBed ? (voice ? 0.16 : 0.22) : 0}[bed]`);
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
  ff([...inputs, "-filter_complex", fx.join(";"), "-map", "0:v", "-map", "[aout]", ...vcodec(video, total), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", out]);
}

module.exports = { cleanVoice, align, mix, duration, pauses, alignEstimate, alignWords };
