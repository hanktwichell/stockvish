#!/usr/bin/env bash
# Tries a built image as a user gets it:  bash test/image.sh IMAGE
set -euo pipefail
image=$1; here=$(cd "$(dirname "$0")" && pwd); name=fairplay-image-test-$$
trap 'docker rm -f "$name" >/dev/null 2>&1 || true; docker volume rm "$name" >/dev/null 2>&1 || true' EXIT
start() { docker run -d --name "$name" -p 127.0.0.1::4010 -v "$name:/data" "$image" >/dev/null; for _ in $(seq 40); do port=$(docker port "$name" 4010 | head -1 | sed 's/.*://'); curl -fs "http://127.0.0.1:$port/api/state" >/dev/null 2>&1 && return; sleep 1; done; docker logs "$name"; echo 'it did not start'; exit 1; }
post() { curl -s -H 'content-type: application/json' -d "$2" "http://127.0.0.1:$port$1"; }
start
token=$(docker logs "$name" 2>&1 | grep -o 'setup=.*' | cut -d= -f2); [ -n "$token" ]
[ "$(docker exec "$name" id -un)" = node ]; echo 'passed  runs as an ordinary user and shows the set-up link'
post /api/setup "{\"token\":\"$token\",\"name\":\"Tester\",\"password\":\"a long password\"}" | grep -q '"admin"'
docker rm -f "$name" >/dev/null; start
post /api/login '{"name":"Tester","password":"a long password"}' | grep -q '"admin"'; echo 'passed  data survives a new container'
for f in / /app.js /brand/brand.css /brand/logo.png /brand/fonts/besley.woff2; do curl -fs -o /dev/null "http://127.0.0.1:$port$f"; done; echo 'passed  the page has all its files'
# A real check. IMAGE_TEST_ARGS: more options for docker, such as a proxy.
docker run --rm ${IMAGE_TEST_ARGS:-} -v "$here:/stockvish/fairplay/test:ro" "$image" node --disable-warning=ExperimentalWarning test/real.test.ts
for _ in $(seq 40); do [ "$(docker inspect -f '{{.State.Health.Status}}' "$name")" = healthy ] && { echo 'passed  reports itself healthy'; exit 0; }; sleep 1; done; echo 'never healthy'; exit 1
