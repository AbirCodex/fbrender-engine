#!/usr/bin/env bash
# Build the deploy tarball (code only; the render key lives on the server in .render_*, which .dockerignore excludes).
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-/tmp/fbrender-v4.tgz}"
rm -f "$OUT"
tar --exclude-from=.dockerignore --exclude='*.bak.js' --exclude='.gitignore' -czf "$OUT" .
echo "files: $(tar -tzf "$OUT" | wc -l)  size: $(du -h "$OUT" | cut -f1)"
# Fail if anything key-like slipped in.
if tar -tzf "$OUT" | grep -Eiq '\.render_|\.env'; then echo "key-like file in tarball"; exit 1; fi
tar -tzf "$OUT" | grep -v '^\./public/' | grep -v '/$'
