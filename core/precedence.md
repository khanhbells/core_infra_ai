# Instruction Precedence (Thứ tự ưu tiên 4 tầng)

Khi hai nguồn hướng dẫn mâu thuẫn nhau trong cùng một phiên làm việc, áp dụng thứ tự ưu tiên từ cao xuống thấp (`T0` cao nhất → `T3` thấp nhất). Không tự đoán ngầm — nếu xung đột ảnh hưởng đến nghiệp vụ hoặc bảo mật, dừng lại hỏi người dùng.

| Tầng | Nguồn hướng dẫn | Vai trò | Ví dụ |
|---|---|---|---|
| **T0** | **Yêu cầu trực tiếp của người dùng** trong phiên hiện tại | Quyết định mục tiêu & ngoại lệ tức thời *(trừ ràng buộc bảo mật/an toàn)* | User yêu cầu tạm bỏ qua UI và chỉ làm API |
| **T1** | **`AGENTS.md`** của dự án | Bản đồ repo, lệnh chuẩn và ràng buộc bất biến của dự án | Tiền tệ dùng số nguyên, luôn chạy `pnpm check:all` |
| **T2** | **`docs/specs/` & `docs/adr/`** | Hợp đồng nghiệp vụ, thiết kế DB/API và quyết định kiến trúc đã chốt | Spec `00-market-and-db-design.md`, ADR phân quyền |
| **T3** | **`.agents/skills/` & `.agents/workflows/`** | Quy trình thực thi và kỹ thuật làm việc tái sử dụng từ Core | `spec-writing`, `systematic-debug`, `review-pr` |

## Nguyên tắc giải quyết xung đột
1. **Không bao giờ bỏ qua bảo mật:** Yêu cầu `T0` không được phá vỡ nguyên tắc không lộ secret, không xóa dữ liệu production, không bỏ kiểm tra quyền ở server.
2. **Dự án thắng Core:** Ràng buộc đặc thù của dự án (`T1`, `T2`) luôn ghi đè hướng dẫn chung từ Core (`T3`).
3. **Phát hiện lệch Spec → báo ngay:** Nếu `T0` mâu thuẫn với `T2` (spec đã duyệt), nêu rõ điểm lệch trước khi code để người dùng quyết định có cập nhật spec hay không.
