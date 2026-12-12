#!/usr/bin/env sh
# Deploy the static Santa scene in ./project to Cloudflare Workers.
set -eu
cd "$(dirname "$0")"

npx --yes wrangler deploy
