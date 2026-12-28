# Workflow: Implement (Triển khai theo Spec & Plan)

> **Mục tiêu:** Triển khai đúng phạm vi `AC-1..AC-n` với thay đổi tối thiểu, sạch sẽ và tự kiểm chứng xanh 100% trước khi bàn giao.

---

## Điều kiện đầu vào
- Có Feature Spec (`AC-1..AC-n`) và Implementation Plan đã chốt (hoặc yêu cầu bugfix/task nhỏ đã rõ ràng 100%).

## Các bước bắt buộc

### Bước 1 — Khóa phạm vi & Đọc chuẩn Pattern / Security
1. Đọc lại `AGENTS.md`, `docs/patterns.md`, `docs/security.md` *(nếu có)*, spec/plan liên quan và đúng các file cần sửa.
2. Kiểm tra `packages/shared`, `lib/` và components dùng chung để tái sử dụng types, constants, validation schemas, error handlers — không sao chép trùng lặp hay tự chế pattern mới.

### Bước 2 — Triển khai sạch & an toàn theo trình tự
1. **Shared contract / schema trước** (types, Zod validation, constants).
2. **Domain / Backend logic + DB** (tuân thủ mọi ràng buộc trong `AGENTS.md` và `docs/security.md`: tiền tệ, snapshot, transaction/index, auth/RBAC/tenant filter/geofence ở server, chống BOLA/Mass Assignment, bounded in-memory caches, safe `500` masking, cô lập domain).
3. **Frontend / UI** (nếu thuộc phạm vi spec — giữ Page mỏng, tách modal/form/hook/pure helper).
4. **Kỷ luật Maintainability & Detailed English Comments:** Không tạo God File (> 500 SLOC) hay hàm phức tạp rối rắm; nếu file cũ đã vượt trần, tách phần mới ra sub-module/sub-component sạch. Bắt buộc viết **comment tiếng Anh chi tiết theo luồng & ý đồ** theo `docs/patterns.md` mục 5 (Structured Module Header có `Flow`/`Invariants`, JSDoc cụ thể, giải thích state/ref/derived values, chia `// Step 1..N` giải thích WHY/FLOW trong mọi hàm/handler/effect > ~12 dòng, đánh dấu khối JSX — cấm viết 1 dòng chung chung hoặc lặp cú pháp).
5. **Quy tắc dừng khi gặp mơ hồ:** Nếu trong lúc code phát hiện lỗ hổng hoặc mâu thuẫn trong Spec → **dừng lại hỏi người dùng**, không tự ý đổi nghiệp vụ.

### Bước 3 — Viết test gắn với `AC-1..AC-n`
1. Viết unit / integration test phủ cả **luồng chính (happy path)** lẫn **edge cases / lỗi** đã nêu trong Spec.
2. Không viết test hình thức; mỗi test phải bảo vệ một hành vi hoặc ràng buộc thực tế.

### Bước 4 — Tự kiểm chứng bắt buộc (Verification Gate)
1. Chạy lệnh kiểm tra tổng của dự án trong `AGENTS.md` (ví dụ: `pnpm check:all` gồm `lint + typecheck + arch:check + test + build`, và kiểm tra Doc Drift nếu có).
2. **Closed-Loop UI Verification (khi thay đổi UI):** Nếu có dev server và Playwright/Browser MCP sẵn sàng, tự mở trang thực tế để kiểm tra luồng chính, trạng thái lỗi bên trong modal, và xác nhận không có lỗi console/network 5xx.
3. Nếu có lỗi → đọc kỹ thông báo lỗi, sửa triệt để và chạy lại đến khi **xanh 100%**.
4. Kiểm tra `git status` và `git diff` để đảm bảo:
   - Không sửa lan sang file ngoài phạm vi.
   - Không để sót `console.log` thừa, secret, `.env` hay mã tạm.

### Bước 5 — Báo cáo bàn giao trung thực
- Liệt kê ngắn gọn các file đã tạo/sửa.
- Ánh xạ nhanh từng `AC-n` đã đạt và test tương ứng.
- Ghi rõ **lệnh nào đã chạy + kết quả**, và **phần nào chưa kiểm chứng được** (vd: chưa test với DB sống / trình duyệt).
