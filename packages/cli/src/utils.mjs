/**
 * Shared helpers for @core-infra-ai/cli (0 external dependencies).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const CORE_ROOT = path.resolve(CURRENT_DIR, "../../..");

export const MANAGED_ENTRIES = [
  { from: "core/skills", to: "skills", kind: "dir" },
  { from: "core/agents", to: "agents", kind: "dir" },
  { from: "core/workflows", to: "workflows", kind: "dir" },
  { from: "core/templates", to: "templates", kind: "dir" },
  { from: "core/precedence.md", to: "precedence.md", kind: "file" },
  { from: "core/hooks/pre-tool-guard.mjs", to: "hooks/pre-tool-guard.mjs", kind: "file", executable: true },
  { from: "core/hooks/post-edit-lint.mjs", to: "hooks/post-edit-lint.mjs", kind: "file", executable: true },
  { from: "core/hooks/hooks.json", to: "hooks.json", kind: "file" },
];

export const SYNC_MODULES = ["skills", "agents", "workflows", "templates", "precedence", "hooks"];

/**
 * Reads the semantic version declared in core_infra_ai/manifest.yaml.
 */
export function readCoreVersion(coreRoot = CORE_ROOT) {
  const manifestPath = path.join(coreRoot, "manifest.yaml");
  const raw = fs.readFileSync(manifestPath, "utf8");
  const match = raw.match(/^version:\s*["']?([^"'\s#]+)["']?/m);
  if (!match) {
    throw new Error(`Could not parse version from ${manifestPath}`);
  }
  return match[1];
}

export function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex");
}

/**
 * Recursively collects relative file paths inside dirPath (excluding *.test.mjs by default).
 */
export function walkFiles(dirPath, { excludeTests = true } = {}) {
  const results = [];
  if (!fs.existsSync(dirPath)) {
    return results;
  }

  function visit(current) {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
      } else if (entry.isFile()) {
        if (excludeTests && entry.name.endsWith(".test.mjs")) {
          continue;
        }
        results.push(path.relative(dirPath, fullPath));
      }
    }
  }

  visit(dirPath);
  return results.sort();
}

/**
 * Computes the complete map of managed files to copy:
 *   Array<{ relDest: string, srcPath: string, executable: boolean }>
 */
export function buildManagedFilePlan(coreRoot = CORE_ROOT) {
  const plan = [];

  for (const item of MANAGED_ENTRIES) {
    const absSrc = path.join(coreRoot, item.from);
    if (item.kind === "file") {
      if (!fs.existsSync(absSrc)) {
        throw new Error(`Missing core file: ${absSrc}`);
      }
      plan.push({
        relDest: item.to,
        srcPath: absSrc,
        executable: Boolean(item.executable),
      });
      continue;
    }

    const files = walkFiles(absSrc, { excludeTests: true });
    for (const relFile of files) {
      const normalizedDest = path.posix.join(item.to, relFile.split(path.sep).join("/"));
      plan.push({
        relDest: normalizedDest,
        srcPath: path.join(absSrc, relFile),
        executable: normalizedDest.endsWith("worktree.mjs"),
      });
    }
  }

  return plan.sort((a, b) => a.relDest.localeCompare(b.relDest));
}

export function formatBackupId(date = new Date()) {
  return date.toISOString().replace(/[:.]/g, "-");
}

export function copyFileEnsuringDir(src, dest, { executable = false } = {}) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  if (executable) {
    fs.chmodSync(dest, 0o755);
  }
}

