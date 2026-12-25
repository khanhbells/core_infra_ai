# AI Pain Points Log

> Ghi lại **1 dòng ngắn gọn** mỗi khi AI làm sai ý, hiểu nhầm nghiệp vụ, viết code lỗi hoặc bỏ sót kiểm chứng trong quá trình làm `ordering_at_table`.
> Cuối mỗi tuần, phân loại xem lỗi nào trị bằng **Linter / Hook / Test** (ưu tiên số 1) và lỗi nào cần **Spec / Glossary / Skill**.

| Ngày | Dự án | AI đã làm sai gì? | Nguyên nhân gốc | Hướng trị đề xuất | Trạng thái |
|---|---|---|---|---|---|
| 2026-12-24 | ordering_at_table | Lỗi API trong modal gọi nhân viên bị render ở banner phía sau backdrop (`[M1]`), khách không thấy lỗi | Chưa có checklist kiểm tra error state bên trong modal và chưa tự kiểm chứng UI bằng trình duyệt thật | Thêm E2E Playwright kiểm tra luồng lỗi modal ở Phase 3 + ghi vào `docs/gotchas.md` ở Phase 2 | Đã fix (SPEC-001) · Chờ E2E Phase 3 |
| 2026-12-24 | ordering_at_table | Toàn bộ API test chỉ chạy trên in-memory repository, chưa chứng minh được hành vi lỗi `23505` và schema trên PostgreSQL thật | Unit test mock không chạm driver `pg` / `drizzle-orm` và partial unique index thực tế | Bổ sung integration test chạy với PostgreSQL thật trong CI/Phase 3; giữ mục `Needs-Verify` trong skill `code-review` | Đã verify tay với PG16 · Chờ tự động hóa Phase 3 |
| 2026-12-24 | ordering_at_table | Lưu nguyên object `selectedItem` trong state modal (`[m2]`) và nối chip ghi chú nhanh không chặn `maxLength` (`[m3]`), khiến modal không tự cập nhật *Hết món* khi polling 8s | Lưu bản sao object thay vì ID để derive từ state mới nhất; tin vào thuộc tính HTML `maxLength` cho cập nhật bằng `setState` | Bổ sung unit test cho pure UI helpers (`guestView.test.ts`) + ghi pattern ngắn vào `docs/gotchas.md` ở Phase 2 | Đã fix & có unit test (SPEC-001) |
