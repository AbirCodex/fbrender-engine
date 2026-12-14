# FB Engine render service (Remotion stills + reels). Works on Google Cloud Run or any Docker host.

# v13: speech models for word-level voice timing, made once at build time into small int8 ONNX files
# (Bangla arijitx/wav2vec2-xls-r-300m-bengali and English facebook/wav2vec2-base-960h, both Apache-2.0).
FROM python:3.11-slim AS models
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu \
 && pip install --no-cache-dir "transformers<5" onnx onnxruntime
COPY aligner/export.py /export.py
RUN python /export.py /models && du -sh /models/*

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
      libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 libxrandr2 libxkbcommon-dev \
      libxfixes3 libxcomposite1 libxdamage1 libatk-bridge2.0-0 libpango-1.0-0 libcairo2 libcups2 ca-certificates ffmpeg \
      python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
# word-timing runtime: onnxruntime + numpy only (no torch in the served image)
RUN pip3 install --no-cache-dir --break-system-packages onnxruntime numpy
COPY --from=models /models /models
COPY package.json ./
# Remotion packages are pinned to one exact version in package.json.
RUN npm install --omit=dev --no-audit --no-fund
# Remotion's pinned Chrome headless shell, downloaded once at build time.
RUN npx remotion browser ensure
# HyperFrames (Apache-2.0) renders the HTML reels; its own Chrome is fetched once here. No usage telemetry from the server.
ENV DO_NOT_TRACK=1 HF_WORKERS=1
RUN npx hyperframes browser ensure
COPY . .
# SFX are synthesized here instead of shipped, keeping the source bundle small.
RUN mkdir -p public/sfx && node scripts/make_sfx.js
# One render at a time keeps n8n alive; the aligner uses 2 threads (8 GB / 2-core VPS, Dec 2026).
ENV PORT=8080 CONCURRENCY=1 NODE_ENV=production ALIGN_MODELS=/models ALIGN_THREADS=2
EXPOSE 8080
CMD ["node", "server.js"]
