#!/usr/bin/env bash
# One-shot install of the FB Engine render service on a Docker VPS (tested target: Hostinger 2 GB).
# Usage (from this folder):  sudo bash deploy.sh
# Re-run any time to update: it rebuilds the image and restarts the container, keeping the same secret.
set -euo pipefail
cd "$(dirname "$0")"

# 1) 4 GB swap so a Chrome render never pushes n8n out of RAM (skipped if swap already exists).
if [ "$(swapon --show | wc -l)" -eq 0 ]; then
  fallocate -l 4G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
  echo "swap: 4G added"
fi

# 2) Shared secret between n8n and the renderer (generated once, kept on the server only).
# A value passed in as RENDER_SECRET wins (n8n already holds it); otherwise reuse or generate one.
[ -n "${RENDER_SECRET:-}" ] && echo "$RENDER_SECRET" > .render_secret
[ -f .render_secret ] || openssl rand -hex 24 > .render_secret
chmod 600 .render_secret
SECRET="$(cat .render_secret)"

# 3) Build.
docker build -t fbrender:latest .

# 4) Publish on the Docker bridge gateway: n8n here runs on the default bridge (no container DNS),
#    so it reaches the renderer at http://172.17.0.1:8080 and nothing is exposed to the internet.
docker rm -f fbrender >/dev/null 2>&1 || true
docker run -d --name fbrender --restart unless-stopped -p 172.17.0.1:8080:8080 \
  --memory 1400m --memory-swap 3g -e RENDER_SECRET="$SECRET" -e CONCURRENCY=1 fbrender:latest >/dev/null
URL="http://172.17.0.1:8080"

# 5) Health check (first start bundles the project, ~30-60 s).
for i in $(seq 1 30); do
  if docker exec fbrender node -e "fetch('http://localhost:8080/health').then(r=>r.json()).then(j=>process.exit(j.bundled?0:1)).catch(()=>process.exit(1))"; then
    OK=1; break; fi
  sleep 5
done
echo
echo "================ FB Engine renderer ================"
[ "${OK:-0}" = 1 ] && echo "status        : READY" || echo "status        : NOT READY — run: docker logs fbrender"
echo "renderer_url  : $URL"
echo "n8n credential: Header Auth  ->  Name: X-Render-Secret   (value stored in .render_secret on this server)"
echo "===================================================="
