# AGENTS.md — <Tên Dự Án>

> Giữ file này **< 100 dòng**. Chỉ đặt bản đồ điều hướng, lệnh chính xác và các ràng buộc sống còn; tài liệu dài đặt trong `docs/` và nạp theo nhu cầu.

## Tổng quan
- **Sản phẩm:** <Mô tả 1 câu>
- **Kiến trúc:** <Tech stack & cấu trúc thư mục chính>
- **Tài liệu nguồn sự thật:**
  - Spec nghiệp vụ: `docs/specs/`
  - Kiến trúc, Pattern, Bảo mật & Thuật ngữ (Phase 2+): `docs/architecture.md`, `docs/patterns.md`, `docs/security.md`, `docs/glossary.md`, `docs/adr/`
  - Bộ quy trình & templates từ Core: `.agents/workflows/`, `.agents/templates/`, `.agents/precedence.md`
  - Nhật ký lỗi AI (Pain Points Log): `<đường dẫn tới pain-points.md>`

## Thứ tự ưu tiên khi mâu thuẫn (Precedence T0 → T3)
- **T0:** Yêu cầu trực tiếp của người dùng trong phiên *(trừ ràng buộc bảo mật)*
- **T1:** `AGENTS.md` (file này)
- **T2:** `docs/specs/` & `docs/adr/`
- **T3:** `.agents/skills/` & `.agents/workflows/`

## Lệnh bắt buộc (chạy chính xác)
- Cài đặt: `<install command>`
- Chạy dev: `<dev command>`
- Lint & Format: `<lint command>`
- Typecheck: `<typecheck command>`
- Unit Test: `<test command>`
- Build: `<build command>`
- **Kiểm tra tổng trước khi bàn giao:** `<check:all command>`

## Quy trình làm việc mặc định
1. **Đọc trước khi sửa:** Kiểm tra `docs/specs/` trước khi code. Nếu còn mơ hồ ảnh hưởng nghiệp vụ/DB/UX → kích hoạt skill `spec-writing` và chỉ hỏi đúng những điểm thật sự cần chốt trước khi code (không ép số lượng câu cố định).
2. **Thay đổi tối thiểu & đúng phạm vi:** Không refactor phần không liên quan.
3. **Tự kiểm chứng bắt buộc:** Chạy lệnh kiểm tra tổng xanh 100% trước khi báo hoàn thành.
4. **Báo cáo trung thực:** Ghi rõ lệnh đã chạy, kết quả và phần chưa kiểm chứng được.
5. **Tự ghi bài học vào Pain Points Log:** Khi người dùng sửa lưng AI do hiểu sai nghiệp vụ, vừa debug xong bug thật, hoặc code review phát hiện lỗi `Critical`/`Major` → tự đọc và append 1–3 dòng ngắn (tránh trùng lặp, bỏ qua lỗi typo/lint nhỏ) vào `Pain Points Log`, rồi báo rõ dòng vừa thêm.

## Ràng buộc nghiệp vụ & kỹ thuật KHÔNG ĐƯỢC PHÁ VỠ
- <Ràng buộc 1 — ví dụ: tiền tệ số nguyên, múi giờ UTC...>
- <Ràng buộc 2 — ví dụ: bất biến dữ liệu lịch sử / snapshot...>
- <Ràng buộc 3 — ví dụ: bảo mật, validation server-side, không commit `.env`...>
- **Comment tiếng Anh rõ ý đồ & luồng:** Mọi module mới/lớn, hàm/component export chính và đoạn logic/lock/guard không hiển nhiên phải có comment tiếng Anh giải thích *why & flow* (xem `docs/patterns.md`; cấm comment thừa lặp lại cú pháp).
