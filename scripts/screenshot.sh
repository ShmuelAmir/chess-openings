#!/bin/sh
# Screenshot the frontend in sample mode (no Lichess sign-in, no backend):
#
#   scripts/screenshot.sh <out.png> [page] [width]
#
# page defaults to /, the Recall page, and may carry a sample state
# (/?sample=no-gaps; see docs/agents/environment.md). width is the viewport's
# in CSS pixels, default 1440: 390 for phone, 1000 for mid-width. The
# viewport is 844px tall at phone widths (under 900), 900px otherwise.
#
# Run it through `make screenshot OUT=… [PAGE=…] [WIDTH=…]`, which first makes sure
# node_modules is usable. Serves on a free port, so it runs beside `make
# dev-sample` and other worktrees doing the same, and stops the server after.
set -eu

# Pinned so its Chromium, fetched once into ~/Library/Caches/ms-playwright
# (~/.cache/ms-playwright on Linux), is shared by every checkout and every run.
PLAYWRIGHT=playwright@1.57.0

out=${1:?usage: scripts/screenshot.sh <out.png> [page]}
page=${2:-/}
width=${3:-1440}
case $width in
  '' | *[!0-9]*) echo "WIDTH must be a number of pixels, not '$width'" >&2; exit 1 ;;
esac
if [ "$width" -lt 900 ]; then height=844; else height=900; fi
mkdir -p "$(dirname "$out")"
out=$(cd "$(dirname "$out")" && pwd)/$(basename "$out")

port=$(python3 -c 'import socket; s = socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1])')
url=http://localhost:$port$page
log=$(mktemp)

# vite runs as the background process itself, not under npm or npx, which
# would leave it running when the script kills them. Node finds it as the
# frontend would: frontend/node_modules, or the ./node_modules link.
vite=$(cd frontend && node -p 'require("path").join(require.resolve("vite/package.json"), "../bin/vite.js")')
(cd frontend && exec node "$vite" --mode sample --port "$port" --strictPort) >"$log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true; rm -f "$log"' EXIT
trap 'exit 130' INT TERM

tries=0
until curl -fs -o /dev/null "$url"; do
  tries=$((tries + 1))
  if [ "$tries" -gt 60 ] || ! kill -0 "$server" 2>/dev/null; then
    echo "The sample-mode server didn't start on port $port:" >&2
    cat "$log" >&2
    exit 1
  fi
  sleep 0.5
done

# On the Recall page, wait for the gap list, which appears once the sample
# account's recall view has loaded; elsewhere, for anything to render.
if [ "$page" = / ]; then selector=[data-gap-list]; else selector='#root > *'; fi

shoot() {
  npx -y "$PLAYWRIGHT" screenshot --viewport-size="$width,$height" --timeout=30000 \
    --wait-for-selector="$selector" --wait-for-timeout=500 "$url" "$out" >/dev/null
}

# The first run on a machine has no Chromium for this Playwright yet: fetch it
# and try again (the retry shows the error if something else was wrong).
if ! shoot 2>/dev/null; then
  echo "Fetching Chromium for $PLAYWRIGHT…" >&2
  npx -y "$PLAYWRIGHT" install chromium >/dev/null
  shoot
fi
echo "Saved $out"
