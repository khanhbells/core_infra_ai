# Workflow: Debug Root Cause (Gỡ lỗi có hệ thống)

> **Mục tiêu:** Tìm ra **nguyên nhân gốc (root cause)** có bằng chứng thực tế trước khi sửa code — không "thử sửa bừa cho hết lỗi".

---

## Các bước bắt buộc

### Bước 1 — Tái hiện lỗi (Reproduce First)
1. Thu thập triệu chứng chính xác: thông báo lỗi nguyên văn, stacktrace, input gây lỗi, môi trường chạy.
2. Tái hiện lỗi bằng lệnh hoặc test case tối giản. Nếu chưa tái hiện được, khoanh vùng bằng log/inspection trước khi đoán.

### Bước 2 — Đặt giả thuyết & Thu hẹp phạm vi
1. Đọc code thật dọc theo luồng dữ liệu (Input → Validation → Service → DB/External → Output).
2. Liệt kê 1–3 giả thuyết cụ thể, sắp xếp từ khả năng cao nhất đến thấp nhất.
3. Không sửa code ngay ở bước này — tập trung kiểm chứng giả thuyết.

### Bước 3 — Chứng minh nguyên nhân gốc (Prove)
1. Kiểm tra bằng chứng trực tiếp cho từng giả thuyết (chạy test cô lập, đọc query/schema, kiểm tra giá trị biên, kiểm tra git blame/diff gần nhất).
2. Chỉ dừng điều tra khi trả lời được rõ ràng:
   - **Lỗi xảy ra ở đâu (`file:line`)?**
   - **Tại sao nó xảy ra?**
   - **Tại sao trước đây không bị (hoặc bị trong điều kiện nào)?**

### Bước 4 — Structural Fix Gate + Regression Test
1. **Chống fix chắp vá (Structural Fix Gate):** Trước khi sửa, kiểm tra cách sửa có khôi phục đúng invariant (type, Zod, state machine, DB constraint) thay vì thêm nhánh `if` vá triệu chứng không, và rà nhanh các module anh em xem có lặp cùng mẫu lỗi không.
2. Viết **1 regression test tái hiện đúng lỗi** (chạy thấy **FAIL** trước khi sửa).
3. Sửa đúng nguyên nhân gốc sạch sẽ theo chuẩn `docs/patterns.md` — không che giấu lỗi bằng `try/catch` rỗng hay ép kiểu `any`.
4. Chạy lại regression test (phải **PASS**) và chạy lệnh kiểm tra tổng của dự án (`pnpm check:all`).

### Bước 5 — Đóng vòng phản hồi (Prevent Recurrence)
Sau khi fix xong:
- Lỗi này có bắt được bằng **Linter / Typecheck / DB Constraint** không? → Ưu tiên thêm ngay.
- Nếu là bug thật / lỗi AI làm sai (không phải typo lặt vặt) và `AGENTS.md` có khai báo `Pain Points Log` → đọc log tránh trùng, **tự append 1 dòng ngắn** vào bảng và báo lại cho người dùng.
