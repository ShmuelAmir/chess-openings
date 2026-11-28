#!/bin/sh
# Screenshot the frontend in sample mode (no Lichess sign-in, no backend):
#
#   scripts/screenshot.sh <out.png> [page]     (page defaults to /, the Recall page)
#
# Run it through `make screenshot OUT=… [PAGE=…]`, which first makes sure
# node_modules is usable. Serves on a free port, so it runs beside `make
# dev-sample` and other worktrees doing the same, and stops the server after.
set -eu

# Its Chromium (revision 1200) is fetched once into ~/Library/Caches/ms-playwright
# (~/.cache/ms-playwright on Linux) and shared by every checkout.
PLAYWRIGHT=playwright@1.57.0

out=${1:?usage: scripts/screenshot.sh <out.png> [page]}
page=${2:-/}
mkdir -p "$(dirname "$out")"
out=$(cd "$(dirname "$out")" && pwd)/$(basename "$out")

port=$(python3 -c 'import socket; s = socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1])')
url=http://localhost:$port$page
log=$(mktemp)

# Job control puts the server in its own process group, so killing the group
# stops vite as well as the npm that started it.
set -m
(cd frontend && exec npm run dev:sample -- --port "$port" --strictPort) >"$log" 2>&1 &
server=$!
set +m
trap 'kill -- -"$server" 2>/dev/null || true; rm -f "$log"' EXIT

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
if [ "$page" = / ]; then selector=.rv-listhead; else selector='#root > *'; fi

shoot() {
  npx -y "$PLAYWRIGHT" screenshot --viewport-size=1440,900 --timeout=30000 \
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
