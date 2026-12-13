// One reel on the HyperFrames engine: clean voice -> timings -> HTML -> render -> mix.
const { execFile } = require("child_process");
const run = require("util").promisify(execFile);
const fs = require("fs");
const path = require("path");
const { build, TRANSITIONS, gap } = require("./hf/build");
const explainer = require("./hf/explainer"); // v9: spec.template (data | howto) picks the explainer templates
const v10 = require("./hf/build10"); // v10 "element first": spec.template = "v10" (logos, icons, diagrams; style never repeats)
const { cleanVoice, align, mix, duration } = require("./audio");

const HF = path.join(__dirname, "node_modules", ".bin", "hyperframes");
const VOICE_DELAY = 0.15; // voice starts just after frame 0 so the hook is already on screen
const END_HOLD = 1.8;

// Scene i is voiced by line i; each scene lasts until the next line starts, the last one holds after the voice ends.
function timeScenes(scenes, lines, total) {
  return scenes.map((sc, i) => {
    if (!lines[i]) return sc;
    const start = i === 0 ? 0 : lines[i].start + VOICE_DELAY - 0.12;
    const end = lines[i + 1] ? lines[i + 1].start + VOICE_DELAY - 0.12 : total;
    return { ...sc, sec: +Math.max(1.2, end - start).toFixed(3) };
  });
}

function sfxPlan(scenes, seed) {
  const ev = [];
  let t = 0;
  scenes.forEach((sc, i) => {
    if (i > 0) ev.push({ name: "whoosh", at: t - 0.2, vol: 0.28 });
    const per = gap(sc, Math.min(4, (sc.items || []).length)); // same spacing as the item reveals in hf/build.js
    if (sc.type === "steps" || sc.type === "checklist") (sc.items || []).slice(0, 4).forEach((_, k) => ev.push({ name: "pop", at: t + 0.45 + k * per, vol: 0.3 }));
    if (sc.type === "stat" || sc.type === "repo") ev.push({ name: "tick", at: t + 0.1, vol: 0.18 });
    if (sc.type === "punch") (sc.words || []).forEach((_, k) => ev.push({ name: "hit", at: t + k * 0.27, vol: 0.35 }));
    if (sc.type === "versus" || sc.type === "compare") ev.push({ name: "hit", at: t + Math.max(1.0, (sc.sec || 4) * 0.45), vol: 0.3 });
    if (i === scenes.length - 1) ev.push({ name: "riser", at: Math.max(0, t - 0.85), vol: 0.22 });
    t += sc.sec || 3;
  });
  return ev;
}

// spec: { page, look, seed, handle, scenes, voiceover: [line per scene] }
async function renderReelHF({ spec, voiceWav, work, out }) {
  fs.mkdirSync(work, { recursive: true });
  let scenes = spec.scenes, captions = spec.captions || [], cleanWav = null, timing = null;
  if (voiceWav) {
    cleanWav = path.join(work, "vo.wav");
    cleanVoice(voiceWav, cleanWav);
    timing = align(spec.voiceover || [], cleanWav);
    const total = timing.duration + VOICE_DELAY + END_HOLD;
    scenes = timeScenes(scenes, timing.lines, total);
    captions = timing.words.map((w) => ({ ...w, start: w.start + VOICE_DELAY, end: w.end + VOICE_DELAY }));
  }
  const proj = path.join(work, "proj");
  const use10 = spec.template === "v10";
  // proof scenes (plan v12): fetch the live page screenshots first, in the reel palette's light or dark look
  if (use10 && scenes.some((s) => s.type === "proof")) {
    const st = v10.pickStyle(spec.seed, spec.avoid || [], spec.style || {});
    scenes = await require("./hf/proofshot").prepare(scenes, { dark: !v10.PALETTES[st.pal].light });
  }
  const useX = !use10 && Boolean(spec.template && explainer.TEMPLATES[spec.template]);
  const built = (use10 ? v10.build : useX ? explainer.build : build)({ ...spec, scenes, captions }, proj);
  const { total, variant } = built;
  const silent = path.join(work, "silent.mp4");
  await run(HF, ["render", "-o", silent, "-w", process.env.HF_WORKERS || "1", "--quiet"], { cwd: proj, env: { ...process.env, DO_NOT_TRACK: "1" }, timeout: 15 * 60 * 1000, maxBuffer: 64e6 });
  mix({ video: silent, voice: cleanWav, sfx: built.sfx || sfxPlan(scenes, spec.seed), out, total, voiceDelay: VOICE_DELAY });
  return { total, scenes: scenes.map((s) => ({ type: s.type, sec: s.sec })), voice: timing && { duration: timing.duration, lines: timing.lines }, transitions: useX ? explainer.TRANSITIONS : TRANSITIONS, template: use10 || useX ? spec.template : undefined, variant, style: built.style };
}

module.exports = { renderReelHF, timeScenes, sfxPlan };
