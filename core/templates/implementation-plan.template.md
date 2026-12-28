# Implementation Plan: <Tên tính năng / task>

> **Spec liên quan:** `docs/specs/<spec-file>.md` · **Ngày:** `YYYY-MM-DD`
> **Phạm vi:** Tối thiểu, chỉ chạm đúng các file cần thiết để đạt `AC-1..AC-n`.

---

## 1. Tóm tắt hướng triển khai
- <2–4 gạch đầu dòng nêu rõ cách làm, thành phần tái sử dụng từ shared/core, không lặp lại cả spec.>

## 2. Danh sách file dự kiến tạo / sửa (Files to Touch)
| File | Hành động (`CREATE` / `MODIFY`) | Mục đích cụ thể |
|---|---|---|
| `<path/to/file-1>` | `CREATE` | ... |
| `<path/to/file-2>` | `MODIFY` | ... |

## 3. Thiết kế Module, Pattern & Tách nhỏ (Module Design & Decomposition Check)
- **Pattern áp dụng (`docs/patterns.md`):** <Backend 3 lớp + Result union / Frontend Thin Container + custom hook + pure view helper...>
- **Kiểm tra kích thước & chống God File:** <Liệt kê số dòng hiện tại của các file `MODIFY` lớn; nếu > 350 dòng, nêu rõ kế hoạch tách sub-module/sub-component thay vì nhồi thêm.>
- **Tái sử dụng & Tránh trùng lặp (Rule of Three):** <Helper/schema/component chung nào sẽ dùng lại hoặc trích về `lib/` / `shared/`?>
- **Coupling & Ripple Impact:** <Tính năng mới tương tác với module cũ nào? Cách cô lập để tránh import chéo hoặc degrade về sau.>

## 4. Đánh giá tác động & Rủi ro (Impact & Risks)
- **DB Migration / Backwards compatibility:** <Có cần migration không? Có phá dữ liệu cũ không?>
- **Contract / Breaking changes:** <Có đổi API/type làm ảnh hưởng consumer khác không?>
- **Bảo mật & Hiệu năng:** <Validation đầu vào, auth/permission, query index, rate limit, bundle size/lazy load...>

## 5. Ánh xạ tiêu chí nghiệm thu → Kiểm chứng (AC → Verification)
| AC | File triển khai dự kiến | Cách kiểm chứng (Unit / Integration / E2E / Manual) |
|---|---|---|
| `AC-1` | `<file>` | `<test case cụ thể>` |
| `AC-2` | `<file>` | `<test case cụ thể>` |

## 6. Trình tự thực hiện (Execution Order)
1. Cập nhật schema/types dùng chung (nếu có).
2. Cập nhật DB migration / repository / service logic + unit tests.
3. Cập nhật API endpoint / UI + tests tương ứng.
4. Chạy lệnh kiểm tra tổng của repo (vd: `pnpm check:all`) và xác nhận xanh 100%.

## 7. Ngoài phạm vi kế hoạch này
- Không refactor code không liên quan đến `AC-1..AC-n`.
