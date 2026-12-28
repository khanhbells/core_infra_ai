# Workflow: Plan Feature (Spec-Driven Development)

> **Mục tiêu:** Biến ý tưởng (kể cả khi còn mơ hồ) thành **Feature Spec** có `AC-1..AC-n` rõ ràng và **Implementation Plan** gọn nhẹ trước khi viết bất kỳ dòng code nào.
> **Template dùng kèm:** `.agents/templates/feature-spec.template.md`, `.agents/templates/implementation-plan.template.md`

---

## Khi nào dùng
- Khi bắt đầu tính năng mới hoặc thay đổi nghiệp vụ chạm > 1 file / ảnh hưởng DB, API, quyền hạn hoặc UX.

## Các bước bắt buộc

### Bước 1 — Đọc bối cảnh trước khi hỏi
1. Đọc `AGENTS.md` của dự án để nắm tech stack, lệnh kiểm tra và các ràng buộc bất biến.
2. Đọc các tài liệu liên quan trong `docs/specs/`, `docs/glossary.md`, và **bắt buộc đọc các ADR (`docs/adr/`) có liên quan** để đảm bảo Spec mới không mâu thuẫn với quyết định kiến trúc/bảo mật đã chốt.
3. Kiểm tra nhanh các file code liên quan (chỉ đọc, **chưa sửa code**).

### Bước 2 — Làm rõ điểm mơ hồ (Clarify Gate)
1. Xác định những điểm thật sự chưa rõ có ảnh hưởng trực tiếp đến **nghiệp vụ, phân quyền, trạng thái, dữ liệu, edge cases hoặc UX** (đã chốt trong prompt hoặc `docs/adr/` thì không hỏi lại).
2. Đặt **đúng số lượng câu hỏi cần thiết theo ngữ cảnh** (có thể `0` câu nếu đã đủ rõ, `1–2` câu cho tính năng gọn, hoặc nhiều hơn nếu tính năng phức tạp — không bịa thêm câu cho đủ chỉ tiêu và không cắt bỏ điểm mơ hồ quan trọng), kèm đề xuất mặc định `(Khuyến nghị)` để người dùng chốt nhanh.
3. **Dừng lại chờ câu trả lời** nếu còn điểm mơ hồ cần chốt. Không tự đoán các quyết định nghiệp vụ quan trọng.

### Bước 3 — Viết Feature Spec
1. Dùng khuôn `.agents/templates/feature-spec.template.md` tạo file tại `docs/specs/<NN>-<feature-slug>.md`.
2. Bắt buộc ghi rõ:
   - **Out of Scope** (để chặn việc làm thừa).
   - **Acceptance Criteria (`AC-1..AC-n`)** kiểm chứng được bằng test.
   - **Edge Cases & Invariants** (race condition, input lỗi, ràng buộc từ `AGENTS.md`).
   - **Resolved Decisions** (ghi lại các quyết định người dùng vừa chốt ở Bước 2).

### Bước 4 — Viết Implementation Plan ngắn gọn
1. Khi Spec đã rõ (hoặc đã được người dùng duyệt), lập kế hoạch triển khai theo `.agents/templates/implementation-plan.template.md`:
   - Danh sách file sẽ `CREATE` / `MODIFY`.
   - Ánh xạ từng `AC-n` → file triển khai + test case kiểm chứng.
   - Rủi ro migration / breaking change (nếu có).
2. Trình bày ngắn gọn để người dùng duyệt trước khi chuyển sang workflow `implement.md`.

## Điều kiện hoàn thành (DoD)
- Không có điểm mơ hồ lớn chưa chốt.
- Mọi `AC-n` đều đo kiểm được (pass/fail).
- Chưa chỉnh sửa bất kỳ file source code nào ở bước này.
