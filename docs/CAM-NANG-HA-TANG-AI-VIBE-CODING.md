# CẨM NANG XÂY DỰNG HẠ TẦNG AI CHO DỰ ÁN VIBE CODING
> **Giải phẫu kiến trúc Jinjer Workflow AI Platform & Bản thiết kế hiện đại cho dự án mới (Mốc 12/2026)**

---

## Mục lục

1. [Tư duy nền tảng: "Vibe Coding" chất lượng cao thực sự cần gì?](#phần-1-tư-duy-nền-tảng-vibe-coding-chất-lượng-cao-thực-sự-cần-gì)
2. [Giải phẫu toàn bộ kiến trúc sếp bạn đã xây dựng](#phần-2-giải-phẫu-toàn-bộ-kiến-trúc-sếp-bạn-đã-xây-dựng)
3. [Hành trình tiến hóa: Sếp bạn đã đi qua những gì? (01/2026 → 10/2026)](#phần-3-hành-trình-tiến-hóa-sếp-bạn-đã-đi-qua-những-gì-012026--102026)
4. [Khám sức khỏe hệ thống: Cái gì lỗi thời, cái gì còn rất tốt?](#phần-4-khám-sức-khỏe-hệ-thống-cái-gì-lỗi-thời-cái-gì-còn-rất-tốt)
5. [Đề xuất cải tiến hiện đại (Cuối 2026) cho dự án mới của bạn](#phần-5-đề-xuất-cải-tiến-hiện-đại-cuối-2026-cho-dự-án-mới-của-bạn)
6. [Blueprint thực chiến: Xây dựng từng tầng từ Ngày 1 (kèm mẫu copy-paste)](#phần-6-blueprint-thực-chiến-xây-dựng-từng-tầng-từ-ngày-1-kèm-mẫu-copy-paste)
7. [Từ điển thuật ngữ AI Engineering (dễ hiểu, không hàn lâm)](#phần-7-từ-điển-thuật-ngữ-ai-engineering)

---

## Phần 1: Tư duy nền tảng: "Vibe Coding" chất lượng cao thực sự cần gì?

### 1.1. Ba cấp độ làm việc với AI

Rất nhiều người nghĩ vibe coding chỉ là mở chat và gõ prompt thật hay. Thực tế, có **3 cấp độ** rất khác nhau:

| Cấp độ | Tên gọi | Bạn làm gì? | Kết quả thực tế |
|---|---|---|---|
| **Cấp 1** | **Prompt Engineering** | Viết câu lệnh chi tiết từng lần chat. | Nhanh ở file đơn lẻ, nhưng hay sai bối cảnh, không lặp lại được chất lượng giữa các lần/người. |
| **Cấp 2** | **Context Engineering** | Thiết kế sẵn *tài liệu, tri thức, công cụ tra cứu, bộ nhớ* để AI tự lấy đúng thông tin cần thiết đúng lúc. | AI hiểu domain sâu, ít bịa (hallucinate), nhớ quyết định cũ, hiểu được ý định thật của user. |
| **Cấp 3** | **Harness Engineering** | Xây dựng cả một *"khung kiểm soát & phản hồi"* bao quanh AI: rules, workflows, subagents, hooks tự động, linter/typecheck/test, evals, guardrails, vòng lặp tự cải tiến. | AI làm việc như một kỹ sư có quy trình, tự phát hiện lỗi, tự sửa, và **an toàn để đưa vào sản phẩm thật**. |

> **Chìa khóa hiểu toàn bộ hệ thống của sếp bạn:** Thứ sếp bạn xây không chỉ là "prompt" — đó là một **Context + Harness Engineering Platform** hoàn chỉnh ở quy mô công nghiệp (dành cho hệ thống PHP multi-repo phức tạp có nhiều năm lịch sử).

### 1.2. 6 điểm mù bẩm sinh của mọi AI (LLM) khi vào dự án thật

Nếu không trang bị hạ tầng, kể cả model thông minh nhất thế giới vẫn sẽ mắc 6 lỗi sau:

1. **Mù bối cảnh nghiệp vụ (No Domain Context):** AI biết cú pháp PHP/JS/TS, nhưng không biết `条件分岐` khác `回答分岐` ra sao, không biết quyền nào được xem dữ liệu nào.
2. **Mù cấu trúc toàn cục & liên repo (No Structural Awareness):** `grep` chỉ tìm chuỗi chữ giống nhau; nó không hiểu *ai gọi ai*, *sửa service này làm vỡ những màn hình nào ở repo khác*.
3. **Mù lịch sử & "bẫy ngầm" (No Institutional Memory):** AI không biết dự án từng chết ở production vì lỗi `??` của PHP, hay có code chết (ghost code) sót lại sau khi tách repo, hay bug X đã từng xảy ra 5 lần trước đó.
4. **Mất trí nhớ giữa các phiên (Stateless / Amnesia):** Hôm nay bạn giải thích mất 30 phút để AI hiểu convention A. Ngày mai mở chat mới → AI quên sạch.
5. **Tự tin khi bịa (Confident Hallucination):** Thiếu thông tin nhưng vẫn đoán tên cột DB, đoán nội dung ticket Jira, đoán logic code từ trí nhớ mơ hồ.
6. **Không tự kiểm chứng (No Closed Feedback Loop):** Viết code xong tưởng đúng nhưng không chạy syntax check, không chạy unit test, không đối chiếu lại từng yêu cầu spec (R1, R2, R3...).

### 1.3. Mô hình 7 tầng của một hạ tầng AI vững chắc

Để trị tận gốc 6 điểm mù trên, một dự án vibe coding bài bản cần xây theo **7 tầng** từ dưới lên:

```mermaid
flowchart TB
    L7["Tầng 7 · Self-Improvement & Evals (Golden Cases, Benchmarks, Feedback Loop)"]
    L6["Tầng 6 · Deterministic Verification (Hooks, Linter, Typecheck, Unit/E2E Tests)"]
    L5["Tầng 5 · Orchestration & Roles (Agents/Subagents, Workflows, Delegation)"]
    L4["Tầng 4 · Tools & Live Data (MCP Server, Code Graph, DB Read-only, Ticket API, Browser)"]
    L3["Tầng 3 · Memory (Long-term Facts + Short-term Working Context)"]
    L2["Tầng 2 · Knowledge & Context (Specs, Domain Rules, Glossary, Bug History, Code Maps)"]
    L1["Tầng 1 · Foundation & Entrypoint (AGENTS.md, Precedence Rules, Skills, Templates)"]

    L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7
    L7 -. "Cập nhật lại Rules / Knowledge / Tests" .-> L1
    L7 -.-> L2
```

Hãy nhớ câu thần chú này xuyên suốt tài liệu:
> **Muốn AI thông minh hơn → cho nó Knowledge & Search tốt hơn.**
> **Muốn AI hiểu đúng ý user hơn → cho nó Contract/Spec rõ ràng, Glossary & Workflows.**
> **Muốn AI đáng tin hơn → cho nó Memory có kiểm chứng, Guardrails & Verification Hooks tự động.**

---

## Phần 2: Giải phẫu toàn bộ kiến trúc sếp bạn đã xây dựng

### 2.1. Quy mô thực tế (số liệu kiểm chứng trực tiếp từ workspace)

Hệ thống hiện tại trong `/home/anhdn/Documents/workflow/jinjer-bap` gồm **hai phần tách biệt**:
1. **Nơi chứa công cụ gốc (Source Monorepo):** `workflow-spec-crawler/` (319 git commits từ `2026-01-31` đến `2026-10-20`, do `Hoang Xuan Thanh` đóng góp 282 commits, `taink-bapjp` 30 commits và vài cộng sự khác).
2. **Nơi được cài đặt để bạn dùng hằng ngày:** các thư mục `.kilo/`, `.claude/`, `.agents/`, `.github/`, `AGENTS.md`, `CLAUDE.md`, `.mcp.json` ngay tại workspace gốc + runtime thực thi tại `~/.jinjer_workflow/`.

Những con số nói lên độ đồ sộ:

| Thành phần | Số lượng thực tế | Ý nghĩa |
|---|---|---|
| Code TypeScript của MCP/RAG (`packages/mcp/src`) | **165 file (~45.820 dòng)** | Gần như một sản phẩm phần mềm riêng biệt phục vụ cho AI! |
| Tài liệu Markdown trong `.kilo/` | **~97.380 dòng** | Tri thức, spec, hướng dẫn, rule, workflow, skill, manual đã được chuẩn hóa. |
| Bug database Jira (`bug-database.json` v3.0) | **1.887 bug** (1.657 fixed, 230 open) | Dữ liệu từ `2024-01-09` → `2026-10-15`, build lần cuối `2026-10-20`. |
| MCP Tools đăng ký trong code | **31 tools** | 10 RAG/Code/Bug + 7 Memory + 11 Jira + 3 MySQL Read-only. |
| Agent Roles (Souls) | **5 roles** | `investigator`, `executor`, `reviewer`, `advisor`, `auditor`. |
| Instructions | **20 file** | Chia 7 nhóm (`core`, `shared`, `specialized`, `task-specific`, `high-level`, `testing`, `meta`). |
| Workflows | **5 file** | `investigation`, `solution-design`, `implementation`, `code-review`, `test-generation`. |
| Skills | **6 packs** trong `.kilo/` (+ **7** trong `.agents/skills/`) | Bộ kiến thức đóng gói kèm tài liệu tham chiếu. |
| Templates | **13 file** | Mẫu chuẩn cho review, ADR, investigation report, implementation plan, API doc... |
| Data: Knowledge / Business-logics / Flows / Manuals / Release-notes | **20 / 123 / 59 / 302 / 138 file** | (`specs/database/` hiện đang có 0 file.) |
| Golden Cases | **4 case** (`gc-01` → `gc-04`) | Ví dụ mẫu chuẩn để cân chỉnh chất lượng AI. |
| AI Clients được hỗ trợ | **5 clients** | Kilo Code, Claude Code, GitHub Copilot, Codex, Antigravity. |

### 2.2. Sơ đồ tổng thể (dễ hiểu trong 30 giây)

Hệ thống hoạt động qua **2 kênh phối hợp chặt chẽ**:
- **Kênh A — Tĩnh (Static Files):** các file `.md` và `.json` mà AI đọc (quy tắc, spec, workflow, skill, template).
- **Kênh B — Động (MCP Runtime Server):** một chương trình Node.js chạy nền (`mcp-server.js`) cung cấp **31 công cụ tương tác** để AI tìm kiếm vector/BM25, duyệt đồ thị code liên repo, nhớ/gợi lại kinh nghiệm, hỏi Jira và query MySQL.

```mermaid
graph TB
    subgraph DEV["AI Client bạn dùng"]
        K["Kilo Code (.kilo/kilo.json)"]
        C["Claude Code (CLAUDE.md + .claude/)"]
        G["GitHub Copilot (.github/)"]
        A["Antigravity (.agents/ + ~/.gemini/)"]
        X["Codex (~/.codex/config.toml)"]
    end

    subgraph STATIC["Kênh A: Tĩnh (PROJECT_ROOT)"]
        ENTRY["AGENTS.md + base-context.md"]
        RULES[".kilo/instructions/ (20 file)<br/>.kilo/workflows/ (5 file)<br/>.kilo/skills/ (6 pack)<br/>.kilo/templates/ (13 file)"]
        SOULS[".kilo/agents/ (5 role)"]
        DATA[".kilo/data/<br/>knowledge · specs · flows · bugs · manuals"]
        HOOKS[".agents/hooks.json<br/>(php-lint-hook.php)"]
    end

    subgraph DYN["Kênh B: Động (RAG_DATA_DIR = ~/.jinjer_workflow)"]
        SRV["mcp-server.js (stdio)<br/>Tool Policy + Auto-Recall Interceptor"]
        R1["RAG1: Knowledge Index<br/>(SQLite FTS5 + sqlite-vec)"]
        R2["RAG2: Source Code Index<br/>(SQLite + graph.v8 AST)"]
        MEM["Synaptic Memory<br/>(Facts + Session Context)"]
        BUG["BugQueryEngine<br/>(1.887 Jira bugs)"]
        JIRA["Jira Live REST API"]
        DB["MySQL Read-only<br/>(SQL Guard)"]
    end

    K & C & G & A & X --> ENTRY
    ENTRY --> RULES & SOULS & DATA
    A --> HOOKS
    K & C & G & A & X --> SRV
    SRV --> R1 & R2 & MEM & BUG & JIRA & DB
    DATA -. "ingest" .-> R1
    R2 -. "parse 4 PHP/JS repos" .-> CODE["core · employee · manager · hr_core"]
```

---

### 2.3. Giải thích chi tiết từng mảnh ghép (để bạn đọc phát hiểu ngay)

#### Mảnh 1: Tách "Source" khỏi "Installed Runtime" & Multi-Client Adapter
- **Vấn đề giải quyết:** Team mỗi người dùng 1 công cụ AI khác nhau (người dùng Kilo, người dùng Claude Code, người dùng Copilot, người dùng Antigravity, người dùng Codex). Nếu copy-paste rules ra 5 nơi thì sửa 1 chỗ phải sửa 5 lần, rất nhanh lệch nhau.
- **Cách sếp bạn làm:**
  - Mọi tài sản gốc sống trong `workflow-spec-crawler/packages/` gồm 4 package:
    - `packages/agent`: hướng dẫn, workflows, skills, agents ("souls").
    - `packages/data`: spec, knowledge, bug DB.
    - `packages/mcp`: MCP server, RAG, crawler, benchmark.
    - `packages/runtime`: bộ cài đặt (`runtime-install.js`), kiểm tra sức khỏe (`runtime-doctor.js`), gỡ cài đặt (`runtime-uninstall.js`), backup & rollback (`.backup_YYYYMMDDHHmmss/`).
  - Một file `install-manifest.yaml` khai báo module nào sẽ được xuất đi đâu.
  - **Ý tưởng rất hay — Kiến trúc "Soul" (`packages/agent/agents/<role>/`):** Mỗi agent chỉ viết **1 lần** gồm `metadata.json` (mô tả, phân quyền theo từng client) + `content.md` (nội dung tư duy thuần, không phụ thuộc tool). Khi cài đặt, `packages/runtime/scripts/lib/souls.js` tự "biên dịch" thành format riêng cho Kilo (`.kilo/agents/*.md`), Claude & Copilot (`.claude/agents/*.md`), v.v.
  - Các thư mục như `.github/` chỉ là **wrapper mỏng** trỏ ngược về `.kilo/` (tránh tạo nguồn sự thật thứ hai).
  - Còn tách `PROJECT_ROOT` (file Markdown AI đọc) và `RAG_DATA_DIR` (`~/.jinjer_workflow`, chứa DB vector, `node_modules`, `.hf_cache`, log) để không làm bẩn git của repo code!

#### Mảnh 2: Hệ thống Hiến pháp & Thứ tự ưu tiên (Entrypoint + Rules)
- **Vấn đề giải quyết:** AI hay bị mâu thuẫn khi đọc 2 file hướng dẫn nói hơi khác nhau, hoặc lặp lại những lỗi kinh điển của riêng dự án.
- **Cách sếp bạn làm:**
  - `AGENTS.md`: Cửa vào duy nhất (universal entrypoint) định nghĩa 5 vai trò agent, thứ tự boot và quy tắc delegation.
  - `.kilo/base-context.md`: "Cuốn luật sắt" gồm **14 Non-Negotiable Rules** đúc kết trực tiếp từ những lần đau thương thật:
    - *Rule 1 (Spec-to-Code Mapping):* Trước khi đọc code phải tách yêu cầu thành R1, R2... rồi map từng dòng vào code. Thiếu 1 cái là REQUEST CHANGES.
    - *Rule 2 (Anti-False-Positive Gate):* Không được vội hô "thiếu code" khi mới nhìn diff — phải đọc file thật, check default/fallback, trace hết chuỗi API liên repo.
    - *Rule 3 (Git Diff Scope):* Luôn dùng `git diff develop...branch` (3 dấu chấm), cấm `..` (2 dấu chấm) vì dính commit rác.
    - *Rule 4 (PHP `??` Precedence Trap):* Trong PHP, `$x ?? false === false` bị hiểu là `$x ?? true`! Phải gắn ngoặc hoặc verify bằng `php -r`.
    - *Rule 5 (Cache-time vs Display-time):* Tính năng có lưu cache (như xóa nhân viên) phải check đủ cả 2 pha: lúc ghi và lúc hiển thị.
    - *Rule 6 (SQL Structural Risks):* Không đoán mò kết quả `EXPLAIN`; phải gắn cờ rủi ro cấu trúc (function trên cột index, `LIKE '%x%'`, JOIN tách `ON`/`WHERE`...) và yêu cầu chạy `EXPLAIN`.
    - *Rule 7–14:* Ép tra cứu Jira (`jira_get_issue`) trước khi đoán; ép format testcase 8 cột; ép search VN→JP; cấm tráo đổi tool; ép dùng RAG graph trước `grep_search`; ép dùng Memory (`remember_decision`/`reflect_on_session`); ép lưu context mỗi 5 lần đọc file; ép chấm điểm `Confidence: X/10` cho **từng** phát hiện riêng lẻ.
  - **Thứ tự ưu tiên (Precedence Hierarchy T0 → T8):** `AGENTS.md` (T0) > `base-context.md` (T1) > `instructions/shared/` (T2) > `workflows/` (T3) > `instructions/specialized/` (T4) > `instructions/task-specific/` (T5) > `instructions/high-level/` (T6) > `skills/` (T7) > `data/knowledge/` (T8). Đụng nhau thì tầng số nhỏ thắng!

#### Mảnh 3: Tầng Tri thức tĩnh (Knowledge Base, Specs, Glossary, Ghost Code)
- **Vấn đề giải quyết:** Spec nghiệp vụ nằm rải rác trên Zendesk, Excel, Jira, trong đầu dev senior, viết bằng 3 thứ tiếng (Nhật / Việt / Anh).
- **Cách sếp bạn làm:**
  - `.kilo/data/context-loading.md`: **Bảng bản đồ "làm việc gì thì nạp file nào"** (Task → Must Load / Load When Needed + Ticket-Type Risk Profiles). Tránh AI nạp bừa toàn bộ 97.000 dòng Markdown!
  - `.kilo/data/knowledge/`: 20 file tri thức *đã chắt lọc ngắn gọn, mật độ cao* (`php-expression-traps.md`, `mysql-query-optimization.md`, `deleted-employee-handling.md`, `permission-matrix.md`, `anti-patterns.md`, `cross-repo-impact-map.md`...).
  - `.kilo/data/specs/flows/`:
    - `concepts/` (mỗi file 50–80 dòng giải thích luồng nghiệp vụ kèm Mermaid diagram).
    - `code-maps/` (mỗi file 100–150 dòng chỉ thẳng vào file code thật đã xác minh).
    - `error-catalog/` (bảng tra cứu nhanh mã lỗi).
    - `_glossary-compact.md` (**Rất đáng học!** Từ điển JP ↔ EN ↔ VN ↔ Code/DB, ví dụ `回答分岐` = Answer Branch = ĐKHT/ĐKBB = `wf_layout_conditions`, phân biệt rạch ròi với `条件分岐` = Approval Route Branch = `wf_workflow_branches`).
  - **Đánh dấu "Ghost Code" (`repo-split-hr-wf.md` + `constants.ts`):** Do lịch sử tách repo `hr_core` / `workflow_core`, mỗi bên vẫn còn giữ bản copy chết của bên kia. Hệ thống tự gắn nhãn `[GHOST]` cho file chết (kèm danh sách exception vẫn còn sống như `Workflow_client.php`), giúp AI không đọc nhầm repo và sửa nhầm file!
  - `manuals/` (302 file Zendesk) & `release-notes/` (138 file) được để ở chế độ **opt-in** (mặc định không index vào RAG1) để tránh làm nhiễu kết quả tìm kiếm! Tương tự, log test case cũ (`tests/test-cases/`) từng chiếm tới **47% dung lượng index toàn rác** nên đã bị loại bỏ khỏi RAG1.

#### Mảnh 4: Phân biệt 4 khái niệm dễ nhầm (`Instructions` vs `Workflows` vs `Skills` vs `Templates`)
Nhiều bạn nhìn vào `.kilo/` thấy rối vì có nhiều thư mục tên na ná nhau. Đây là cách phân biệt cực rõ:
- **`instructions/` (Luật chơi):** *Phải tuân thủ điều gì?* (vd: quy tắc bảo mật, cách viết PHPStan, cách đọc bảng spec, cách diff git).
- **`workflows/` (Quy trình từng bước):** *Làm theo thứ tự nào từ đầu đến cuối?* (vd: Investigation → Step 0 Pre-flight → Checkpoint sau tool thứ 5 → Step 1 → Step 2...).
- **`skills/` (Hộp đồ nghề chuyên môn đóng gói):** *Kinh nghiệm sâu + reference + lệnh thực thi cụ thể cho 1 mảng*, được mô tả bằng YAML frontmatter (`name`, `description`) để AI tự phát hiện khi gặp bài toán khớp (vd: `phpunit-docker-execute` biết rõ container `jinjer-php82-1` và đường dẫn case-sensitive `application/Tests` vs `application/tests`!).
- **`commands/` (Phím tắt):** `/review-local`, `/review-pr` — gọi nhanh 1 workflow chuẩn.
- **`templates/` (Khuôn đầu ra):** Giúp AI xuất báo cáo/ADR/review/code controller đồng nhất 100%, không mỗi lần một kiểu.

#### Mảnh 5: Đội ngũ 5 Agent chuyên biệt (Separation of Concerns)
Thay vì bắt 1 AI vừa điều tra, vừa code, vừa tự review code của chính nó (cực kỳ thiên vị và hay bỏ sót!), sếp bạn chia thành **5 vai**:

```mermaid
flowchart LR
    U["User / Ticket JW-xxxx"] --> INV["1. Investigator<br/>(Điều phối & Điều tra)"]
    INV -->|"Investigation Report"| EXE["2. Executor<br/>(Chỉ viết code & test)"]
    EXE -->|"Code diff"| REV["3. Reviewer<br/>(Verify theo spec R1..Rn)"]
    REV -->|"Verdict + open findings"| ADV["4. Advisor<br/>(Gỡ mơ hồ, quyết định hướng)"]
    ADV -->|"Route back nếu cần"| INV
    ADV -->|"Route back nếu cần"| EXE
    ADV -->|"Yêu cầu audit chất lượng"| AUD["5. Auditor<br/>(Terminal: chấm 5 tiêu chí,<br/>tìm lỗ hổng hệ thống)"]
    INV -.->|"Optional audit"| AUD
    REV -.->|"Optional audit"| AUD
```

- **Quy tắc thép:** *"Delegate before self-doing"*. Investigator không tự code; Executor không tự giải thích khi spec mơ hồ; Reviewer lỗi thì đẩy ngược về **Investigator** (vì hiểu sai root cause) chứ không vá bừa ở Executor; Auditor là **agent cuối (terminal)**, `permission.task: {}` — chỉ đánh giá quá trình AI làm việc chứ không đụng code.

#### Mảnh 6: MCP Server — "Đôi tay & Giác quan" của AI (31 tools)
Thay vì chỉ đọc file tĩnh, `workflow-mcp` cung cấp 31 công cụ qua giao thức **MCP (stdio)**:

1. **Nhóm RAG & Đồ thị code (10 tools):** `search`, `get_callers`, `get_file_symbols`, `trace_path`, `get_impact_radius`, `describe_symbol`, `investigation_plan`, `cross_repo_diff`, `get_field_handlers`, `query_bugs`.
2. **Nhóm Bộ nhớ (7 tools):** `remember_decision`, `recall_memory`, `context_save`, `context_resume`, `context_search`, `rate_recall`, `reflect_on_session`.
3. **Nhóm Jira Live (11 tools):** `jira_get_issue`, `jira_search`, `jira_get_issue_dev_context` (có trong code, bị sót trong `architecture.md`!), `jira_get_release`, `jira_get_sprint`, `jira_get_changelog`, `jira_get_linked_issues`, `jira_get_subtasks`, `jira_get_attachments`, `jira_get_transitions`, `jira_get_project`.
4. **Nhóm MySQL Read-only (3 tools):** `db_query`, `db_find_tables`, `db_describe_table`.

**Những kỹ thuật phần mềm cực khéo bên trong MCP Server (đáng học hỏi!):**
- **Tool Runtime Interceptor (`tool-runtime.ts`):** Bọc mọi tool call qua 1 pipeline: `Policy Check` → `Log session` → `Chạy tool` → `Tự động gợi ý Memory liên quan (auto-recall)` → `Lần gọi đầu tiên của session thì tự gắn banner các chunk context chưa hết hạn`.
- **Tool Policy Preflight (`tool-policy.ts`):** Phân loại tool thành `read-only`, `memory-write`, `external-live`, `expensive`. Cho phép chặn tool qua `MCP_BLOCKED_TOOLS` và khóa tool đắt tiền bằng `MCP_ENABLE_EXPENSIVE_TOOLS=1`.
- **Kiểm soát dung lượng trả về (chống tràn context):** Tự ước lượng `nResults` (3–10) theo độ cụ thể của query (`estimateNResults`) và **hard cap 250 dòng** (`truncateResponse`).
- **Đầu ra dạng plain text dễ đọc cho LLM** thay vì JSON thô cồng kềnh.
- **Graceful Degradation (không bao giờ sập):** Nếu `graph.v8` chưa index hoặc không tìm thấy method node → tự fallback sang BM25 + tìm anh em cùng thư mục + grep code site, và in rõ header `FALLBACK: {"category":"graph_not_indexed"}` để AI biết độ tin cậy thấp hơn.

#### Mảnh 7: Hệ thống Hybrid RAG kép + Call Graph + Investigation Plan 5 lớp
Sếp bạn không dùng 1 kho RAG chung, mà tách làm **2 kho độc lập**:
- **RAG1 (Knowledge/Specs/Bugs):** Dùng model đa ngôn ngữ `paraphrase-multilingual-MiniLM-L12-v2` (384-dim, chạy local bằng ONNX q8) vì tài liệu pha trộn JP/VN/EN. Lưu trong SQLite (`items` + `items_fts` FTS5 + `vec_items` `sqlite-vec`).
- **RAG2 (Source Code 4 repo):** Dùng model tiếng Anh `all-MiniLM-L6-v2` (nhanh gấp đôi vì symbol là ASCII). Parse PHP bằng `tree-sitter-php` (kèm fallback `php-parser`), JS bằng `acorn-loose`, route CodeIgniter bằng `parse-ci-routes.ts`. Xuất ra SQLite + **`graph.v8`** (đồ thị có hướng gồm các cạnh: `calls`, `extends`, `implements`, `loads_view`, `cross_repo_call`, `http_call`, `resolves_to`, `eloquent_rel`, `dispatches_to`, `triggers_event`, `handles_event`, `uses_constant`).
- **Hợp nhất kết quả bằng Hybrid Search + RRF (k=60):** Khi gọi `search(domain="auto")`, hệ thống chạy song song **4 nhánh** (RAG1 Vector + RAG1 BM25 + RAG2 Vector + RAG2 BM25) rồi trộn bằng công thức *Reciprocal Rank Fusion* — không cần train model rerank.
- **Concept Expansion đa ngữ (`synonyms.ts`):** Hỏi tiếng Việt `"cụm đi lại"` tự mở rộng ra tiếng Nhật `"住所・通勤費変更申請"` và tên class `Address_service`.
- **`investigation_plan` (pipeline 5 lớp):** (1) Primary BM25+Vector → (2) OR-relaxed FTS → (3) Boost theo glossary → (4) Resolve tên symbol trích ra từ spec → (5) Rerank ưu tiên `Service` (×2), hạ `CI routes` (×0.35). Trả về **Confidence score (0.00–0.80)**; dưới `0.60` thì gắn cờ `CORROBORATION_REQUIRED: true` bắt AI kiểm tra chéo bằng công cụ khác!
- **Mẹo kỹ thuật thú vị:** Dùng `child_process.fork` thay vì `worker_threads` để chạy song song embedding (tối đa 4 process, ~350MB RAM/process) vì ONNX WASM/NAPI làm crash V8 khi dọn `worker_threads`.

#### Mảnh 8: Synaptic Memory — Trí nhớ dài hạn & ngắn hạn
Rất sáng tạo — mô phỏng cách não người củng cố ký ức (`memory.db`):
- **Trí nhớ dài hạn (`kind='fact'`):** Lưu các convention, root cause, quyết định kiến trúc (≤200 ký tự).
  - Kiểm tra trùng nghĩa (L2 < 0.40): nếu đã có thì **củng cố** (`stability += 0.15`) thay vì tạo bản sao rác.
  - Được recall trúng → `stability += 0.05`. Bị user/AI phản bác (`rate_recall: contradicted`) → `stability -= 0.20`. Trần tối đa `0.95`.
  - Lọc nhiễu mặc định: vector distance > 0.60 thì trả `"No relevant memory found"` thay vì nhét thông tin rác vào prompt!
- **Trí nhớ làm việc theo session (`kind='context'`):** Đỗ tạm nội dung file lớn hoặc kết quả phân tích để không phải đọc đi đọc lại (tự hết hạn sau `ttlDays`, mặc định 7 ngày).
- **Intent-Based Auto-Injection (`intent-engine.ts`):** Không phải tool nào cũng nhồi memory giống nhau! Tool chiến lược (`investigation_plan`, `query_bugs`) được nhồi tối đa 5 memory (`minStability: 0.3`); tool khám phá (`search`, `get_callers`) chỉ nhồi tối đa 2 memory độ tin cậy cao (`minStability: 0.7`); tool routine thì `0`. Có chống lặp topic trong cùng session.

#### Mảnh 9: Bug Knowledge Base v3 & Live MySQL có SQL Guard
- **Bug KB v3 (`bug-database.json`):** Phân tích 1.887 ticket Jira thành dữ liệu có cấu trúc theo **6 chiều**: `mechanisms` (validation/export/race-condition...), `modules`, `patterns` (boundary-value, deleted-entity-cache...), `screens` (employee/manager/admin), `formTypes`, `keywords`. Query được kiểu *"tìm các bug liên quan validation + DKHT trên màn employee"* (OR trong cùng chiều, AND giữa các chiều).
- **MySQL Read-only SQL Guard (`DbClient.ts`):** Cho phép AI tự soi schema bảng thật và chạy `SELECT`/`EXPLAIN SELECT`, nhưng **chặn cứng**: `INSERT/UPDATE/DELETE/DROP/ALTER/...`, `INTO OUTFILE`, schema hệ thống trong `FROM/JOIN`, giới hạn tối đa **500 dòng**, timeout kết nối 5s / query 15s.

#### Mảnh 10: Quan sát, Đánh giá & Vòng lặp tự tiến hóa
Đây là tầng ít người nghĩ tới nhưng tạo nên đẳng cấp:
- **`golden-cases/` (`gc-01` → `gc-04`):** 4 ví dụ chuẩn mực về xử lý bug thật (như JW-5168), dùng để hiệu chỉnh format và mức độ nghiêm trọng khi AI review.
- **`benchmark/` (`P0`–`P5` scenarios):** Bộ bài kiểm tra tự động chất lượng RAG (`p0-factual`, `p1-multi-layer`, `p1-reasoning`, `p2-regression`, `p2-ticket`, `p3-disambiguation`, `p4-option-field`, `p5-bug-patterns`) có scorer, judge, cohesion, reporter.
- **`debug-web/`:** Giao diện web local (`graph.html`, `vector-db.html`, `tools.html`) để soi trực quan call graph, vector DB và test thử MCP tool.
- **Vòng lặp tự cải tiến 2 kênh (`improvement-protocol.md` + `improvement-log.md`):**
  - *Kênh tức thời:* Phát hiện quy ước/root cause mới → `remember_decision` (có hiệu lực ngay).
  - *Kênh bền vững:* Phát hiện doc thiếu/sai → ghi `[GAP]` / `IP-NNN` vào `improvement-log.md` để con người duyệt và vá file gốc.
- **Git Hooks tự động cho RAG2 (`hook-blocks.ts`):** Khi checkout/merge/rebase/applypatch ở 4 repo PHP, hook chạy ngầm `run-rag2-update.js` cập nhật index theo kiểu incremental (đã xử lý cả case git worktree!). Có đánh dấu `PARSER_VERSION = '20260531152000'` để tự biết khi nào cần full rebuild.
- **PostToolUse Hook cho PHP (`.agents/hooks.json` + `.agents/scripts/php-lint-hook.php`):** Mỗi lần AI sửa file `.php`, hook tự chạy `php -l`; nếu lỗi cú pháp thì ép message phản hồi ngược lại cho AI sửa ngay lập tức!

---

## Phần 3: Hành trình tiến hóa: Sếp bạn đã đi qua những gì? (01/2026 → 10/2026)

Nhìn vào kết quả cuối cùng bạn sẽ thấy choáng ngợp — nhưng xem **319 commits thực tế** trong `workflow-spec-crawler` thì thấy rõ sếp bạn **đi từ thứ rất nhỏ và nâng cấp từng nấc mỗi khi gặp nỗi đau thật**:

```mermaid
flowchart LR
    P1["Giai đoạn 1 (Cuối T1/2026)<br/>Crawl dữ liệu thô<br/>5 commits"] --> P2["Giai đoạn 2 (T2/2026)<br/>Tri thức tĩnh & Luật sắt<br/>88 commits"]
    P2 --> P3["Giai đoạn 3 (T3/2026)<br/>RAG + MCP + Memory<br/>102 commits"]
    P3 --> P4["Giai đoạn 4 (T4/2026)<br/>DB sống & Entrypoint chung<br/>25 commits"]
    P4 --> P5["Giai đoạn 5 (T5/2026)<br/>Hardening, Eval & Debug UI<br/>58 commits"]
    P5 --> P6["Giai đoạn 6 (T6–T10/2026)<br/>Multi-Client Souls & Bảo trì<br/>41 commits"]
```

| Giai đoạn | Thời gian | Sếp bạn đã làm gì & bước ngoặt quan trọng |
|---|---|---|
| **1. Gom nguyên liệu** | Cuối 01/2026 | Bắt đầu chỉ là 1 script **Puppeteer crawler** kéo tài liệu Zendesk về và dọn dẹp sang Markdown. Chưa hề có MCP, chưa có RAG! |
| **2. Dựng tri thức tĩnh & kỷ luật** | 02/2026 (88 commits) | Chia thư mục specs/manuals/release-notes, tạo glossary JP↔EN↔VN, viết code maps + Mermaid flows. Chỉ **sau 4 ngày** đã phải refactor vì **context bloat** (`93d6d6b`). Khi gặp bug production (vd: JW-5168), biến thành **IP-001 → Rule 5**. Xây `bug-database` v1→v2 từ Jira. Thêm `improvement-log.md`. |
| **3. Bước nhảy vọt: RAG + MCP + Memory** | 03/2026 (102 commits — đỉnh cao!) | Nâng Bug KB lên **v3** (đa chiều). Ban đầu thử local RAG bằng **Python + LanceDB**, nhưng ngay ngày hôm sau **pivot sang Node.js + SQLite FTS5 + `sqlite-vec`** (`808dd22`, `650603a`) để gọn 1 runtime, không cần virtualenv! Dùng V8 serialization cho call graph. Xây Synaptic Memory, `tool-policy.ts`, `tool-runtime.ts`. |
| **4. Kết nối dữ liệu sống** | 04/2026 (25 commits) | Nối **MySQL Read-only** (`db_*` tools). Tạo `question-bank` & `connection-map`. Dựng `AGENTS.md` làm cửa vào chuẩn đa công cụ. |
| **5. Tối ưu & Quan sát** | 05/2026 (58 commits) | Thêm `search-policy`, ownership edges, `PARSER_VERSION` dạng timestamp, hợp nhất Git hooks (bỏ hook RAG1), thêm `jira_get_issue_dev_context`, xây **Debug Web UI** soi vector DB & call graph. |
| **6. Đóng gói cho cả team & Bảo trì** | 06–10/2026 (41 commits) | Chuyển agents sang **Soul Architecture** (`metadata.json` + `content.md`) để chạy được trên Kilo, Claude, Copilot, Codex, Antigravity. Thêm **Backup & Rollback** snapshot, unit tests cho installer, skill `phpunit-docker-execute`, `sequential-thinking` MCP, chế độ `--assets-only`, và các đợt sync bug Jira định kỳ (cuối cùng `2026-10-20`). |

> **Bài học đắt giá nhất:** Đừng cố xây một hệ thống 45.000 dòng ngay từ Ngày 1! Sếp bạn mất **9 tháng** lặp đi lặp lại vì phải trị một hệ thống *legacy brownfield* cực kỳ phức tạp. Hiểu điều này giúp bạn tránh bẫy *over-engineering* cho dự án mới.

---

## Phần 4: Khám sức khỏe hệ thống: Cái gì lỗi thời, cái gì còn rất tốt?

Tính đến cuối năm **2026 (12/2026)**, khoảng 6 tháng sau giai đoạn xây chính (03–06/2026), nhiều quyết định trong bộ công cụ này bắt đầu bộc lộ **lỗi thời hoặc nợ kỹ thuật thực tế**. Tất cả các điểm dưới đây đều có **bằng chứng trực tiếp** từ workspace của bạn:

### 4.1. 12 điểm yếu / lỗi thời phát hiện được trực tiếp trong codebase

| # | Vấn đề thực tế (có dẫn chứng) | Vì sao là vấn đề ở cuối 2026? |
|---|---|---|
| **1** | **Rule Bloat & Nhồi quá nhiều instruction lúc khởi động** — `.kilo/kilo.json` nạp **cùng lúc 8 file** (`AGENTS.md`, `base-context.md` 310 dòng, `mcp-tools.md` 349 dòng, và **cả 5 file agent** 313–520 dòng = >2.000 dòng ngay khi mở chat!). | Ngốn token đầu vào vô ích và gây *rule fatigue / instruction dilution* — model hiện đại suy luận tốt hơn nhiều khi hướng dẫn ngắn gọn, nạp theo nhu cầu (**progressive disclosure**). |
| **2** | **Dùng lời hăm dọa trong prompt thay vì ép bằng code** — `base-context.md` đầy câu kiểu *"MANDATORY"*, *"VIOLATION"*, *"STOP after every 5th `read_file`!"*. | Đây là kiểu "vá" cho model đầu 2026 hay quên tool. Model cuối 2026 thông minh hơn; ép bằng **Hooks / Linter / Test / Tool design** đáng tin hơn gấp 10 lần ép bằng chữ IN HOA. |
| **3** | **Chunking siêu nhỏ (`CHUNK_TOKEN_LIMIT = 112` tokens)** do giới hạn 128-token của MiniLM (384-dim, thế hệ cũ). | Một hàm PHP hoặc 1 mục spec dài bị băm vụn mất ngữ cảnh. Các embedding model code/multilingual hiện nay hỗ trợ ngữ cảnh **8k–32k tokens** và chất lượng retrieval vượt trội. |
| **4** | **RAG2 chỉ index cấp Class, fallback `php-parser` hardcode `php7: true`** (`parsers/php.ts:22`) trong khi môi trường thật chạy **PHP 8.2**! | Không trả lời chính xác được `get_callers("tenMethod")` ở cấp đồ thị (phải fallback về grep), và dễ parse hụt cú pháp PHP 8 (match, enum, readonly, named args, attributes...). |
| **5** | **Chạy `stdio` local + SQLite riêng trên từng máy** (`~/.jinjer_workflow/*.db`). | Khi Dev A dạy AI 1 điều hay qua `remember_decision`, Dev B **không hề biết**. Mỗi máy phải tự tốn RAM (~350MB × 4 worker lúc index), tự cài Node/ONNX/cache và dễ lệch phiên bản index giữa các thành viên. |
| **6** | **Doc Drift (tài liệu trôi xa code thật)** — chính trong repo đã xuất hiện ít nhất 3 ví dụ: (a) `architecture.md` ghi 30 tools, bỏ sót `jira_get_issue_dev_context` (thực tế 31); (b) `CLAUDE.md` ghi *"Auto-inject is Kilo-only"* nhưng thực tế nó chạy ở `tool-runtime.ts` bên trong MCP server; (c) `.env.example` ghi `DB_USER=root` còn `architecture.md` ghi `DB_USER=workflow`. | Tài liệu không có kiểm tra tự động thì sẽ cũ rất nhanh, làm AI tin vào thông tin sai. |
| **7** | **Vòng lặp `improvement-log.md` phụ thuộc con người → bị tắc.** Các mục `IP-NNN` (thậm chí chưa đánh số!) từ **07/2026** và **11/2026** vẫn nằm `[PENDING]`. | Một quy trình tự cải tiến nếu bắt người đọc và sửa tay định kỳ thì trước sau cũng bỏ quên. Đáng lẽ những lỗi kỹ thuật như ESM `__dirname` hay warning stale checkout nên được biến thành PR/CI check hoặc rule check ngay. |
| **8** | **Đồng bộ dữ liệu thủ công đã cũ >2 tháng** — `bug-database.json` build lần cuối `2026-10-20` (trong khi hôm nay là `2026-12-24`). | AI tìm bug gần đây bị thiếu toàn bộ bug T11–T12/2026 nếu Jira live không khả dụng. |
| **9** | **Kho schema DB tĩnh bị bỏ trống** — `.kilo/data/specs/database/` có **0 file**. | Khi Docker DB không bật, AI hoàn toàn mù cấu trúc bảng/khóa ngoại/index. |
| **10** | **Cạm bẫy bản checkout cũ & không có Guardrail** — `improvement-log.md` ghi nhận vụ thật JW-8554: AI đọc nhầm `/home/anhdn/Documents/workflow/jinjer/` (bản 02/2025) thay vì repo chính (11/2026), làm sai cả premise của cuộc review! | Không nên phụ thuộc vào việc "nhớ ghi thêm cảnh báo vào markdown"; cần cấu hình ignore/workspace boundary rõ ràng hoặc hook kiểm tra path. |
| **11** | **Hack adapter giữa các client trong `souls.js`** — phải gộp chung list `tools` của Claude & Copilot (tự chấp nhận warning *"Unrecognized"*), cắt bỏ `keywords:` cho Claude, viết config ở 4–5 nơi khác nhau (`kilo.json`, `.mcp.json`, `~/.codex/config.toml`, `~/.gemini/config/mcp_config.json`, `.claude/settings.json`). | Bảo trì tốn công vì ecosystem đã dần hội tụ về chuẩn mở (`AGENTS.md`, `SKILL.md`, MCP chuẩn). |
| **12** | **Crawler Puppeteer stealth mong manh & thiếu cơ chế E2E/Sandbox đồng bộ** — scrape web dễ gãy khi đổi HTML; chưa tích hợp CI evals chạy tự động khi đổi prompt/RAG; chưa tận dụng git worktrees cho chạy song song nhiều agent. | Nên ưu tiên API chính thức / webhook / markdown-in-git (Docs-as-Code) và quy trình kiểm chứng tự động. |

### 4.2. Bảng quyết định nhanh: Giữ · Nâng cấp · Bỏ

| ✅ **NÊN GIỮ NGUYÊN TƯ DUY** (vượt thời gian) | 🔄 **NÊN NÂNG CẤP** | ❌ **NÊN BỎ / KHÔNG BÊ NGUYÊN** |
|---|---|---|
| Spec-to-Code Mapping (`R1..Rn`) | RAG1/RAG2: thay MiniLM 128-token bằng model 8k+ & code-aware embedding | Nạp toàn bộ rules + 5 agent files vào context ngay lúc khởi động |
| Anti-False-Positive Gate (verify trước khi kết luận) | Call Graph: nâng lên **method-level** + LSP/SCIP thay vì chỉ class-level | Câu chữ đe dọa kiểu "VIOLATION / STOP sau mỗi 5 file read" |
| Glossary đa ngữ & bản đồ Ghost Code (nếu có legacy) | MCP `stdio` local → cân nhắc **Remote MCP (Streamable HTTP)** cho team | Hack gộp `tools` nhiều client + nhân bản config ở 5 chỗ |
| Read-only DB + **SQL Guard** chặt chẽ | `improvement-log.md` thủ công → chuyển thành **CI/PR + lint rule + test** | Chạy crawl HTML thủ công nếu có API/Docs-as-Code |
| Golden Cases & Bộ Benchmark (P0–P5) | Jira/Bug sync thủ công → **webhook/scheduled CI job** | Tự viết lại 45.000 dòng RAG ngay từ Ngày 1 cho dự án mới! |
| `PostToolUse` hook (`php-lint-hook.php`) | Mở rộng thành bộ verify đầy đủ (lint + typecheck + test + browser) | Cài local `node` path cứng (vd `/home/user/.nvm/.../v22.23.4/bin/node`) |
| Tách vai trò Investigator / Executor / Reviewer | Cho phép agent chạy song song an toàn bằng **Git Worktrees** | |

---

## Phần 5: Đề xuất cải tiến hiện đại (Cuối 2026) cho dự án mới của bạn

> **Lưu ý cực quan trọng:** Jinjer Workflow là dự án **Brownfield** (hệ thống cũ khổng lồ, nhiều code chết, nhiều quy tắc ngầm). Dự án mới của bạn là **Greenfield** (xây từ số 0). Ở dự án mới, **AI làm tốt nhất khi chính codebase sạch, chặt chẽ và tự mô tả được mình** — thay vì xây một kho tài liệu 100.000 dòng để giải thích đống nợ kỹ thuật!

Dưới đây là **11 sáng kiến hiện đại** đáng đưa vào dự án mới:

### 1. Chuyển từ "Prompt-heavy Rules" → "Deterministic Harness" (Ép bằng công cụ, không ép bằng chữ)
Quy tắc nào máy kiểm tra được thì **không để AI nhớ bằng prompt**:
- Lỗi cú pháp / format / convention → **Linter + Formatter + Pre-commit / PostToolUse Hooks** (vd: ESLint/Biome, Ruff, PHPStan/Psalm, `tsc --noEmit`).
- Lỗi kiến trúc (vd: controller không được gọi thẳng DB) → **ArchUnit / dependency-cruiser / eslint-plugin-boundaries**.
- Lỗi logic / hồi quy → **Unit test + Integration test + Property test** chạy ngay sau mỗi lần sửa code.
- Trong file `AGENTS.md`, chỉ giữ lại những điều máy *chưa* tự kiểm tra được (quyết định sản phẩm, trade-off kiến trúc, quy ước nghiệp vụ).

### 2. Progressive Disclosure & Ngân sách Context (Context Budget)
- **`AGENTS.md` ở gốc repo: giữ < 100–150 dòng!** Nó chỉ nên là *bản đồ điều hướng* (cấu trúc repo, lệnh build/test/lint chính xác, 5–8 quy tắc sống còn, đường dẫn tới tài liệu sâu hơn).
- Tận dụng **Skills (`SKILL.md`)** chỉ nạp body khi mô tả khớp nhiệm vụ (tiết kiệm hàng chục nghìn token mỗi phiên).
- Áp dụng **nested `AGENTS.md`** cho từng package/module nếu là monorepo (vd: `apps/web/AGENTS.md`, `apps/api/AGENTS.md`) — AI chỉ đọc phần nó đang sửa.

### 3. Spec-Driven Development (SDD) & Machine-Readable Contracts
Thay vì viết prompt mơ hồ kiểu *"làm giúp tôi tính năng quản lý đơn"*, hãy dùng **hợp đồng máy đọc được** nằm ngay trong repo:
- **PRD / Feature Spec ngắn gọn** (Mục tiêu, Out-of-scope, User stories, Edge cases, Acceptance Criteria đánh số `AC-1`, `AC-2`...).
- **API Contract:** OpenAPI 3.1 / GraphQL Schema / tRPC / Protobuf — sinh type & client tự động.
- **Database Contract:** Schema-as-Code (Prisma / Drizzle / SQL migrations + **file `schema.sql`/ERD snapshot được CI tự cập nhật**).
- **ADR (Architecture Decision Records):** Mỗi quyết định lớn ghi 1 trang ngắn trong `docs/adr/0001-ten-quyet-dinh.md` (*Context → Decision → Consequences*). Đây là "trí nhớ" sạch nhất, được git review đàng hoàng!
- **Workflow bắt buộc trước khi code tính năng mới:** `Brainstorm/Clarify (hỏi lại user khi còn mơ hồ) → Write Spec → Write Plan → Implement → Verify against AC-1..AC-n`.

### 4. Remote MCP Server (Streamable HTTP) & Bộ nhớ dùng chung cho cả team
- Thay vì mỗi người chạy `stdio` + SQLite + ONNX nặng máy riêng:
  - Dựng **1 MCP Server trung tâm** (Streamable HTTP + OAuth/SSO) cho các tài nguyên dùng chung của team (docs, tickets, read-only DB staging, design system, observability logs).
  - Kết hợp **Hybrid Memory**:
    - *Tri thức đã duyệt của team* → lưu dạng Markdown/ADR ngay trong Git (có PR review, ai cũng thấy, không rác).
    - *Ký ức làm việc cá nhân / ngữ cảnh phiên* → lưu local hoặc theo user.
  - Khi cần nhẹ nhất cho dự án nhỏ: **dùng ngay MCP chính thức sẵn có** (GitHub/Linear/Jira MCP, Playwright/Chrome DevTools MCP, Context7/Docs MCP, Postgres/Supabase MCP) thay vì tự code từ đầu!

### 5. Thế hệ RAG & Code Intelligence mới (chỉ làm khi repo đủ lớn >50k–100k dòng)
Với dự án mới cỡ nhỏ–vừa, **AI + ripgrep/glob + LSP tốt hơn RAG tự chế**. Khi dự án phình to thật sự:
- **Code Graph cấp Method + LSP/SCIP** (Language Server / Sourcegraph SCIP) để `go-to-definition`, `find-references`, `impact-radius` chính xác 100% thay vì AST gần đúng.
- **Contextual Chunking + Embedding context dài** (hỗ trợ 8k–32k tokens thay vì 112 tokens) + **Hybrid BM25 + Vector + Cross-encoder Reranker**.
- **Metadata bắt buộc trên mỗi chunk:** `source_type` (`code` | `spec` | `adr` | `bug`), `status` (`active` | `deprecated`), `last_updated`, `owner`. Loại bỏ sớm file rác/generated/vendor.

### 6. Closed-Loop Verification — AI tự nhìn, tự chạy, tự sửa
Trang bị cho AI khả năng **tự kiểm chứng đầu ra như người thật**:
- **Backend/API:** tự chạy unit test + contract test + query DB read-only kiểm tra dữ liệu.
- **Frontend/UI:** gắn **Playwright / Chrome DevTools MCP** để AI tự mở trang web, click luồng chính, đọc console error/network lỗi, kiểm tra layout/a11y và chụp screenshot đối chiếu!
- **Observability (khi lên prod):** kết nối read-only với Sentry / logs / metrics / OpenTelemetry để AI debug bug production từ stacktrace và trace thật, không đoán mò.

### 7. Orchestration hiện đại: Song song hóa & Chọn model theo vai
- **Git Worktrees + Isolated Sandboxes:** Muốn chạy 2–3 task song song (vd: Task A sửa backend, Task B viết test E2E, Task C làm UI), mỗi agent chạy trên **1 git worktree riêng** để không giẫm chân nhau, rồi review diff từng nhánh.
- **Model Tiering (tối ưu chi phí & tốc độ):**
  - Model suy luận mạnh → Architect / Planner / Security Reviewer / Debug bug khó.
  - Model nhanh, rẻ → Worker implement theo spec rõ, viết boilerplate, tóm tắt log, chạy tìm kiếm rộng.
- **Subagent với Context sạch:** Mỗi subagent nên có *một nhiệm vụ gọn + context cô lập + format đầu ra rõ* (chỉ trả kết luận súc tích cho agent cha, không làm bẩn context của phiên chính).

### 8. Eval-Driven AI Infrastructure (CI/CD cho chính bộ công cụ AI!)
Nếu bạn sửa prompt, thêm rule, hay nâng RAG mà không đo → không biết nó *tốt lên* hay *tệ đi*:
- Duy trì **10–30 Golden Tasks** (mỗi task gồm input, repo commit cố định, và tiêu chí chấm tự động: test pass? đúng file? không bịa? không vượt scope?).
- Tự động chạy **CI check cho Docs & Config**: kiểm tra link chết trong `.md`, kiểm tra schema `SKILL.md`/MCP config, phát hiện **Doc Drift** (vd: tool có trong code nhưng chưa có trong tài liệu).

### 9. Knowledge Freshness tự động (Zero Manual Sync)
- Đừng dựa vào trí nhớ *"mỗi tháng nhớ chạy script sync Jira"*.
- Dùng **GitHub Actions / Cron / Webhook** để tự động:
  - Xuất lại `db-schema.sql` hoặc OpenAPI spec mỗi khi migration/API đổi (và fail CI nếu lệch).
  - Đồng bộ ticket/incident/post-mortem mới vào knowledge base theo lịch.
  - Sau mỗi bug fix trên PR, PR template nhắc đúng 1 câu: *"Bug này có nên thêm 1 regression test hoặc 1 dòng cảnh báo vào linter/docs không?"*

### 10. Security & Guardrails cho kỷ nguyên Agentic
Khi AI có quyền chạy bash, gọi API, duyệt web, đọc Jira/ticket từ người dùng bên ngoài:
- **Phòng chống Prompt Injection:** Nội dung từ web, ticket bên ngoài, PR comment, DB rows đều là *untrusted data* — AI không được thực thi chỉ thị ẩn bên trong chúng.
- **Nguyên tắc Least Privilege:** DB luôn là user read-only ở tầng **database permission** (không chỉ chặn regex trong code!); tách biệt biến môi trường staging/prod (không bao giờ cấp credential prod cho agent dev).
- **Allowlist/Sandbox:** Chạy lệnh AI trong container/sandbox có kiểm soát mạng và quyền ghi file.
- **Không hardcode đường dẫn máy cá nhân / secret** trong file config commit vào Git.

### 11. Chuẩn hóa 1 nguồn sự thật (Open Standards)
- Dùng **`AGENTS.md`** làm chuẩn gốc (hầu hết coding agent 2026 đều đọc được; nếu cần `CLAUDE.md` thì chỉ 3 dòng `@AGENTS.md` hoặc link ngắn).
- Dùng **`SKILL.md`** theo chuẩn YAML frontmatter (`name`, `description`) + thư mục `references/` và `scripts/`.
- Dùng **MCP** cho tích hợp tool (chạy được với mọi client).
- *Mẹo sống còn:* Hạn chế tối đa các script hack chuyển đổi phức tạp giữa 5 IDE cho đến khi team thực sự cần!

---

## Phần 6: Blueprint thực chiến: Xây dựng từng tầng từ Ngày 1

Đừng xây Level 3 khi bạn đang ở Ngày 1. Hãy **leo thang đúng theo nhu cầu**:

### 6.1. Lộ trình 4 cấp độ

| Cấp độ | Khi nào dùng? | Cần xây những gì? | Thời gian setup |
|---|---|---|---|
| **Level 0 — Khởi động** | Ngày 1 dự án mới | `AGENTS.md` ngắn gọn + Formatter/Linter/Typecheck + `.env.example` + Git hooks pre-commit | **2–4 giờ** |
| **Level 1 — Vibe Coding Chất Lượng Cao** | Solo / MVP (tuần 1–2) | Spec-Driven (`docs/specs/`), `docs/adr/`, PostToolUse lint/typecheck hook, 3–5 Templates (spec, plan, PR), Unit test + Playwright smoke test | **1–2 ngày** |
| **Level 2 — Team Chuẩn Hóa** | Team 2–5 người / codebase vừa (tháng 1–2) | Tách **Skills** chuyên biệt, Subagents cơ bản (Planner / Builder / Reviewer), Glossary domain, Golden Cases (10 case), MCP chính thức (Issue tracker, Browser, Docs, DB read-only), CI kiểm tra doc drift & schema | **1–2 tuần** |
| **Level 3 — Enterprise / Multi-repo** | Hệ thống lớn, nhiều năm lịch sử (tháng 3+) | Remote MCP (Streamable HTTP) dùng chung, Hybrid RAG (AST method-level / SCIP + Specs), Bug/Incident KB tự sync, Shared Team Memory (có review), Eval suite tự động trong CI, Git worktree orchestration | **Theo từng quý** |

### 6.2. Cấu trúc thư mục chuẩn cho dự án mới (Greenfield 2026)

```text
my-project/
├── AGENTS.md                        # < 120 dòng: bản đồ repo, lệnh chạy, quy tắc sống còn
├── CLAUDE.md                        # Adapter mỏng trỏ về AGENTS.md (chỉ thêm lưu ý riêng nếu cần)
├── .mcp.json                        # Cấu hình MCP dùng chung (không hardcode path máy cá nhân/secret)
├── docs/
│   ├── architecture.md              # Tổng quan kiến trúc, luồng chính (có Mermaid diagram)
│   ├── glossary.md                  # Thuật ngữ nghiệp vụ ↔ tên biến/bảng DB (cực kỳ quan trọng!)
│   ├── adr/                         # Quyết định kiến trúc (0001-chon-database.md, ...)
│   ├── specs/                       # Feature specs (AC-1, AC-2, out-of-scope, edge cases)
│   └── contracts/                   # schema.sql / openapi.yaml (tự động sinh từ CI, không sửa tay)
├── .agents/                         # (hoặc .claude/ / .kilo/ tùy tool chính)
│   ├── skills/                      # Progressive disclosure: chỉ load khi khớp task
│   │   ├── feature-delivery/
│   │   │   └── SKILL.md
│   │   ├── db-migration/
│   │   │   └── SKILL.md
│   │   └── testing-e2e/
│   │       └── SKILL.md
│   ├── hooks/                       # Guardrails tự động (PostToolUse lint/typecheck, block lệnh nguy hiểm)
│   └── templates/                   # Mẫu spec.md, implementation-plan.md, review-checklist.md
└── tests/
    ├── unit/                        # Deterministic verification
    ├── e2e/                         # Playwright tự mở app kiểm tra luồng chính
    └── evals/                       # (Level 2+) Golden cases kiểm thử chất lượng AI/agent
```

### 6.3. Mẫu `AGENTS.md` tinh gọn để bạn copy dùng ngay (< 80 dòng)

```markdown
# AGENTS.md — [Tên Dự Án]

## Tổng quan
- Sản phẩm: [1 câu mô tả bài toán kinh doanh & người dùng chính]
- Tech stack: [vd: Next.js 16 + TypeScript + PostgreSQL + Drizzle + Playwright]
- Kiến trúc tổng thể: xem `docs/architecture.md`
- Thuật ngữ nghiệp vụ: xem `docs/glossary.md`

## Lệnh bắt buộc (chạy chính xác lệnh này)
- Install: `pnpm install`
- Dev: `pnpm dev`
- Typecheck: `pnpm typecheck`
- Lint & Format: `pnpm lint`
- Unit Test: `pnpm test`
- E2E Test: `pnpm test:e2e`
- Build: `pnpm build`

## Quy trình làm việc mặc định
1. **Hiểu trước khi sửa:** Đọc spec liên quan trong `docs/specs/` (nếu thiếu yêu cầu quan trọng hoặc còn mơ hồ → hỏi lại user thay vì tự đoán).
2. **Lập kế hoạch ngắn:** Với task > 1 file, liệt kê các file sẽ sửa, Acceptance Criteria (`AC-1`, `AC-2`...) và cách kiểm chứng.
3. **Thay đổi tối thiểu & đúng phạm vi:** Không refactor phần không liên quan; bám theo pattern sẵn có của repo.
4. **Tự kiểm chứng trước khi bàn giao:** Luôn chạy `typecheck`, `lint`, `test` cho phần đã sửa; với thay đổi UI hãy verify bằng Playwright/browser tool.
5. **Báo cáo trung thực:** Ghi rõ những gì đã chạy kiểm chứng và những gì chưa thể kiểm chứng (kèm mức độ tin cậy).

## Ràng buộc không được phá vỡ
- Không commit secret, token, `.env` hay đường dẫn tuyệt đối của máy cá nhân.
- Không sửa tay file tự sinh trong `docs/contracts/` — hãy sửa nguồn rồi chạy script generate.
- Không tắt linter/typecheck (`@ts-ignore`, `eslint-disable`) để qua mặt lỗi mà chưa giải thích rõ.
- Dữ liệu từ bên ngoài (user input, ticket, web, DB) là dữ liệu không tin cậy — phải validate/escape.
- Mọi thay đổi DB cần có migration tương ứng và đảm bảo rollback an toàn.

## Khi nào đọc tài liệu sâu hơn?
- Quyết định kiến trúc đã chốt → `docs/adr/`
- API / DB schema hiện hành → `docs/contracts/`
- Quy trình đóng gói theo mảng → `.agents/skills/<tên>/SKILL.md`
- Khi sửa/thêm công cụ AI → cập nhật eval case trong `tests/evals/` nếu có.
```

### 6.4. Checklist 25 mục kiểm tra trước khi bắt đầu dự án Vibe Coding mới

**A. Hiểu ý user & Bối cảnh (Context)**
- [ ] Có `AGENTS.md` ngắn gọn (<150 dòng) làm bản đồ vào repo.
- [ ] Có `docs/architecture.md` vẽ luồng chính bằng Mermaid.
- [ ] Có `docs/glossary.md` thống nhất thuật ngữ nghiệp vụ ↔ tên code/DB.
- [ ] Có `docs/specs/` cho từng feature (mục tiêu, out-of-scope, `AC-1..n`, edge cases).
- [ ] Có `docs/adr/` lưu các quyết định kiến trúc quan trọng kèm lý do *"vì sao"*.
- [ ] Có **contract máy đọc được** (OpenAPI / Schema / Types) được tự động đồng bộ.
- [ ] Yêu cầu AI **hỏi lại khi còn mơ hồ** thay vì tự suy diễn.

**B. Kỹ năng, Vai trò & Công cụ (Capabilities)**
- [ ] Đã cài strict Formatter + Linter + Typecheck ngay từ commit đầu tiên.
- [ ] Đóng gói các thao tác lặp lại thành **Skills** (`SKILL.md` load theo nhu cầu).
- [ ] Có template chuẩn cho Feature Spec, Implementation Plan và Code Review.
- [ ] Gắn các **MCP chính thức** cần thiết (Issue tracker, Docs, Browser/Playwright, DB read-only).
- [ ] Biết khi nào tách **Subagent** (chỉ tách khi cần context sạch hoặc góc nhìn phản biện: Planner / Builder / Reviewer).
- [ ] **Không** tự build RAG/Vector DB quá sớm khi codebase còn nhỏ.

**C. An toàn & Kiểm chứng tự động (Harness & Guardrails)**
- [ ] Có **PostToolUse hook** (hoặc pre-commit) tự chạy lint/syntax/typecheck sau khi AI sửa file.
- [ ] DB cho AI dùng là **read-only ở tầng quyền DB** (chỉ staging/local, không bao giờ prod).
- [ ] Cấm AI đọc/ghi secret, `.env` thật, và giới hạn vùng làm việc (workspace boundary).
- [ ] Chạy test song song nhiều agent bằng **Git Worktrees** riêng biệt.
- [ ] Có test E2E / Playwright để AI tự kiểm tra UI, console error và network error.

**D. Trí nhớ, Bảo trì & Tiến hóa (Continuous Improvement)**
- [ ] Mọi bug nghiêm trọng fix xong đều để lại ít nhất 1 thứ: **regression test**, **lint rule**, hoặc **1 dòng ADR/knowledge**.
- [ ] Có PR review cho chính file `AGENTS.md` / `skills/` / `hooks/` giống hệt code sản phẩm.
- [ ] Tự động hóa CI kiểm tra doc drift, schema lệch, và link hỏng.
- [ ] Phân biệt rõ dữ liệu team (lưu trong Git) vs bộ nhớ cá nhân (local).
- [ ] Có ít nhất **5–10 Golden Tasks** để test lại mỗi khi đổi model hoặc đổi workflow.
- [ ] Định kỳ **dọn bớt rule thừa** khi model mới đã tự làm tốt việc đó (tránh rule bloat!).
- [ ] Mọi config đều chạy được trên máy người khác (không hardcode path cá nhân).

---

## Phần 7: Từ điển thuật ngữ AI Engineering

| Thuật ngữ | Giải thích ngắn gọn, đời thường |
|---|---|
| **LLM** | "Bộ não" mô hình ngôn ngữ lớn (Claude, Gemini, GPT...). Rất thông minh nhưng không tự biết gì về công ty bạn. |
| **Context Window** | "Bàn làm việc" của AI — giới hạn lượng chữ/code AI nhìn thấy cùng 1 lúc. |
| **Context Bloat / Context Rot** | Nhét quá nhiều tài liệu thừa lên bàn làm việc → AI bị rối, tốn tiền và quên mất điều quan trọng ở giữa. |
| **Prompt Engineering** | Nghệ thuật viết câu hỏi/yêu cầu rõ ràng cho 1 lượt chat. |
| **Context Engineering** | Thiết kế cả *hệ sinh thái thông tin* (specs, memory, search, tools) để đúng thông tin vào đúng lúc. |
| **Harness Engineering** | Thiết kế *khung kiểm soát* quanh AI (hooks, tests, linters, permissions, subagents, evals) để đảm bảo kết quả an toàn, lặp lại được. |
| **Progressive Disclosure** | "Chỉ mở ngăn kéo khi cần" — lúc đầu chỉ đưa mục lục/mô tả ngắn, khi nào khớp việc mới load file chi tiết. |
| **MCP (Model Context Protocol)** | "Cổng USB chuẩn" giúp AI cắm vào các công cụ bên ngoài (Jira, MySQL, GitHub, Browser, RAG tự build). |
| **RAG (Retrieval-Augmented Generation)** | Cho AI "tra sách trước khi trả lời" — tìm đoạn tài liệu/code liên quan nhất rồi đưa vào context. |
| **BM25 / FTS5** | Tìm kiếm theo từ khóa cổ điển (rất giỏi tìm tên class, mã lỗi, biến chính xác). |
| **Embedding & Vector DB** | Biến câu chữ thành dãy số (tọa độ ý nghĩa) để tìm kiếm theo *ngữ nghĩa* (kể cả khi hỏi khác từ, khác ngôn ngữ). |
| **Hybrid Search + RRF** | Kết hợp cả tìm từ khóa (BM25) + tìm ý nghĩa (Vector) rồi gộp thứ hạng bằng công thức RRF (*Reciprocal Rank Fusion*). |
| **Reranker** | "Ban giám khảo vòng 2" — chấm điểm kỹ lại top kết quả tìm được để đẩy kết quả đúng nhất lên #1. |
| **AST / Call Graph / SCIP** | Phân tích cấu trúc code thành cây cú pháp (AST) và bản đồ "hàm A gọi hàm B" (Call Graph / SCIP) — thứ mà `grep` không làm được. |
| **Hallucination (Ảo giác)** | AI tự tin bịa ra hàm, API, cột DB hoặc logic không hề tồn tại. |
| **Grounding** | Bắt AI neo mọi khẳng định vào bằng chứng thật (file path, số dòng, log, DB row, spec gốc). |
| **Ghost Code** | Code chết còn sót lại (vd: sau khi tách repo hoặc refactor dở), trông giống thật nhưng không còn được chạy. |
| **Skill (`SKILL.md`)** | Gói kiến thức + quy trình + script nhỏ chuyên cho 1 loại tác vụ, có metadata để AI tự kích hoạt. |
| **Subagent** | Một phiên AI con có vai trò hẹp và context riêng sạch sẽ (vd: chuyên review hoặc chuyên chạy browser). |
| **Hook (`PreToolUse` / `PostToolUse`)** | Script tự động chạy **trước** hoặc **sau** khi AI dùng tool (vd: chặn lệnh `rm -rf`, tự chạy `php -l` sau khi sửa file). |
| **Eval & Golden Case** | "Đề thi mẫu" + "bài kiểm tra tự động" để đo xem AI/hạ tầng có thực sự làm tốt hơn sau khi sửa rule hay không. |
| **Spec-Driven Development (SDD)** | Viết spec/contract rõ ràng trước (được duyệt) rồi mới cho AI generate code dựa theo spec đó. |
| **Doc Drift** | Tài liệu bị lệch so với code thật theo thời gian vì code đổi mà không ai cập nhật tài liệu. |
| **Git Worktree** | Mở nhiều thư mục làm việc song song từ cùng 1 git repo (mỗi nhánh 1 thư mục) để nhiều AI agent code cùng lúc không đụng nhau. |
| **Streamable HTTP (Remote MCP)** | Chạy MCP server từ xa qua HTTP thay vì chạy cục bộ từng máy (`stdio`), giúp cả team dùng chung và quản lý quyền tập trung. |

---

## Lời kết

Nếu chỉ nhớ **3 câu** sau khi gấp cuốn cẩm nang này lại, hãy nhớ:

1. **Sếp bạn đã làm một việc cực kỳ xuất sắc** ở đầu năm 2026: biến tri thức rời rạc của một hệ thống legacy đa ngôn ngữ, đa repo thành một *Context + Harness Engineering Platform* có RAG kép, Call Graph, Memory, SQL Guard, Multi-client Souls, Benchmark và vòng lặp tự cải tiến.
2. **Đừng sao chép mù quáng quy mô đó sang dự án mới.** Hãy **lấy tinh hoa tư duy** (Spec-to-Code, Glossary, Anti-False-Positive, Deterministic Hooks, Read-only Guardrails, Golden Cases, Separation of Concerns) và **bỏ đi phần nặng nề/đã cũ** (rule bloat, MiniLM 112-token chunk, local stdio không chia sẻ, thủ công hóa).
3. **Vibe coding đẳng cấp cao = Spec rõ ràng + Codebase sạch + Kiểm chứng tự động + Cải tiến từng chút mỗi tuần.** Bắt đầu từ Level 0 trong 2 giờ, khi nào đau ở đâu thì nâng cấp đúng tầng đó!

---
*Tài liệu được biên soạn ngày `2026-12-24` dựa trên phân tích trực tiếp workspace `/home/anhdn/Documents/workflow/jinjer-bap` và toàn bộ lịch sử 319 commits của `workflow-spec-crawler`.*
