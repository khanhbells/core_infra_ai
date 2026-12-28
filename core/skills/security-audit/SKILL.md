---
name: security-audit
description: >-
  Performs structured Application Security (AppSec / OWASP API Top 10) audits,
  threat modeling, and abuse-case hardening for web APIs, auth flows, public
  endpoints, and frontends. Use whenever designing sensitive features (auth,
  payments, public QR/forms, file uploads, multi-tenant data), reviewing security
  posture, or hardening an app for production (e.g., "audit bảo mật", "security
  review", "chống spam/abuse", "hardening production", "OWASP check").
---

# Skill: Application Security Audit & Hardening (OWASP API Top 10)

Mục tiêu là đánh giá và gia cố bảo mật **ở tầng ứng dụng thực tế** (không chỉ dừng ở mức an toàn công cụ AI) — chặn đứng cả **đánh cắp dữ liệu (Data Exfiltration / IDOR / Auth Bypass)** lẫn **quấy phá vận hành (Spam / Abuse / DoS)**.

## Quy trình thực hiện

1. **Đọc nền tảng bảo mật của dự án:**
   - Đọc `AGENTS.md`, `docs/security.md` *(nếu có)*, `docs/adr/`, và `docs/contracts/api-contracts.md`.
   - Lập bản đồ **Attack Surfaces**: danh sách toàn bộ endpoint công khai (không cần login), endpoint xác thực (Staff/Admin), reverse proxy (`nginx.conf`), và nơi lưu trữ token ở frontend.

2. **Chạy Checklist 8 Trục OWASP API & Web Security (Bắt buộc đọc code thật):**
   1. **BOLA / IDOR & Multi-Tenant Isolation:** Mọi truy vấn/sửa/xóa tài nguyên có lọc bắt buộc theo `storeId` / `tenantId` / `ownerId` lấy từ JWT/session server-side (tuyệt đối không tin `storeId` từ body/query)? ID công khai có chống đoán tuần tự không?
   2. **Authentication, Session & Timing Safety:** Mật khẩu dùng `scrypt`/`argon2id` + random salt + `timingSafeEqual`? Có tránh timing side-channel khi email không tồn tại? JWT/cookie có kiểm tra trạng thái `isActive`/`role` thật và có phương án thu hồi khi đổi mật khẩu/logout? Token ưu tiên `HttpOnly; Secure; SameSite=Lax` cookie nếu có nguy cơ XSS?
   3. **Rate Limiting, Anti-Abuse & Resource Bounds:** Mọi endpoint public (`/api/public/*`, login, forgot-password, submit order/form) đều có **Rate Limit** theo IP/session? Giới hạn payload `bodyLimit`? Các cấu trúc in-memory (`Map`/`Set` cache, rate limiter) đều có trần kích thước + cơ chế dọn dẹp để chống OOM DoS?
   4. **Proxy Trust & IP Spoofing:** Nếu chạy sau Nginx/Cloudflare/Load Balancer, `trustProxy` có cấu hình đúng hop/subnet tin cậy (tránh `request.ip` luôn là `127.0.0.1` hoặc bị giả mạo `X-Forwarded-For`)?
   5. **Input Validation, Mass Assignment & Business Invariants:** Mọi input validate bằng schema chặt (Zod) với giới hạn độ dài/phạm vi? Chặn client gửi đè giá tiền, role, trạng thái hoặc `slug`? Logic nhạy cảm (Geofencing, tồn kho, tính tiền) luôn chạy ở **backend** (nhận thức rõ client có thể giả GPS/header bằng `curl`)?
   6. **Injection, XSS & SSRF:** 100% parameterized queries (không `sql.raw` ghép chuỗi); không `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function`; URL ảnh/webhook validate chặt `http:`/`https:` (và chặn private IP nội bộ nếu server tự fetch URL — chống SSRF).
   7. **HTTP Security Headers, CORS & Transport (TLS):** Có `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` (chống rò token trong URL qua header `Referer`), `HSTS` khi chạy HTTPS? Không kết hợp `Access-Control-Allow-Origin: *` với credentials?
   8. **Safe Error Masking, Logging & Supply Chain:** Global error handler không bao giờ trả stack trace, SQL query, hay tên bảng DB ra lỗi `500` ở production; log không in mật khẩu/JWT/secret/PII nhạy cảm; chạy `pnpm audit` / `npm audit` kiểm tra CVE thư viện mức High/Critical.

3. **Báo cáo & Định tuyến khắc phục:**
   - Phân loại phát hiện theo `CRITICAL | HIGH | MEDIUM | LOW` kèm bằng chứng `file:line`, **kịch bản tấn công cụ thể (Exploit / Abuse Scenario)** và **cách vá tận gốc (Structural Fix)**.
   - Ưu tiên khóa các mẫu nguy hiểm bằng **hàng rào máy móc** (`ARCH-09`, linter, CI) trước khi viết nhắc nhở bằng chữ.
   - Ghi bài học thật mức `CRITICAL`/`HIGH` vào `Pain Points Log` (`pain-points.md`) nếu là lỗi mới phát sinh trong quá trình code.

## Tiêu chí tự kiểm tra (Self-Check)
- [ ] Đã kiểm tra đủ 8 trục OWASP API & Web Security trên mã nguồn thật (không suy đoán)?
- [ ] Mọi phát hiện đều có bằng chứng `file:line` và kịch bản quấy phá/khai thác cụ thể?
- [ ] Đã phân biệt rõ giữa rủi ro chặn được ở tầng code vs rủi ro hạ tầng (HTTPS/TLS, firewall, secrets management)?
