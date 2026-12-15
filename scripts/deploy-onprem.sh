#!/usr/bin/env bash
# One-command deploy / update for on-prem (e.g. 192.168.1.10).
# Usage (on the server, inside the repo):
#   ./scripts/deploy-onprem.sh
#   ./scripts/deploy-onprem.sh --tunnel
#   BRANCH=main ./scripts/deploy-onprem.sh
#
# Never targets tbtech.com.vn — only this stack (home.tbtechpro.vn / LAN).

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

BRANCH="${BRANCH:-cursor/tbtech-preview-site-7ed5}"
REMOTE="${REMOTE:-origin}"
USE_TUNNEL=0

for arg in "$@"; do
  case "$arg" in
    --tunnel|-t) USE_TUNNEL=1 ;;
    --help|-h)
      echo "Usage: $0 [--tunnel]"
      echo "  BRANCH=... REMOTE=...  optional env overrides"
      exit 0
      ;;
    *)
      echo "Unknown arg: $arg" >&2
      exit 1
      ;;
  esac
done

if [[ ! -f .env ]]; then
  echo "Missing .env — copy from .env.production.example and fill secrets first:" >&2
  echo "  cp .env.production.example .env && nano .env" >&2
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "docker not found. Install Docker + Compose on this host first." >&2
  exit 1
fi

echo "==> Fetch + checkout ${BRANCH}"
git fetch "$REMOTE" --prune
git checkout "$BRANCH"
git pull --ff-only "$REMOTE" "$BRANCH"

COMPOSE=(docker compose)
if [[ "$USE_TUNNEL" -eq 1 ]]; then
  COMPOSE+=( --profile tunnel )
  if ! grep -qE '^CLOUDFLARE_TUNNEL_TOKEN=.+' .env; then
    echo "WARNING: --tunnel set but CLOUDFLARE_TUNNEL_TOKEN looks empty in .env" >&2
  fi
fi

echo "==> Build + start (${COMPOSE[*]} up -d --build)"
"${COMPOSE[@]}" up -d --build

echo "==> Status"
"${COMPOSE[@]}" ps

APP_PORT="$(grep -E '^APP_PORT=' .env | cut -d= -f2- || true)"
APP_PORT="${APP_PORT:-3080}"
echo
echo "Done. LAN check:  http://127.0.0.1:${APP_PORT}/  and  /admin"
echo "Public (tunnel):  https://home.tbtechpro.vn  (if configured)"
