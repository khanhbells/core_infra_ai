---
name: systematic-debug
description: >-
  Investigates bugs, runtime errors, failing tests, or unexpected behavior using
  a disciplined reproduce -> hypothesize -> prove -> minimal-fix -> regression-test
  loop. Use whenever the user reports a bug, pastes a stacktrace or failing test,
  or asks "tại sao lỗi...", "debug giúp...", "sửa lỗi...", "investigate bug...".
  Do not guess or apply trial-and-error patches before proving the root cause.
---

# Skill: Systematic Debug (Gỡ lỗi tận gốc)

Mục tiêu là **chứng minh nguyên nhân gốc (`file:line`)** rồi mới sửa tối thiểu và khóa chặt bằng regression test — tuyệt đối không "đoán rồi sửa thử nhiều lần".

## Quy trình thực hiện

1. **Tái hiện lỗi trước (Reproduce):**
   - Đọc nguyên văn thông báo lỗi, stacktrace, điều kiện đầu vào và lệnh vừa chạy.
   - Chạy lại đúng lệnh/test tối giản để xác nhận lỗi tái hiện được.
   - Tham khảo thêm chi tiết tại `.agents/workflows/debug-root-cause.md` (nếu có).

2. **Đọc luồng dữ liệu thật & Đặt giả thuyết (Hypothesize):**
   - Lần theo code thật từ điểm vào (request/UI/function input) → validation → domain logic → DB/output.
   - Đưa ra **1–3 giả thuyết** có căn cứ và sắp theo xác suất cao → thấp.
   - Chưa sửa code ở bước này.

3. **Chứng minh nguyên nhân gốc (Prove):**
   - Kiểm tra từng giả thuyết bằng bằng chứng cụ thể (đọc toàn bộ hàm liên quan, kiểm tra type/schema/constraint, chạy test cô lập hoặc lệnh kiểm tra nhỏ).
   - Chỉ kết luận root cause khi chỉ rõ được **`file:line`**, **cơ chế gây lỗi**, và **điều kiện kích hoạt**.

4. **Cổng Structural Fix Gate → Viết Regression Test → Sửa gốc sạch (Fix & Lock):**
   - **Kiểm tra Structural Fix vs Band-Aid Patch (trước khi sửa):** Tự trả lời 3 câu:
     1. Cách sửa này **loại bỏ tận gốc nguyên nhân/khôi phục invariant** (type, schema, state machine, transaction/constraint) hay chỉ gắn thêm 1 nhánh `if` vá triệu chứng?
     2. Có làm code phình/rối thêm hoặc phá chuẩn trong `docs/patterns.md` không?
     3. **Quét các vị trí anh em (Sibling Sweep):** Các module/route/modal tương tự trong codebase có lặp cùng mẫu lỗi này không? Nếu có → sửa đồng bộ hoặc ghi rõ để xử lý gọn.
   - Viết trước **1 test case tái hiện đúng bug** và chạy xác nhận nó **FAIL** với đúng triệu chứng.
   - Sửa đúng nguyên nhân gốc sạch sẽ, không chắp vá:
     - Không nuốt lỗi bằng `catch` rỗng.
     - Không né lỗi type bằng `any` hoặc tắt rule linter.
   - Chạy lại regression test (phải **PASS**) và chạy lệnh kiểm tra tổng trong `AGENTS.md` (vd: `pnpm check:all`).

5. **Đóng vòng phòng ngừa (Prevent Recurrence):**
   - Báo cáo ngắn gọn: **Root cause (`file:line`) → Fix tối thiểu → Test đã thêm → Kết quả `check:all`**.
   - **Tự động cập nhật Pain Points Log:** Nếu `AGENTS.md` có khai báo đường dẫn `Pain Points Log` (vd: `pain-points.md` hoặc `core_infra_ai/pain-points.md`) và lỗi này là **bug thật / lỗi AI tự gây ra / lỗi hiểu sai nghiệp vụ** (không phải lỗi typo hay format nhỏ):
     1. Đọc file log trước để **tránh ghi trùng** dòng đã có.
     2. Tự append **1 dòng ngắn gọn** đúng cột bảng (`Ngày | Dự án | AI đã làm sai gì? | Nguyên nhân gốc | Hướng trị đề xuất | Trạng thái`), ưu tiên đề xuất hướng trị bằng **Linter / Hook / Test**.
     3. Ghi rõ trong câu trả lời cuối cùng dòng vừa thêm vào log để người dùng nắm được.

## Tiêu chí tự kiểm tra (Self-Check)
- [ ] Đã chứng minh root cause tại `file:line` trước khi sửa code?
- [ ] Có regression test fail trước khi sửa và pass sau khi sửa?
- [ ] Đã chạy xanh toàn bộ lệnh verify trong `AGENTS.md`?
