# Code Review Report: <Tên PR / Branch / Task>

> **Diff Scope:** `git diff <base>...<head>` (luôn dùng 3 dấu chấm `...`)
> **Spec tham chiếu:** `docs/specs/<spec-file>.md` (hoặc mô tả yêu cầu nếu bugfix)
> **Kết luận (Verdict):** `APPROVE | REQUEST_CHANGES | NEEDS_VERIFICATION`

---

## 1. Spec-to-Code Mapping (Đối chiếu từng AC)
| AC | Trạng thái | Bằng chứng (`file:line`) | Ghi chú |
|---|---|---|---|
| `AC-1` | `PASS \| FAIL \| PARTIAL \| MISSING` | `path/file.ts:42` | ... |
| `AC-2` | `PASS \| FAIL \| PARTIAL \| MISSING` | `path/file.ts:88` | ... |

## 2. Phát hiện chi tiết (Findings)
> Chỉ báo cáo phát hiện đã **đọc file thật và xác minh** (vượt qua Anti-False-Positive Gate).
> Gắn `Confidence: X/10` riêng cho **từng** phát hiện.

### Critical (Phải sửa trước khi merge — bug đúng đắn, mất dữ liệu, bảo mật)
- **[C1]** `<file:line>` — **<Tóm tắt vấn đề>** *(Confidence: 9/10)*
  - **Bằng chứng:** <Trích dẫn/mô tả logic thực tế trong code>
  - **Tác động:** <Điều gì xảy ra nếu giữ nguyên>
  - **Đề xuất sửa:** <Hướng sửa tối thiểu>

### Major (Thiếu AC, edge case quan trọng, vi phạm invariant/kiến trúc, God File, fix chắp vá hoặc lệch `docs/patterns.md`)
- *(Không có — hoặc liệt kê theo mẫu trên)*

### Minor (Độ rõ ràng, đặt tên, tối ưu nhỏ — không chặn merge)
- *(Không có — hoặc liệt kê ngắn gọn)*

## 3. Needs-Verify (Chưa thể kết luận hoàn toàn từ đọc tĩnh)
- <Ví dụ: Cần kiểm tra migration trên DB thật / kiểm tra UI thực tế / kiểm tra load>

## 4. Kết quả lệnh kiểm chứng
- Lệnh đã chạy: `<vd: pnpm check:all>` → `<PASS / FAIL>`
- Phần chưa chạy được: `<Ghi trung thực nếu có>`
