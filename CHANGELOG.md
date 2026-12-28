# Changelog

Mọi thay đổi đáng chú ý của `core_infra_ai` được ghi nhận tại đây theo Semantic Versioning.

## [1.2.0] - 2026-12-28 (AppSec & Security Hardening Pack)
### Added
- `core/skills/security-audit/SKILL.md`: Skill kiểm toán bảo mật ứng dụng theo **8 trục OWASP API Top 10 & Anti-Abuse** (BOLA/IDOR, Auth/Timing-safe, Rate Limit/Resource Bounds, Proxy Trust, Mass Assignment, Injection/XSS/SSRF, Security Headers/TLS, Safe `500`/Log Masking & CVE audit).
- `core/templates/security.template.md`: Khuôn chuẩn `docs/security.md` được `ai-core init` tự động sinh cho mọi dự án mới.
- `evals/cases/golden-cases.json` (`EVAL-16`, `EVAL-17`): Khóa cứng Threat Model, AppSec guardrails trên cả 3 vai và kiểm tra `ai-core init` sinh `docs/security.md`.
### Changed
- `core/templates/feature-spec.template.md`, `core/agents/planner/persona.md`, `core/skills/spec-writing/SKILL.md`: Bổ sung mục bắt buộc **Threat Model & Abuse Cases** cho mọi Feature Spec (spam/rate-limit, giả mạo client, BOLA/IDOR, rò rỉ PII/XSS/SSRF).
- `core/agents/builder/persona.md` & `core/workflows/implement.md`: Bổ sung nguyên tắc **AppSec by Design** (Zod validation, tenant isolation từ JWT server-side, bounded in-memory maps, cấm dangerous sinks, safe `500` masking).
- `core/agents/reviewer/persona.md`, `core/skills/code-review/SKILL.md`, `core/workflows/review-pr.md`: Nâng cấp trục Bảo mật thành **AppSec / OWASP API Adversarial Audit**.
- `core/AGENTS.template.md` & `packages/cli/src/init.mjs`: Gắn `docs/security.md` vào nền tri thức dự án mới.

## [1.1.2] - 2026-12-28 (Detailed Step-by-Step English Comments & SLOC-Compatible Rules)
### Changed
- `core/templates/patterns.template.md`, `core/agents/builder/persona.md`, `core/workflows/implement.md`, `core/agents/reviewer/persona.md`, `core/skills/code-review/SKILL.md`: Siết chuẩn **Detailed English Flow & Intent Comments** lên 4 lớp bắt buộc (Structured Module Header có `Responsibility`/`Flow`/`Invariants`, giải thích State/Refs/Derived values dễ nhầm, tách bước `// Step 1..N` giải thích WHY & FLOW bên trong mọi hàm/handler/effect > ~12 dòng, đánh dấu khối JSX), **cấm comment 1 dòng chung chung cho có**, và mở rộng quyền `reviewer` đánh lỗi khi thiếu giải thích luồng.
- `evals/cases/golden-cases.json`: Cập nhật `EVAL-14` & `EVAL-15` khóa chặt chuẩn `Structured Module Header` và `Step 1..N` trên cả `builder`, `reviewer`, `implement` và `patterns.template.md`.

## [1.1.1] - 2026-12-28 (High-Signal English Code Comments Standard)
### Changed
- `core/templates/patterns.template.md`, `core/AGENTS.template.md`, `core/agents/builder/persona.md`, `core/workflows/implement.md`, `core/agents/reviewer/persona.md`, `core/skills/code-review/SKILL.md`: Bổ sung chuẩn viết **comment tiếng Anh rõ ý đồ & luồng (High-Signal English Comments)** gồm 3 lớp (Module header 2–5 dòng, JSDoc cho exported functions/hooks/components, và inline WHY/FLOW cho nghiệp vụ/lock/guard phức tạp), kèm quy tắc chống comment rác lặp cú pháp và kiểm tra ở Trục #6 của `reviewer`.
- `evals/cases/golden-cases.json`: Bổ sung `EVAL-15` và cập nhật `EVAL-14` khóa cứng chuẩn English Comments cho mọi dự án mới.

## [1.1.0] - 2026-12-28 (Clean Architecture & Long-Term Maintainability Pack)
### Added
- `core/templates/patterns.template.md`: Khuôn chuẩn `docs/patterns.md` (ngân sách file ≤ 500 dòng, hàm complexity ≤ 20, Backend 3 lớp + Result union + Domain Isolation, Frontend Thin Container + Functional Core, Rule of Three, Anti-Band-Aid).
- `packages/cli/src/init.mjs`: `ai-core init` tự động sinh `docs/patterns.md` từ `patterns.template.md` cho mọi dự án mới.
- `evals/cases/golden-cases.json` (`EVAL-13`, `EVAL-14`): Khóa cứng yêu cầu Maintainability trên cả 3 vai + `systematic-debug` và kiểm tra `ai-core init` sinh `docs/patterns.md`.
### Changed
- `core/agents/planner/persona.md` & `core/templates/implementation-plan.template.md`: Bắt buộc **Module Design & Decomposition Check** (kiểm tra số dòng file cũ, kế hoạch tách sub-module/sub-component trước khi nhồi thêm, chọn Pattern từ `docs/patterns.md`, đánh giá Coupling/Ripple Impact).
- `core/agents/builder/persona.md` & `core/workflows/implement.md`: Bắt buộc tuân thủ `docs/patterns.md`, trần ≤ 500 dòng/file, tái sử dụng helper dùng chung, cấm nhồi thêm vào God File và cấm vá chắp vá.
- `core/agents/reviewer/persona.md`, `core/skills/code-review/SKILL.md`, `core/workflows/review-pr.md`, `core/templates/code-review.template.md`: Bổ sung **Trục #6 — Design, Pattern Consistency & Maintainability Audit** kèm quyền đánh `Major` (`REQUEST_CHANGES`) cho God File, band-aid patch, copy-paste liên module và vi phạm ranh giới domain.
- `core/skills/systematic-debug/SKILL.md` & `core/workflows/debug-root-cause.md`: Bổ sung **Structural Fix Gate** (phân biệt sửa tận gốc invariant vs vá triệu chứng `if`) và **Sibling Sweep** (rà các vị trí anh em lặp cùng mẫu lỗi).

## [1.0.1] - 2026-12-28 (Context-Driven Clarify Gate)
### Changed
- `core/skills/spec-writing/SKILL.md`, `core/workflows/plan-feature.md`, `core/agents/planner/persona.md`, `core/AGENTS.template.md`: Bỏ giới hạn cứng "3–5 câu hỏi" ở Gate 1 (Clarify Gate), chuyển sang hỏi **đúng số lượng câu cần thiết theo ngữ cảnh thực tế** (`0` câu nếu yêu cầu + ADR đã rõ, `1–2` câu cho tính năng gọn không bịa thêm câu phụ, hoặc `> 5` câu gom nhóm cho tính năng phức tạp).

## [1.0.0] - 2026-12-25 (Phase 7 — Packaging, `ai-core` CLI, Golden Evals & Long-Term Ops)
### Added
- `packages/cli/`: CLI **0 dependency ngoài** (`ai-core`) với 4 lệnh vận hành chuẩn:
  - `ai-core init <dir>`: Khởi tạo trọn gói dự án mới trong 1 lệnh (`AGENTS.md`, `docs/{architecture,glossary,gotchas}.md`, `docs/{adr,specs,contracts}/`, `.agents/guard-config.json` + sync Core) mà không bao giờ ghi đè file đã có của dự án.
  - `ai-core sync <dir> [--dry-run] [--force]`: Đồng bộ Core kèm kiểm tra sửa tay cục bộ bằng SHA-256 checksum và tự động tạo backup snapshot tại `.agents/.backups/<timestamp>/` (giữ tối đa 5 bản gần nhất).
  - `ai-core rollback <dir> [--list] [--snapshot <id>]`: Khôi phục nhanh `.agents/` về snapshot trước khi sync.
  - `ai-core doctor <dir> [--json]`: Kiểm tra sức khỏe toàn diện (Node version, ngân sách dòng `AGENTS.md <= 120`, version drift/local edits, YAML frontmatter của toàn bộ skills, hooks integrity, MCP plugin entrypoint từ đúng `cwd` plugin, ranh giới `pureCodeRepos`, và broken Markdown links).
- `evals/`: Bộ **12 Golden Cases** (`evals/cases/golden-cases.json`) rút trực tiếp từ `pain-points.md` và Phase 0–5, đi kèm runner định lượng (`evals/runner/run-evals.mjs`) và `evals/runner/evals.test.mjs` đo KPI startup budget, 0 Doc Drift, bảo mật Hook/SQL Guard và quy trình 3 vai.
- `core/templates/pr.template.md`: PR template tích hợp câu hỏi đóng vòng phản hồi chống lặp lỗi.
- `docs/authoring-guide.md` & `docs/pruning-playbook.md`: Sổ tay viết mở rộng không phình ngữ cảnh và quy trình cắt tỉa định kỳ hằng quý.
- `.github/workflows/ci.yml`: CI độc lập bảo vệ chính `core_infra_ai` (unit/integration tests, Golden Evals và smoke test `init → doctor → sync → rollback` trên dự án trắng).
### Changed
- `scripts/sync-to-project.sh`: Chuyển thành wrapper gọn ủy quyền sang `packages/cli/bin/ai-core.mjs sync` (giữ tương thích ngược 100%).
- `packages/mcp-starter/README.md`: Liệt kê đầy đủ 6 MCP tools đã đăng ký để vượt qua kiểm tra `EVAL-07` (0 Doc Drift).

## [0.4.0] - 2026-12-25 (Phase 5 — MCP Tools, Live Read-Only Data & 2-Tier Memory)
### Added
- `packages/mcp-starter/`: Khung MCP Server **0 dependency ngoài** hỗ trợ song song **Stdio** và **Streamable HTTP** (`2025-03-26` + Bearer auth) với 6 tools tinh gọn (`get_project_bundle`, `search_project_knowledge`, `db_describe_schema`, `db_query_readonly`, `memory_remember`, `memory_recall`), đi kèm:
  - `src/policy.mjs`: Tool Policy Preflight (`MCP_BLOCKED_TOOLS`, `expensive` gate) & Output Limiter (cap 220 dòng / 12k ký tự).
  - `src/sql-guard.mjs`: Read-Only SQL Guard tầng 2 (`SELECT`/`WITH`/`EXPLAIN`, chặn mutation/multi-statement/system catalog, ép `LIMIT <= 200` + `BEGIN READ ONLY` + `statement_timeout=5s`).
  - `src/memory-store.mjs`: Tier-2 Working Memory có TTL tự hết hạn, chống trùng theo `topic` và gợi ý thăng hạng lên Team Memory trong Git.
  - `src/mcp-starter.test.mjs`: Bộ test kiểm chứng SQL Guard, Policy/Limiter, Working Memory, real Stdio JSON-RPC và Streamable HTTP server.
- `core/skills/memory-curator/SKILL.md`: Skill quản trị Memory 2 tầng (Git Team Memory vs local Working Memory có TTL) chống thối rữa tri thức.
### Changed
- `manifest.yaml` & `scripts/sync-to-project.sh`: Bảo vệ `.agents/plugins/**` và `.agents/.working-memory.json` thuộc Project Overlay.

## [0.3.1] - 2026-12-25 (Phase 4.1 — Read-Only Subagent Pre-Flight Context)
### Changed
- `core/skills/role-orchestration/SKILL.md` & `core/agents/handoff-contract.md`: Bắt buộc Coordinator chuẩn bị sẵn danh sách đường dẫn `docs/adr/*.md` và đầu ra `git status` + `git diff` (lưu file scratch nếu lớn) trước khi gọi subagent read-only (`planner`/`reviewer` với `EnableWriteTools: false` không có shell).
- `core/agents/agents.test.mjs`: Bổ sung assertion bảo vệ yêu cầu truyền `docs/adr/*.md` và `git diff` trong `role-orchestration/SKILL.md`.

## [0.3.0] - 2026-12-25 (Phase 4 — Role Orchestration & Parallelization)
### Added
- `core/agents/`: Bộ định nghĩa chuẩn cho 3 vai trò lõi (`planner`, `builder`, `reviewer`) tách riêng `config.json` + `persona.md`, đi kèm `handoff-contract.md` (giới hạn summary ≤ 30 dòng, Model Tiering, quy tắc định tuyến `RouteTarget: none | builder | planner`) và `agents.test.mjs` kiểm chứng tự động cả phân quyền lẫn YAML frontmatter của toàn bộ skills.
- `core/skills/role-orchestration/SKILL.md`: Skill chuẩn mở hướng dẫn điều phối 3 vai trò (hỗ trợ cả Antigravity subagents lẫn multi-session thủ công).
- `core/skills/git-worktree/`: Skill + CLI không phụ thuộc ngoài (`scripts/worktree.mjs`) hỗ trợ `create / list / remove / prune` (mặc định đặt tại `<repo-parent>/.worktrees/<repo>/<slug>` để giữ repo code thuần sạch 100%, chặn xóa nhầm worktree còn thay đổi chưa commit) kèm integration test thật (`scripts/worktree.test.mjs`).
### Changed
- `manifest.yaml` & `scripts/sync-to-project.sh`: Đồng bộ thêm `.agents/agents/`, giữ quyền thực thi cho `worktree.mjs`, và tự loại trừ mọi file `*.test.mjs` khỏi workspace đích.

## [0.2.1] - 2026-12-25 (Phase 3.1 — ADR Cross-Check)
### Changed
- `core/skills/spec-writing/SKILL.md`, `core/workflows/plan-feature.md`: Bắt buộc đọc & đối chiếu chéo các ADR (`docs/adr/`) liên quan trước khi chốt Spec (rút kinh nghiệm từ vụ `SPEC-002` bỏ qua `ADR-0002`).
- `core/skills/code-review/SKILL.md`, `core/workflows/review-pr.md`: Bắt buộc Reviewer đối chiếu chéo cả Feature Spec lẫn `docs/adr/` để phát hiện lỗi Spec lệch ADR.

## [0.2.0] - 2026-12-25 (Phase 3 — Harness & Guardrails)
### Added
- `core/hooks/pre-tool-guard.mjs`: `PreToolUse` hook chặn đọc/sửa `.env`/private keys, chặn lệnh hủy hoại (`rm -rf /`, `git push --force main`, `git reset --hard`, `DROP TABLE`), và bảo vệ ranh giới `pureCodeRepos` / `generatedDirs` (đọc từ `.agents/guard-config.json` của từng workspace).
- `core/hooks/post-edit-lint.mjs`: `PostToolUse` hook chạy Biome tức thì trên đúng 1 file vừa sửa (~20–50ms) và trả thẳng lỗi về cho AI tự sửa.
- `core/hooks/hooks.json`: Cấu hình Antigravity lifecycle hooks chuẩn camelCase protojson.
- `core/hooks/hooks.test.mjs`: Bộ unit test bằng `node --test` kiểm chứng cả `PreToolUse` và `PostToolUse`.
- Cập nhật `manifest.yaml` & `scripts/sync-to-project.sh` tự động đồng bộ `hooks/` và `hooks.json` mà không ghi đè `.agents/guard-config.json`.

## [0.1.1] - 2026-12-24 (Phase 1.1)
### Added / Changed
- Tích hợp cơ chế tự động ghi nhận bài học vào `Pain Points Log` (có bộ lọc ngưỡng `Critical`/`Major`, bug thật, hoặc khi người dùng sửa lưng AI; chống trùng lặp, bỏ qua lỗi typo/lint nhỏ) vào `systematic-debug`, `code-review`, `debug-root-cause.md`, `review-pr.md`, và `AGENTS.template.md`.

## [0.1.0] - 2026-12-24 (Phase 1)
### Added
- `core/templates/`: 4 khuôn chuẩn (`feature-spec`, `implementation-plan`, `adr`, `code-review`).
- `core/workflows/`: 4 quy trình gọn nhẹ (`plan-feature`, `implement`, `debug-root-cause`, `review-pr`).
- `core/skills/`: 3 skills chuẩn mở `SKILL.md` (`spec-writing`, `systematic-debug`, `code-review`).
- `core/precedence.md`: Bảng thứ tự ưu tiên chỉ dẫn 4 tầng (`T0 → T3`).
- `core/AGENTS.template.md`: Mẫu `AGENTS.md` tái sử dụng (<100 dòng).
- `manifest.yaml` & `scripts/sync-to-project.sh`: Đồng bộ bộ khung Core sang `.agents/` của dự án đích mà không đụng vào Project Overlay.
