# Canonical Coding & Architecture Patterns — <Tên Dự Án>

> **Mục tiêu:** Mọi tính năng mới và mọi lần fix bug đều đi theo **cùng 1 chuẩn kiến trúc & pattern** để codebase sạch bền vững, không phình God File và không rối dây điện khi mở rộng.

---

## 1. Quy tắc Phân rã & Kích thước (Anti-God-File)
- **Ngân sách file production:** Hướng tới **≤ 350 dòng**; trần cứng **≤ 500 dòng** (không tính file `*.test.*`).
- **Ngân sách hàm:** Mỗi hàm tập trung 1 trách nhiệm (hướng tới ≤ 50–60 dòng, độ phức tạp cognitive ≤ 20). Nếu có nhiều nhánh logic độc lập → tách pure helper.
- **Không nhồi thêm vào file đang lớn:** Trước khi thêm tính năng vào file đã > 350 dòng, **bắt buộc tách sub-module / sub-component / custom hook ngay trong Implementation Plan**.

## 2. Backend Pattern (Modular Layered Architecture)
- **3 tầng đi 1 chiều:** `routes` → `service` → `repository` (tuyệt đối không nhảy cóc).
  - **`*.routes.ts`:** Chỉ parse/validate input (Zod), gọi `service`, map lỗi qua error handler chung. Không chứa logic nghiệp vụ hay query DB.
  - **`*.service.ts`:** Chứa business rules, state machine, invariants, ném `AppError` có mã lỗi chuẩn. Không phụ thuộc trực tiếp HTTP framework hay DB driver.
  - **`*.repository.ts`:** Đóng gói truy vấn DB + transaction (`FOR UPDATE`) + bắt mã lỗi driver (vd `23505`). Trả về **Result Discriminated Union** (`{ ok: true, ... } | { ok: false, reason }`) thay vì throw lỗi mù. Khi 1 module quản lý nhiều entity (> 400 dòng) → tách thành sub-repository theo entity.
- **Cô lập giữa các Domain Module:** `modules/<domain-a>` **không import chéo ruột** `modules/<domain-b>`. Logic dùng chung (auth guard, DB error parser, crypto, logger) phải đặt ở tầng trung lập (`lib/` hoặc `packages/shared/`).
- **Composition Root & DI:** Khởi tạo và tiêm repository/service tại 1 điểm duy nhất (`app.ts` / `server.ts`) để unit test luôn inject được in-memory implementation.

## 3. Frontend Pattern (Thin Container + Functional Core)
- **Page = Thin Container (≤ 350 dòng):** Chỉ điều phối auth guard, tải dữ liệu, tab/route và banner toàn trang.
- **Tách nhỏ theo trách nhiệm:**
  - `hooks/use<Feature>.ts`: Tách state phức tạp, polling, fetch & retry.
  - `components/<domain>/<Feature>{List,Form,Modal}.tsx`: Tách rõ bảng/danh sách, form và từng modal riêng biệt.
  - `lib/<domain>View.ts`: Tách toàn bộ logic tính toán, định dạng, lọc, validate thành **pure functions** (Functional Core) để unit test nhanh không cần DOM.
- **Derived State trong Modal:** Lưu `selectedId: string | null` rồi `useMemo` tra bản mới nhất từ dữ liệu polling — không lưu bản sao object cũ.
- **Lazy Loading theo khu vực vai trò:** Các màn hình nặng không dành cho người dùng phổ thông (vd: Admin/Backoffice) nên tách chunk bằng `React.lazy`.

## 4. Tái sử dụng & Chống chắp vá (Rule of Three & Structural Fix)
- **Rule of Three:** Logic lặp ở 2 chỗ thì cân nhắc; lặp từ **≥ 3 chỗ** (hoặc dùng chung giữa **≥ 2 domain**) thì **bắt buộc trích về `lib/` hoặc `packages/shared/`**. Không tạo abstraction rườm rà cho logic chỉ dùng 1 lần.
- **Chống fix chắp vá (No Band-Aid Patches):** Khi sửa bug, luôn ưu tiên khôi phục đúng invariant (type, Zod schema, DB constraint, state machine) thay vì gắn thêm `if` vá triệu chứng.

## 5. Chuẩn Comment Code bằng Tiếng Anh (Detailed English Flow & Intent Comments)
- **Ngôn ngữ & Mục tiêu:** Toàn bộ comment trong source code viết bằng **tiếng Anh chi tiết, rõ ràng** sao cho người đọc (dù chưa đọc Spec) chỉ cần đọc comment trong file là nắm trọn **luồng chạy, ý đồ thiết kế, lý do chọn giải pháp và các edge cases**. *(Lưu ý: `ARCH-06` chỉ đếm dòng code thực SLOC, không phạt dòng comment.)*
- **Bắt buộc có đủ 4 lớp comment cụ thể (CẤM viết 1 dòng chung chung cho có):**
  1. **Structured Module Header (đầu mỗi file production mới/lớn):**
     - `Responsibility`: File này sở hữu nghiệp vụ/phần nào.
     - `Data / Control Flow`: Luồng dữ liệu đi qua file (`Input -> Validation -> State/DB -> Side Effect/Output`).
     - `Key Invariants / Edge Cases`: Các bất biến hoặc bẫy đã được xử lý trong file.
  2. **State, Refs & Derived Values:** Giải thích mục đích các `useState`, `useRef`, `useMemo` hoặc cấu trúc dữ liệu không hiển nhiên — đặc biệt khi có 2 biến dễ nhầm (vd: giá trị *preview* đã clamp vs giá trị *exact* từ user input) hoặc cơ chế tín hiệu cha-con.
  3. **Step-by-Step Flow bên trong mọi hàm / handler / `useEffect` / transaction (> ~12 dòng):**
     - Viết JSDoc đầy đủ cho mọi hàm/hook/service/repository/component export (mục đích, hành vi, side-effects, nhánh lỗi).
     - Bên trong thân hàm, chia rõ các bước theo trình tự (`// Step 1: ...`, `// Step 2: ...`, `// Step 3: ...`) giải thích **bước đó làm gì trong luồng nghiệp vụ và TẠI SAO phải làm theo thứ tự đó** (lock `FOR UPDATE`, retry token, `23505`, `401`/`403` vs validation error, `StrictMode` cleanup, `wasOpenRef`/`seqRef`).
  4. **UI Section Markers (React JSX):** Đánh dấu từng khối giao diện chính (`{/* Section 1: ... */}`) nêu rõ vai trò tương tác của người dùng.
- **Chuẩn ĐẠT vs KHÔNG ĐẠT:**
  - ❌ **KHÔNG ĐẠT (quá chung chung / thiếu luồng):** `/** Renders the Geofencing card. */` rồi bỏ trống hoàn toàn thân `handleSubmit` và `useEffect`.
  - ❌ **KHÔNG ĐẠT (rác cú pháp):** `// Set loading true` ngay trên `setLoading(true);`.
  - ✅ **ĐẠT (chi tiết, bám luồng & ý đồ):** Giải thích rõ luồng 2 chiều, lý do chọn ref thay vì state, lý do auto-expand panel khi submit báo lỗi tọa độ, và vì sao chỉ `panTo` khi ghim nằm ngoài viewport hiện tại.
