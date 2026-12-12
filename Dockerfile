# FB Engine render service (Remotion stills + reels). Works on Google Cloud Run or any Docker host.
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends \
      libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 libxrandr2 libxkbcommon-dev \
      libxfixes3 libxcomposite1 libxdamage1 libatk-bridge2.0-0 libpango-1.0-0 libcairo2 libcups2 ca-certificates ffmpeg \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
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
# 2 GB VPS: one render at a time keeps n8n alive.
ENV PORT=8080 CONCURRENCY=1 NODE_ENV=production
EXPOSE 8080
CMD ["node", "server.js"]
