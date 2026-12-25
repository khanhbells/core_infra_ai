/**
 * Workspace & Core AI Infrastructure health checker (`ai-core doctor`).
 */
import fs from "node:fs";
import path from "node:path";
import { detectLocalModifications } from "./sync.mjs";
import { CORE_ROOT, readCoreVersion } from "./utils.mjs";

const MAX_AGENTS_MD_LINES = 120;

function stripFencedCodeBlocks(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, "");
}

/**
 * Checks relative Markdown links in given markdown files.
 * Ignores external URLs, anchor-only links, and placeholder paths with `<...>`.
 */
export function findBrokenMarkdownLinks(baseDir, markdownFiles) {
  const broken = [];
  const linkRegex = /(?<!!)\[[^\]]+\]\(([^)]+)\)/g;

  for (const filePath of markdownFiles) {
    if (!fs.existsSync(filePath)) {
      continue;
    }
    const content = stripFencedCodeBlocks(fs.readFileSync(filePath, "utf8"));
    let match = linkRegex.exec(content);
    while (match !== null) {
      const rawTarget = match[1].trim().split(/\s+/)[0];
      const cleaned = rawTarget.replace(/^<|>$/g, "");
      if (
        !cleaned ||
        cleaned.startsWith("#") ||
        /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(cleaned) ||
        cleaned.includes("<") ||
        cleaned.includes(">")
      ) {
        match = linkRegex.exec(content);
        continue;
      }

      const targetPathOnly = cleaned.split("#")[0].split("?")[0];
      if (!targetPathOnly) {
        match = linkRegex.exec(content);
        continue;
      }

      const resolved = path.resolve(path.dirname(filePath), targetPathOnly);
      if (!fs.existsSync(resolved)) {
        broken.push({
          source: path.relative(baseDir, filePath),
          link: cleaned,
        });
      }
      match = linkRegex.exec(content);
    }
  }

  return broken;
}

function collectMarkdownFiles(dirPath, acc = []) {
  if (!fs.existsSync(dirPath)) {
    return acc;
  }
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") {
      continue;
    }
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectMarkdownFiles(full, acc);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      acc.push(full);
    }
  }
  return acc;
}

function checkSkillsFrontmatter(skillsDir) {
  if (!fs.existsSync(skillsDir)) {
    return { status: "FAIL", message: "Missing .agents/skills/ directory." };
  }
  const skillDirs = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const errors = [];
  for (const dirName of skillDirs) {
    const skillFile = path.join(skillsDir, dirName, "SKILL.md");
    if (!fs.existsSync(skillFile)) {
      errors.push(`${dirName}: missing SKILL.md`);
      continue;
    }
    const content = fs.readFileSync(skillFile, "utf8");
    const fm = content.match(/^---\n([\s\S]*?)\n---/);
    if (!fm) {
      errors.push(`${dirName}: missing YAML frontmatter`);
      continue;
    }
    const nameMatch = fm[1].match(/^name:\s*(.+)$/m);
    const descMatch = fm[1].match(/^description:/m);
    if (!nameMatch || nameMatch[1].trim() !== dirName) {
      errors.push(`${dirName}: frontmatter name mismatch`);
    }
    if (!descMatch) {
      errors.push(`${dirName}: missing description`);
    }
  }

  if (errors.length > 0) {
    return { status: "FAIL", message: `Skill validation failed: ${errors.join("; ")}` };
  }
  return { status: "PASS", message: `${skillDirs.length} skills valid (${skillDirs.join(", ")}).` };
}

function collectHookCommands(node, acc = []) {
  if (!node || typeof node !== "object") {
    return acc;
  }
  if (Array.isArray(node)) {
    for (const item of node) {
      collectHookCommands(item, acc);
    }
    return acc;
  }
  if (typeof node.command === "string") {
    acc.push(node.command);
  }
  for (const val of Object.values(node)) {
    if (val && typeof val === "object") {
      collectHookCommands(val, acc);
    }
  }
  return acc;
}

function checkHooks(agentsDir) {
  const hooksJsonPath = path.join(agentsDir, "hooks.json");
  if (!fs.existsSync(hooksJsonPath)) {
    return { status: "FAIL", message: "Missing .agents/hooks.json." };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(hooksJsonPath, "utf8"));
    const commands = collectHookCommands(parsed);
    if (commands.length === 0) {
      return { status: "WARN", message: "hooks.json has 0 hook commands configured." };
    }
    const workspaceRoot = path.dirname(agentsDir);
    const missing = [];
    for (const cmd of commands) {
      const parts = cmd.trim().split(/\s+/);
      const scriptArg = parts.find(
        (part) => part.endsWith(".mjs") || part.endsWith(".js") || part.endsWith(".sh"),
      );
      if (
        scriptArg &&
        !fs.existsSync(path.resolve(agentsDir, scriptArg)) &&
        !fs.existsSync(path.resolve(workspaceRoot, scriptArg))
      ) {
        missing.push(scriptArg);
      }
    }
    if (missing.length > 0) {
      return { status: "FAIL", message: `Hook scripts missing: ${missing.join(", ")}` };
    }
    return { status: "PASS", message: `hooks.json valid (${commands.length} lifecycle hooks verified).` };
  } catch (err) {
    return { status: "FAIL", message: `Invalid .agents/hooks.json: ${err.message}` };
  }
}

function checkMcpPlugins(agentsDir) {
  const pluginsDir = path.join(agentsDir, "plugins");
  if (!fs.existsSync(pluginsDir)) {
    return { status: "PASS", message: "No workspace MCP plugins configured (optional)." };
  }

  const pluginDirs = fs
    .readdirSync(pluginsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  if (pluginDirs.length === 0) {
    return { status: "PASS", message: "No workspace MCP plugins configured (optional)." };
  }

  const errors = [];
  let serverCount = 0;

  for (const dirName of pluginDirs) {
    const pluginRoot = path.join(pluginsDir, dirName);
    const pluginJson = path.join(pluginRoot, "plugin.json");
    if (!fs.existsSync(pluginJson)) {
      errors.push(`${dirName}: missing plugin.json`);
      continue;
    }
    const mcpConfigPath = path.join(pluginRoot, "mcp_config.json");
    if (!fs.existsSync(mcpConfigPath)) {
      continue;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(mcpConfigPath, "utf8"));
      const servers = parsed.mcpServers ?? {};
      for (const [serverName, cfg] of Object.entries(servers)) {
        serverCount += 1;
        if (cfg.command === "node" && Array.isArray(cfg.args) && typeof cfg.args[0] === "string") {
          const entryArg = cfg.args[0];
          const resolvedFromPluginCwd = path.resolve(pluginRoot, entryArg);
          if (!fs.existsSync(resolvedFromPluginCwd)) {
            errors.push(
              `${dirName}/${serverName}: entrypoint "${entryArg}" not found from plugin CWD (${pluginRoot})`,
            );
          }
        }
      }
    } catch (err) {
      errors.push(`${dirName}/mcp_config.json: invalid JSON (${err.message})`);
    }
  }

  if (errors.length > 0) {
    return { status: "FAIL", message: errors.join("; ") };
  }
  return {
    status: "PASS",
    message: `${pluginDirs.length} plugin(s), ${serverCount} MCP server entrypoint(s) verified from plugin CWD.`,
  };
}

function checkPureCodeBoundaries(absTarget, agentsDir) {
  const guardConfigPath = path.join(agentsDir, "guard-config.json");
  if (!fs.existsSync(guardConfigPath)) {
    return { status: "WARN", message: "No .agents/guard-config.json found (boundary guard uses defaults)." };
  }
  try {
    const cfg = JSON.parse(fs.readFileSync(guardConfigPath, "utf8"));
    const repos = Array.isArray(cfg.pureCodeRepos) ? cfg.pureCodeRepos : [];
    const violations = [];
    for (const repo of repos) {
      for (const forbidden of [".agents", "AGENTS.md", "docs"]) {
        if (fs.existsSync(path.join(absTarget, repo, forbidden))) {
          violations.push(`${repo}/${forbidden}`);
        }
      }
    }
    if (violations.length > 0) {
      return { status: "FAIL", message: `Pure-code boundary violations: ${violations.join(", ")}` };
    }
    return {
      status: "PASS",
      message:
        repos.length > 0
          ? `Pure-code boundary clean (${repos.join(", ")}).`
          : "guard-config.json valid (no pureCodeRepos configured).",
    };
  } catch (err) {
    return { status: "FAIL", message: `Invalid .agents/guard-config.json: ${err.message}` };
  }
}

export function runDoctor(targetDir, { coreRoot = CORE_ROOT } = {}) {
  const absTarget = path.resolve(targetDir);
  const absCore = path.resolve(coreRoot);
  const agentsDir = path.join(absTarget, ".agents");
  const checks = [];

  // 1. Node.js runtime version
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  checks.push({
    id: "runtime.node",
    status: nodeMajor >= 20 ? "PASS" : "FAIL",
    message: `Node.js v${process.versions.node} (requires >=20).`,
  });

  // 2. AGENTS.md presence & startup token budget
  const agentsMdPath = path.join(absTarget, "AGENTS.md");
  if (!fs.existsSync(agentsMdPath)) {
    checks.push({
      id: "overlay.agents_md",
      status: "FAIL",
      message: "Missing AGENTS.md at workspace root.",
    });
  } else {
    const lineCount = fs.readFileSync(agentsMdPath, "utf8").split("\n").length;
    checks.push({
      id: "overlay.agents_md",
      status: lineCount <= MAX_AGENTS_MD_LINES ? "PASS" : "WARN",
      message: `AGENTS.md has ${lineCount} lines (budget <= ${MAX_AGENTS_MD_LINES}).`,
    });
  }

  // 3. Sync metadata, version drift & local modification detection
  const coreVersion = readCoreVersion(absCore);
  const syncMetaPath = path.join(agentsDir, ".ai-core-sync.json");
  if (!fs.existsSync(syncMetaPath)) {
    checks.push({
      id: "core.sync_meta",
      status: "FAIL",
      message: "Missing .agents/.ai-core-sync.json (run `ai-core sync`).",
    });
  } else {
    const meta = JSON.parse(fs.readFileSync(syncMetaPath, "utf8"));
    const localEdits = detectLocalModifications(agentsDir);
    if (meta.version !== coreVersion) {
      checks.push({
        id: "core.sync_meta",
        status: "WARN",
        message: `Synced version v${meta.version} differs from core_infra_ai v${coreVersion}.`,
      });
    } else if (localEdits.length > 0) {
      checks.push({
        id: "core.sync_meta",
        status: "WARN",
        message: `v${meta.version} synced, but ${localEdits.length} managed file(s) modified locally.`,
      });
    } else {
      checks.push({
        id: "core.sync_meta",
        status: "PASS",
        message: `Synced cleanly at core_infra_ai v${meta.version} (0 local drift).`,
      });
    }
  }

  // 4. Skills frontmatter
  checks.push({ id: "core.skills", ...checkSkillsFrontmatter(path.join(agentsDir, "skills")) });

  // 5. Lifecycle Hooks
  checks.push({ id: "core.hooks", ...checkHooks(agentsDir) });

  // 6. MCP Plugin entrypoints (CWD-aware!)
  checks.push({ id: "plugins.mcp", ...checkMcpPlugins(agentsDir) });

  // 7. Pure-code repo boundaries
  checks.push({ id: "boundary.pure_code", ...checkPureCodeBoundaries(absTarget, agentsDir) });

  // 8. Markdown broken relative links in AGENTS.md & docs/
  const mdFiles = [
    ...(fs.existsSync(agentsMdPath) ? [agentsMdPath] : []),
    ...collectMarkdownFiles(path.join(absTarget, "docs")),
  ];
  const brokenLinks = findBrokenMarkdownLinks(absTarget, mdFiles);
  checks.push({
    id: "docs.links",
    status: brokenLinks.length === 0 ? "PASS" : "FAIL",
    message:
      brokenLinks.length === 0
        ? `All relative Markdown links valid across ${mdFiles.length} doc file(s).`
        : `Broken links (${brokenLinks.length}): ${brokenLinks.map((b) => `${b.source} -> ${b.link}`).join(", ")}`,
  });

  const summary = {
    pass: checks.filter((c) => c.status === "PASS").length,
    warn: checks.filter((c) => c.status === "WARN").length,
    fail: checks.filter((c) => c.status === "FAIL").length,
  };

  return {
    targetDir: absTarget,
    coreVersion,
    ok: summary.fail === 0,
    summary,
    checks,
  };
}
