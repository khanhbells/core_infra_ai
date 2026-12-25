# Handoff Contract & Role Orchestration (`core_infra_ai v0.3.0`)

> **Mục tiêu:** Tách biệt trách nhiệm giữa **Thiết kế (`planner`) → Triển khai (`builder`) → Phản biện (`reviewer`)** để AI không "tự đá bóng tự thổi còi", tối ưu chi phí theo tầng model (**Model Tiering**), và giữ context sạch không bị tràn log.

---

## 1. Ma trận 3 vai trò lõi & Model Tiering

| Vai trò | Quyền sửa code | Quyền sửa Spec/ADR | Model Tier khuyến nghị | Antigravity Subagent Mode | Vai trò cốt lõi |
|---|---|---|---|---|---|
| **`planner`** | ❌ Không | ✅ Có *(qua duyệt của User)* | **High (`pro`)** | `EnableWriteTools: false`, `Workspace: "inherit"` | Đọc `docs/adr/` + `glossary` + codebase, hỏi làm rõ, xuất Feature Spec (`AC-1..n`) & Implementation Plan |
| **`builder`** | ✅ Có | ❌ Không | **Balanced (`inherit` / `flash` cho task rõ)** | `EnableWriteTools: true`, `Workspace: "share"` *(khi chạy song song)* hoặc `"inherit"` | Implement tối thiểu đúng `AC-1..n`, viết test, chạy full verification gate |
| **`reviewer`** | ❌ Không | ❌ Không | **High (`pro`)** | `EnableWriteTools: false`, `Workspace: "inherit"` | So 3-dot `git diff`, map `AC-1..n` & `docs/adr/`, lọc false-positive, gắn `Confidence: X/10` |

> **Quy tắc tách quyền:** `planner` và `reviewer` **tuyệt đối không tự sửa code ứng dụng**; `builder` **tuyệt đối không tự sửa đổi yêu cầu nghiệp vụ trong Spec** khi gặp mâu thuẫn — phải dừng lại báo Coordinator / User.

---

## 2. Handoff Contract (Quy chuẩn bàn giao giữa các vai)

**Nguyên tắc chống tràn Context:** Không bao giờ đẩy nguyên 500 dòng log terminal hay toàn bộ diff sang vai tiếp theo hoặc Coordinator. Mỗi lần bàn giao chỉ trả **Handoff Summary ≤ 30 dòng** trỏ tới artifact/file cụ thể kèm `file:line`.

### 2.1. `planner` → `builder`
- **Artifacts bắt buộc:** `docs/specs/<NN>-<slug>.md` và `docs/specs/<NN>-<slug>.plan.md` *(đã được User duyệt)*.
- **Handoff Summary gồm:**
  1. Mục tiêu 1–2 câu & danh sách `AC-1..AC-n`.
  2. Các `docs/adr/` liên quan đã đối chiếu (ghi rõ ID + ràng buộc chính).
  3. Danh sách file dự kiến chạm & lệnh verify cần chạy.
  4. Out-of-scope (những thứ `builder` **không được** đụng vào).

### 2.2. `builder` → `reviewer`
- **Artifacts bắt buộc:** Working tree / branch sạch với diff chỉ nằm trong phạm vi plan.
- **Handoff Summary gồm:**
  1. Danh sách file đã tạo/sửa + ánh xạ nhanh `AC-n → file:line`.
  2. Lệnh kiểm chứng đã chạy + kết quả (`check:all`, DB/UI check).
  3. Phần chưa kiểm chứng được (ghi trung thực, không giấu).
  4. Câu hỏi / điểm rủi ro cần `reviewer` soi kỹ.

### 2.3. `reviewer` → Coordinator (Định tuyến kết quả)
- **Handoff Summary gồm:**
  1. `Verdict`: `APPROVE` | `APPROVE WITH MINOR COMMENTS` | `REQUEST CHANGES`.
  2. Bảng đối chiếu `AC-1..n` & `docs/adr/` → `PASS / FAIL / MISSING`.
  3. Danh sách findings kèm mức độ (`Critical / Major / Minor / Needs-Verify`) và `Confidence: X/10`.
  4. **`RouteTarget` bắt buộc:**
     - `none`: Đạt chuẩn, sẵn sàng merge/commit.
     - `builder`: Lỗi code, thiếu test, thiếu edge case so với Spec đã đúng.
     - `planner`: Phát hiện **Spec mơ hồ hoặc lệch `docs/adr/`** → quay về `planner` chốt lại Spec/ADR trước khi `builder` sửa code!

---

## 3. Hai chế độ vận hành

1. **Chế độ A — Điều phối trong 1 phiên Antigravity (Subagents):**
   - Coordinator đọc `.agents/agents/<role>/{config.json,persona.md}`, gọi `define_subagent` theo đúng `EnableWriteTools`, rồi `invoke_subagent` kèm `Model` phù hợp.
   - **Pre-flight cho subagent read-only (`EnableWriteTools: false`):** Vì subagent read-only không có shell (`run_command`), Coordinator **bắt buộc** liệt kê sẵn danh sách đường dẫn `docs/adr/*.md` cho `planner`/`reviewer`, và chạy `git status --short` + `git diff` (3-dot hoặc local, lưu ra file scratch nếu dài) rồi truyền đường dẫn cho `reviewer` đọc bằng `read_file`.
   - Nếu chạy ≥ 2 `builder` song song trên 2 task độc lập → tạo **Git Worktree** riêng (xem skill `git-worktree`) hoặc dùng `Workspace: "share"` để không đè file nhau.
2. **Chế độ B — Tách phiên chat thủ công (Multi-Session):**
   - Phiên 1: đóng vai `planner` (kích hoạt skill `spec-writing`).
   - Phiên 2: đóng vai `builder` (đọc Spec/Plan đã duyệt + chạy workflow `implement`).
   - Phiên 3: đóng vai `reviewer` (kích hoạt skill `code-review`, chỉ đọc diff & phản biện độc lập).
