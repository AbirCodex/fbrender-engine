// One reel on the HyperFrames engine: clean voice -> timings -> HTML -> render -> mix.
const { execFile, spawn } = require("child_process");
const run = require("util").promisify(execFile);

// Dec 14 2026: a render that ran past its time limit was killed, but its headless Chrome windows kept running for
// hours and slowed every later render on the 2-core server. HyperFrames now runs in its own process group, and the
// whole group is stopped when the render ends, fails or runs out of time, so nothing is left behind.
function runGroup(cmd, args, opts) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: opts.cwd, env: opts.env, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    let out = "", err = "", timedOut = false;
    const keep = (s, d) => (s + d).slice(-20000);
    child.stdout.on("data", (d) => { out = keep(out, d); });
    child.stderr.on("data", (d) => { err = keep(err, d); });
    const stopAll = () => { try { process.kill(-child.pid, "SIGKILL"); } catch (e) { /* group already gone */ } };
    const timer = setTimeout(() => { timedOut = true; stopAll(); }, opts.timeout);
    child.on("error", (e) => { clearTimeout(timer); stopAll(); reject(e); });
    // "exit", not "close": a leftover Chrome helper can hold the output pipe open long after the CLI is done
    child.on("exit", (code) => {
      clearTimeout(timer);
      stopAll(); // Chrome helpers that outlive the CLI
      if (code === 0 && !timedOut) return resolve({ stdout: out, stderr: err });
      const e = new Error((timedOut ? "render ran past " + Math.round(opts.timeout / 6000) / 10 + " min and was stopped" : "render failed (exit " + code + ")") + "\n" + err.slice(-1500));
      e.killed = timedOut; e.code = code;
      reject(e);
    });
  });
}
// Dec 14 test in a 2-CPU, 5 GB container: 1 worker 151 s, 2 workers 145 s, so 1 worker (less memory) stays the default.
const HF_WORKERS = process.env.HF_WORKERS || "1";
const HF_TIMEOUT_MS = Number(process.env.HF_TIMEOUT_MIN || 25) * 60 * 1000;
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

const RECENT = { EN: [], BN: [] };
// the live director's scene words (skill v8 06-visuals 2.6) -> v10 scenes
function toV10(sc) {
  if (sc.type === "shots" || sc.type === "screenshot") {
    const it = (sc.items || [])[0] || sc;
    if (it.url) return { type: "proof", sec: sc.sec, url: it.url, find: it.find, label: it.label, send: sc.send };
    return { ...sc, type: "logo", label: it.label || sc.title || "" };
  }
  if (sc.type === "proof" && sc.items && !sc.url && !sc.repo) { const it = sc.items[0] || {}; return { ...sc, url: it.url, find: it.find, label: it.label }; }
  if (sc.type === "repo" && /^[\w.-]+\/[\w.-]+$/.test(String(sc.repo || sc.name || ""))) return { type: "proof", sec: sc.sec, kind: "repo", repo: sc.repo || sc.name, send: sc.send };
  if (sc.type === "statement") return { ...sc, type: "hook", text: sc.text };
  if (sc.type === "chips") return { ...sc, type: "points" };
  // v16: punch words become kinetic text (the [bracketed] word, else the last word, is the huge one); a notification
  // mock becomes the stacked notifications scene
  if (sc.type === "punch" && Array.isArray(sc.words) && sc.words.length) {
    const ws = sc.words.map(String);
    let k = ws.findIndex((w) => /\[.*\]/.test(w));
    if (k < 0) k = ws.length - 1; // the director puts the key word last ("Film it [yourself]" or "Film it yourself")
    const clean = (a) => a.map((w) => w.replace(/[\[\]]/g, "")).join(" ");
    return { type: "kinetic", sec: sc.sec, send: sc.send, small: clean(ws.slice(0, k)), big: clean([ws[k]]), sub: clean(ws.slice(k + 1)) };
  }
  if (sc.type === "mock" && /notif/i.test(String(sc.kind || "")) && Array.isArray(sc.lines) && sc.lines.length) {
    return { type: "notify", sec: sc.sec, send: sc.send, brand: sc.brand, icon: sc.icon, app: sc.app || sc.title, items: sc.lines.slice(0, 4).map((l) => (typeof l === "string" ? { title: l } : l)) };
  }
  if (sc.type === "terminal") return { ...sc, lines: (sc.lines || []).map((l) => (typeof l === "string" ? { cmd: l.replace(/^\s*\$\s*/, "") } : l)) };
  return sc;
}

// spec: { page, look, seed, handle, scenes, voiceover: [line per scene] }
async function renderReelHF({ spec, voiceWav, work, out, onStage }) {
  fs.mkdirSync(work, { recursive: true });
  // v21 (Dec 15, renders "stuck" for 41 min with no trace): every stage is logged with its time, and the job knows
  // which stage it is in, so a slow or stuck render says where it is
  const tag = path.basename(work), t0 = Date.now();
  let cur = null, curAt = t0;
  const stage = (name) => { const now = Date.now(); if (cur) console.log(`[${tag}] ${cur} took ${((now - curAt) / 1000).toFixed(1)} s`); cur = name; curAt = now; if (name) console.log(`[${tag}] ${name} ...`); if (onStage) onStage(name); };
  let scenes = spec.scenes, captions = spec.captions || [], cleanWav = null, timing = null;
  if (voiceWav) {
    stage("voice timing");
    cleanWav = path.join(work, "vo.wav");
    cleanVoice(voiceWav, cleanWav);
    timing = align(spec.voiceover || [], cleanWav, spec.page === "EN" ? "en" : "bn");
    const total = timing.duration + VOICE_DELAY + END_HOLD;
    scenes = timeScenes(scenes, timing.lines, total);
    captions = timing.words.map((w) => ({ ...w, start: w.start + VOICE_DELAY, end: w.end + VOICE_DELAY }));
  }
  const proj = path.join(work, "proj");
  // Dec 13 2026 (Abir approved the v10 + proof reels): v10 is the default reel builder. spec.template "classic"
  // (or REEL_TEMPLATE=classic on the server) keeps the old glass-card builder; "data"/"howto" keep the v9 explainers.
  const use10 = spec.template === "v10" || (!spec.template && process.env.REEL_TEMPLATE !== "classic");
  if (use10) {
    scenes = scenes.map(toV10);
    // no two reels in a row look alike: the server remembers each Page's last styles when the caller sends none
    if (!spec.seed) spec = { ...spec, seed: parseInt(require("crypto").createHash("md5").update(JSON.stringify(scenes.map((x) => x.text || x.cue || x.label || x.type))).digest("hex").slice(0, 8), 16) };
    if (!spec.avoid) spec = { ...spec, avoid: (RECENT[spec.page] || []).slice(-3) };
  }
  // proof scenes (plan v12): fetch the live page screenshots first, in the reel palette's light or dark look
  if (use10 && scenes.some((s) => s.type === "proof")) {
    const st = v10.pickStyle(spec.seed, spec.avoid || [], spec.style || {});
    stage("page screenshots");
    scenes = await require("./hf/proofshot").prepare(scenes, { dark: !v10.PALETTES[st.pal].light });
  }
  stage("build scenes");
  const useX = !use10 && Boolean(spec.template && explainer.TEMPLATES[spec.template]);
  const built = (use10 ? v10.build : useX ? explainer.build : build)({ ...spec, scenes, captions }, proj);
  const { total, variant } = built;
  if (use10 && built.style) RECENT[spec.page] = [...(RECENT[spec.page] || []), built.style].slice(-6);
  // v29: every reel is measured in Chrome before it is rendered; a text too close to an edge is made smaller.
  // A failed measurement never stops a reel: it renders as built.
  let layout = null;
  if (use10) {
    stage("layout check");
    try { layout = await require("./hf/layoutfix").layoutFix(proj, scenes.map((s) => Math.max(1.2, Number(s.sec) || 3)), total); }
    catch (e) { layout = { error: String(e.message || e).slice(0, 200) }; }
    console.log(`[${tag}] layout ${JSON.stringify(layout)}`);
  }
  const silent = path.join(work, "silent.mp4");
  stage("video render");
  await runGroup(HF, ["render", "-o", silent, "-w", HF_WORKERS, "--quiet"], { cwd: proj, env: { ...process.env, DO_NOT_TRACK: "1" }, timeout: HF_TIMEOUT_MS });
  stage("sound mix");
  mix({ video: silent, voice: cleanWav, sfx: built.sfx || sfxPlan(scenes, spec.seed), out, total, voiceDelay: VOICE_DELAY });
  stage(null);
  console.log(`[${tag}] reel ready in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return { total, layout, scenes: scenes.map((s) => ({ type: s.type, sec: s.sec })), voice: timing && { duration: timing.duration, lines: timing.lines, timing: timing.method, timing_score: timing.score }, transitions: useX ? explainer.TRANSITIONS : TRANSITIONS, template: use10 || useX ? spec.template : undefined, variant, style: built.style };
}

module.exports = { renderReelHF, timeScenes, sfxPlan, toV10 };
