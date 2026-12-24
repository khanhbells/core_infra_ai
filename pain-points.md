# AI Pain Points Log

> Ghi lại **1 dòng ngắn gọn** mỗi khi AI làm sai ý, hiểu nhầm nghiệp vụ, viết code lỗi hoặc bỏ sót kiểm chứng trong quá trình làm `ordering_at_table`.
> Cuối mỗi tuần, phân loại xem lỗi nào trị bằng **Linter / Hook / Test** (ưu tiên số 1) và lỗi nào cần **Spec / Glossary / Skill**.

| Ngày | Dự án | AI đã làm sai gì? | Nguyên nhân gốc | Hướng trị đề xuất | Trạng thái |
|---|---|---|---|---|---|
| 2026-12-24 | ordering_at_table | *(Ví dụ mẫu — xóa khi có lỗi thật)* Dùng `float` cho giá món | Thiếu quy tắc rõ trong schema | Đưa vào `AGENTS.md` + DB `CHECK`/Drizzle `integer` | Mẫu |
