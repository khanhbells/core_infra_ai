---
name: code-review
description: >-
  Performs structured, high-signal code reviews using 3-dot git diff,
  Spec-to-Code mapping (AC-1..AC-n -> file:line), an Anti-False-Positive Gate,
  and per-finding Confidence scores. Use whenever the user asks to review a PR,
  branch, commit, or local changes before committing or merging (e.g., "review code",
  "review PR", "kiểm tra diff", "soi lỗi trước khi commit").
---

# Skill: Code Review (Spec-to-Code & Anti-False-Positive)

Review code theo bằng chứng xác thực — ưu tiên bắt đúng lỗi thiếu yêu cầu, lỗi dữ liệu/bảo mật và **loại bỏ comment suy đoán (false positive)**.

## Quy trình thực hiện

1. **Chốt đúng phạm vi Diff (3 dấu chấm):**
   - Với branch/PR: chạy `git diff <base>...<head>` (**bắt buộc 3 dấu chấm `...`** để không dính commit thừa từ nhánh gốc).
   - Với thay đổi chưa commit trên máy: chạy `git status`, `git diff`, và `git diff --cached`.
   - Tham khảo quy trình đầy đủ tại `.agents/workflows/review-pr.md` (nếu có).

2. **Tách tiêu chí kiểm tra trước khi soi code:**
   - Đọc `AGENTS.md` (nắm các ràng buộc bất biến), `docs/patterns.md` *(nếu có — chuẩn pattern & ngân sách kích thước)*, file Spec tương ứng trong `docs/specs/`, và **các ADR (`docs/adr/`) liên quan** tới miền nghiệp vụ đang review (để bắt cả lỗi Spec bị lệch so với ADR!).
   - Liệt kê rõ từng `AC-1..AC-n` và các bất biến từ ADR để làm checklist đối chiếu.

3. **Spec-to-Code Mapping & Soi 6 trục rủi ro:**
   - Map từng `AC-n` tới đúng `file:line` trong code và đánh dấu `PASS | FAIL | PARTIAL | MISSING`.
   - Kiểm tra 6 nhóm rủi ro chính:
     1. **Đúng đắn nghiệp vụ:** Sai công thức, lệch state machine, vi phạm ràng buộc tiền tệ/snapshot.
     2. **Dữ liệu & Concurrency:** Race condition, thiếu transaction/constraint/index, xóa cứng gây hỏng dữ liệu lịch sử.
     3. **Bảo mật ứng dụng (AppSec / OWASP API):** Kiểm tra BOLA/IDOR & cô lập `storeId`/`tenantId` lấy từ JWT server-side; Mass Assignment (client gửi đè giá/role/`slug`); thiếu Rate Limit/Anti-Abuse hoặc unbounded `Map` trên endpoint public/auth; `trustProxy` & Security Headers (`CSP`, `Referrer-Policy`); XSS/SQLi/SSRF (`dangerouslySetInnerHTML`, `eval`, `sql.raw`, URL chưa validate `http:`/`https:`); và rò rỉ secret/`.env`/PII/stack trace trong response `500` hay log. *(Tham khảo `docs/security.md` và skill `security-audit`.)*
     4. **Phạm vi & Chất lượng cơ bản:** Refactor lan ngoài scope, dùng `any`, tắt rule linter không lý do.
     5. **Kiểm chứng:** Thiếu test cho AC chính hoặc edge cases quan trọng.
     6. **Thiết kế, Nhất quán Pattern & Bảo trì lâu dài (Design & Maintainability):** God File (> 500 SLOC) hoặc nhồi thêm vào file đang phình, hàm phức tạp lồng nhiều tầng, copy-paste lặp logic giữa các module (vi phạm Rule of Three), import chéo phá ranh giới domain, fix bug kiểu **chắp vá triệu chứng (band-aid)** tạo nợ kỹ thuật, hoặc **English comments quá sơ sài/chung chung** không đạt `docs/patterns.md` mục 5 (thiếu Structured Module Header rõ `Flow`, thiếu giải thích state/derived values dễ nhầm, hoặc thiếu comment bước `Step 1..N` giải thích WHY/FLOW bên trong các handler/effect/transaction > ~12 dòng). **Được quyền đánh `Major` (`REQUEST_CHANGES`)** khi phát hiện vi phạm rõ ràng.

4. **Cổng chống báo động giả (Anti-False-Positive Gate):**
   - Trước khi ghi bất kỳ lỗi nào, **bắt buộc đọc toàn bộ file liên quan** (không kết luận vội chỉ từ vài dòng diff).
   - Kiểm tra xem middleware, schema DB, default value hoặc hàm gọi ở nơi khác đã xử lý chưa.
   - Nếu không thể chứng minh chắc chắn từ đọc tĩnh → đưa vào mục **`Needs-Verify`**, không gán nhãn `Critical/Major`.

5. **Xuất báo cáo chuẩn & Ghi nhận Pain Points:**
   - Dùng khuôn `.agents/templates/code-review.template.md`.
   - Mỗi phát hiện đều phải có: **Severity (`Critical | Major | Minor`)**, **`file:line`**, **bằng chứng**, **tác động**, **đề xuất sửa**, và **`Confidence: X/10`**.
   - Nếu có bất kỳ lỗi `Critical`, `Major`, hoặc thiếu `AC-n` → kết luận **`REQUEST_CHANGES`**.
   - **Tự động ghi Pain Points Log (không sửa code dự án):** Nếu phát hiện lỗi **`Critical` hoặc `Major`** (hoặc lỗi lặp lại đáng chú ý) và `AGENTS.md` có khai báo `Pain Points Log` → đọc file log tránh trùng, **tự append tối đa 1–3 dòng ngắn** với trạng thái `Mở (từ review)` (tuyệt đối không chạm vào code của repo dự án) và báo rõ dòng vừa ghi ở cuối báo cáo.

## Tiêu chí tự kiểm tra (Self-Check)
- [ ] Đã dùng 3 dấu chấm `...` khi diff branch?
- [ ] Đã đối chiếu chéo với cả Feature Spec lẫn các ADR (`docs/adr/`) liên quan?
- [ ] Mọi `AC-n` đều được map tới `file:line`?
- [ ] Mọi finding đều đã đọc file thật (vượt qua Anti-False-Positive Gate) và có `Confidence: X/10`?
- [ ] Nếu có `Critical`/`Major` và có `Pain Points Log`, đã tự append ngắn gọn (không trùng lặp)?
