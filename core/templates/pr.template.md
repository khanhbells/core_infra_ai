# Pull Request Summary

## 1. Mục tiêu & Liên kết Spec / ADR
- **Spec / Issue:** `docs/specs/<NN>-*.md` (hoặc mô tả ngắn)
- **ADR liên quan đã đối chiếu:** `docs/adr/<NNNN>-*.md` (nếu có)

## 2. Tóm tắt thay đổi
- ...

## 3. Kiểm chứng đã chạy
- [ ] `check:all` / CI xanh 100% (lint, typecheck, arch check, unit/integration tests, build)
- [ ] Đã chạy `./scripts/export-contracts.sh` nếu có thay đổi DB schema / API routes / shared enums
- [ ] Đã tự kiểm tra giao diện / console errors (nếu có thay đổi UI)

## 4. Đóng vòng phản hồi (bắt buộc khi sửa bug hoặc review phát hiện lỗi)
> **Bug này nên để lại dấu vết phòng ngừa ở đâu?**
- [ ] Regression test (ưu tiên số 1 — máy tự kiểm mãi mãi)
- [ ] Lint / Arch rule / Lifecycle Hook
- [ ] ADR / Gotcha (1–3 dòng vào `docs/adr/` hoặc `docs/gotchas.md`)
- [ ] Không cần *(ghi rõ lý do: ...)*

