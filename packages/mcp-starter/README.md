# `@core-infra-ai/mcp-starter` (`v1.0.0`)

Khung MCP Server **0 dependency ngoài** (Node.js 22+) đóng gói sẵn các kỹ thuật cốt lõi của Phase 5:
- **Tool Policy Preflight & Output Limiter (`src/policy.mjs`):** Phân tầng `read-only` / `memory-write` / `external-live` / `expensive`, chặn qua `MCP_BLOCKED_TOOLS`, cắt gọn đầu ra tối đa 220 dòng / 12.000 ký tự.
- **Read-Only SQL Guard (`src/sql-guard.mjs`):** Lớp bảo vệ tầng 2 (kết hợp role PostgreSQL `READ ONLY` tầng 1), chỉ cho `SELECT` / `WITH ... SELECT` / `EXPLAIN SELECT`, chặn mọi mutation / multi-statement `;` / `FOR UPDATE` / bảng hệ thống nhạy cảm, tự ép `LIMIT <= 200` và `statement_timeout = 5s`.
- **Tier-2 Working Memory (`src/memory-store.mjs`):** Ghi nhớ tạm cục bộ có TTL (1–30 ngày), chống trùng theo `topic` (`confirmations += 1`), tự gợi ý thăng hạng lên Team Memory (`docs/adr/`, `docs/gotchas.md`, tests) khi đạt ≥ 2 lần xác nhận.
- **Dual Transport (`src/server.mjs`):** Chạy mặc định qua **Stdio** (`node src/server.mjs`) hoặc **Streamable HTTP** (`node src/server.mjs --http --port 3845`, hỗ trợ `MCP_AUTH_TOKEN` Bearer).

## 6 MCP Tools đã đăng ký (`src/tools.mjs`)
1. `get_project_bundle` — Tóm tắt nhanh `AGENTS.md`, version `core_infra_ai`, danh sách `docs/adr/`, `docs/specs/`, `docs/contracts/`, và mục Working Memory chờ thăng hạng.
2. `search_project_knowledge` — Tìm kiếm từ khóa có xếp hạng trên toàn bộ tài liệu dự án (`docs/`, `AGENTS.md`, `pain-points.md`).
3. `db_describe_schema` — Đọc schema bảng/cột trực tiếp từ PostgreSQL read-only (tự fallback về `docs/contracts/db-schema.sql` nếu DB offline).
4. `db_query_readonly` — Thực thi truy vấn `SELECT` / `WITH ... SELECT` / `EXPLAIN SELECT` qua 2 lớp bảo vệ Read-Only (`oat_readonly` + SQL Guard).
5. `memory_remember` — Ghi hoặc củng cố ghi chú ngắn (≤ 240 ký tự) có TTL vào Tier-2 Working Memory.
6. `memory_recall` — Tra cứu các ghi chú còn hiệu lực trong Tier-2 Working Memory (lọc theo từ khóa, tag, hoặc `onlyPromotionCandidates`).

## Chạy nhanh & Kiểm chứng
```bash
# 1. Chạy unit + stdio + Streamable HTTP integration tests
node --test src/mcp-starter.test.mjs

# 2. Chạy ở chế độ Streamable HTTP (dùng chung cho team nội bộ)
MCP_WORKSPACE_ROOT=/path/to/workspace MCP_AUTH_TOKEN=my-secret node src/server.mjs --http --port 3845
```
Xem mẫu cấu hình tại `mcp.example.json` (không hardcode đường dẫn máy cá nhân hoặc secret production).
