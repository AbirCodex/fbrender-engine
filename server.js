// FB Engine render service: n8n -> POST JSON brief -> PNG card or MP4 reel.
// Runs on Google Cloud Run or any Docker host (e.g. the Hostinger VPS).
const express = require("express");
const path = require("path");
const os = require("os");
const fs = require("fs");
const crypto = require("crypto");
const { bundle } = require("@remotion/bundler");
const { renderStill, renderMedia, selectComposition } = require("@remotion/renderer");

const PORT = process.env.PORT || 8080;
const SECRET = process.env.RENDER_SECRET || "";
const BROWSER = process.env.BROWSER_EXECUTABLE || undefined; // let Remotion use its own headless shell when unset
const CARD_TEMPLATES = ["T01", "T02", "T03", "T05", "T11", "T14", "T20", "T21", "T30", "T31", "T32"];
const SCENE_TYPES = ["hook", "stat", "steps", "checklist", "compare", "versus", "bars", "type", "punch", "statement", "end"];
const STILL_LAST_FRAME = 44; // STILL_FRAMES - 1 in src/stills/templates.tsx

if (!SECRET) console.warn("RENDER_SECRET is not set: every request will be rejected.");

// Trust boundary: the brief comes from an LLM, so check shape and size before rendering.
const words = (s) => String(s || "").replace(/[\[\]]/g, "").trim().split(/\s+/).filter(Boolean).length;
function checkCard(p) {
  const e = [];
  if (!["EN", "BN"].includes(p.page)) e.push("page must be EN or BN");
  if (!CARD_TEMPLATES.includes(p.template)) e.push(`template must be one of ${CARD_TEMPLATES}`);
  if (!p.headline || words(p.headline) > 9) e.push("headline required, max 9 words");
  if (p.items && (!Array.isArray(p.items) || p.items.length > 5)) e.push("items: max 5");
  if (p.prompt && String(p.prompt).length > 900) e.push("prompt too long for the card (full prompt goes in the comment)");
  if (p.template === "T01" && typeof p.anchor?.value !== "number") e.push("T01 needs anchor.value (number)");
  for (const k of ["owner_photo", "image"]) if (p[k] && !/^https:\/\//.test(p[k]) && !/^(owner|photos)\//.test(p[k])) e.push(`${k} must be an https URL or an owner/ or photos/ asset`);
  return e;
}
function checkReel(p) {
  const e = [];
  if (!["EN", "BN"].includes(p.page)) e.push("page must be EN or BN");
  if (!Array.isArray(p.scenes) || p.scenes.length < 2 || p.scenes.length > 8) e.push("scenes: 2-8 required");
  const total = (p.scenes || []).reduce((s, sc) => s + Number(sc.sec || 0), 0);
  if (total < 10 || total > 45) e.push(`total length ${total}s must be 10-45s`);
  (p.scenes || []).forEach((sc, i) => {
    if (!SCENE_TYPES.includes(sc.type)) e.push(`scene ${i}: unknown type ${sc.type}`);
    if (sc.bg && !/^https:\/\/(videos\.pexels\.com|player\.vimeo\.com|[a-z0-9.-]+\.googleusercontent\.com)\//.test(sc.bg)) e.push(`scene ${i}: bg must be a Pexels/Drive https video URL`);
  });
  if (p.scenes?.[0]?.type !== "hook") e.push("first scene must be a hook (keyword on screen at 0-2 s)");
  return e;
}

let serveUrl;
const ready = bundle({ entryPoint: path.join(__dirname, "src/index.ts") }).then((u) => (serveUrl = u));

const app = express();
app.use(express.json({ limit: "20mb" }));
app.get("/health", (_q, r) => r.json({ ok: true, bundled: Boolean(serveUrl), jobs: true, queue: queue.length, busy })); // jobs: v3 reel queue present

// v22: the frame check of a finished reel, without the secret, so a W11 node that holds no key can read it. It gives
// only the measured frame faults (no video, no text), and job ids are random UUIDs that live 6 hours.
app.get("/jobs/:id/frames", (req, res) => {
  const j = jobs.get(req.params.id);
  if (!j) return res.status(404).json({ error: "unknown job" });
  res.json({ status: j.status, frames: (j.result && j.result.qa && j.result.qa.frames) || null });
});

app.use((req, res, next) => {
  const got = Buffer.from(String(req.get("X-Render-Secret") || ""));
  const want = Buffer.from(SECRET);
  if (!SECRET || got.length !== want.length || !crypto.timingSafeEqual(got, want)) return res.status(401).json({ error: "bad secret" });
  next();
});

const tmp = (ext) => path.join(os.tmpdir(), `${crypto.randomUUID()}.${ext}`);
const slug = (s) => String(s || "post").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "post";

// poster7 (Dec 3): code-drawn 4:5 feed image, one sentence + a picture scene. Chosen when the brief says renderer=poster7.
const poster7 = require("./hf/poster7");
const P7_KINDS = ["dropoff", "phone", "leak", "funnel", "faster", "transform", "checklist", "spot", "chat", "learn", "launch", "toggle", "vs", "number", "chart", "window", "timer"];
const findChrome = () => {
  if (process.env.BROWSER_EXECUTABLE) return process.env.BROWSER_EXECUTABLE;
  const root = path.join(__dirname, "node_modules/.remotion/chrome-headless-shell");
  const walk = (d, n = 0) => { if (n > 4 || !fs.existsSync(d)) return null; for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (f === "chrome-headless-shell" && fs.statSync(p).isFile()) return p; if (fs.statSync(p).isDirectory()) { const r = walk(p, n + 1); if (r) return r; } } return null; };
  return walk(root) || "/usr/bin/google-chrome";
};
const lastStyle = { EN: [], BN: [] }; // last looks per Page, so the next image never repeats them
function checkPoster7(p) {
  const e = [];
  if (!["EN", "BN"].includes(p.page)) e.push("page must be EN or BN");
  if (!p.title && !p.hook) e.push("title required");
  if (!P7_KINDS.includes((p.visual || {}).kind)) e.push("visual.kind must be one of " + P7_KINDS);
  if (poster7.countWords(p) > 10) e.push("max 10 words on the image");
  return e;
}
// poster8 (image rulebook v6, Dec 13): premium 4:5 image drawn from the card brief when n8n sets props.poster8.
// If the brief doesn't fit poster8's rules or the render fails, the request carries on the old way below.
const poster8 = require("./hf/poster8");
const card8 = require("./hf/card8");
const last8 = { EN: { theme: [], bg: [], hl: [], flip: undefined }, BN: { theme: [], bg: [], hl: [], flip: undefined } };

app.post("/render/card", async (req, res) => {
  const props = card8.cleanBrief(req.body?.props || {});
  if (props.poster8 && ["EN", "BN"].includes(props.page)) {
    const m = card8.toPoster8(props);
    if (m.spec) {
      const base = tmp("p8").replace(/\.p8$/, "");
      try {
        const seed = parseInt(crypto.createHash("md5").update(String(req.body.file_slug || Date.now())).digest("hex").slice(0, 8), 16);
        const L = last8[props.page];
        const r = await poster8.render(m.spec, base, { seed, avoid: L.theme.slice(-2), avoidBg: L.bg.slice(-1), avoidHl: L.hl.slice(-1), lastFlip: L.flip, browser: findChrome() });
        const sl = r.slides[0];
        if (sl.ready === "ok" && sl.inSafe) {
          L.theme.push(r.theme); L.bg.push(r.bg); L.hl.push(r.hl); L.flip = r.flip;
          for (const k of ["theme", "bg", "hl"]) L[k] = L[k].slice(-4);
          res.set("X-Renderer", "poster8");
          res.set("X-Poster-Style", [r.theme, r.bg, r.hl].join("|"));
          res.set("Content-Disposition", `attachment; filename="${slug(req.body.file_slug)}.png"`);
          return res.type("png").send(fs.readFileSync(sl.out));
        }
        res.set("X-Poster8-Skip", `layout ${sl.ready} inSafe=${sl.inSafe}`);
      } catch (err) {
        console.error("poster8:", err);
        res.set("X-Poster8-Skip", String(err.message || err).slice(0, 200));
      } finally {
        fs.rm(`${base}.png`, { force: true }, () => {});
      }
    } else res.set("X-Poster8-Skip", String(m.skip).slice(0, 200));
  }
  // the old card has no GitHub repo template: draw a T40 brief as a one-claim card named GitHub
  if (props.template === "T40") { props.template = "T31"; props.eyebrow = props.eyebrow || "GitHub"; delete props.repo; }
  if (props.renderer === "poster7") {
    const errors = checkPoster7(props);
    if (errors.length) return res.status(422).json({ errors });
    const out = tmp("png");
    try {
      const seed = parseInt(crypto.createHash("md5").update(String(req.body.file_slug || Date.now())).digest("hex").slice(0, 8), 16);
      // a layout that fails the fit or position check gets two more style picks before the post is refused
      let r;
      for (let k = 0; k < 3; k++) {
        r = await poster7.render(props, out, { seed: seed + k * 7919, avoid: lastStyle[props.page].slice(-2), browser: findChrome() });
        if (r.fit === "ok" && r.pos === "ok") break;
      }
      if (r.fit !== "ok" || r.pos !== "ok") return res.status(422).json({ errors: ["layout check failed: fit=" + r.fit + " pos=" + r.pos] });
      lastStyle[props.page].push(r.style);
      res.set("X-Poster-Style", r.style);
      res.set("Content-Disposition", `attachment; filename="${slug(req.body.file_slug)}.png"`);
      return res.type("png").send(fs.readFileSync(out));
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: String(err.message || err) });
    } finally {
      fs.rm(out, { force: true }, () => {});
    }
  }
  const errors = checkCard(props);
  if (errors.length) return res.status(422).json({ errors });
  const out = tmp("png");
  try {
    await ready;
    const composition = await selectComposition({ serveUrl, id: "Card", inputProps: props, browserExecutable: BROWSER });
    await renderStill({ serveUrl, composition, inputProps: props, output: out, frame: STILL_LAST_FRAME, imageFormat: "png", browserExecutable: BROWSER });
    res.set("Content-Disposition", `attachment; filename="${slug(req.body.file_slug)}.png"`);
    res.type("png").send(fs.readFileSync(out));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err.message || err) });
  } finally {
    fs.rm(out, { force: true }, () => {});
  }
});

app.post("/render/reel", async (req, res) => {
  const props = req.body?.props || {};
  const errors = checkReel(props);
  if (errors.length) return res.status(422).json({ errors });
  const out = tmp("mp4");
  try {
    await ready;
    const composition = await selectComposition({ serveUrl, id: "Reel", inputProps: props, browserExecutable: BROWSER });
    await renderMedia({ serveUrl, composition, inputProps: props, codec: "h264", crf: 18, outputLocation: out, concurrency: Number(process.env.CONCURRENCY || 2), browserExecutable: BROWSER });
    res.set("Content-Disposition", `attachment; filename="${slug(req.body.file_slug)}.mp4"`);
    res.type("mp4").send(fs.readFileSync(out));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: String(err.message || err) });
  } finally {
    fs.rm(out, { force: true }, () => {});
  }
});

// ---- Reel jobs (v3): voice-over + HyperFrames or Remotion engine + mix + QA facts. Async: renders take minutes.
const { renderReelHF, timeScenes, sfxPlan } = require("./reelhf");
const { cleanVoice, align, mix } = require("./audio");
const { inspect } = require("./qa");
const HF_TYPES = [...SCENE_TYPES, "chat", "terminal", "repo", "rank", "mock", "timeline", "progress", "tiles", "chart", "flow",
  // v10 element scenes and the proof page (Dec 13 2026)
  "shots", "screenshot", "proof", "logo", "icon", "logos", "connect", "orbit", "points", "counter", "myth", "chips", "shell",
  // v22 (Dec 17): the kinetic opener and notify scenes that hf/build10.js draws (SC.kinetic, SC.notify) were refused here (422)
  "kinetic", "hero", "notify", "notifications"];
const jobs = new Map(); // id -> { status, result, error, file, created }
const queue = [];
let busy = false;

function checkJob(b) {
  const e = [];
  // Owner choice (Dec 2): HyperFrames only, neo-tech dark as the main look. Old callers may still ask for Remotion or the v3 looks.
  b.engine = "hf";
  if (b.spec && !["neo", "rank", "kinetic", "browser", "app"].includes(b.spec.look)) b.spec.look = "neo";
  const s = b.spec || {};
  if (!["EN", "BN"].includes(s.page)) e.push("spec.page must be EN or BN");
  if (!Array.isArray(s.scenes) || s.scenes.length < 2 || s.scenes.length > 8) e.push("spec.scenes: 2-8 required");
  (s.scenes || []).forEach((sc, i) => { if (!(b.engine === "hf" ? HF_TYPES : SCENE_TYPES).includes(sc.type)) e.push(`scene ${i}: unknown type ${sc.type}`); });
  // v22: a kinetic opener (two key words in the first 3 s) is a hook too
  // v27 (Dec 22, Abir: "every reel starts the same"): the post type's own picture can open the reel (a struck myth,
  // a counting number, a chat, a terminal, two sides, brand logos), each of which shows its subject in the first second
  if (!["hook", "kinetic", "hero", "notify", "myth", "counter", "stat", "chat", "terminal", "versus", "compare", "logos"].includes(s.scenes?.[0]?.type)) e.push("first scene must be an opener: hook, kinetic, hero, notify, myth, counter, stat, chat, terminal, versus, compare or logos");
  if (b.voice_from_job && !/^[0-9a-f-]{36}$/.test(b.voice_from_job)) e.push("voice_from_job must be a job id");
  if ((b.voice_b64 || b.voice_from_job) && (!Array.isArray(s.voiceover) || s.voiceover.length !== (s.scenes || []).length)) e.push("spec.voiceover must have one line per scene when a voice is sent");
  if (b.voice_b64 && b.voice_b64.length > 15e6) e.push("voice too large");
  return e;
}

async function runJob(id, b) {
  const work = path.join(os.tmpdir(), `job-${id}`);
  fs.mkdirSync(work, { recursive: true });
  const out = path.join(work, "final.mp4");
  let voiceWav = null;
  if (b.voice_b64) { voiceWav = path.join(work, "voice_raw.wav"); fs.writeFileSync(voiceWav, Buffer.from(b.voice_b64, "base64")); }
  else if (b.voice_from_job) { // retry on the other engine with the voice that already passed QA
    const old = path.join(os.tmpdir(), `job-${b.voice_from_job}`, "voice_raw.wav");
    if (!fs.existsSync(old)) throw new Error("voice_from_job: voice file is gone (job older than 6 h?)");
    voiceWav = path.join(work, "voice_raw.wav"); fs.copyFileSync(old, voiceWav);
  }
  let result;
  if (b.engine === "hf") {
    result = await renderReelHF({ spec: b.spec, voiceWav, work, out, onStage: (n) => { const j = jobs.get(id); if (j && n) { j.stage = n; j.stageAt = Date.now(); } } });
  } else {
    // Remotion engine keeps its own bed and SFX; the clean voice is laid on top and scenes follow the voice timing.
    let scenes = b.spec.scenes, timing = null, clean = null;
    if (voiceWav) {
      clean = path.join(work, "vo.wav");
      cleanVoice(voiceWav, clean);
      timing = align(b.spec.voiceover, clean, b.spec.page === "EN" ? "en" : "bn");
      scenes = timeScenes(scenes, timing.lines, timing.duration + 0.15 + 1.8);
    }
    const props = { ...b.spec, scenes };
    const silent = path.join(work, "remotion.mp4");
    await ready;
    const composition = await selectComposition({ serveUrl, id: "Reel", inputProps: props, browserExecutable: BROWSER });
    await renderMedia({ serveUrl, composition, inputProps: props, codec: "h264", crf: 18, outputLocation: silent, concurrency: Number(process.env.CONCURRENCY || 1), browserExecutable: BROWSER });
    const total = composition.durationInFrames / composition.fps;
    // Always mix so the no-voice path is loudness-normalised too (was -30 LUFS).
    mix({ video: silent, voice: clean, out, total, keepVideoAudio: true, bed: false, voiceDelay: 0.15 });
    result = { total, scenes: scenes.map((s) => ({ type: s.type, sec: s.sec })), voice: timing && { duration: timing.duration, lines: timing.lines } };
  }
  let t = 0;
  const mids = result.scenes.map((s) => { const m = t + Math.min(s.sec * 0.7, s.sec - 0.2); t += s.sec; return m; });
  result.qa = inspect(out, work, [0.05, ...mids]);
  return { result, file: out };
}

async function pump() {
  if (busy || !queue.length) return;
  busy = true;
  const { id, body } = queue.shift();
  const job = jobs.get(id);
  job.status = "running"; job.started = Date.now();
  console.log(`[job-${id}] started (${body.engine || "remotion"}, ${queue.length} waiting)`);
  // v21: one job may run at most JOB_LIMIT_MIN (default 32) minutes. Past that it is marked failed with the stage it
  // was in, and the line moves on, so W11 gets a clear failure before its 40-minute guard instead of silence.
  const LIMIT = Number(process.env.JOB_LIMIT_MIN || 32) * 60e3;
  let watchdog;
  const limit = new Promise((_, rej) => { watchdog = setTimeout(() => rej(new Error(`stopped after ${LIMIT / 60e3} min, stuck in stage: ${job.stage || "start"}`)), LIMIT); });
  try { Object.assign(job, await Promise.race([runJob(id, body), limit]), { status: "done" }); }
  catch (err) { console.error(`[job-${id}] failed:`, err.message || err); job.status = "failed"; job.error = String(err.stderr || err.message || err).slice(-1500); }
  clearTimeout(watchdog);
  console.log(`[job-${id}] ${job.status} after ${Math.round((Date.now() - job.started) / 1000)} s`);
  job.finished = Date.now();
  busy = false;
  setImmediate(pump);
}
// Forget jobs (and their files) after 6 hours.
setInterval(() => { for (const [id, j] of jobs) if (Date.now() - j.created > 6 * 3600e3) { fs.rm(path.join(os.tmpdir(), `job-${id}`), { recursive: true, force: true }, () => {}); jobs.delete(id); } }, 600e3).unref();

app.post("/jobs/reel", (req, res) => {
  const errors = checkJob(req.body || {});
  if (errors.length) return res.status(422).json({ errors });
  const id = crypto.randomUUID();
  jobs.set(id, { status: "queued", created: Date.now(), engine: req.body.engine });
  queue.push({ id, body: req.body });
  res.json({ job_id: id, position: queue.length });
  setImmediate(pump);
});
app.get("/jobs/:id", (req, res) => {
  const j = jobs.get(req.params.id);
  if (!j) return res.status(404).json({ error: "unknown job" });
  res.json({ status: j.status, engine: j.engine, stage: j.stage, error: j.error, result: j.result, seconds: j.finished && j.started ? Math.round((j.finished - j.started) / 1000) : undefined });
});
app.get("/jobs/:id/video", (req, res) => {
  const j = jobs.get(req.params.id);
  if (!j || j.status !== "done") return res.status(404).json({ error: "not ready" });
  res.type("mp4").sendFile(j.file);
});

if (require.main === module) app.listen(PORT, () => console.log(`render service on :${PORT}`));
module.exports = { checkCard, checkReel, checkJob, checkPoster7 };
