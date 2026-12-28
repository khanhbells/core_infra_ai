# core_infra_ai (`v1.2.0`)

Bộ khung hạ tầng AI tái sử dụng (Core AI Infrastructure Framework) dành cho các dự án Vibe Coding, ưu tiên chuẩn mở (`AGENTS.md`, `SKILL.md`, Lifecycle Hooks, MCP) và Antigravity.

## Nguyên tắc
1. **Deterministic trước, Prompt sau:** Linter / Typecheck / Hooks / Tests / Golden Evals trước quy tắc bằng chữ.
2. **Progressive Disclosure:** Chỉ nạp luôn `AGENTS.md` gọn nhẹ (≤ 120 dòng); `SKILL.md` chỉ nạp metadata (`name`, `description`) lúc khởi động; `workflows/` và `templates/` nạp theo nhu cầu (on-demand).
3. **Tách biệt Core và Project Overlay:** `core_infra_ai` chỉ chứa quy trình, khuôn mẫu, CLI, Evals và MCP starter tái sử dụng; đặc thù từng dự án (`AGENTS.md`, `docs/specs/`, `docs/patterns.md`, `docs/security.md`, `docs/glossary.md`, `docs/adr/`, `.agents/plugins/`) sống riêng ở dự án đó.
4. **Dogfooding & Eval-Driven:** Mọi thành phần đều được kiểm chứng thực tế trên dự án chuột bạch (`ordering_at_table`) và bảo vệ bằng bộ Golden Evals định lượng.

## Cấu trúc (`v1.2.0`)

```text
core_infra_ai/
├── README.md
├── CHANGELOG.md
├── manifest.yaml                 # Khai báo module lõi & danh sách project_owned_files
├── pain-points.md                # Sổ tay bài học thực tế nuôi dưỡng Hooks / Tests / Evals
├── .github/workflows/ci.yml      # CI tự bảo vệ tests, Golden Evals & DoD CLI
├── core/
│   ├── AGENTS.template.md        # Mẫu AGENTS.md < 100 dòng cho dự án mới
│   ├── precedence.md             # Bảng thứ tự ưu tiên 4 tầng (T0 → T3)
│   ├── agents/                   # 3 vai trò lõi (planner, builder, reviewer), handoff-contract & tests
│   ├── hooks/                    # PreToolUse guard, PostToolUse Biome lint, hooks.json & unit tests
│   ├── templates/                # 7 khuôn chuẩn (spec, plan, adr, review, pr, patterns, security)
│   ├── workflows/                # 4 quy trình (plan-feature, implement, debug-root-cause, review-pr)
│   └── skills/                   # 7 skills chuẩn mở SKILL.md (+ security-audit)
├── packages/
│   ├── cli/                      # `ai-core` CLI 0-dep: init / sync / doctor / rollback + tests
│   └── mcp-starter/              # MCP Server 0-dep: Stdio + Streamable HTTP, Policy, SQL Guard, 2-Tier Memory
├── evals/
│   ├── cases/golden-cases.json   # 17 Golden Cases rút từ pain-points thực tế & AppSec
│   └── runner/                   # Eval runner định lượng + test suite
├── scripts/
│   └── sync-to-project.sh        # Wrapper tương thích ngược gọi `ai-core sync`
└── docs/                         # Cẩm nang, Lộ trình, Authoring Guide & Pruning Playbook
```

## Quick Start (1 lệnh cho dự án mới hoặc đồng bộ)

```bash
# 1. Khởi tạo dự án mới toanh trong 1 lệnh (tạo AGENTS.md, docs/, guard-config.json + sync Core)
node packages/cli/bin/ai-core.mjs init /path/to/new-project --project-name "My App" --pure-code-repo "my_app"

# 2. Đồng bộ bản Core mới vào workspace hiện tại (tự tạo backup snapshot + kiểm tra sửa tay)
node packages/cli/bin/ai-core.mjs sync .. --dry-run
node packages/cli/bin/ai-core.mjs sync ..

# 3. Kiểm tra sức khỏe toàn bộ workspace (Node, token budget, skills, hooks, MCP CWD, boundaries, links)
node packages/cli/bin/ai-core.mjs doctor ..

# 4. Khôi phục snapshot nếu cần rollback
node packages/cli/bin/ai-core.mjs rollback .. --list
node packages/cli/bin/ai-core.mjs rollback ..

# 5. Chạy bộ 12 Golden Evals định lượng
node evals/runner/run-evals.mjs
```

## Trạng thái lộ trình (Hoàn tất v1.0.0)
- **Phase 0:** Nền móng kiểm chứng tự động (`pnpm check:all`) và `AGENTS.md` cho `ordering_at_table`.
- **Phase 1 (`v0.1.x`):** Templates, Workflows, Precedence 4 tầng, 3 Skills đầu tiên & auto-log `pain-points.md`.
- **Phase 2:** Tri thức nghiệp vụ & Ngôn ngữ chung (`architecture.md`, `glossary.md`, `contracts/` tự sinh, 3 ADRs, `gotchas.md`, Context Loading Map).
- **Phase 3 (`v0.2.x`):** Harness & Guardrails (Lifecycle Hooks `PreToolUse`/`PostToolUse`, `arch:check`, Contracts Drift Check, CI, ADR Cross-Check).
- **Phase 4 (`v0.3.x`):** Điều phối 3 vai (`planner` / `builder` / `reviewer`), Pre-Flight Context Packet, Handoff Contract & Git Worktrees (`worktree.mjs`).
- **Phase 5 (`v0.4.0`):** MCP Server 0-dep (`packages/mcp-starter` Stdio + Streamable HTTP), DB Read-Only 2 lớp (`oat_readonly` + SQL Guard), và Memory 2 tầng (`memory-curator`).
- **Phase 6:** *Bỏ qua có chủ đích theo Gate* (dự án chưa vượt ngưỡng >50k–100k LOC / multi-repo).
- **Phase 7 (`v1.0.0`):** Đóng gói `ai-core` CLI (`init`/`sync`/`doctor`/`rollback`), 12 Golden Evals định lượng, PR Template khép vòng phản hồi, Authoring/Pruning guides & Core CI.
