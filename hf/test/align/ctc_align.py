# CTC forced alignment with a Bangla wav2vec2 model (Apache-2.0): known script + voice -> each word's start/end.
import json, sys, time, re, unicodedata
import torch, torchaudio
from transformers import Wav2Vec2Processor, AutoModelForCTC
wav, txt, out, model_id = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
lines = [l.strip() for l in open(txt, encoding="utf-8") if l.strip()]
t0 = time.time()
proc = Wav2Vec2Processor.from_pretrained(model_id); model = AutoModelForCTC.from_pretrained(model_id).eval()
load = time.time() - t0
w, sr = torchaudio.load(wav); w = torchaudio.functional.resample(w.mean(0, keepdim=True), sr, 16000)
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
targets = torch.tensor([ids], dtype=torch.int32)
ali, scores = torchaudio.functional.forced_align(em, targets, blank=blank)
ali, scores = ali[0], scores[0].exp()
fps = em.shape[1] / (w.shape[1] / 16000)
# walk frames: map each non-blank frame to target index
ti, prev = -1, blank
spans = {}
for f, tok in enumerate(ali.tolist()):
    if tok != blank and (tok != prev or prev == blank):
        ti += 1
    if tok != blank and ti >= 0:
        o = owner[ti]
        if o >= 0:
            s = spans.setdefault(o, [f, f, []]); s[1] = f; s[2].append(float(scores[f]))
    prev = tok
res = []
for k, wd in enumerate(words):
    s = spans.get(k)
    if s: res.append([wd["text"], wd["line"], round(s[0] / fps, 2), round((s[1] + 1) / fps, 2), round(sum(s[2]) / len(s[2]), 2)])
    else: res.append([wd["text"], wd["line"], None, None, 0])
took = time.time() - t0
json.dump({"model": model_id, "load_s": round(load, 1), "align_s": round(took, 1), "greedy": greedy, "words": res}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(model_id, "align", round(took, 1), "s; greedy:", greedy[:300])
for r in res: print(r)
