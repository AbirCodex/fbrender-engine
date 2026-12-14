# Build stage only: turn the CTC speech models into small int8 ONNX files the renderer can run without torch.
# Bangla: arijitx/wav2vec2-xls-r-300m-bengali (Apache-2.0). English: facebook/wav2vec2-base-960h (Apache-2.0).
import json, os, sys
import torch
from transformers import AutoModelForCTC, Wav2Vec2Processor
from onnxruntime.quantization import quantize_dynamic, QuantType

MODELS = {"bn": "arijitx/wav2vec2-xls-r-300m-bengali", "en": "facebook/wav2vec2-base-960h"}
out_root = sys.argv[1] if len(sys.argv) > 1 else "/models"
for lang, mid in MODELS.items():
    d = os.path.join(out_root, lang); os.makedirs(d, exist_ok=True)
    proc = Wav2Vec2Processor.from_pretrained(mid)
    model = AutoModelForCTC.from_pretrained(mid, attn_implementation="eager").eval()
    x = torch.zeros(1, 16000 * 4)
    raw = os.path.join(d, "fp32.onnx")
    torch.onnx.export(model, (x,), raw, input_names=["audio"], output_names=["logits"],
                      dynamic_axes={"audio": {1: "n"}, "logits": {1: "t"}}, opset_version=17, dynamo=False)
    quantize_dynamic(raw, os.path.join(d, "model.onnx"), weight_type=QuantType.QInt8)
    os.remove(raw)
    for f in os.listdir(d):
        if f.endswith(".data"): os.remove(os.path.join(d, f))
    vocab = proc.tokenizer.get_vocab()
    meta = {"model": mid, "license": "apache-2.0", "blank": proc.tokenizer.pad_token_id,
            "sep": "|" if "|" in vocab else None, "normalize": bool(getattr(proc.feature_extractor, "do_normalize", True)),
            "upper": lang == "en"}
    json.dump(vocab, open(os.path.join(d, "vocab.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(meta, open(os.path.join(d, "meta.json"), "w"), indent=1)
    print(lang, mid, "->", os.path.getsize(os.path.join(d, "model.onnx")) // 1_000_000, "MB", flush=True)
