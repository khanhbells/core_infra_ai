# Authoring Guide — Quy chuẩn viết Skill, Workflow, Hook & MCP mới

> **Mục tiêu:** Giữ `core_infra_ai` luôn tinh gọn, chống phình ngữ cảnh (*Context Bloat*) và đảm bảo mọi thứ đều có thể kiểm chứng tự động.

## 1. Kiểm tra 3 câu hỏi trước khi thêm thành phần mới
1. **Máy có tự kiểm được không?** Nếu có (syntax, type, boundary, schema drift, secret leak) → viết **Linter / Hook / Unit Test**, không viết thêm quy tắc bằng chữ.
2. **Nó thuộc Core hay Project Overlay?** Nếu dính tên bảng DB, domain cụ thể, hay thư viện riêng của 1 app → đặt ở `docs/` hoặc `.agents/plugins/` của dự án đó, **không** đưa vào `core_infra_ai/core/`.
3. **Có bị trùng lặp với skill/workflow đang có không?** Ưu tiên cập nhật skill hiện có thay vì tạo 2 skill na ná nhau làm AI chọn nhầm.

## 2. Chuẩn mở cho từng loại
- **`AGENTS.md` (Project Overlay):** Tối đa **≤ 120 dòng**, chỉ đóng vai trò *Context Loading Map*, lệnh bắt buộc và ràng buộc bất biến.
- **`SKILL.md` (`core/skills/<name>/SKILL.md`):**
  - Bắt buộc có YAML frontmatter với `name` trùng khít tên thư mục và `description` giàu từ khóa kích hoạt.
  - Nội dung ngắn gọn (< 120 dòng); chi tiết phụ đặt ở `references/` hoặc `scripts/`.
- **`core/agents/<role>/`:** Tách `config.json` (permissions rõ `writeFiles`, `runTests`, `editSpecs`) và `persona.md` ngắn gọn.
- **`core/hooks/` & `packages/mcp-starter/`:** Không dùng dependency ngoài không cần thiết; mọi hook/tool mới **phải đi kèm test `node --test`** và 1 Golden Case trong `evals/cases/golden-cases.json`.
- **MCP Plugin cục bộ:** Luôn dùng launcher mỏng đặt ngay trong thư mục plugin để resolve đường dẫn từ `import.meta.url` (vì client chạy với `cwd = <plugin_dir>`), cấm hardcode đường dẫn tuyệt đối máy cá nhân.

## 3. Trước khi mở PR vào `core_infra_ai`
Chạy toàn bộ kiểm chứng:
```bash
node --test core/hooks/hooks.test.mjs core/agents/agents.test.mjs core/skills/git-worktree/scripts/worktree.test.mjs packages/mcp-starter/src/mcp-starter.test.mjs packages/cli/src/cli.test.mjs evals/runner/evals.test.mjs
node evals/runner/run-evals.mjs
```

