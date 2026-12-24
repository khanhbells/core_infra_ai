# LỘ TRÌNH & CHIẾN LƯỢC XÂY DỰNG BỘ KHUNG LÕI (AI CORE FRAMEWORK)
> **Kế hoạch thực chiến từng Phase để tự học, tự xây dựng và vận hành lâu dài hạ tầng công cụ AI cho mọi dự án Vibe Coding (Chuẩn cuối 2026)**

> [!TIP]
> Tài liệu này là phần **hành động từng bước** đi kèm với [CAM-NANG-HA-TANG-AI-VIBE-CODING.md](./CAM-NANG-HA-TANG-AI-VIBE-CODING.md). Nếu cẩm nang giúp bạn *hiểu bản chất*, thì tài liệu này giúp bạn *biết chính xác hôm nay học gì, làm gì, dựng file nào và khi nào được sang bước tiếp theo*.

---

## Mục lục

1. [Chiến lược tổng thể: Xây "Bộ Lõi tái sử dụng" chứ không vá víu từng dự án](#1-chiến-lược-tổng-thể-xây-bộ-lõi-tái-sử-dụng-chứ-không-vá-víu-từng-dự-án)
2. [Sơ đồ lộ trình 7 Phase (Tổng quan thời gian & phụ thuộc)](#2-sơ-đồ-lộ-trình-7-phase)
3. [Chi tiết từng Phase (Học gì · Làm gì · Sản phẩm · DoD · Bẫy cần tránh)](#3-chi-tiết-từng-phase)
   - [Phase 0 — Tư duy & Nền móng tối thiểu (Tuần 1)](#phase-0--tư-duy--nền-móng-tối-thiểu-tuần-1--46-giờ)
   - [Phase 1 — Bộ khung Lõi & Chuẩn mở (Tuần 2)](#phase-1--bộ-khung-lõi--chuẩn-mở-tuần-2--810-giờ)
   - [Phase 2 — Tri thức nghiệp vụ & Ngôn ngữ chung (Tuần 3)](#phase-2--tri-thức-nghiệp-vụ--ngôn-ngữ-chung-tuần-3--810-giờ)
   - [Phase 3 — Khung kiểm soát tự động / Harness & Guardrails (Tuần 4)](#phase-3--khung-kiểm-soát-tự-động--harness--guardrails-tuần-4--812-giờ)
   - [Phase 4 — Điều phối vai trò & Song song hóa (Tuần 5–6)](#phase-4--điều-phối-vai-trò--song-song-hóa-tuần-56--1014-giờ)
   - [Phase 5 — MCP Tools, Dữ liệu sống & Memory 2 tầng (Tuần 7–9)](#phase-5--mcp-tools-dữ-liệu-sống--memory-2-tầng-tuần-79--1520-giờ)
   - [Phase 6 — Code Intelligence & Hybrid RAG (Tùy chọn, Tuần 10–13)](#phase-6--code-intelligence--hybrid-rag-tuần-1013--tùy-chọn-theo-quy-mô)
   - [Phase 7 — Đóng gói Core, Evals & Vận hành dài hạn (Tuần 14 + Liên tục)](#phase-7--đóng-gói-core-evals--vận-hành-dài-hạn)
4. [Kiến trúc mục tiêu của repo `my-ai-core` (dùng lại cho nhiều dự án)](#4-kiến-trúc-mục-tiêu-của-repo-my-ai-core)
5. [KPI đo lường & Lịch bảo trì định kỳ để không bị mục nát](#5-kpi-đo-lường--lịch-bảo-trì-định-kỳ)
6. [Kế hoạch hành động 7 ngày đầu tiên (Bắt tay làm ngay)](#6-kế-hoạch-hành-động-7-ngày-đầu-tiên)

---

## 1. Chiến lược tổng thể: Xây "Bộ Lõi tái sử dụng" chứ không vá víu từng dự án

Một sai lầm rất phổ biến là mỗi dự án lại viết lại một bộ rule/skill/prompt từ đầu, hoặc ngược lại, bê nguyên toàn bộ rule đặc thù của dự án cũ sang dự án mới.

Bài học cực hay từ kiến trúc `workflow-spec-crawler` (đặc biệt là cách tổ chức `install-manifest.yaml` và `packages/`) là **tách làm 2 lớp ngay từ tư duy**:

```mermaid
flowchart TB
    subgraph CORE["Lớp 1 · AI CORE (Dùng chung cho MỌI dự án)"]
        C1["Quy trình chuẩn (SDD, Debug, Review, Test)"]
        C2["Templates (Spec, Plan, ADR, PR Review)"]
        C3["Reusable Skills (Git, Security, Testing, Docs)"]
        C4["Base Hooks & Guardrails mẫu"]
        C5["Subagent Personas lõi (Planner, Builder, Reviewer)"]
        C6["Eval Runner & Installer/Manifest gọn nhẹ"]
    end

    subgraph P1["Dự án A (Overlay riêng)"]
        A1["AGENTS.md riêng (<120 dòng)"]
        A2["docs/glossary.md + architecture.md"]
        A3["docs/specs/ + docs/contracts/ + adr/"]
        A4["Skills & Hooks theo tech stack A"]
    end

    subgraph P2["Dự án B (Overlay riêng)"]
        B1["AGENTS.md riêng (<120 dòng)"]
        B2["docs/glossary.md + architecture.md"]
        B3["docs/specs/ + docs/contracts/ + adr/"]
        B4["Skills & Hooks theo tech stack B"]
    end

    CORE -->|"Cài qua manifest / CLI + Version pinning"| P1
    CORE -->|"Cài qua manifest / CLI + Version pinning"| P2
    P1 -. "Đúc kết bài học chung (chỉ abstract pattern)" .-> CORE
    P2 -. "Đúc kết bài học chung (chỉ abstract pattern)" .-> CORE
```

### 4 Nguyên tắc vàng trong suốt quá trình xây dựng

1. **Deterministic trước, Prompt sau:** Bất cứ thứ gì *máy kiểm tra được* (format, syntax, type, import boundary, test, schema drift) thì dùng **tool/hook/CI**, đừng nhét thành chữ "MANDATORY" trong prompt.
2. **Mỗi thành phần đều phải trả lời được: *"Nó giải quyết nỗi đau nào?"*** Không cài MCP/RAG/Multi-agent chỉ vì "nghe ngầu" — chỉ nâng Phase khi có nhu cầu thật.
3. **Dùng chuẩn mở để không bị khóa chặt vào 1 IDE:** Ưu tiên `AGENTS.md`, `SKILL.md` (YAML frontmatter + references), và chuẩn MCP. Đừng viết adapter hack phức tạp cho 5 công cụ khi bạn mới dùng 1–2 công cụ.
4. **Học qua thực hành thật (Dogfooding):** Lấy chính **1 dự án thật hoặc 1 side-project nhỏ** làm chuột bạch xuyên suốt từ Phase 0 → Phase 7. Chỉ đọc lý thuyết sẽ không bao giờ hiểu sâu.

---

## 2. Sơ đồ lộ trình 7 Phase

```mermaid
flowchart LR
    P0["Phase 0<br/>Tư duy & Nền móng<br/>(Tuần 1)"] --> P1["Phase 1<br/>Bộ khung Lõi<br/>(Tuần 2)"]
    P1 --> P2["Phase 2<br/>Tri thức & Spec<br/>(Tuần 3)"]
    P2 --> P3["Phase 3<br/>Harness & Hooks<br/>(Tuần 4)"]
    P3 --> P4["Phase 4<br/>Subagents & Song song<br/>(Tuần 5–6)"]
    P4 --> P5["Phase 5<br/>MCP & Memory 2 tầng<br/>(Tuần 7–9)"]
    P5 --> P6["Phase 6 (Tùy chọn)<br/>Code Graph & RAG<br/>(Tuần 10–13)"]
    P5 --> P7["Phase 7<br/>Đóng gói, Evals & Vận hành<br/>(Tuần 14 + Liên tục)"]
    P6 --> P7
```

**Ước tính nhịp độ:** ~6–10 giờ/tuần (vừa làm dự án vừa nâng cấp). Bạn hoàn toàn đạt **80% giá trị thực chiến ngay sau khi xong Phase 3 (chỉ 4 tuần đầu)**! Phase 5–6 chỉ nên đi sâu khi codebase và team đủ lớn.

---

## 3. Chi tiết từng Phase

### Phase 0 — Tư duy & Nền móng tối thiểu (Tuần 1 · ~4–6 giờ)

**Mục tiêu:** Chuyển hẳn từ "prompt chay" sang tư duy **Context + Harness Engineering**, dựng một dự án mẫu có nền kiểm tra tự động sẵn sàng cho AI làm việc.

#### Học gì?
- [ ] Phân biệt **Prompt vs Context vs Harness Engineering** (đọc lại Phần 1 cẩm nang).
- [ ] Hiểu cơ chế **Context Window**, **Context Rot/Bloat** (vì sao nhồi càng nhiều tài liệu thừa AI càng ngu đi).
- [ ] Nắm vững **1 vòng lặp làm việc chuẩn** với AI: `Clarify → Spec/Plan → Edit → Verify → Commit`.
- [ ] Đọc kỹ lại file [AGENTS.md](../AGENTS.md) đang mở của dự án workflow — tự hỏi: *phần nào là bản đồ điều hướng, phần nào là đặc thù multi-agent của riêng Jinjer?*

#### Làm gì từng bước?
1. **Chọn 1 dự án thật làm "vườn ươm" (sandbox project):** 1 MVP nhỏ có đủ Frontend + Backend + DB (vd: app quản lý task/booking/note nội bộ).
2. **Tạo repo Git sạch & chuẩn hóa công cụ kiểm tra máy móc ngay từ commit đầu:**
   - Formatter + Linter (Biome / ESLint+Prettier / Ruff / PHPCS...)
   - Strict Typecheck (`tsc --noEmit` / mypy / PHPStan...)
   - Unit test runner (Vitest / Jest / Pytest / PHPUnit...)
3. **Viết 1 `AGENTS.md` bản đầu tiên (< 80 dòng):** chỉ gồm Tech stack, lệnh `install/dev/lint/typecheck/test/build`, và 5 quy tắc cốt lõi.
4. **Dựng `README.md` + `.env.example`** (tuyệt đối không hardcode đường dẫn máy cá nhân hay secret).
5. **Tập thói quen ghi Log nỗi đau (`pain-points.md`):** Trong tuần 1, mỗi lần AI làm sai ý bạn, ghi đúng 1 dòng: *AI đã sai gì? Thiếu context gì? Lỗi này máy check được hay cần quy ước?* (Danh sách này chính là nguyên liệu cho Phase 1–3!).

#### Sản phẩm đầu ra (Deliverables)
- Repo dự án mẫu chạy được `lint + typecheck + test + build` bằng 1 lệnh duy nhất.
- `AGENTS.md` tinh gọn (<80 dòng).
- `pain-points.md` có ít nhất 5–10 lỗi thực tế AI hay mắc.

#### Định nghĩa hoàn thành (DoD)
- Mở 1 phiên chat AI hoàn toàn mới, chỉ nói *"chạy test và thêm 1 endpoint/component đơn giản theo convention repo"* → AI tự biết dùng đúng lệnh test, đúng cấu trúc thư mục, không phải giải thích lại.

#### Bẫy cần tránh
- ❌ Cố viết file `AGENTS.md` dài 500 dòng ngay ngày đầu.
- ❌ Bắt đầu xây MCP server/RAG khi còn chưa có nổi 10 file code.

---

### Phase 1 — Bộ khung Lõi & Chuẩn mở (Tuần 2 · ~8–10 giờ)

**Mục tiêu:** Khởi tạo repo **`my-ai-core`** tách biệt khỏi dự án, thiết kế chuẩn cho Rules, Templates, Workflows và **Skills** để có thể tái sử dụng cho nhiều dự án về sau.

#### Học gì?
- [ ] **Progressive Disclosure** (nạp theo tầng: Always-on → Triggered → On-demand) để tiết kiệm token.
- [ ] **Instruction Precedence** (thứ tự ưu tiên khi 2 hướng dẫn xung đột nhau — không để AI tự đoán ai thắng).
- [ ] Cấu trúc chuẩn **`SKILL.md`**: YAML frontmatter (`name`, `description` giàu từ khóa kích hoạt) + hướng dẫn ngắn + thư mục `references/` & `scripts/`.
- [ ] **Spec-Driven Development (SDD):** cách viết Acceptance Criteria (`AC-1`, `AC-2`...), `Out-of-scope`, `Edge cases` sao cho AI đọc không bị suy diễn.
- [ ] Học cách dùng `install-manifest.yaml` (file bạn đang mở!) ở góc độ tư duy: *khai báo module nào thuộc Core, module nào thuộc Project*.

#### Làm gì từng bước?
1. **Tạo cấu trúc thư mục lõi `my-ai-core/`** (xem bản vẽ đầy đủ ở Mục 4 bên dưới):
   - `core/templates/` — 4 khuôn bắt buộc trước tiên:
     - `feature-spec.template.md` (Mục tiêu, Out-of-scope, User flow, `AC-1..n`, Edge cases)
     - `implementation-plan.template.md` (Files sẽ sửa, Impact, Migration, Verify plan)
     - `adr.template.md` (Architecture Decision Record: Context → Decision → Consequences → Alternatives)
     - `code-review.template.md` (Spec-to-Code mapping `AC-n` → file:line, Severity, Needs-verify)
   - `core/workflows/` — 4 quy trình chuẩn (viết ngắn, mỗi file 60–150 dòng, không dài dòng):
     - `plan-feature.md` (Bắt buộc hỏi lại điểm mơ hồ trước khi viết spec)
     - `implement.md`
     - `debug-root-cause.md`
     - `review-pr.md` (Luôn so sánh `git diff base...branch` 3 dấu chấm!)
   - `core/skills/` — Đóng gói **3 Skills đầu tiên** theo chuẩn mở:
     - `spec-writing/SKILL.md` (biến ý tưởng mơ hồ của user thành Spec rõ ràng kèm câu hỏi làm rõ)
     - `systematic-debug/SKILL.md` (tái hiện → giả thuyết → chứng minh → fix tối thiểu → regression test)
     - `code-review/SKILL.md` (Spec-to-Code mapping + Anti-false-positive gate)
2. **Thiết lập bảng Precedence đơn giản (chỉ 4 tầng, thay vì 9 tầng rườm rà):**
   - `T0`: Yêu cầu trực tiếp của user (nếu không phạm bảo mật)
   - `T1`: `AGENTS.md` (bản đồ & ràng buộc dự án)
   - `T2`: `docs/specs/` & `docs/adr/` (hợp đồng nghiệp vụ/kiến trúc)
   - `T3`: `skills/` & `workflows/` (hướng dẫn tác vụ)
3. **Liên kết `my-ai-core` vào dự án mẫu** (ban đầu đơn giản bằng symlink hoặc script copy 20 dòng — chưa cần viết installer phức tạp!).
4. **Dùng thử ngay trên 2 feature nhỏ** của dự án mẫu: bắt AI chạy đúng flow `Spec → Plan → Implement → Review` và tinh chỉnh template từ thực tế.

#### Sản phẩm đầu ra
- Repo `my-ai-core` v0.1 có 4 templates + 4 workflows + 3 skills + quy tắc Precedence 4 tầng.
- Ít nhất 2 feature trong dự án mẫu được sinh ra qua quy trình Spec-Driven hoàn chỉnh.

#### Định nghĩa hoàn thành (DoD)
- Khi bạn gõ ý tưởng còn mơ hồ (vd: *"thêm chức năng nhắc nhở hạn chót"*), AI **tự kích hoạt skill `spec-writing`**, đặt lại 3–5 câu hỏi đúng trọng tâm (edge cases, phân quyền, thông báo qua kênh nào) thay vì lao vào code bừa.

#### Bẫy cần tránh
- ❌ Nhồi cả `templates/` và `workflows/` vào phần always-on (luôn nạp vào context).
- ❌ Tạo ra 15 skills na ná nhau khiến AI chọn nhầm. Bắt đầu chỉ với 3–5 skills thật nét!

---

### Phase 2 — Tri thức nghiệp vụ & Ngôn ngữ chung (Tuần 3 · ~8–10 giờ)

**Mục tiêu:** Trang bị "bộ nhớ tập thể về dự án" để AI hiểu đúng thuật ngữ, ranh giới kiến trúc, hợp đồng API/DB và không đọc nhầm chỗ.

#### Học gì?
- [ ] **Ubiquitous Language (từ Domain-Driven Design):** vì sao thống nhất tên gọi giữa *người dùng ↔ tài liệu ↔ biến code ↔ bảng DB* giúp AI giảm 50% hiểu nhầm!
- [ ] Mở lại [_glossary-compact.md](../.kilo/data/specs/flows/_glossary-compact.md) để học cách **disambiguate (phân biệt rạch ròi)** các khái niệm gần giống nhau (như `条件分岐` vs `回答分岐`).
- [ ] Mở lại [repo-split-hr-wf.md](../workflow-spec-crawler/packages/data/knowledge/repo-split-hr-wf.md) để học cách lập **bản đồ ranh giới / vùng cấm / code cũ** (tuy dự án mới chưa có ghost code, nhưng sẽ sớm có module `deprecated` hoặc code generated không được sửa tay!).
- [ ] **Machine-Readable Contracts:** OpenAPI, JSON Schema, SQL schema dump, Prisma/Drizzle schema — ưu tiên AI đọc *contract tự sinh* hơn là tài liệu chữ viết tay.

#### Làm gì từng bước?
1. **Tạo `docs/architecture.md` (1–2 trang):**
   - Sơ đồ tổng thể bằng Mermaid (Frontend ↔ API ↔ DB ↔ Queue/3rd-party).
   - Trách nhiệm từng thư mục chính (*"Muốn sửa auth thì vào đâu? Muốn sửa billing thì vào đâu?"*).
   - Ranh giới **vùng không được sửa tay** (generated files, vendor, migrations đã deploy, legacy modules).
2. **Tạo `docs/glossary.md`:** Bảng ánh xạ `Thuật ngữ nghiệp vụ | English | Code/DB Name | Dễ nhầm với...`.
3. **Dựng `docs/contracts/` tự động cập nhật:**
   - Script export `schema.sql` hoặc ERD/OpenAPI spec từ source code thật (`npm run docs:contracts`).
   - Ghi rõ ở đầu file: `DO NOT EDIT MANUALLY — generated from ...`.
4. **Dựng `docs/adr/`** và viết ngay **3 ADR đầu tiên** (vd: chọn tech stack, chiến lược auth/phân quyền, chuẩn xử lý lỗi API).
5. **Tạo bảng "Context Loading Map" siêu gọn ngay trong `AGENTS.md`** (chỉ 6–8 dòng):
   - *Làm auth/quyền → đọc `docs/adr/0002-auth.md`*
   - *Đổi DB/API → xem `docs/contracts/`*
   - *Đụng thuật ngữ nghiệp vụ → tra `docs/glossary.md`*
6. **Ghi nhận bẫy đặc thù (`docs/gotchas.md`):** Chép những mục máy chưa tự check được từ `pain-points.md` vào đây (mỗi mục tối đa 5 dòng, nêu rõ *Triệu chứng → Nguyên nhân → Cách tránh*).

#### Sản phẩm đầu ra
- `docs/architecture.md`, `docs/glossary.md`, `docs/contracts/` (tự sinh), `docs/adr/` (≥3 ADR), `docs/gotchas.md`.

#### Định nghĩa hoàn thành (DoD)
- Một dev mới (hoặc 1 session AI trắng hoàn toàn) chỉ cần đọc `AGENTS.md` + `docs/architecture.md` + `docs/glossary.md` trong 2 phút là định vị đúng file cần sửa và gọi đúng tên entity/bảng DB.

#### Bẫy cần tránh
- ❌ Viết docs kiểu "báo cáo tốt nghiệp" dài 1.000 dòng — không ai cập nhật nổi, sớm muộn sinh **Doc Drift**.
- ❌ Lưu spec DB viết tay bằng Markdown khi code migration đã là nguồn sự thật.

---

### Phase 3 — Khung kiểm soát tự động / Harness & Guardrails (Tuần 4 · ~8–12 giờ)

**Mục tiêu:** **Phase mang lại ROI cao nhất!** Biến mọi quy tắc có thể tự động hóa thành hàng rào cứng (Hooks, Linters, Boundaries, Tests, Self-Verify UI).

#### Học gì?
- [ ] Cơ chế **Lifecycle Hooks** của AI client bạn dùng (`PreToolUse`, `PostToolUse`, `Stop`). Tham khảo file `.agents/hooks.json` & `.agents/scripts/php-lint-hook.php` có sẵn trong workspace này — rất ngắn (61 dòng) mà cực hiệu quả!
- [ ] **Architecture Linting:** `eslint-plugin-boundaries` / `dependency-cruiser` (JS/TS), `import-linter` (Python), `Deptrac` (PHP) — khóa cứng quy tắc phân tầng (vd: UI không import thẳng DB repository).
- [ ] **Security & Guardrails:** nguyên tắc Least Privilege, phòng chống **Prompt Injection** (dữ liệu từ web/ticket/DB là untrusted), chặn AI đọc `.env`/key/chạy lệnh hủy hoại.
- [ ] **Closed-loop UI Verification:** dùng Playwright / Chrome DevTools MCP để AI tự mở trang web, click, check console/network errors và chụp screenshot kiểm chứng.

#### Làm gì từng bước?
1. **Cài `PostToolUse` Hook tự động verify ngay sau khi AI sửa file:**
   - Ví dụ: AI vừa sửa file `.ts/.tsx` → hook chạy syntax/type/lint nhanh cho đúng file đó (hoặc package đó) trong vài giây; nếu lỗi → trả output lỗi thẳng lại để AI tự sửa trước khi sang bước tiếp.
2. **Cài `PreToolUse` / Permission Guardrails:**
   - Chặn lệnh nguy hiểm (`rm -rf /`, `git push --force main`, `DROP TABLE`, `cat .env`).
   - Giới hạn workspace boundary (tránh thảm họa kiểu AI đọc nhầm thư mục backup/checkout cũ 2025 như vụ JW-8554 trong `improvement-log.md`!).
3. **Chuyển đổi các lỗi lặp lại trong `pain-points.md` sang Linter / Arch Rule / Unit Test:**
   - Đặt câu hỏi cho từng dòng: *"Có viết được 1 rule ESLint/Ruff/PHPStan hoặc 1 test case bắt lỗi này không?"* → Nếu **CÓ**, xóa khỏi `docs/gotchas.md` và đưa vào linter/test!
4. **Dựng Playwright Smoke Test + script verify 1 lệnh (`check:all`):**
   - `check:all` = `lint + typecheck + arch-check + unit-test + contracts-drift-check`.
5. **Đưa vào Git Pre-commit / CI (GitHub Actions / GitLab CI):**
   - Đảm bảo dù người hay AI commit đều phải vượt qua cùng 1 hàng rào.

#### Sản phẩm đầu ra
- Bộ Hooks mẫu trong `my-ai-core/core/hooks/` (PostToolUse lint/syntax, PreToolUse command guard).
- Architecture boundary rules + `check:all` chạy xanh trên CI.
- Smoke test E2E chạy được và hướng dẫn AI tự mở Playwright kiểm chứng thay đổi UI.

#### Định nghĩa hoàn thành (DoD)
- Cố tình để AI viết sai cú pháp, sai type, hoặc import sai tầng → **AI tự bị hook chặn, tự đọc lỗi, tự sửa xanh rồi mới trả kết quả cho bạn**.

#### Bẫy cần tránh
- ❌ Hook chạy quá chậm (>15–20 giây mỗi lần sửa file) làm gián đoạn luồng làm việc → `PostToolUse` chỉ check **nhanh/theo file**; bộ test nặng để ở bước Verify cuối / `Stop` hook / CI!

---

### Phase 4 — Điều phối vai trò & Song song hóa (Tuần 5–6 · ~10–14 giờ)

**Mục tiêu:** Khi task lớn dần, tách vai rõ ràng để AI **không tự đá bóng tự thổi còi**, tối ưu chi phí bằng **Model Tiering**, và chạy nhiều task song song an toàn.

#### Học gì?
- [ ] **Separation of Concerns cho Agent:** vì sao AI vừa viết code vừa tự review code của chính nó sẽ bị *confirmation bias* (tự bào chữa).
- [ ] Mở lại [souls.js](../workflow-spec-crawler/packages/runtime/scripts/lib/souls.js) để hiểu ý tưởng **1 định nghĩa agent (`metadata.json` + `content.md`) → nhiều client**. Rút kinh nghiệm: chỉ hỗ trợ những client bạn *thực sự dùng*, tránh hack gộp `tools` sinh cảnh báo!
- [ ] **Model Tiering:** model suy luận mạnh (Planner/Architect/Reviewer/Debug khó) vs model nhanh-rẻ (Builder theo spec rõ/Viết test/Tóm tắt).
- [ ] **Git Worktrees:** cách mở 2–3 thư mục làm việc song song trên cùng 1 repo để 2 agent code 2 nhánh khác nhau mà không đè file nhau.

#### Làm gì từng bước?
1. **Định nghĩa tối giản 3 vai (thay vì 5 vai ngay từ đầu!):**
   - **`planner` (chỉ đọc):** Phân tích yêu cầu, tìm file liên quan, làm rõ edge cases, xuất Spec + Plan (`AC-1..n`). *Không được sửa code.*
   - **`builder` (đọc + ghi + chạy test):** Nhận Spec/Plan đã chốt, implement tối thiểu, chạy `check:all`, tự verify UI nếu có. *Không tự đổi spec khi gặp mơ hồ — dừng lại hỏi.*
   - **`reviewer` (chỉ đọc + chạy test/diff):** So diff 3 dấu chấm (`git diff base...HEAD`), map từng `AC-n` vào code, tìm lỗ hổng bảo mật/performance/regression, gắn mức `Confidence: X/10`. *Không sửa code.*
   - *(Sau này khi team lớn mới cân nhắc tách thêm `advisor` / `auditor` nếu cần.)*
2. **Viết quy tắc "Handoff Contract" ngắn gọn** giữa các vai:
   - `planner` → trả artifact file `docs/plans/<task>.md` (hoặc summary ≤ 30 dòng).
   - `builder` → trả danh sách file sửa + kết quả lệnh kiểm chứng.
   - `reviewer` → trả bảng `AC → Evidence → Status` + findings phân loại `Critical / Major / Minor / Needs-Verify`.
3. **Thử nghiệm chạy song song bằng Git Worktree** trên 2 task độc lập (vd: 1 branch viết API, 1 branch viết E2E test/docs).
4. **Cập nhật bộ khung `my-ai-core/core/agents/`** bằng 1 format nguồn sạch (tách `persona.md` và `config.json` nhỏ gọn, dễ sinh config cho client bạn chọn).

#### Sản phẩm đầu ra
- 3 agent roles (`planner`, `builder`, `reviewer`) kèm permission rõ ràng (read-only vs write).
- 1 skill/helper script tạo & dọn `git worktree` nhanh cho agent song song.
- Báo cáo thử nghiệm thật trên 1 feature lớn qua đủ 3 vai.

#### Định nghĩa hoàn thành (DoD)
- `reviewer` phát hiện ra ít nhất 1 lỗi thật/thiếu sót `AC` mà `builder` bỏ qua trong 1 task thực tế — chứng minh việc tách vai có giá trị thực sự!

#### Bẫy cần tránh
- ❌ Tách quá nhiều agent nhỏ (7–10 agent) khiến việc truyền ngữ cảnh giữa chúng tốn thời gian và mất thông tin hơn là làm 1 luồng.
- ❌ Cho agent cha nhận nguyên 500 dòng log từ subagent — chỉ trả **kết luận có cấu trúc + file:line**.

---

### Phase 5 — MCP Tools, Dữ liệu sống & Memory 2 tầng (Tuần 7–9 · ~15–20 giờ)

**Mục tiêu:** Cho AI "nhìn thấy dữ liệu thật" an toàn qua MCP và duy trì trí nhớ có kiểm soát giữa các phiên / giữa các thành viên trong team.

#### Học gì?
- [ ] **Kiến trúc MCP hiện đại:** `stdio` (local cá nhân) vs **Streamable HTTP** (remote server dùng chung cho cả team + OAuth/auth).
- [ ] **Tool Design cho LLM:** thiết kế Input schema rõ (Zod/JSON Schema), output **dạng text súc tích có giới hạn dung lượng** (tránh nhả JSON thô làm tràn context), thông báo lỗi rõ ràng kèm gợi ý fallback.
- [ ] **Tool Policy & Security:** phân loại `read-only` / `write` / `external-live` / `expensive`; DB phải read-only ở **tầng quyền DB thật** (`GRANT SELECT`), *cộng thêm* lớp SQL Guard (cấm mutation, timeout, row limit).
- [ ] **Chiến lược Memory 2 tầng:**
  - *Team Memory (lưu trong Git):* ADR, conventions, gotchas đã được con người duyệt PR.
  - *Working / Episodic Memory (local DB/MCP):* ghi chú tạm có TTL, quyết định nháp cần củng cố (giống ý tưởng `stability` & `dedup` của Synaptic Memory nhưng đơn giản hơn!).

#### Làm gì từng bước?
1. **Nguyên tắc "Reuse trước, Build sau" — gắn các MCP chính thức trước:**
   - Browser / UI: **Playwright MCP** hoặc Chrome DevTools MCP.
   - Issue tracker / Git: **GitHub / Linear / Jira MCP**.
   - Docs thư viện mới nhất: **Context7** / Docs MCP (giảm ảo giác API cũ).
   - DB staging/local: **Postgres / MySQL MCP** (dùng user `readonly`!).
2. **Viết 1 Custom MCP Server siêu gọn (chỉ ~300–500 dòng TS/Python)** khi bạn thấy có ≥2 thao tác lặp lại hằng ngày đặc thù của dự án (vd: `get_feature_bundle`, `query_recent_errors`, `explain_domain_entity`, `search_incidents`).
   - Áp dụng lại những kỹ thuật *rất hay* từ `workflow-spec-crawler`:
     - Wrapper pipeline (Policy check → Log call → Execute → Truncate output).
     - Pagination / hard cap dòng trả về (vd: max 200–250 dòng).
     - Không throw crash khi thiếu env/DB tắt — trả thông báo rõ ràng để AI tự biết giới hạn.
3. **Thiết lập luồng Memory có kiểm duyệt (chống thối rữa tri thức):**
   - Quy ước đơn giản: cuối mỗi task lớn, AI đề xuất tối đa **1–3 bài học ngắn**; bạn duyệt nhanh cái nào đáng giữ lâu thì đưa thẳng vào `docs/adr/` hoặc `docs/gotchas.md` (hoặc biến thành lint rule/test!).
4. **Nếu có team 3+ người:** triển khai MCP dùng chung qua **Streamable HTTP** (Docker container nội bộ + auth token) để ai cũng kết nối 1 URL duy nhất, khỏi cài lỉnh kỉnh trên từng máy!

#### Sản phẩm đầu ra
- `.mcp.json` chuẩn (không hardcode path máy cá nhân/secret) tích hợp MCP chính thức.
- 1 template `my-ai-core/packages/mcp-starter/` (gồm tool policy wrapper, output limiter, error handling, health check) để khi nào dự án cần custom tool thì nhân bản ra viết ngay trong 15 phút.
- Quy trình lưu & duyệt Memory rõ ràng.

#### Định nghĩa hoàn thành (DoD)
- Khi được hỏi *"tại sao màn hình X sai dữ liệu với user Y?"*, AI tự kết hợp được: đọc ticket + query DB staging read-only + soi code + check console trình duyệt mà không cần bạn copy-paste dữ liệu qua lại.

#### Bẫy cần tránh
- ❌ Cấp quyền ghi DB hoặc credential production cho agent.
- ❌ Đưa 30–50 MCP tools vào cùng 1 phiên làm AI loãng lựa chọn và tốn token tool-schema — chỉ bật đúng những server/tools cần thiết!

---

### Phase 6 — Code Intelligence & Hybrid RAG (Tuần 10–13 · *Tùy chọn theo quy mô*)

> [!IMPORTANT]
> **Điều kiện kích hoạt (Gate):** **CHỈ LÀM Phase 6** khi dự án đạt ít nhất 1 trong các dấu hiệu:
> - Codebase > **50.000–100.000 dòng code** hoặc **nhiều repo (multi-repo)** gọi nhau.
> - Tài liệu nghiệp vụ/ticket > **200–500 file** đa ngôn ngữ (VN/EN/JP).
> - AI thường xuyên bỏ sót caller/consumer liên repo dù đã có `ripgrep` + `AGENTS.md` + `docs/architecture.md`.
>
> Nếu dự án còn nhỏ/vừa → **bỏ qua Phase 6 và đi thẳng sang Phase 7!**

#### Học gì?
- [ ] So sánh **Text search (`ripgrep`)** vs **LSP / SCIP** (độ chính xác symbol/reference cấp method) vs **AST (`tree-sitter`)**.
- [ ] **Hybrid Retrieval hiện đại:** BM25 (từ khóa chính xác) + **Embedding model context dài** (code-aware, 8k+ tokens — *tránh MiniLM 128-token kiểu cũ!*) + RRF + **Cross-encoder Reranker**.
- [ ] **Contextual Chunking & Metadata filtering:** gắn `source_type`, `status (active/deprecated/ghost)`, `repo`, `last_updated`, loại bỏ triệt để file rác/vendor/generated/test logs.
- [ ] **Incremental Indexing & Freshness:** `parser_version`, Git hooks (hỗ trợ cả worktree), hoặc CI job/webhook đồng bộ định kỳ (thay vì chạy tay!).

#### Làm gì từng bước?
1. **Lớp 1 — Code Intelligence chính xác trước:** Tích hợp **LSP / SCIP** hoặc `tree-sitter` parse **cấp Method/Function** (không dừng ở cấp Class!) để trả lời chính xác `callers`, `references`, `impact_radius`.
2. **Lớp 2 — Knowledge/Bug Index sạch:** Chỉ index tài liệu đã chọn lọc (`specs`, `adr`, `gotchas`, `incidents/bugs` có cấu trúc). Gắn flag `opt-in` cho tài liệu dài/nhiễu (manual end-user, changelog cũ).
3. **Lớp 3 — Kết nối tự động (CI/Webhook):** Lập lịch cron/GitHub Action tự sync Jira/Linear/docs và build index đẩy về server trung tâm (nếu dùng Remote MCP).
4. **Đo trước khi giữ:** Viết 15–20 câu hỏi kiểm thử thật (factual, multi-layer, cross-repo, bug-pattern, disambiguation) — so sánh trực tiếp độ chính xác **có RAG vs không có RAG**. Nếu không thắng rõ rệt → tối giản lại!

#### Sản phẩm đầu ra
- Pipeline index incremental có loại rác + versioning + metadata rõ.
- MCP tools: `search_hybrid`, `find_references_method_level`, `impact_radius`, `query_incidents`.
- Báo cáo benchmark so sánh trước/sau.

#### Định nghĩa hoàn thành (DoD)
- Tỉ lệ tìm đúng file/hàm mục tiêu (Recall@5) đạt **≥ 85%** trên bộ 20 câu hỏi thật, và index không bị cũ quá 24 giờ.

---

### Phase 7 — Đóng gói Core, Evals & Vận hành dài hạn

**Mục tiêu:** Biến mọi thứ bạn đã xây ở Phase 0–6 thành **một sản phẩm `my-ai-core` bền vững**, cài 1 lệnh vào dự án mới, tự đo được chất lượng và không bị mục nát theo thời gian.

#### Học gì?
- [ ] **Eval-Driven Development cho AI Infrastructure:** cách biến các bug/tình huống thực tế thành **Golden Cases** có tiêu chí chấm tự động (deterministic assertion + rubric LLM-as-a-judge).
- [ ] **Config-as-Code & Versioning:** Semantic Versioning (`v1.0.0`, `v1.1.0`), changelog, manifest tối giản, **backup trước khi sync + rollback** (một điểm cực tốt cần giữ từ `workflow-spec-crawler`).
- [ ] **Doc Drift Detection:** tự động phát hiện tài liệu nói sai code thật trong CI.
- [ ] **Pruning (Cắt tỉa định kỳ):** khi LLM thế hệ mới ra đời, rule nào model mới tự làm tốt rồi thì **mạnh dạn xóa bỏ** để context luôn nhẹ và sắc!

#### Làm gì từng bước?
1. **Dựng CLI / Installer gọn nhẹ (`ai-core init` / `ai-core sync` / `ai-core doctor`):**
   - Đọc `ai-core.manifest.yaml` trong dự án để biết dự án dùng module nào (`core`, `web`, `backend`, `mcp-starter`...).
   - Luôn tạo backup snapshot trước khi ghi đè; hỗ trợ `--dry-run` và kiểm tra file local bị sửa tay.
   - `ai-core doctor` kiểm tra: version Node/Python, MCP server kết nối được không, env đủ chưa, symlink/hook còn sống không, docs có link chết không.
2. **Xây bộ Golden Evals (`evals/`):**
   - Bắt đầu với **10 Golden Tasks** (5 bài cơ bản + 3 bài edge case/bẫy thật + 2 bài debug/review chống false-positive).
   - Chạy bộ eval mỗi khi: (a) sửa lớn `AGENTS.md`/`skills/`, (b) nâng version `my-ai-core`, (c) đổi sang model AI mới!
3. **Thiết lập CI kiểm tra sức khỏe cho chính `my-ai-core`:**
   - Kiểm tra Markdown broken links & YAML frontmatter của mọi `SKILL.md`.
   - Kiểm tra **Doc Drift** (vd: danh sách MCP tools trong docs khớp 100% với code đăng ký).
   - Unit test cho mọi helper script, hook và custom MCP tool.
4. **Đưa quy tắc "Đóng vòng phản hồi" vào PR Template của dự án:**
   - Thêm 1 câu duy nhất ở cuối PR template khi fix bug:
     > *"Bug này nên để lại dấu vết phòng ngừa ở đâu? [ ] Regression test · [ ] Lint/Arch rule · [ ] ADR/Gotcha (1–3 dòng) · [ ] Không cần"*
   - *(Thay thế cho kiểu `improvement-log.md` nằm chờ `[PENDING]` mãi không ai xử lý!)*

#### Sản phẩm đầu ra
- `my-ai-core v1.0.0` (có Git tag, CHANGELOG, installer/sync/doctor, unit tests).
- Bộ **10–20 Golden Cases** chạy kiểm tra được.
- CI xanh bảo vệ chất lượng tài liệu, hooks, schema và evals.

#### Định nghĩa hoàn thành (DoD)
- Bạn tạo 1 dự án mới toanh, chạy 1 lệnh `ai-core init`, điền `AGENTS.md` + `glossary.md` trong 15 phút là có ngay toàn bộ quy trình, templates, skills, hooks và guardrails đẳng cấp cao hoạt động trơn tru!

---

## 4. Kiến trúc mục tiêu của repo `my-ai-core`

Đây là bản thiết kế gọn gàng, sạch sẽ, dễ mở rộng 2–3 năm mà không bị phình rác:

```text
my-ai-core/
├── README.md                          # Triết lý, cách cài đặt, Quick Start
├── CHANGELOG.md                       # Lịch sử phiên bản (SemVer)
├── manifest.yaml                      # Khai báo các module cài đặt được (giữ thật gọn!)
├── core/                              # Dùng chung cho MỌI dự án (stack-agnostic)
│   ├── AGENTS.template.md             # Mẫu AGENTS.md < 120 dòng
│   ├── workflows/                     # plan-feature, implement, debug-root-cause, review-pr
│   ├── skills/                        # Chuẩn SKILL.md (spec-writing, systematic-debug, code-review...)
│   ├── templates/                     # feature-spec, implementation-plan, adr, code-review, pr
│   ├── agents/                        # 3 vai lõi: planner, builder, reviewer (1 nguồn sạch)
│   └── hooks/                         # Mẫu PreToolUse guard & PostToolUse verify
├── stacks/                            # Gói mở rộng theo tech stack (opt-in!)
│   ├── typescript-web/                # ESLint/Biome boundaries, Playwright skill, Vitest hook
│   ├── python-api/                    # Ruff, mypy, pytest hook
│   └── php-legacy/                    # php -l hook, PHPStan, ghost-code & SQL guard patterns
├── packages/
│   ├── cli/                           # init / sync / doctor / rollback (gọn nhẹ, có unit test)
│   └── mcp-starter/                   # (Phase 5+) Khung MCP chuẩn (policy, limiter, Streamable HTTP)
├── evals/                             # (Phase 7) Golden tasks + script chấm điểm
│   ├── cases/
│   └── runner/
└── docs/
    ├── authoring-guide.md             # Quy chuẩn viết skill/workflow/rule mới (ngắn gọn, tránh bloat)
    └── pruning-playbook.md            # Cách cắt tỉa rule thừa khi AI model mới ra mắt
```

**Khi cài vào 1 dự án thật (`my-app/`), dự án chỉ chứa:**
- `AGENTS.md` (riêng của `my-app`, < 120 dòng)
- `docs/` (`architecture.md`, `glossary.md`, `adr/`, `specs/`, `contracts/`, `gotchas.md`)
- `.agents/` (hoặc `.claude/`) — được sync từ `my-ai-core` (ghi rõ version đã cài trong `.ai-core-lock.json`)
- `.mcp.json` (cấu hình MCP của riêng `my-app`, không hardcode secret/path cá nhân)

---

## 5. KPI đo lường & Lịch bảo trì định kỳ

### Làm sao biết hạ tầng bạn xây đang *giúp ích thật* chứ không phải làm màu?

| Chỉ số | Cách đo đơn giản | Mục tiêu tốt |
|---|---|---|
| **Tỉ lệ pass lần đầu (First-pass verify)** | Sau khi `builder` làm xong, `check:all` pass ngay không cần bạn nhắc sửa tay. | Tăng dần lên **> 75–85%** |
| **Tỉ lệ False Positive khi review** | Số comment sai/bịa trên tổng comment của `reviewer`. | **< 10%** |
| **Tỉ lệ Rework do hiểu sai ý** | Số lần phải làm lại vì AI hiểu lệch yêu cầu ban đầu. | Giảm mạnh nhờ Spec + Glossary |
| **Token overhead khởi động** | Số dòng luôn nạp vào context trước khi user hỏi gì. | **< 300 dòng** (nhẹ hơn rất nhiều so với >2.000 dòng!) |
| **Thời gian onboard AI / dev mới** | Từ lúc mở chat trắng đến khi AI sửa đúng file đầu tiên. | **< 2 phút** |
| **Số rule bị xóa khi prune** | Dám xóa rule thừa mỗi quý khi model mới thông minh hơn. | Có cắt tỉa đều đặn = hệ thống khỏe! |

### Lịch bảo trì bền vững (rất nhẹ nhàng!)

| Tần suất | Việc cần làm | Thời lượng |
|---|---|---|
| **Sau mỗi task / PR** | Đẩy bài học thật thành **test / lint rule / 1–3 dòng ADR-gotcha** (không tích trữ log chờ duyệt!). | 2 phút |
| **Hằng tuần** | Xem nhanh `pain-points.md` — lỗi nào lặp lại ≥2 lần thì tự động hóa ngay ở tầng Hook/Skill. | 15 phút |
| **Hằng tháng** | Kiểm tra CI docs/evals, đồng bộ `docs/contracts/` & xem có tool/MCP mới nào thay thế được script tự viết không. | 1–2 giờ |
| **Hằng quý** | **Pruning Day:** Chạy lại Golden Cases trên model AI mới nhất → xóa bớt prompt/rule thừa, nâng version `my-ai-core` (SemVer). | Nửa ngày |

---

## 6. Kế hoạch hành động 7 ngày đầu tiên

Nếu muốn bắt đầu **ngay ngày mai**, đây là checklist siêu cụ thể cho tuần đầu:

- **Ngày 1 (45 phút):** Chọn 1 dự án nhỏ làm vườn ươm. Chạy kiểm tra formatter, linter, typecheck, test — sửa cho cả 4 chạy xanh bằng **1 lệnh**.
- **Ngày 2 (45 phút):** Viết `AGENTS.md` phiên bản đầu tiên (<80 dòng) + tạo file `pain-points.md` rỗng để bắt lỗi hằng ngày.
- **Ngày 3 (60 phút):** Tạo repo `my-ai-core` với 4 template (`feature-spec`, `implementation-plan`, `adr`, `code-review`).
- **Ngày 4 (60 phút):** Viết skill đầu tiên `spec-writing/SKILL.md` (dạy AI cách hỏi ngược lại user khi yêu cầu mơ hồ).
- **Ngày 5 (60 phút):** Dùng skill đó để viết 1 Feature Spec thật có `AC-1..AC-5`, rồi để AI implement và verify.
- **Ngày 6 (60 phút):** Viết `docs/architecture.md` (có 1 Mermaid diagram) + `docs/glossary.md` (10–15 thuật ngữ dễ nhầm nhất của dự án).
- **Ngày 7 (45 phút):** Cài 1 `PostToolUse` hook đầu tiên (tự chạy lint/syntax check sau mỗi lần AI sửa file) và tổng kết `pain-points.md` tuần 1 để lên danh sách cho Phase 3!

---
> **Lời khuyên cuối:** Khi bạn đi đến hết **Phase 3**, bạn đã giỏi hơn phần lớn người dùng AI trên thị trường rồi — vì bạn đang sở hữu một *cỗ máy sản xuất phần mềm có kỷ luật*, chứ không chỉ biết "chat với AI". Hãy ưu tiên **đi trọn 1 vòng nhỏ thật chắc** rồi mới mở rộng sang Phase 4–7!

*Tài liệu được lập ngày `2026-12-24` như lộ trình thực hành kế tiếp [CAM-NANG-HA-TANG-AI-VIBE-CODING.md](./CAM-NANG-HA-TANG-AI-VIBE-CODING.md).*
