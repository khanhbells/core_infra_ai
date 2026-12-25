#!/usr/bin/env node
/**
 * Antigravity PostToolUse Fast Lint/Syntax Feedback Hook (core_infra_ai v0.2.0)
 *
 * Runs Biome check ONLY on the single file that was just written/edited (~20–50ms).
 * - If clean or non-code file: outputs {} (leaves normal tool result untouched).
 * - If Biome reports lint/syntax/format errors (e.g., `any`, syntax error):
 *   outputs {"overwriteResult": "..."} so the agent immediately sees and fixes it.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const CHECKABLE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".mts",
  ".cjs",
  ".json",
  ".css",
]);

const SKIP_SEGMENTS = ["/node_modules/", "/dist/", "/build/", "/coverage/", "/.git/", "/docs/contracts/"];
const MAX_OUTPUT_LINES = 40;

function extractPath(args) {
  if (!args || typeof args !== "object") {
    return "";
  }
  const candidate =
    args.Path ?? args.path ?? args.TargetFile ?? args.AbsolutePath ?? args.filePath ?? "";
  return typeof candidate === "string" ? candidate : "";
}

function findNearestBiomeRoot(filePath) {
  let current = path.dirname(path.resolve(filePath));
  while (true) {
    const biomeConfig = path.join(current, "biome.json");
    const biomeBin = path.join(current, "node_modules", ".bin", "biome");
    if (fs.existsSync(biomeConfig) && fs.existsSync(biomeBin)) {
      return { root: current, biomeBin };
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return null;
    }
    current = parent;
  }
}

export function evaluatePostEditLint(payload) {
  if (payload?.error) {
    return {};
  }

  const targetPath = extractPath(payload?.toolCall?.args);
  if (!targetPath || !fs.existsSync(targetPath)) {
    return {};
  }

  const normalized = targetPath.replaceAll("\\", "/");
  if (SKIP_SEGMENTS.some((seg) => normalized.includes(seg))) {
    return {};
  }

  const ext = path.extname(targetPath).toLowerCase();
  if (!CHECKABLE_EXTENSIONS.has(ext)) {
    return {};
  }

  const biomeCtx = findNearestBiomeRoot(targetPath);
  if (!biomeCtx) {
    return {};
  }

  const run = spawnSync(biomeCtx.biomeBin, ["check", "--no-errors-on-unmatched", targetPath], {
    cwd: biomeCtx.root,
    encoding: "utf8",
    timeout: 10_000,
  });

  if (run.status === 0 || run.error) {
    return {};
  }

  const combined = `${run.stdout ?? ""}\n${run.stderr ?? ""}`.trim();
  const lines = combined.split("\n");
  const truncated =
    lines.length > MAX_OUTPUT_LINES
      ? [...lines.slice(0, MAX_OUTPUT_LINES), `... (đã cắt bớt ${lines.length - MAX_OUTPUT_LINES} dòng)`].join("\n")
      : combined;

  const relPath = path.relative(biomeCtx.root, targetPath);
  return {
    overwriteResult: [
      `⚠️ PostToolUse Hook (Biome) phát hiện lỗi ngay sau khi sửa ${relPath}:`,
      truncated,
      "Hãy sửa các lỗi trên trước khi chuyển sang bước tiếp theo.",
    ].join("\n\n"),
  };
}

function main() {
  let raw = "";
  try {
    raw = fs.readFileSync(0, "utf8");
  } catch {
    process.stdout.write("{}\n");
    return;
  }

  if (!raw.trim()) {
    process.stdout.write("{}\n");
    return;
  }

  try {
    const payload = JSON.parse(raw);
    const result = evaluatePostEditLint(payload);
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } catch {
    process.stdout.write("{}\n");
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectExecution) {
  main();
}
