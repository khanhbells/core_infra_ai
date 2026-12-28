# Feature Spec: <Tên tính năng ngắn gọn>

> **ID:** `SPEC-NNN` · **Trạng thái:** `DRAFT | IN_REVIEW | APPROVED` · **Ngày:** `YYYY-MM-DD`
> **Nguồn yêu cầu:** <Mô tả ngắn nguồn gốc / vấn đề thực tế cần giải quyết>

---

## 1. Mục tiêu (Goal)
- Giải quyết vấn đề gì? Cho vai trò người dùng nào?
- Kết quả đo lường được khi tính năng chạy đúng là gì?

## 2. Ngoài phạm vi (Out of Scope)
> Liệt kê rõ những gì **KHÔNG làm** trong spec này để tránh AI tự mở rộng scope.
- Không làm ...
- Chưa xử lý ... (để sang v1.5 / spec riêng)

## 3. Vai trò & Quyền hạn (Actors & Permissions)
| Vai trò | Được phép làm gì | Bị chặn / Lỗi trả về |
|---|---|---|
| <Actor 1> | ... | ... |
| <Actor 2> | ... | ... |

## 4. Luồng hoạt động chính (User Flow)
1. <Bước 1: Hành động của người dùng>
2. <Bước 2: Hệ thống kiểm tra / validate gì>
3. <Bước 3: Thay đổi trạng thái / dữ liệu nào>
4. <Bước 4: Kết quả hiển thị cho người dùng>

## 5. Tiêu chí nghiệm thu (Acceptance Criteria)
> Mỗi `AC-n` phải **kiểm chứng được rõ ràng** (pass/fail), dùng để viết test và review code.
- **AC-1:** Khi <điều kiện/hành động>, hệ thống phải <kết quả cụ thể>.
- **AC-2:** Khi <điều kiện lỗi/biên>, hệ thống phải trả <mã lỗi/trạng thái> và giữ dữ liệu không đổi.
- **AC-3:** ...

## 6. Trường hợp biên & Ràng buộc dữ liệu (Edge Cases & Invariants)
- **Concurrency / Race condition:** <Ví dụ: 2 request gửi đồng thời thì sao?>
- **Input không hợp lệ / Thiếu dữ liệu:** <Validate gì ở server?>
- **Ràng buộc nghiệp vụ bất biến:** <Ví dụ: tiền tệ số nguyên, snapshot bất biến, soft delete...>
- **Lỗi mạng / Dự phòng (Fallback):** <Hành vi khi thiếu kết nối / quyền thiết bị...>

## 7. Mô hình đe dọa & Tình huống quấy phá (Threat Model & Abuse Cases)
> Bắt buộc rà soát cho mọi endpoint mới (đặc biệt public API, auth, thanh toán, URL/file ngoài). Tham khảo `docs/security.md`.
- **Spam / Quấy phá / DoS:** <Ví dụ: Kẻ xấu gọi lặp 500 request/phút hoặc gửi payload lớn → cần Rate Limit, giới hạn số bản ghi/phiên, `bodyLimit`?>
- **Giả mạo dữ liệu Client / Leo thang đặc quyền (BOLA/IDOR/Mass Assignment):** <Ví dụ: Gửi `storeId`/`role`/`price` giả hoặc đoán ID tuần tự → chặn ở backend thế nào?>
- **Rò rỉ dữ liệu & Bề mặt tiêm mã (XSS / SQLi / SSRF / PII):** <URL/input nào cần validate chặt? Dữ liệu nhạy cảm nào tuyệt đối không trả ra API hoặc ghi log?>

## 8. Hợp đồng API / DB bị ảnh hưởng (Contracts Impact)
- **DB:** <Bảng / cột / index mới hoặc thay đổi, hoặc "Không đổi schema">
- **API:** <Endpoint, method, request/response shape chính, status codes>
- **Shared types/schemas:** <Schema dùng chung cần thêm/sửa>

## 9. Câu hỏi mở đã chốt (Resolved Decisions)
| Câu hỏi mơ hồ ban đầu | Quyết định đã chốt | Lý do ngắn |
|---|---|---|
| <Câu hỏi 1> | <Quyết định> | <Lý do> |
