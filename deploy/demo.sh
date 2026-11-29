#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
D=$(mktemp -d)
G= R=
cleanup() {
  [ -z "$G" ] || kill "$G" 2>/dev/null || true
  [ -z "$R" ] || kill "$R" 2>/dev/null || true
  [ -z "$G" ] || wait "$G" 2>/dev/null || true
  [ -z "$R" ] || wait "$R" 2>/dev/null || true
  rm -rf "$D"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
node deploy/init-demo.mjs "$D/state"
S=$D/state
node bin/httpc.mjs gateway "$S/gateway.json" >"$D/gateway.log" 2>&1 & G=$!
node bin/httpc.mjs relay "$S/relay.json" >"$D/relay.log" 2>&1 & R=$!
i=0
until grep -q 'listening' "$D/gateway.log" && grep -q 'listening' "$D/relay.log"; do
  kill -0 "$G" && kill -0 "$R" || { cat "$D/gateway.log" "$D/relay.log"; exit 1; }
  i=$((i+1)); [ "$i" -lt 50 ] || exit 1
  sleep 0.1
done
node bin/httpc.mjs prepare "$S/trust.json" "$S/program.json" "$S/request.json"
node bin/httpc.mjs approve "$S/trust.json" "$S/request.json" north "$S/north.key" "$S/north.json"
node bin/httpc.mjs approve "$S/trust.json" "$S/request.json" south "$S/south.key" "$S/south.json"
node bin/httpc.mjs assemble "$S/request.json" "$S/authorized.json" "$S/north.json" "$S/south.json"
node bin/httpc.mjs submit "$S/client.json" "$S/authorized.json" "$S/receipt.json"
node bin/httpc.mjs verify "$S/trust.json" "$S/authorized.json" "$S/receipt.json"
if node bin/httpc.mjs submit "$S/client.json" "$S/authorized.json" "$S/replay.json"; then
  echo 'FAIL replay accepted'; exit 1
fi
echo 'PASS CLI journey and replay rejection'
