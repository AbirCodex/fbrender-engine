# CTC forced alignment with a Bangla wav2vec2 model (Apache-2.0): known script + voice -> each word's start/end.
import json, sys, time, re, unicodedata
import torch, subprocess, numpy as np
from transformers import Wav2Vec2Processor, AutoModelForCTC
wav, txt, out, model_id = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
lines = [l.strip() for l in open(txt, encoding="utf-8") if l.strip()]
t0 = time.time()
proc = Wav2Vec2Processor.from_pretrained(model_id); model = AutoModelForCTC.from_pretrained(model_id).eval()
load = time.time() - t0
pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
w = torch.from_numpy(np.frombuffer(pcm, dtype=np.int16).astype(np.float32) / 32768.0)[None]
w = (w - w.mean()) / (w.std() + 1e-7)
t0 = time.time()
with torch.inference_mode():
    logits = model(w).logits
em = torch.log_softmax(logits, -1)
vocab = proc.tokenizer.get_vocab()
blank = proc.tokenizer.pad_token_id
sep = "|" if "|" in vocab else (" " if " " in vocab else None)
greedy = proc.batch_decode(logits.argmax(-1))[0]
words, ids, owner = [], [], []
for li, line in enumerate(lines):
    for wd in line.split():
        clean = "".join(ch for ch in unicodedata.normalize("NFC", wd) if ch in vocab and ch not in (sep, " "))
        if not clean: continue
        if ids and sep: ids.append(vocab[sep]); owner.append(-1)
        k = len(words); words.append({"text": wd, "line": li})
        for ch in clean: ids.append(vocab[ch]); owner.append(k)
def viterbi(lp, tg, blank):
    # CTC forced alignment: best path through blank-interleaved targets (numpy, no torchaudio needed)
    T = lp.shape[0]; S = 2 * len(tg) + 1
    ext = np.full(S, blank); ext[1::2] = tg
    NEG = -1e30
    dp = np.full((T, S), NEG, dtype=np.float64); bp = np.zeros((T, S), dtype=np.int16)
    dp[0, 0] = lp[0, ext[0]]; dp[0, 1] = lp[0, ext[1]]
    skip = np.zeros(S, dtype=bool); skip[2:] = (ext[2:] != blank) & (ext[2:] != ext[:-2])
    for t in range(1, T):
        a = dp[t - 1]
        b = np.concatenate([[NEG], a[:-1]]); c = np.concatenate([[NEG, NEG], a[:-2]]); c = np.where(skip, c, NEG)
        stack = np.stack([a, b, c]); k = stack.argmax(0)
        dp[t] = stack[k, np.arange(S)] + lp[t, ext]; bp[t] = k
    s = S - 1 if dp[T - 1, S - 1] >= dp[T - 1, S - 2] else S - 2
    path = []
    for t in range(T - 1, -1, -1):
        path.append(s); s -= bp[t, s]
    path = path[::-1]
    toks = [int(ext[p]) for p in path]; sc = [float(np.exp(lp[t, ext[p]])) for t, p in enumerate(path)]
    return toks, sc, path
lp = em[0].numpy()
toks, scs, path = viterbi(lp, np.array(ids), blank)
ali = torch.tensor(toks); scores = torch.tensor(scs)
fps = em.shape[1] / (w.shape[1] / 16000)
# walk frames: map each non-blank frame to target index
spans = {}
for f, st in enumerate(path):
    if st % 2 == 1:
        o = owner[st // 2]
        if o >= 0:
            s = spans.setdefault(o, [f, f, []]); s[1] = f; s[2].append(float(scores[f]))
res = []
for k, wd in enumerate(words):
    s = spans.get(k)
    if s: res.append([wd["text"], wd["line"], round(s[0] / fps, 2), round((s[1] + 1) / fps, 2), round(sum(s[2]) / len(s[2]), 2)])
    else: res.append([wd["text"], wd["line"], None, None, 0])
took = time.time() - t0
json.dump({"model": model_id, "load_s": round(load, 1), "align_s": round(took, 1), "greedy": greedy, "words": res}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(model_id, "align", round(took, 1), "s; greedy:", greedy[:300])
for r in res: print(r)
