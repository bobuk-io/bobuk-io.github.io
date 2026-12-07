#!/bin/sh
# Build the landing site for https://bobuk.io and copy it to the bobuk-io stack
# on oranges.team. The stack is a sigma static stack: its proxy serves a published
# copy of data/public, so after rsync `ss-static sync` publishes the new files.
set -eu
cd "$(dirname "$0")/.."

SITE_URL=https://bobuk.io
DEPLOY_HOST=${DEPLOY_HOST:-oranges.team}
DEPLOY_PATH=${DEPLOY_PATH:-/stacks/bobuk-io/data/public/}
DEPLOY_STACK=${DEPLOY_STACK:-bobuk-io}
SS_STATIC=${SS_STATIC:-/stacks/sigma/bin/ss-static}
DEPLOY_STACK_DIR=${DEPLOY_STACK_DIR:-/stacks/$DEPLOY_STACK}

npm run sync:github
SITE_URL=$SITE_URL ASTRO_TELEMETRY_DISABLED=1 npm run build
npm test
# Without the sync the proxy keeps serving the previous publish of a static stack.
# A Compose stack (no static.toml) serves data/public directly and needs nothing.
if [ -d "$DEPLOY_PATH" ]; then
  # Running on the server itself (CM Deploy on oranges): copy locally, no ssh.
  echo "deploy mode: local, target $DEPLOY_PATH"
  rsync -a --delete --delay-updates dist/ "$DEPLOY_PATH"
  if [ -f "$DEPLOY_STACK_DIR/static.toml" ]; then
    "$SS_STATIC" sync "$DEPLOY_STACK"
  fi
else
  echo "deploy mode: ssh, target $DEPLOY_HOST:$DEPLOY_PATH"
  rsync -a --delete --delay-updates dist/ "$DEPLOY_HOST:$DEPLOY_PATH"
  # The login shell there is fish, so the check runs in an explicit sh.
  ssh "$DEPLOY_HOST" "sh -c 'if [ -f $DEPLOY_STACK_DIR/static.toml ]; then $SS_STATIC sync $DEPLOY_STACK; fi'"
fi

status=0
for path in / /ru/ /uk/ /sitemap.xml; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$SITE_URL$path?v=$(date +%s)")
  echo "$code $SITE_URL$path"
  [ "$code" = 200 ] || status=1
done
exit $status
