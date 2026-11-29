#!/usr/bin/env bash
# Run the real Vite server on 8080 and lightweight HTTP proxies on 8081-8085.
set -e
cd "$(dirname "$0")/.."

if curl -sf --max-time 2 http://localhost:8080/ >/dev/null; then
  echo "8080 already serving — starting proxies only"
else
  nohup ./node_modules/.bin/vite dev --port 8080 --strictPort > /tmp/flow-vite-8080.log 2>&1 &
  echo "Started Vite on 8080 (log: /tmp/flow-vite-8080.log)"
  sleep 6
fi

node scripts/multi-port.mjs
