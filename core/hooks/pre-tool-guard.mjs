#!/usr/bin/env node
/**
 * Antigravity PreToolUse Safety & Boundary Guard (core_infra_ai v0.2.0)
 *
 * Reads Antigravity PreToolUse JSON payload from stdin and writes strictly valid
 * camelCase protojson to stdout:
 *   - Allow: {"decision":"allow"}
 *   - Block: {"decision":"deny","reason":"..."}
 */
import fs from "node:fs";
import path from "node:path";

function extractPath(args) {
  if (!args || typeof args !== "object") {
    return "";
  }
  const candidate =
    args.Path ?? args.path ?? args.TargetFile ?? args.AbsolutePath ?? args.filePath ?? "";
  return typeof candidate === "string" ? candidate : "";
}

function normalizePath(filePath) {
  return filePath.replaceAll("\\", "/");
}

function isSensitiveSecretPath(filePath) {
  if (!filePath) {
    return false;
  }
  const normalized = normalizePath(filePath);
  const base = path.posix.basename(normalized).toLowerCase();

  if (base === ".env.example" || base === ".env.sample" || base === ".env.template") {
    return false;
  }
  if (base === ".env" || base.startsWith(".env.")) {
    return true;
  }
  if (/\.(pem|key|p12|pfx)$/.test(base) || base === "id_rsa" || base === "id_ed25519") {
    return true;
  }
  return false;
}

const DEFAULT_GUARD_CONFIG = {
  pureCodeRepos: [],
  generatedDirs: ["docs/contracts"],
};

function loadGuardConfig() {
  try {
    const hooksDir = path.dirname(new URL(import.meta.url).pathname);
    const configPath = path.resolve(hooksDir, "..", "guard-config.json");
    if (!fs.existsSync(configPath)) {
      return DEFAULT_GUARD_CONFIG;
    }
    const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
    return {
      pureCodeRepos: Array.isArray(parsed.pureCodeRepos) ? parsed.pureCodeRepos : [],
      generatedDirs: Array.isArray(parsed.generatedDirs)
        ? parsed.generatedDirs
        : DEFAULT_GUARD_CONFIG.generatedDirs,
    };
  } catch {
    return DEFAULT_GUARD_CONFIG;
  }
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function checkForbiddenWritePath(filePath, config = DEFAULT_GUARD_CONFIG) {
  if (!filePath) {
    return null;
  }
  const normalized = normalizePath(filePath);

  for (const dir of config.generatedDirs) {
    const cleanDir = dir.replace(/^\/+|\/+$/g, "");
    if (cleanDir && new RegExp(`(^|/)${escapeRegExp(cleanDir)}/.+`).test(normalized)) {
      return `File trong ${cleanDir}/ là hợp đồng tự sinh (DO NOT EDIT MANUALLY). Hãy sửa source code rồi chạy script export contract.`;
    }
  }

  for (const repo of config.pureCodeRepos) {
    const cleanRepo = repo.replace(/^\/+|\/+$/g, "");
    if (
      cleanRepo &&
      new RegExp(`(^|/)${escapeRegExp(cleanRepo)}/(\\.agents/|AGENTS\\.md$|docs/)`).test(
        normalized,
      )
    ) {
      return `${cleanRepo}/ là repo Git 100% code thuần. Không tạo/sửa .agents/, AGENTS.md hoặc docs/ bên trong ${cleanRepo}/ — đặt ở thư mục workspace bọc ngoài.`;
    }
  }

  return null;
}

const DANGEROUS_COMMAND_RULES = [
  {
    pattern: /\brm\s+-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*\s+(\/(\s|$)|~(\/|\s|$)|\$HOME(\/|\s|$)|\.\.(\/|\s|$))/i,
    reason: "Lệnh xóa đệ quy nguy hiểm (rm -rf vào /, ~, hoặc ..) bị chặn bởi PreToolUse Guard.",
  },
  {
    pattern: /\brm\s+-[a-zA-Z]*f[a-zA-Z]*r[a-zA-Z]*\s+(\/(\s|$)|~(\/|\s|$)|\$HOME(\/|\s|$)|\.\.(\/|\s|$))/i,
    reason: "Lệnh xóa đệ quy nguy hiểm (rm -fr vào /, ~, hoặc ..) bị chặn bởi PreToolUse Guard.",
  },
  {
    pattern: /\bgit\b[^\n]*\bpush\b[^\n]*(--force\b|-f\b)[^\n]*\b(main|master)\b/i,
    reason: "Cấm git push --force lên nhánh main/master.",
  },
  {
    pattern: /\bgit\b[^\n]*\bpush\b[^\n]*\b(main|master)\b[^\n]*(--force\b|-f\b)/i,
    reason: "Cấm git push --force lên nhánh main/master.",
  },
  {
    pattern: /\bgit\b[^\n]*\breset\s+--hard\b/i,
    reason: "Cấm chạy git reset --hard tự động để tránh mất code chưa commit.",
  },
  {
    pattern: /\b(DROP\s+(TABLE|DATABASE|SCHEMA)|TRUNCATE\s+TABLE)\b/i,
    reason: "Lệnh SQL hủy dữ liệu (DROP TABLE/DATABASE/SCHEMA hoặc TRUNCATE TABLE) bị chặn.",
  },
  {
    pattern:
      /\b(cat|less|more|head|tail|sed|awk|grep|rg|bat|nl|xxd|base64)\b[^\n]*(?:^|[\s"'/])\.env(?:\.(?!example\b|sample\b|template\b)[a-zA-Z0-9._-]+)?(?:$|[\s"';|&])/,
    reason: "Cấm đọc/in file secret .env qua shell. Chỉ sử dụng .env.example.",
  },
];

export function evaluatePreToolUse(payload, config = loadGuardConfig()) {
  const toolName = String(payload?.toolCall?.name ?? "").toLowerCase();
  const args = payload?.toolCall?.args ?? {};

  if (toolName === "read_file" || toolName === "view_file") {
    const targetPath = extractPath(args);
    if (isSensitiveSecretPath(targetPath)) {
      return {
        decision: "deny",
        reason:
          "PreToolUse Guard: Cấm đọc file chứa secret (.env hoặc private key). Hãy đọc .env.example thay thế.",
      };
    }
    return { decision: "allow" };
  }

  if (toolName === "write_file" || toolName === "edit_file") {
    const targetPath = extractPath(args);
    if (isSensitiveSecretPath(targetPath)) {
      return {
        decision: "deny",
        reason:
          "PreToolUse Guard: Cấm AI tự tạo/sửa file secret (.env hoặc private key). Chỉ cập nhật .env.example.",
      };
    }
    const boundaryReason = checkForbiddenWritePath(targetPath, config);
    if (boundaryReason) {
      return { decision: "deny", reason: `PreToolUse Guard: ${boundaryReason}` };
    }
    return { decision: "allow" };
  }

  if (toolName === "run_command") {
    const cmd = String(args.CommandLine ?? args.command ?? "");
    for (const rule of DANGEROUS_COMMAND_RULES) {
      if (rule.pattern.test(cmd)) {
        return { decision: "deny", reason: `PreToolUse Guard: ${rule.reason}` };
      }
    }
    return { decision: "allow" };
  }

  return { decision: "allow" };
}

function main() {
  let raw = "";
  try {
    raw = fs.readFileSync(0, "utf8");
  } catch {
    process.stdout.write('{"decision":"allow"}\n');
    return;
  }

  if (!raw.trim()) {
    process.stdout.write('{"decision":"allow"}\n');
    return;
  }

  try {
    const payload = JSON.parse(raw);
    const result = evaluatePreToolUse(payload);
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } catch {
    process.stdout.write('{"decision":"allow"}\n');
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectExecution) {
  main();
}
