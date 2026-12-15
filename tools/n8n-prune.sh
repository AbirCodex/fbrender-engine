#!/usr/bin/env bash
# Dec 15 2026 (Abir: "Clean n8n after 72h"): recreate the n8n container with the same image, volume, ports and
# settings, plus: keep run history 72 h, shrink the database on every start. Backs up the database first and puts
# the old container back by itself if the new one is not healthy in 20 minutes. Prints no setting values.
set -u
LOG=/root/n8n-prune.log
exec >>"$LOG" 2>&1
echo "=== $(date -u +%FT%TZ) start"
sleep 20   # let the n8n step that started this script finish first
NAME=n8n
docker inspect "$NAME" >/dev/null 2>&1 || { echo "no n8n container; nothing changed"; exit 1; }
IMG="$(docker inspect -f '{{.Config.Image}}' $NAME)"
RESTART="$(docker inspect -f '{{.HostConfig.RestartPolicy.Name}}' $NAME)"
PORTS="$(docker inspect -f '{{range $p, $b := .HostConfig.PortBindings}}{{range $b}}{{.HostIp}}:{{.HostPort}}:{{$p}} {{end}}{{end}}' $NAME)"
MOUNTS="$(docker inspect -f '{{range .Mounts}}{{if eq .Type "volume"}}{{.Name}}{{else}}{{.Source}}{{end}}:{{.Destination}} {{end}}' $NAME)"
HOSTS="$(docker inspect -f '{{range .HostConfig.ExtraHosts}}{{.}} {{end}}' $NAME)"
VOLDIR="$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/home/node/.n8n"}}{{.Source}}{{end}}{{end}}' $NAME)"
mapfile -t VARS < <(docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' $NAME | grep -v '^$' | grep -vE '^(EXECUTIONS_DATA_PRUNE|EXECUTIONS_DATA_MAX_AGE|DB_SQLITE_VACUUM_ON_STARTUP)=')
[ -n "$VOLDIR" ] && [ -f "$VOLDIR/database.sqlite" ] || { echo "database not found; nothing changed"; exit 1; }
FREE_KB="$(df --output=avail "$VOLDIR" | tail -n1)"; DB_KB="$(du -k "$VOLDIR/database.sqlite" | cut -f1)"
[ "$FREE_KB" -gt $((DB_KB * 3)) ] || { echo "not enough free disk for backup + shrink; nothing changed"; exit 1; }

ARGS=(-d --name "$NAME" --restart "${RESTART:-unless-stopped}")
for p in $PORTS; do ARGS+=(-p "$p"); done
for m in $MOUNTS; do ARGS+=(-v "$m"); done
for h in $HOSTS; do ARGS+=(--add-host "$h"); done
for v in "${VARS[@]}"; do ARGS+=(-e "$v"); done
ARGS+=(-e EXECUTIONS_DATA_PRUNE=true -e EXECUTIONS_DATA_MAX_AGE=72 -e DB_SQLITE_VACUUM_ON_STARTUP=true)

echo "stopping n8n"
docker stop -t 60 "$NAME" >/dev/null
BK="/root/n8n-db-backup-$(date -u +%Y%m%d%H%M)"
mkdir -p "$BK" && cp -a "$VOLDIR"/database.sqlite* "$BK"/ && echo "backup: $BK ($(du -sh "$BK" | cut -f1))"
docker rename "$NAME" n8n-old
if ! docker run "${ARGS[@]}" "$IMG" >/dev/null; then
  echo "new container did not start; putting the old one back"
  docker rm -f "$NAME" >/dev/null 2>&1; docker rename n8n-old "$NAME"; docker start "$NAME" >/dev/null; exit 1
fi
HP="$(echo $PORTS | awk '{print $1}' | awk -F: '{print $1":"$2}')"
for i in $(seq 1 120); do
  if curl -fsS "http://${HP:-127.0.0.1:5678}/healthz" >/dev/null 2>&1; then
    echo "n8n healthy after $((i*10)) s"
    docker rm n8n-old >/dev/null
    echo "database now: $(du -h "$VOLDIR/database.sqlite" | cut -f1)"
    echo "status : READY (history kept 72 h, database shrinks on start)"
    exit 0
  fi
  sleep 10
done
echo "new n8n not healthy in 20 min; putting the old one back"
docker logs --tail 30 "$NAME" 2>&1 | grep -viE "key|pass|token"
docker rm -f "$NAME" >/dev/null; docker rename n8n-old "$NAME"; docker start "$NAME" >/dev/null
echo "old n8n started again"
exit 1
