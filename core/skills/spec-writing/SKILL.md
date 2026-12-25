---
name: spec-writing
description: >-
  Turns a vague feature idea or requirement into a clear, testable Feature Spec
  (with AC-1..AC-n, Out-of-Scope, Edge Cases) and an Implementation Plan before
  writing code. Use whenever the user asks to add a new feature, design a flow,
  write a spec, or gives an open-ended product idea (e.g., "thêm chức năng...",
  "làm tính năng...", "viết spec cho...", "plan feature..."). Do not use for
  trivial typo fixes or one-line changes with zero ambiguity.
---

# Skill: Spec Writing (Spec-Driven Development)

Biến ý tưởng còn mơ hồ của người dùng thành **hợp đồng nghiệp vụ rõ ràng** trước khi động vào code. Tuyệt đối **không lao vào viết code** khi còn điểm mơ hồ về hành vi sản phẩm, phân quyền hoặc dữ liệu.

## Quy trình thực hiện

1. **Đọc ngữ cảnh nền (chỉ đọc, không sửa code):**
   - Đọc `AGENTS.md` để nắm kiến trúc, lệnh kiểm tra và các ràng buộc bất biến.
   - Đọc spec/tài liệu hiện có trong `docs/specs/`, `docs/glossary.md`, và **bắt buộc kiểm tra các ADR đang `ACCEPTED` trong `docs/adr/`** liên quan tới tính năng (vd: bảo mật, geofencing, trạng thái, thanh toán) để **không hỏi lại** và **không viết Spec mâu thuẫn với quyết định kiến trúc đã chốt**.
   - Tham khảo chi tiết quy trình tại `.agents/workflows/plan-feature.md` (nếu có trong workspace).

2. **Chạy Clarify Gate (Hỏi làm rõ trước khi viết Spec):**
   - Lọc ra **3–5 câu hỏi có độ đòn bẩy cao nhất** (mỗi câu hỏi phải ảnh hưởng trực tiếp đến DB, API, quyền hạn, edge case hoặc UX).
   - Ưu tiên 5 nhóm câu hỏi:
     1. **Phạm vi & Out-of-scope:** Phần nào làm ngay ở bản này, phần nào để sau?
     2. **Vai trò & Quyền hạn:** Ai được thao tác? Khách chưa đăng nhập / Staff / Admin có gì khác?
     3. **Trạng thái & Edge cases:** Chuyện gì xảy ra khi bấm 2 lần liên tiếp, dữ liệu thiếu/hết hàng, hoặc nhiều người thao tác đồng thời?
     4. **Kênh phản hồi / UX:** Hiển thị tức thì (realtime/polling) hay tải lại trang? Cần xác nhận hay tự động?
     5. **Tác động hợp đồng:** Có thay đổi schema DB hoặc API hiện có không?
   - Kèm theo **đề xuất mặc định `(Khuyến nghị)`** cho từng câu để người dùng dễ chọn nhanh.
   - **Dừng lại chờ người dùng trả lời** nếu yêu cầu ban đầu còn mơ hồ.

3. **Soạn Feature Spec chuẩn:**
   - Dùng khuôn `.agents/templates/feature-spec.template.md` để ghi file vào `docs/specs/<NN>-<slug>.md`.
   - Mọi tiêu chí nghiệm thu (`AC-1..AC-n`) phải viết theo dạng **kiểm chứng được rõ ràng (pass/fail)**, có cả happy path lẫn trường hợp lỗi/biên.
   - Ghi đủ **Out of Scope** và bảng **Resolved Decisions** từ các câu trả lời ở bước 2.

4. **Lập Implementation Plan ngắn gọn:**
   - Khi Spec đã rõ, dùng khuôn `.agents/templates/implementation-plan.template.md` liệt kê danh sách file sẽ chạm, đánh giá tác động và ánh xạ `AC-n → test case`.
   - Chờ người dùng xác nhận trước khi sang bước triển khai code.

## Tiêu chí tự kiểm tra (Self-Check)
- [ ] Đã đọc và đối chiếu chéo các ADR (`docs/adr/`) liên quan để đảm bảo Spec không mâu thuẫn với quyết định đã chốt?
- [ ] Đã hỏi lại các điểm mơ hồ quan trọng thay vì tự suy diễn?
- [ ] Spec không vi phạm bất kỳ ràng buộc nào trong `AGENTS.md`?
- [ ] Mọi `AC-n` đều đủ cụ thể để viết unit/integration test mà không phải đoán thêm?
- [ ] Chưa sửa bất kỳ file source code nào trong giai đoạn viết spec?
