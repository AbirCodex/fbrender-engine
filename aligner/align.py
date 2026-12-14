# Word-level forced alignment for reel voice-overs: known script + voice WAV -> start/end of every word.
# Runs inside the renderer image with onnxruntime (no torch). Usage:
#   python3 align.py <voice.wav> <lines.json> <bn|en>   -> JSON on stdout
# Words with no letters the model knows (digits, Latin words inside Bangla, symbols) get their time from their
# neighbours. If the result looks unreliable the renderer falls back to its older pause-based timing.
import json, os, subprocess, sys, unicodedata
import numpy as np
import onnxruntime as ort

ROOT = os.environ.get("ALIGN_MODELS", "/models")

def load_audio(path):
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0

def log_softmax(x):
    m = x.max(-1, keepdims=True); y = x - m
    return y - np.log(np.exp(y).sum(-1, keepdims=True))

def viterbi(lp, tg, blank):
    T = lp.shape[0]; S = 2 * len(tg) + 1
    if T < len(tg): raise ValueError("audio shorter than text")
    ext = np.full(S, blank); ext[1::2] = tg
    NEG = -1e30
    dp = np.full((T, S), NEG); bp = np.zeros((T, S), dtype=np.int8)
    dp[0, 0] = lp[0, ext[0]]; dp[0, 1] = lp[0, ext[1]]
    skip = np.zeros(S, dtype=bool); skip[2:] = (ext[2:] != blank) & (ext[2:] != ext[:-2])
    idx = np.arange(S)
    for t in range(1, T):
        a = dp[t - 1]
        b = np.concatenate([[NEG], a[:-1]])
        c = np.where(skip, np.concatenate([[NEG, NEG], a[:-2]]), NEG)
        st = np.stack([a, b, c]); k = st.argmax(0)
        dp[t] = st[k, idx] + lp[t, ext]; bp[t] = k
    s = S - 1 if dp[T - 1, S - 1] >= dp[T - 1, S - 2] else S - 2
    path = np.zeros(T, dtype=np.int64)
    for t in range(T - 1, -1, -1):
        path[t] = s; s -= int(bp[t, s])
    return path, ext

def main():
    wav, lines_path, lang = sys.argv[1], sys.argv[2], sys.argv[3]
    lines = [str(l).strip() for l in json.load(open(lines_path, encoding="utf-8"))]
    d = os.path.join(ROOT, lang)
    meta = json.load(open(os.path.join(d, "meta.json"))); vocab = json.load(open(os.path.join(d, "vocab.json"), encoding="utf-8"))
    so = ort.SessionOptions(); so.intra_op_num_threads = int(os.environ.get("ALIGN_THREADS", "2"))
    sess = ort.InferenceSession(os.path.join(d, "model.onnx"), so, providers=["CPUExecutionProvider"])
    a = load_audio(wav); dur = len(a) / 16000
    x = (a - a.mean()) / (a.std() + 1e-7) if meta["normalize"] else a
    logits = sess.run(["logits"], {"audio": x[None].astype(np.float32)})[0][0]
    lp = log_softmax(logits.astype(np.float64)); fps = lp.shape[0] / dur
    blank, sep = meta["blank"], meta["sep"]
    words, ids, owner = [], [], []
    for li, line in enumerate(lines):
        for wd in line.replace("[", "").replace("]", "").split():
            k = len(words); words.append({"text": wd, "line": li})
            t = unicodedata.normalize("NFC", wd.upper() if meta["upper"] else wd)
            toks = [vocab[ch] for ch in t if ch in vocab and ch != sep and ch != " "]
            if not toks: continue
            if ids and sep: ids.append(vocab[sep]); owner.append(-1)
            for tk in toks: ids.append(tk); owner.append(k)
    path, ext = viterbi(lp, np.array(ids), blank)
    probs = np.exp(lp[np.arange(len(path)), ext[path]])
    spans = {}
    for f, st in enumerate(path):
        if st % 2 == 1 and owner[st // 2] >= 0:
            o = owner[st // 2]; s = spans.setdefault(o, [f, f, []]); s[1] = f; s[2].append(float(probs[f]))
    for k, w in enumerate(words):
        if k in spans:
            s = spans[k]; w["start"] = s[0] / fps; w["end"] = (s[1] + 1) / fps; w["score"] = float(np.mean(s[2]))
    # words the model could not hear: share the gap between the nearest timed neighbours
    k = 0
    while k < len(words):
        if "start" in words[k]: k += 1; continue
        j = k
        while j < len(words) and "start" not in words[j]: j += 1
        a0 = words[k - 1]["end"] if k > 0 else 0.0
        b0 = words[j]["start"] if j < len(words) else dur
        n = j - k; step = max(0.0, b0 - a0) / n
        for m in range(n):
            words[k + m].update(start=a0 + m * step, end=a0 + (m + 1) * step, score=0.0, guessed=True)
        k = j
    # a word ends where the next one starts if the gap is a breath (keeps captions from blinking)
    for k in range(len(words) - 1):
        gap = words[k + 1]["start"] - words[k]["end"]
        if 0 < gap < 0.12: words[k]["end"] = words[k + 1]["start"]
    out_lines = []
    for li in range(len(lines)):
        ws = [w for w in words if w["line"] == li]
        out_lines.append({"start": round(ws[0]["start"], 3), "end": round(ws[-1]["end"], 3)} if ws else None)
    heard = [w["score"] for w in words if not w.get("guessed")]
    res = {"ok": True, "duration": round(dur, 3), "model": meta["model"], "mean_score": round(float(np.mean(heard)) if heard else 0, 3),
           "guessed": sum(1 for w in words if w.get("guessed")), "lines": out_lines,
           "words": [{"text": w["text"], "line": w["line"], "start": round(w["start"], 3), "end": round(w["end"], 3),
                      "score": round(w["score"], 2)} for w in words]}
    json.dump(res, sys.stdout, ensure_ascii=False)

if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # the renderer falls back to pause-based timing
        json.dump({"ok": False, "error": repr(e)[:300]}, sys.stdout)
