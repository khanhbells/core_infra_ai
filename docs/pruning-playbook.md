# Pruning Playbook — Cắt tỉa định kỳ chống mục nát hạ tầng AI

> **Triết lý:** Một bộ hạ tầng AI khỏe mạnh không phải là bộ hạ tầng có nhiều dòng hướng dẫn nhất, mà là bộ hạ tầng **nhẹ nhất mà vẫn giữ điểm Golden Evals = 100%**.

## 1. Khi nào cần chạy Pruning?
- **Hằng tuần (15 phút):** Rà [pain-points.md](../pain-points.md). Bất kỳ lỗi nào xuất hiện ≥ 2 lần → chuyển thành **Hook / Linter / Unit Test / Golden Case**, rồi cập nhật trạng thái đã fix.
- **Hằng quý hoặc khi nâng đời LLM mới (Pruning Day):**
  1. Chạy `node evals/runner/run-evals.mjs` và `node packages/cli/bin/ai-core.mjs doctor <workspace>` để ghi nhận baseline.
  2. Rà `docs/gotchas.md`, `AGENTS.md`, `core/skills/*/SKILL.md`:
     - Mục nào **đã có Linter / Hook / Test bảo vệ** → **xóa khỏi `docs/gotchas.md`**.
     - Quy tắc nào model thế hệ mới **tự làm đúng 100% không cần nhắc** → thử bỏ và chạy lại Golden Evals; nếu vẫn 100% thì xóa vĩnh viễn!
     - Working Memory (`.agents/.working-memory.json`) có entry nào đạt `confirmations >= 2` → hoặc thăng hạng lên Git (`docs/adr/`, test), hoặc bỏ qua nếu chỉ là dữ liệu runtime tạm.

## 2. Chỉ số sức khỏe (KPI Guardrails)
| Chỉ số | Ngưỡng khỏe mạnh | Công cụ đo tự động |
|---|---|---|
| Startup overhead `AGENTS.md` | ≤ 120 dòng | `ai-core doctor` (`overlay.agents_md`) |
| Golden Evals pass rate | 100% (0 regression) | `node evals/runner/run-evals.mjs` |
| MCP & Contracts Doc Drift | 0 lệch | `EVAL-07` + `check-workspace.sh` |
| Broken Markdown links | 0 link chết | `ai-core doctor` (`docs.links`) |
| Pure-code repo boundary | 0 file AI lọt vào repo code | `ai-core doctor` (`boundary.pure_code`) |

## 3. Quy tắc Versioning (SemVer)
- `PATCH` (`1.0.x`): Sửa bug nhỏ trong hook/CLI/skill hoặc bổ sung 1 Golden Case.
- `MINOR` (`1.x.0`): Thêm skill mới, lệnh CLI mới, hoặc MCP tool mới (tương thích ngược).
- `MAJOR` (`x.0.0`): Thay đổi cấu trúc `.agents/` hoặc bỏ module cũ. Luôn cập nhật `manifest.yaml`, `CHANGELOG.md` và gắn Git tag `vX.Y.Z`.

