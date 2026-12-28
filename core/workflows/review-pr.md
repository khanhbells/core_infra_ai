# Workflow: Review PR / Diff

> **Mục tiêu:** Đánh giá khách quan xem thay đổi có đáp ứng đủ Spec (`AC-1..AC-n`), an toàn và sạch hay không — **không báo động giả (false positive)**.
> **Template dùng kèm:** `.agents/templates/code-review.template.md`

---

## Các bước bắt buộc

### Bước 1 — Lấy đúng phạm vi Diff (3 dấu chấm!)
1. Luôn so sánh bằng cú pháp **3 dấu chấm**: `git diff <base>...<head>` (ví dụ `git diff main...HEAD`) để chỉ xem thay đổi của nhánh hiện tại, tránh lẫn commit từ nhánh gốc.
2. Nếu đang review thay đổi chưa commit trên máy: dùng `git status` + `git diff` (và `git diff --cached` nếu đã stage).

### Bước 2 — Tách yêu cầu thành `AC-1..AC-n` trước khi soi code
1. Đọc `AGENTS.md`, file Spec tương ứng trong `docs/specs/`, và **các ADR (`docs/adr/`) liên quan** (tránh trường hợp code khớp Spec nhưng cả hai đều lệch ADR đã chốt).
2. Lập danh sách `AC-1..AC-n` và các ràng buộc bất biến của dự án/ADR.

### Bước 3 — Spec-to-Code Mapping & Soi 6 trục rủi ro
Đối chiếu từng `AC-n` với code thật (truy tới `file:line`), đồng thời kiểm tra 6 trục rủi ro:
1. **Đúng đắn nghiệp vụ:** Thiếu AC, lệch state machine, tính toán sai (tiền tệ, làm tròn, snapshot).
2. **Dữ liệu & Concurrency:** Race condition, thiếu transaction, thiếu index/constraint, xóa cứng làm hỏng khóa ngoại.
3. **Bảo mật ứng dụng (AppSec / OWASP API):** Validate input (Zod), BOLA/IDOR & cô lập tenant, Mass Assignment, Rate Limit/Anti-Abuse & bounded caches, XSS/SQLi/SSRF, Security Headers/`trustProxy`, và không rò secret/PII/stack trace (`docs/security.md`).
4. **Kiến trúc & Phạm vi:** Thay đổi lan ngoài scope, vi phạm ranh giới package, dùng `any`.
5. **Kiểm chứng:** Có test bảo vệ AC và edge cases chưa?
6. **Thiết kế, Nhất quán Pattern & Bảo trì lâu dài:** Soi đối chiếu `docs/patterns.md` — God File (> 500 dòng), hàm rối rắm, copy-paste lặp logic, import chéo domain, hoặc fix kiểu chắp vá (*band-aid*) dễ gây degrade về sau (đánh `Major` nếu vi phạm rõ ràng).

### Bước 4 — Cổng chống báo động giả (Anti-False-Positive Gate)
Trước khi đưa bất kỳ lỗi nào vào báo cáo, **bắt buộc xác minh**:
- Đã đọc **đầy đủ file thật** (không chỉ nhìn vài dòng trong diff)?
- Đã kiểm tra giá trị mặc định, middleware, schema constraint hoặc caller ở file khác chưa?
- Nếu không chắc 100% từ đọc tĩnh → chuyển sang mục **`Needs-Verify`** thay vì kết luận là bug!

### Bước 5 — Xuất báo cáo chuẩn & Cập nhật Pain Points Log
- Xuất báo cáo theo `.agents/templates/code-review.template.md`.
- Gắn **`Confidence: X/10`** riêng cho từng phát hiện (`Critical`, `Major`, `Minor`).
- Kết luận `REQUEST_CHANGES` nếu có bất kỳ lỗi `Critical`, lỗi `Major`, hoặc thiếu `AC-n`.
- Nếu có phát hiện `Critical`/`Major` và `AGENTS.md` khai báo `Pain Points Log`: tự append tối đa 1–3 dòng (tránh trùng lặp, không sửa file code dự án) và thông báo lại ở cuối báo cáo.
