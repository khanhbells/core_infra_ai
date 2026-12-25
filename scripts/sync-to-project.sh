#!/usr/bin/env bash
set -euo pipefail

# Đồng bộ bộ khung Core (v0.4.0) sang thư mục `.agents/` của dự án đích.
# Không bao giờ ghi đè AGENTS.md, .agents/guard-config.json, .agents/plugins/ hay docs/ thuộc Project Overlay.

CORE_VERSION="0.4.0"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CORE_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

if [[ $# -ne 1 ]]; then
  echo "Cách dùng: $0 <duong-dan-du-an-dich>" >&2
  exit 1
fi

TARGET_DIR="$(cd "$1" && pwd)"

if [[ "${TARGET_DIR}" == "${CORE_ROOT}" ]]; then
  echo "Lỗi: Không thể sync vào chính thư mục core_infra_ai." >&2
  exit 1
fi

DEST="${TARGET_DIR}/.agents"
mkdir -p "${DEST}"

# Xóa bản sync cũ của đúng 5 thư mục do Core quản lý để tránh file mồ côi
rm -rf "${DEST}/skills" "${DEST}/agents" "${DEST}/workflows" "${DEST}/templates" "${DEST}/hooks"
mkdir -p "${DEST}/skills" "${DEST}/agents" "${DEST}/workflows" "${DEST}/templates" "${DEST}/hooks"

cp -R "${CORE_ROOT}/core/skills/." "${DEST}/skills/"
cp -R "${CORE_ROOT}/core/agents/." "${DEST}/agents/"
cp -R "${CORE_ROOT}/core/workflows/." "${DEST}/workflows/"
cp -R "${CORE_ROOT}/core/templates/." "${DEST}/templates/"
cp "${CORE_ROOT}/core/precedence.md" "${DEST}/precedence.md"

# Không mang file unit test của Core sang workspace đích
find "${DEST}/skills" "${DEST}/agents" -type f -name '*.test.mjs' -delete
if [[ -f "${DEST}/skills/git-worktree/scripts/worktree.mjs" ]]; then
  chmod +x "${DEST}/skills/git-worktree/scripts/worktree.mjs"
fi

# Đồng bộ Lifecycle Hooks (không copy hooks.test.mjs sang workspace đích)
cp "${CORE_ROOT}/core/hooks/pre-tool-guard.mjs" "${DEST}/hooks/pre-tool-guard.mjs"
cp "${CORE_ROOT}/core/hooks/post-edit-lint.mjs" "${DEST}/hooks/post-edit-lint.mjs"
chmod +x "${DEST}/hooks/pre-tool-guard.mjs" "${DEST}/hooks/post-edit-lint.mjs"
cp "${CORE_ROOT}/core/hooks/hooks.json" "${DEST}/hooks.json"

SYNCED_AT="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
cat > "${DEST}/.ai-core-sync.json" <<EOF
{
  "source": "core_infra_ai",
  "version": "${CORE_VERSION}",
  "syncedAt": "${SYNCED_AT}",
  "modules": ["skills", "agents", "workflows", "templates", "precedence", "hooks"]
}
EOF

echo "✅ Đã đồng bộ core_infra_ai v${CORE_VERSION} -> ${DEST}"
echo "   - Skills:     .agents/skills/ (Antigravity auto-discovery / Progressive Disclosure)"
echo "   - Agents:     .agents/agents/ (planner, builder, reviewer + handoff-contract.md)"
echo "   - Workflows:  .agents/workflows/ (On-demand)"
echo "   - Templates:  .agents/templates/ (On-demand)"
echo "   - Precedence: .agents/precedence.md"
echo "   - Hooks:      .agents/hooks.json + .agents/hooks/ (PreToolUse + PostToolUse)"
