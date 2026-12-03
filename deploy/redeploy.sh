#!/usr/bin/env bash
# Ships the last commit (git HEAD, not uncommitted changes) to the VPS and rebuilds the app.
# Run from the repo root: bash deploy/redeploy.sh
# Server-only files that are never overwritten: deploy/.env (passwords), uploads/ (photos), the db volume.
set -euo pipefail

HOST=${HOST:-raspiNim@187.53.134.187}
REMOTE=${REMOTE:-apps/success-stories}
PORT=${PUBLISH:-8150}

cd "$(git rev-parse --show-toplevel)"
if [ -n "$(git status --porcelain)" ]; then
  echo "Note: uncommitted changes are NOT deployed (this ships git HEAD $(git rev-parse --short HEAD))."
fi

echo "==> shipping $(git rev-parse --short HEAD)"
git archive --format=tar HEAD | ssh "$HOST" "mkdir -p $REMOTE/uploads && tar -x -C $REMOTE"

ssh "$HOST" "test -f $REMOTE/deploy/.env" || {
  echo "deploy/.env is missing on the server: create it first (see deploy/README.md)"; exit 1; }

echo "==> building and starting"
ssh "$HOST" "cd $REMOTE/deploy && docker compose up -d --build --remove-orphans && docker image prune -f >/dev/null"

echo "==> checking"
for i in $(seq 1 30); do
  code=$(ssh "$HOST" "curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$PORT/api/students" || true)
  [ "$code" = 200 ] && break
  sleep 2
done
echo "/api/students -> $code"
[ "$code" = 200 ] || { ssh "$HOST" "cd $REMOTE/deploy && docker compose logs --tail 40 app"; exit 1; }
echo "Live at http://187.53.134.187:$PORT  (admin: /admin)"
