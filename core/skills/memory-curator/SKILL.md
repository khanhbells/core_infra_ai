---
name: memory-curator
description: >-
  Manages 2-tier project memory (Tier-1 Team Memory in Git vs Tier-2 local Working Memory
  with TTL) to prevent knowledge rot across sessions. Use at the end of a major task or
  debugging session to save short working context, review promotion candidates, and promote
  verified lessons into docs/adr/, docs/gotchas.md, pain-points.md, or deterministic tests
  (e.g., "lưu memory", "tổng kết bài học", "curate memory", "promote working memory").
---

# Memory Curator (Chiến lược Memory 2 tầng)

Giữ cho tri thức AI **luôn sắc nét, không bị trùng lặp và không thối rữa** bằng cách tách rõ 2 tầng:

| Tầng | Nơi lưu | Ai duyệt? | Dùng cho cái gì? |
|---|---|---|---|
| **Tầng 1 — Team Memory (Git)** | `docs/adr/`, `docs/gotchas.md`, `docs/glossary.md`, `pain-points.md`, **unit tests / lint rules** | Con người duyệt qua PR/review | Quyết định kiến trúc đã chốt, bẫy thực tế lặp lại, ràng buộc bất biến. |
| **Tầng 2 — Working Memory (Local, có TTL)** | `.agents/.working-memory.json` (qua MCP tools `memory_remember` / `memory_recall`) | AI tự ghi tạm (≤ 240 ký tự, TTL 1–30 ngày) | Ghi chú điều tra dở dang, giả thuyết, phát hiện mới cần xác nhận thêm trước khi đưa vào Git. |

## Quy trình chuẩn

### 1. Trong lúc làm việc / điều tra
- Khi bắt đầu task liên quan đến lịch sử lỗi hoặc quyết định cũ: gọi `memory_recall` (nếu `project-core-mcp` đang bật) song song với đọc `docs/gotchas.md` và `docs/adr/`.
- Khi phát hiện 1 sự thật ngắn đáng nhớ trong tuần (vd: tên container, lệnh test đặc thù, 1 rủi ro chưa đủ lớn để viết ADR) → gọi `memory_remember` với `topic` rõ ràng và `summary <= 240 ký tự`. Nếu chủ đề đã tồn tại, tool tự củng cố (`confirmations += 1`) thay vì tạo bản sao rác.

### 2. Cuối mỗi task lớn (Curation Gate — tối đa 1–3 đề xuất)
1. Kiểm tra `memory_recall(onlyPromotionCandidates: true)` (các mục được xác nhận ≥ 2 lần) và kết quả review/debug của phiên.
2. Với mỗi bài học thật, chọn **đúng nơi hạ cánh theo thứ tự ưu tiên** (Deterministic trước, Prompt sau):
   1. **Viết Unit / Integration Test hoặc Linter / Arch Rule** *(ưu tiên cao nhất — máy tự kiểm mãi mãi)*.
   2. **Ghi 1–3 dòng vào `docs/gotchas.md` hoặc `docs/adr/`** *(nếu máy chưa tự check được)*.
   3. **Ghi 1 dòng vào `pain-points.md`** *(nếu là lỗi `Critical`/`Major`, bug thật, hoặc bị user sửa lưng)*.
3. **Không nhồi nhét:** Mỗi phiên đề xuất tối đa **1–3 mục chất lượng cao**; mục nào đã có test/linter bảo vệ thì xóa khỏi `docs/gotchas.md` để chống phình ngữ cảnh.
