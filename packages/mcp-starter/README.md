# `@core-infra-ai/mcp-starter` (`v0.4.0`)

Khung MCP Server **0 dependency ngoài** (Node.js 22+) đóng gói sẵn các kỹ thuật cốt lõi của Phase 5:
- **Tool Policy Preflight & Output Limiter (`src/policy.mjs`):** Phân tầng `read-only` / `memory-write` / `external-live` / `expensive`, chặn qua `MCP_BLOCKED_TOOLS`, cắt gọn đầu ra tối đa 220 dòng / 12.000 ký tự.
- **Read-Only SQL Guard (`src/sql-guard.mjs`):** Lớp bảo vệ tầng 2 (kết hợp role PostgreSQL `READ ONLY` tầng 1), chỉ cho `SELECT` / `WITH ... SELECT` / `EXPLAIN SELECT`, chặn mọi mutation / multi-statement `;` / `FOR UPDATE` / bảng hệ thống nhạy cảm, tự ép `LIMIT <= 200` và `statement_timeout = 5s`.
- **Tier-2 Working Memory (`src/memory-store.mjs`):** Ghi nhớ tạm cục bộ có TTL (1–30 ngày), chống trùng theo `topic` (`confirmations += 1`), tự gợi ý thăng hạng lên Team Memory (`docs/adr/`, `docs/gotchas.md`, tests) khi đạt ≥ 2 lần xác nhận.
- **Dual Transport (`src/server.mjs`):** Chạy mặc định qua **Stdio** (`node src/server.mjs`) hoặc **Streamable HTTP** (`node src/server.mjs --http --port 3845`, hỗ trợ `MCP_AUTH_TOKEN` Bearer).

## Chạy nhanh & Kiểm chứng
```bash
# 1. Chạy unit + stdio + Streamable HTTP integration tests
node --test src/mcp-starter.test.mjs

# 2. Chạy ở chế độ Streamable HTTP (dùng chung cho team nội bộ)
MCP_WORKSPACE_ROOT=/path/to/workspace MCP_AUTH_TOKEN=my-secret node src/server.mjs --http --port 3845
```
Xem mẫu cấu hình tại `mcp.example.json` (không hardcode đường dẫn máy cá nhân hoặc secret production).
