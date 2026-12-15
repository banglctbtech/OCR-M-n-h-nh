#!/usr/bin/env bash
# Chạy trên máy bạn (có SSH tới server). Mặc định: 192.168.1.10
#   ./scripts/deploy-from-pc.sh
#   ./scripts/deploy-from-pc.sh --tunnel
#   DEPLOY_HOST=192.168.1.10 DEPLOY_USER=bang DEPLOY_PATH=~/tbtech-preview ./scripts/deploy-from-pc.sh

set -euo pipefail

DEPLOY_HOST="${DEPLOY_HOST:-192.168.1.10}"
DEPLOY_USER="${DEPLOY_USER:-}"
DEPLOY_PATH="${DEPLOY_PATH:-~/tbtech-preview}"
FLAGS=()

for arg in "$@"; do
  case "$arg" in
    --tunnel|-t) FLAGS+=(--tunnel) ;;
  esac
done

TARGET="${DEPLOY_HOST}"
if [[ -n "$DEPLOY_USER" ]]; then
  TARGET="${DEPLOY_USER}@${DEPLOY_HOST}"
fi

echo "SSH ${TARGET} → ${DEPLOY_PATH} → deploy-onprem.sh ${FLAGS[*]:-}"
# shellcheck disable=SC2029
ssh "$TARGET" "cd ${DEPLOY_PATH} && ./scripts/deploy-onprem.sh ${FLAGS[*]:-}"
