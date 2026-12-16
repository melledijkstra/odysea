#!/usr/bin/env bash
# ==============================================================================
# Odysea Server Entrypoint (compatible with raspberrypi webapp@.service)
# ==============================================================================
# Runs @odysea/server directly via tsx using `exec` so systemd tracks the real
# process PID without extra pnpm wrapper overhead on a 1 GB RAM Raspberry Pi.
#
# Prerequisites (run once after cloning or pulling updates):
#   pnpm install --filter @odysea/server... --frozen-lockfile
#   pnpm --filter @odysea/server... build
#   pnpm --filter @odysea/server migrate
# ==============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${REPO_ROOT}/apps/server"

TSX_BIN="./node_modules/.bin/tsx"
if [[ ! -x "${TSX_BIN}" ]]; then
  echo "ERROR: ${TSX_BIN} not found. Run 'pnpm install --filter @odysea/server...' first." >&2
  exit 1
fi

exec "${TSX_BIN}" src/index.ts
