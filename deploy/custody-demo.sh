#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
D=$(mktemp -d)
I= G= R=
cleanup(){
 for p in "$I" "$G" "$R"; do [ -z "$p" ] || kill "$p" 2>/dev/null || true; done
 for p in "$I" "$G" "$R"; do [ -z "$p" ] || wait "$p" 2>/dev/null || true; done
 rm -rf "$D"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
node bin/custody.mjs init "$D/state"
S="$D/state"
node bin/custody.mjs issuer "$S/issuer/config.json" >"$D/issuer.log" 2>&1 & I=$!
node bin/custody.mjs gateway "$S/gateway/config.json" >"$D/gateway.log" 2>&1 & G=$!
node bin/custody.mjs relay "$S/relay/config.json" >"$D/relay.log" 2>&1 & R=$!
n=0
until grep -q listening "$D/issuer.log" && grep -q listening "$D/gateway.log" && grep -q listening "$D/relay.log"; do
 kill -0 "$I" && kill -0 "$G" && kill -0 "$R" || { cat "$D/"*.log; exit 1; }
 n=$((n+1)); [ "$n" -lt 60 ] || exit 1
 sleep .1
done
node bin/custody.mjs issue "$S/client/config.json" /index.html "$D/ticket.json"
node bin/custody.mjs read "$S/client/config.json" "$D/ticket.json" "$D/index.html"
grep -q 'Conjugate custody' "$D/index.html"
if node bin/custody.mjs read "$S/client/config.json" "$D/ticket.json" "$D/replay.html"; then exit 1; fi
echo 'PASS three independent role processes and first custody CLI'
