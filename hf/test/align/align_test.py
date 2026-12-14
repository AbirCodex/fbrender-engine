# Word-level forced alignment test: known script + TTS voice -> start/end of every word.
# Runs on GitHub's machines (CPU) to compare engines before anything goes into the renderer image.
import json, sys, time
wav, txt, out = sys.argv[1], sys.argv[2], sys.argv[3]
text = open(txt, encoding="utf-8").read().strip()
res = {}
import stable_whisper
for kind, size in [("whisper", "base"), ("whisper", "small"), ("faster", "small")]:
    key = f"{kind}-{size}"
    try:
        t = time.time()
        m = stable_whisper.load_model(size, device="cpu") if kind == "whisper" else stable_whisper.load_faster_whisper(size, device="cpu", compute_type="int8")
        load = time.time() - t
        t = time.time()
        r = m.align(wav, text, language="bn", original_split=True)
        took = time.time() - t
        words = [[w.word.strip(), round(w.start, 2), round(w.end, 2), round(getattr(w, "probability", 0) or 0, 2)] for s in r.segments for w in s.words]
        lines = [[round(s.start, 2), round(s.end, 2), s.text.strip()] for s in r.segments]
        res[key] = {"load_s": round(load, 1), "align_s": round(took, 1), "lines": lines, "words": words}
    except Exception as e:
        import traceback; res[key] = {"error": repr(e)[:300], "trace": traceback.format_exc()[-800:]}
    print(key, json.dumps(res[key], ensure_ascii=False)[:400], flush=True)
json.dump(res, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
