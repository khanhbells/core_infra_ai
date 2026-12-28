# Security & AppSec Baseline — <Tên Dự Án>

> **Mục tiêu:** Quy chuẩn bảo mật ứng dụng (OWASP API Top 10 & Anti-Abuse) để `planner`, `builder` và `reviewer` áp dụng thống nhất ngay từ dòng code đầu tiên.

---

## 1. Xác thực, Phân quyền & Cô lập dữ liệu (Auth, RBAC & BOLA)
- **Mật khẩu & Token:** Dùng `scrypt` / `argon2id` + salt ngẫu nhiên + `timingSafeEqual`. Không trả thông tin phân biệt email tồn tại hay không; hạn chế timing side-channel.
- **Tenant / Owner Isolation:** Mọi thao tác đọc/ghi dữ liệu nội bộ phải lấy `tenantId` / `storeId` / `userId` từ phiên xác thực server-side, **không tin ID truyền từ client**.
- **Anti-Enumeration:** Định danh công khai trên URL (token, link chia sẻ) phải sinh ngẫu nhiên mật mã học (≥ 128-bit), không dùng ID tuần tự.

## 2. Chống Quấy phá & DoS (Rate Limiting, Bounds & Proxy Trust)
- **Rate Limit bắt buộc** cho mọi endpoint công khai (đăng nhập, gửi form/đơn hàng, tạo phiên) theo IP + định danh nghiệp vụ.
- **Proxy Trust:** Khi đứng sau Nginx / Reverse Proxy, cấu hình `trustProxy` đúng subnet/hop tin cậy để lấy đúng IP thật mà không bị giả mạo `X-Forwarded-For`.
- **Resource Bounds:** Giới hạn kích thước payload (`bodyLimit` ≤ 128 KiB cho JSON API thông thường), giới hạn số item/request và giới hạn kích thước mọi `Map`/`Set` in-memory (chống OOM DoS).
- **Không tin dữ liệu thiết bị từ Client:** GPS, giá tiền, timestamp, role chỉ là gợi ý UX — mọi tính toán và kiểm tra bắt buộc chạy ở backend, kết hợp giới hạn nghiệp vụ (vd: trần số đơn `PENDING`/phiên) để chống script giả lập.

## 3. Chống Injection, XSS, SSRF & Rò rỉ thông tin
- **SQL & Code Sinks (Khóa cứng bởi `ARCH-09`):** 100% parameterized ORM/SQL; cấm `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `sql.raw` ghép chuỗi, và cấm hardcode secret/private key trong source code.
- **URL Validation:** URL do user nhập chỉ chấp nhận `http:`/`https:` (chặn `javascript:`, `data:`); nếu backend tự fetch URL bên ngoài phải chặn dải IP nội bộ (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`) để chống SSRF.
- **Security Headers & TLS:** Bắt buộc bật `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Content-Security-Policy`, và HTTPS/TLS (+ `HSTS`) khi chạy production.
- **Safe Error & Log Masking:** Lỗi `500` ở production chỉ trả mã `INTERNAL_ERROR` chung, tuyệt đối không rò stack trace, SQL hay tên bảng; không ghi mật khẩu/JWT/secret vào log.
- **Supply Chain:** Chạy kiểm tra CVE thư viện (`pnpm audit --audit-level=high`) trước khi phát hành.
