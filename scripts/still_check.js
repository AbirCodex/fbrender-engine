// Still-opening check (v19, Dec 15): for each moment in the first 3 s, how much does the picture change at most in
// the next 0.8 s? Frames at 10 fps, 270x480 grey; change = mean absolute difference (0-255) between the window's first
// frame and each later frame in the window. A window whose biggest change stays under 4.5 is "still".
// Calibrated on Dec 15 renders: the v16 sample whose word sat still for 1.9 s scores 2.7, the live v18 opener 1.1,
// the v19 opener 5.5 to 10.2. (ffmpeg's freezedetect compares frame to frame, so it also called smooth zooms still.)
// Usage: node scripts/still_check.js reel.mp4   -> prints "still opening, ..." lines; exit code 1 when still
const { execFileSync } = require("child_process");
const f = process.argv[2], Wd = 270, Hd = 480, FPS = 10, WIN = 8, LIMIT = 4.5;
const raw = execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-t", "3.0", "-i", f, "-vf", `fps=${FPS},scale=${Wd}:${Hd},format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 64 << 20 });
const n = Math.floor(raw.length / (Wd * Hd)), px = Wd * Hd;
const diff = (i, j) => { let s = 0; const a = i * px, b = j * px; for (let k = 0; k < px; k++) s += Math.abs(raw[a + k] - raw[b + k]); return s / px; };
let worst = Infinity, at = 0;
for (let i = 0; i + WIN < n; i++) {
  let m = 0;
  for (let j = i + 1; j <= i + WIN; j++) m = Math.max(m, diff(i, j));
  if (m < worst) { worst = m; at = i / FPS; }
}
if (worst < LIMIT) { console.log(`still opening, ${at.toFixed(1)} s to ${(at + WIN / FPS).toFixed(1)} s (change ${worst.toFixed(1)}, need ${LIMIT})`); process.exit(1); }
console.log(`opening moves (smallest change ${worst.toFixed(1)})`);
