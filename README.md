# core_infra_ai

Bộ khung hạ tầng AI tái sử dụng (Core AI Infrastructure Framework) dành cho các dự án Vibe Coding, ưu tiên chuẩn mở (`AGENTS.md`, `SKILL.md`, Hooks, MCP) và Antigravity.

## Nguyên tắc
1. **Deterministic trước, Prompt sau:** Linter / Typecheck / Hooks / Tests trước quy tắc bằng chữ.
2. **Progressive Disclosure:** Chỉ nạp luôn `AGENTS.md` gọn nhẹ; `SKILL.md` chỉ nạp metadata (`name`, `description`) lúc khởi động; `workflows/` và `templates/` nạp theo nhu cầu (on-demand).
3. **Tách biệt Core và Project Overlay:** `core_infra_ai` chỉ chứa quy trình, khuôn mẫu và kỹ năng tái sử dụng; đặc thù từng dự án (`AGENTS.md`, `docs/specs/`, `docs/glossary.md`, `docs/adr/`) sống riêng trong repo dự án đó.
4. **Dogfooding trước khi đóng gói:** Mọi thành phần đều được kiểm chứng thực tế trên dự án chuột bạch (`ordering_at_table`).

## Cấu trúc hiện tại (`v0.4.0`)

```text
core_infra_ai/
├── README.md
├── CHANGELOG.md
├── manifest.yaml                 # Khai báo các module lõi & cơ chế disclosure
├── pain-points.md                # Sổ tay thu thập lỗi AI thực tế để nâng cấp Core
├── core/
│   ├── AGENTS.template.md        # Mẫu AGENTS.md < 100 dòng cho dự án mới
│   ├── precedence.md             # Bảng thứ tự ưu tiên 4 tầng (T0 → T3)
│   ├── agents/                   # 3 vai trò lõi (planner, builder, reviewer), handoff-contract & tests
│   ├── hooks/                    # PreToolUse guard, PostToolUse Biome lint, hooks.json & unit tests
│   ├── templates/                # 4 khuôn chuẩn (feature-spec, implementation-plan, adr, code-review)
│   ├── workflows/                # 4 quy trình (plan-feature, implement, debug-root-cause, review-pr)
│   └── skills/                   # 6 skills chuẩn mở SKILL.md (+ memory-curator)
├── packages/
│   └── mcp-starter/              # MCP Server 0-dep (Stdio + Streamable HTTP, Policy, SQL Guard, 2-Tier Memory)
├── scripts/
│   └── sync-to-project.sh        # Đồng bộ core/ sang <project>/.agents/
└── docs/                         # Cẩm nang & Lộ trình xây dựng
```

## Cách đồng bộ vào một dự án (hoặc Workspace Wrapper)

```bash
# Đồng bộ vào thư mục workspace bọc ngoài (giữ repo code 100% thuần code)
./scripts/sync-to-project.sh ..

# Hoặc đồng bộ trực tiếp vào thư mục gốc của 1 dự án cụ thể
./scripts/sync-to-project.sh /path/to/target-project
```

Script sẽ đồng bộ `skills/`, `agents/`, `workflows/`, `templates/`, `precedence.md`, `hooks/` và `hooks.json` vào `<target>/.agents/` và tạo file dấu vết `.agents/.ai-core-sync.json`, tuyệt đối không ghi đè `AGENTS.md`, `.agents/guard-config.json` hay `docs/` của dự án đích.

## Trạng thái lộ trình
- **Phase 0 (Hoàn thành):** Dựng nền móng kiểm chứng tự động (`pnpm check:all`) và `AGENTS.md` cho `ordering_at_table`.
- **Phase 1 (Hoàn thành v0.1.x):** Đóng gói Templates, Workflows, Precedence 4 tầng, 3 Skills đầu tiên, auto-log `pain-points.md` và script sync.
- **Phase 2 (Hoàn thành):** Tri thức nghiệp vụ & Ngôn ngữ chung (`architecture.md`, `glossary.md`, `contracts/` tự sinh, 3 ADRs, `gotchas.md`, Context Loading Map).
- **Phase 3 (Hoàn thành v0.2.x):** Harness & Guardrails (Lifecycle Hooks `PreToolUse`/`PostToolUse`, `arch:check`, Contracts Drift Check, CI GitHub Actions, ADR Cross-Check).
- **Phase 4 (Hoàn thành v0.3.x):** Điều phối 3 vai trò (`planner` / `builder` / `reviewer`), Pre-Flight Context Packet cho subagent read-only, Handoff Contract & Model Tiering, và Song song hóa bằng Git Worktrees (`worktree.mjs` + tests).
- **Phase 5 (Hoàn thành v0.4.0):** MCP Tools (`packages/mcp-starter` hỗ trợ Stdio + Streamable HTTP, Tool Policy, Output Limiter), DB Read-Only 2 lớp (`GRANT SELECT` + SQL Guard), và Memory 2 tầng (`memory-curator` skill + TTL Working Memory).
- **Phase 6 / Phase 7 (Tiếp theo):** Bỏ qua Phase 6 (chưa đạt ngưỡng >50k–100k LOC / multi-repo) → tiến thẳng sang **Phase 7** (Đóng gói CLI `init/sync/doctor` + Golden Evals Suite `v1.0.0`).
