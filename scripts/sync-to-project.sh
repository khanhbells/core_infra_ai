#!/usr/bin/env bash
set -euo pipefail

# Wrapper giữ tương thích ngược: ủy quyền cho `ai-core sync` (v1.0.0)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLI_BIN="${SCRIPT_DIR}/../packages/cli/bin/ai-core.mjs"

if [[ $# -lt 1 ]]; then
  echo "Cách dùng: $0 <duong-dan-du-an-dich> [--dry-run] [--force]" >&2
  exit 1
fi

exec node "${CLI_BIN}" sync "$@"
