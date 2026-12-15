#!/usr/bin/env bash
# Install a renderer image that GitHub already built and tested (no Docker build on the VPS).
# Usage on the VPS:  bash deploy-image.sh renderer-<commit>
# Keeps the running container's key, port, memory limits and volumes. The old image stays as fbrender:prev, and
# if the new one is not healthy within 5 minutes the old container comes back by itself.
# Roll back by hand any time:  bash deploy-image.sh --rollback
set -euo pipefail
REPO="AbirCodex/fbrender-engine"
NAME="fbrender"

run_container() { # $1 = image
  local args=(-d --name "$NAME" --restart unless-stopped -p "${HOSTIP}:${HOSTPORT}:8080" -e RENDER_SECRET="$KEY" -e CONCURRENCY=1)
  [ -n "${MEM:-}" ] && [ "$MEM" != "0" ] && args+=(--memory "$MEM")
  [ -n "${SWAP:-}" ] && [ "$SWAP" != "0" ] && args+=(--memory-swap "$SWAP")
  for b in $BINDS; do args+=(-v "$b"); done
  docker run "${args[@]}" "$1" >/dev/null
}

healthy() {
  for i in $(seq 1 60); do
    if docker exec "$NAME" node -e "fetch('http://localhost:8080/health').then(r=>r.json()).then(j=>process.exit(j.bundled?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then return 0; fi
    sleep 5
  done
  return 1
}

# settings of the container that runs now (the key is read into a variable and never printed)
docker inspect "$NAME" >/dev/null 2>&1 || { echo "no running $NAME container found; use deploy.sh for a first install"; exit 1; }
KEY="$(docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$NAME" | sed -n 's/^RENDER_SECRET=//p')"
HOSTIP="$(docker inspect -f '{{(index (index .HostConfig.PortBindings "8080/tcp") 0).HostIp}}' "$NAME")"
HOSTPORT="$(docker inspect -f '{{(index (index .HostConfig.PortBindings "8080/tcp") 0).HostPort}}' "$NAME")"
MEM="$(docker inspect -f '{{.HostConfig.Memory}}' "$NAME")"
SWAP="$(docker inspect -f '{{.HostConfig.MemorySwap}}' "$NAME")"
BINDS="$(docker inspect -f '{{range .HostConfig.Binds}}{{.}} {{end}}' "$NAME")"
OLDIMG="$(docker inspect -f '{{.Image}}' "$NAME")"
[ -n "$KEY" ] || { echo "could not read the current key from the running container; stopping, nothing changed"; exit 1; }
HOSTIP="${HOSTIP:-172.17.0.1}"; HOSTPORT="${HOSTPORT:-8080}"
# v13 (Dec 2026, 8 GB / 2-core VPS): the renderer now also times every spoken word with a speech model, so a
# container still held to the old 2 GB-era limit gets about 5 GB. FBRENDER_MEM=3g (any size) overrides it.
HOSTMB="$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)"
if [ -n "${FBRENDER_MEM:-}" ]; then MEM="$FBRENDER_MEM"; SWAP="0"
elif [ "${HOSTMB:-0}" -ge 6000 ] && [ "${MEM:-0}" != "0" ] && [ "${MEM:-0}" -lt 4000000000 ]; then MEM="5g"; SWAP="6g"; fi

if [ "${1:-}" = "--rollback" ]; then
  docker image inspect fbrender:prev >/dev/null 2>&1 || { echo "no fbrender:prev image to go back to"; exit 1; }
  docker rm -f "$NAME" >/dev/null; run_container fbrender:prev
  healthy && echo "ROLLED BACK: the previous renderer is running again" || echo "rollback started; check: docker logs $NAME"
  exit 0
fi

TAG="${1:?usage: bash deploy-image.sh renderer-<commit>}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
echo "downloading $TAG ..."
curl -fsSL -o "$WORK/fbrender-image.tar.gz" "https://github.com/$REPO/releases/download/$TAG/fbrender-image.tar.gz"
curl -fsSL -o "$WORK/fbrender-image.sha256" "https://github.com/$REPO/releases/download/$TAG/fbrender-image.sha256"
( cd "$WORK" && sed 's#  .*#  fbrender-image.tar.gz#' fbrender-image.sha256 | sha256sum -c - ) || { echo "download check failed; nothing changed"; exit 1; }
echo "loading image ..."
docker load -i "$WORK/fbrender-image.tar.gz" >/dev/null
docker tag "$OLDIMG" fbrender:prev
# v21: keep the old container's log (removing the container deletes it); last 10 kept in /root/fbrender-logs
mkdir -p /root/fbrender-logs && docker logs "$NAME" > "/root/fbrender-logs/$(date -u +%Y%m%d-%H%M%S).log" 2>&1 || true
ls -1t /root/fbrender-logs/*.log 2>/dev/null | tail -n +11 | xargs -r rm -f
docker tag fbrender:ci "fbrender:$TAG"

docker rm -f "$NAME" >/dev/null
run_container "fbrender:$TAG"
if healthy; then
  docker tag "fbrender:$TAG" fbrender:latest
  echo "================ FB Engine renderer ================"
  echo "status   : READY ($TAG)"
  echo "previous : kept as fbrender:prev  (go back: bash deploy-image.sh --rollback)"
  echo "===================================================="
else
  echo "new renderer not healthy; putting the previous one back"
  docker logs --tail 40 "$NAME" || true
  docker rm -f "$NAME" >/dev/null; run_container fbrender:prev
  healthy && echo "previous renderer is running again" || echo "check: docker logs $NAME"
  exit 1
fi
