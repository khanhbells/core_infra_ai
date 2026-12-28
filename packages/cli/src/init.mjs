/**
 * Bootstraps a new project workspace with core_infra_ai in one command.
 * Never overwrites existing project-owned files (AGENTS.md, docs/*, guard-config.json).
 */
import fs from "node:fs";
import path from "node:path";
import { runSync } from "./sync.mjs";
import { CORE_ROOT } from "./utils.mjs";

function writeIfMissing(filePath, content, created, skipped) {
  if (fs.existsSync(filePath)) {
    skipped.push(filePath);
    return;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
  created.push(filePath);
}

export function runInit(
  targetDir,
  {
    coreRoot = CORE_ROOT,
    projectName = "",
    pureCodeRepo = "",
    dryRun = false,
  } = {},
) {
  const absTarget = path.resolve(targetDir);
  const absCore = path.resolve(coreRoot);

  if (absTarget === absCore) {
    throw new Error("Cannot initialize core_infra_ai inside itself.");
  }

  const effectiveName = projectName.trim() || path.basename(absTarget);
  const created = [];
  const skipped = [];

  if (!dryRun) {
    fs.mkdirSync(absTarget, { recursive: true });
    for (const subDir of ["docs/adr", "docs/specs", "docs/contracts"]) {
      fs.mkdirSync(path.join(absTarget, subDir), { recursive: true });
    }
  }

  const templatePath = path.join(absCore, "core", "AGENTS.template.md");
  const agentsTemplate = fs
    .readFileSync(templatePath, "utf8")
    .replaceAll("<Tên Dự Án>", effectiveName);

  const patternsTemplatePath = path.join(absCore, "core", "templates", "patterns.template.md");
  const patternsStub = fs
    .readFileSync(patternsTemplatePath, "utf8")
    .replaceAll("<Tên Dự Án>", effectiveName);

  const securityTemplatePath = path.join(absCore, "core", "templates", "security.template.md");
  const securityStub = fs
    .readFileSync(securityTemplatePath, "utf8")
    .replaceAll("<Tên Dự Án>", effectiveName);

  const archStub = `# Kiến trúc Hệ thống — ${effectiveName}

> Bản đồ định vị nhanh cho lập trình viên mới và AI (1–2 trang).

## 1. Sơ đồ tổng thể
\`\`\`mermaid
flowchart LR
    Client["Client / UI"] --> API["Backend API"]
    API --> DB[("Database")]
\`\`\`

## 2. Bản đồ thư mục chính
| Nhu cầu | Đường dẫn | Ghi chú |
|---|---|---|
| API / Backend | \`src/\` | Cập nhật theo cấu trúc thực tế |

## 3. Vùng cấm sửa tay (Do-Not-Edit Zones)
- \`docs/contracts/*\` — file tự sinh từ code thật.
- \`.agents/*\` — đồng bộ từ \`core_infra_ai\`.
`;

  const glossaryStub = `# Từ điển Nghiệp vụ — ${effectiveName} (Ubiquitous Language)

> Thống nhất 100% tên gọi giữa người dùng ↔ spec ↔ code ↔ bảng DB.

| Tiếng Việt | English | Code / DB Name | Dễ nhầm với / Lưu ý |
|---|---|---|---|
| *Ví dụ: Phiên làm việc* | *Session* | *\`sessions\`* | *Điền thuật ngữ cốt lõi của dự án* |
`;

  const gotchasStub = `# Gotchas — Bẫy thực tế của ${effectiveName}

> Chỉ giữ những bẫy **máy chưa tự kiểm tra được** (mỗi mục <= 5 dòng). Khi đã có linter/test bảo vệ, xóa khỏi đây để chống phình ngữ cảnh.
`;

  const guardConfig = {
    pureCodeRepos: pureCodeRepo ? [pureCodeRepo] : [],
    generatedDirs: ["docs/contracts"],
  };

  const plannedProjectFiles = [
    { path: path.join(absTarget, "AGENTS.md"), content: agentsTemplate },
    { path: path.join(absTarget, "docs", "architecture.md"), content: archStub },
    { path: path.join(absTarget, "docs", "patterns.md"), content: patternsStub },
    { path: path.join(absTarget, "docs", "security.md"), content: securityStub },
    { path: path.join(absTarget, "docs", "glossary.md"), content: glossaryStub },
    { path: path.join(absTarget, "docs", "gotchas.md"), content: gotchasStub },
    {
      path: path.join(absTarget, ".agents", "guard-config.json"),
      content: `${JSON.stringify(guardConfig, null, 2)}\n`,
    },
  ];

  if (dryRun) {
    for (const file of plannedProjectFiles) {
      if (fs.existsSync(file.path)) {
        skipped.push(file.path);
      } else {
        created.push(file.path);
      }
    }
    const syncResult = fs.existsSync(absTarget)
      ? runSync(absTarget, { coreRoot: absCore, dryRun: true })
      : { version: "dry-run", dryRun: true, fileCount: 0, files: [] };

    return {
      targetDir: absTarget,
      projectName: effectiveName,
      dryRun: true,
      created: created.map((p) => path.relative(absTarget, p)),
      skipped: skipped.map((p) => path.relative(absTarget, p)),
      sync: syncResult,
    };
  }

  for (const file of plannedProjectFiles) {
    writeIfMissing(file.path, file.content, created, skipped);
  }

  const syncResult = runSync(absTarget, { coreRoot: absCore, dryRun: false });

  return {
    targetDir: absTarget,
    projectName: effectiveName,
    dryRun: false,
    created: created.map((p) => path.relative(absTarget, p)),
    skipped: skipped.map((p) => path.relative(absTarget, p)),
    sync: syncResult,
  };
}

