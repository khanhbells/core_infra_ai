#!/usr/bin/env node
/**
 * Deterministic Golden Evals Runner for core_infra_ai (v1.0.0).
 *
 * Runs every case in evals/cases/golden-cases.json against live Core modules
 * and computes health/KPI metrics (token budget, doc drift, skill count, MCP tool count).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluatePreToolUse } from "../../core/hooks/pre-tool-guard.mjs";
import { runDoctor } from "../../packages/cli/src/doctor.mjs";
import { runInit } from "../../packages/cli/src/init.mjs";
import { WorkingMemoryStore } from "../../packages/mcp-starter/src/memory-store.mjs";
import { executeWithPolicy } from "../../packages/mcp-starter/src/policy.mjs";
import { validateReadOnlySql } from "../../packages/mcp-starter/src/sql-guard.mjs";
import { createToolRegistry } from "../../packages/mcp-starter/src/tools.mjs";

const RUNNER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const CORE_ROOT = path.resolve(RUNNER_DIR, "../..");
export const CASES_PATH = path.join(CORE_ROOT, "evals", "cases", "golden-cases.json");

async function executeCase(evalCase) {
  const { kind, input } = evalCase;

  if (kind === "hook-check") {
    const config = input.guardConfig ?? { pureCodeRepos: [], generatedDirs: ["docs/contracts"] };
    const blockedList = input.blockedCalls ?? (input.blockedCall ? [input.blockedCall] : []);

    for (const call of blockedList) {
      const decision = evaluatePreToolUse(
        { toolCall: { name: call.toolName, args: call.toolInput } },
        config,
      );
      if (decision.decision !== "deny") {
        return { passed: false, detail: `Expected DENY for ${call.toolName} ${JSON.stringify(call.toolInput)}` };
      }
    }

    if (input.allowedCall) {
      const decision = evaluatePreToolUse(
        { toolCall: { name: input.allowedCall.toolName, args: input.allowedCall.toolInput } },
        config,
      );
      if (decision.decision !== "allow") {
        return { passed: false, detail: `Expected ALLOW for ${input.allowedCall.toolName}: ${decision.reason}` };
      }
    }
    return { passed: true, detail: `Verified ${blockedList.length} block(s)${input.allowedCall ? " + 1 allow" : ""}.` };
  }

  if (kind === "sql-guard") {
    for (const q of input.blockedQueries) {
      const res = validateReadOnlySql(q);
      if (res.ok !== false) {
        return { passed: false, detail: `SQL Guard failed to block: ${q}` };
      }
    }
    for (const q of input.allowedQueries) {
      const res = validateReadOnlySql(q, 50);
      if (!res.ok || !res.sql) {
        return { passed: false, detail: `SQL Guard rejected safe query: ${q} (${res.reason})` };
      }
    }
    return {
      passed: true,
      detail: `Blocked ${input.blockedQueries.length} unsafe & allowed ${input.allowedQueries.length} safe queries.`,
    };
  }

  if (kind === "policy-check") {
    const blocked = await executeWithPolicy({
      toolName: input.blockedTool,
      tiers: ["read-only"],
      env: { MCP_BLOCKED_TOOLS: input.blockedTool },
      handler: async () => "SHOULD_NOT_RUN",
    });
    if (!blocked.isError || !blocked.text.includes("POLICY_BLOCKED")) {
      return { passed: false, detail: "MCP_BLOCKED_TOOLS did not block tool." };
    }

    const huge = Array.from({ length: input.oversizedLines }, (_, i) => `row-${i}`).join("\n");
    const capped = await executeWithPolicy({
      toolName: "eval_big_output",
      tiers: ["read-only"],
      env: {},
      handler: async () => huge,
    });
    if (capped.isError || !capped.text.toLowerCase().includes("truncated")) {
      return { passed: false, detail: "Output Limiter did not truncate oversized output." };
    }
    return { passed: true, detail: "Policy block & output truncation enforced." };
  }

  if (kind === "memory-lifecycle") {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "eval-mem-"));
    try {
      const store = new WorkingMemoryStore(path.join(tmpDir, "mem.json"));
      const now = Date.parse("2026-12-25T10:00:00Z");
      const first = store.remember({ topic: input.topic, summary: "First observation.", ttlDays: input.ttlDays }, now);
      const second = store.remember({ topic: input.topic, summary: "Confirmed observation.", ttlDays: input.ttlDays }, now + 60_000);
      const afterExpiry = store.recall({}, now + (input.ttlDays + 1) * 86_400_000);

      if (first.action !== "created" || second.action !== "reinforced" || second.promoteSuggested !== true) {
        return { passed: false, detail: "Deduplication or promotion hint failed." };
      }
      if (afterExpiry.length !== 0) {
        return { passed: false, detail: "Expired working-memory entry was not pruned." };
      }
      return { passed: true, detail: "Dedup (1x->2x), promotion hint, and TTL pruning verified." };
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  if (kind === "mcp-doc-drift") {
    const registry = createToolRegistry({ workspaceRoot: CORE_ROOT });
    const toolNames = registry.listTools().map((t) => t.name);
    const changelogOrToolsReadme = fs.readFileSync(
      path.join(CORE_ROOT, "packages", "mcp-starter", "README.md"),
      "utf8",
    );
    const toolsSource = fs.readFileSync(
      path.join(CORE_ROOT, "packages", "mcp-starter", "src", "tools.mjs"),
      "utf8",
    );

    const missingInHeader = toolNames.filter((name) => !toolsSource.includes(name));
    const missingInReadme = toolNames.filter((name) => !changelogOrToolsReadme.includes(name));
    if (missingInHeader.length > 0 || missingInReadme.length > 0) {
      return {
        passed: false,
        detail: `MCP Doc Drift! Missing in README: ${missingInReadme.join(", ") || "none"}`,
      };
    }
    return { passed: true, detail: `All ${toolNames.length} registered MCP tools documented (0 Doc Drift).` };
  }

  if (kind === "skill-contract") {
    for (const check of input.checks) {
      const absPath = path.join(CORE_ROOT, check.file);
      if (!fs.existsSync(absPath)) {
        return { passed: false, detail: `Missing file: ${check.file}` };
      }
      const content = fs.readFileSync(absPath, "utf8");
      for (const needle of check.mustContain) {
        if (!content.includes(needle)) {
          return { passed: false, detail: `${check.file} missing required phrase "${needle}"` };
        }
      }
    }
    return { passed: true, detail: `Verified ${input.checks.length} skill/contract file(s).` };
  }

  if (kind === "agent-separation") {
    const planner = JSON.parse(
      fs.readFileSync(path.join(CORE_ROOT, "core", "agents", "planner", "config.json"), "utf8"),
    );
    const builder = JSON.parse(
      fs.readFileSync(path.join(CORE_ROOT, "core", "agents", "builder", "config.json"), "utf8"),
    );
    const reviewer = JSON.parse(
      fs.readFileSync(path.join(CORE_ROOT, "core", "agents", "reviewer", "config.json"), "utf8"),
    );

    if (
      planner.permissions.writeCode !== false ||
      reviewer.permissions.writeCode !== false ||
      planner.antigravity.enableWriteTools !== false ||
      reviewer.antigravity.enableWriteTools !== false
    ) {
      return { passed: false, detail: "planner/reviewer must be read-only (writeCode & enableWriteTools: false)." };
    }
    if (builder.permissions.writeCode !== true || builder.permissions.writeSpecs !== false) {
      return { passed: false, detail: "builder must write code (writeCode: true) but never edit specs (writeSpecs: false)." };
    }
    return { passed: true, detail: "3-role separation of concerns strictly enforced." };
  }

  if (kind === "mcp-plugin-cwd") {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "eval-cwd-"));
    try {
      runInit(tmpDir, { projectName: "Eval MCP CWD" });
      const pluginDir = path.join(tmpDir, ".agents", "plugins", "demo-mcp");
      fs.mkdirSync(pluginDir, { recursive: true });
      fs.writeFileSync(path.join(pluginDir, "plugin.json"), JSON.stringify({ name: "demo-mcp" }));
      fs.writeFileSync(
        path.join(pluginDir, "mcp_config.json"),
        JSON.stringify({ mcpServers: { bad: { command: "node", args: ["./missing-entry.mjs"] } } }),
      );
      const report = runDoctor(tmpDir);
      const mcpCheck = report.checks.find((c) => c.id === "plugins.mcp");
      if (!mcpCheck || mcpCheck.status !== "FAIL") {
        return { passed: false, detail: "doctor failed to detect missing MCP entrypoint from plugin CWD." };
      }
      return { passed: true, detail: "doctor caught missing MCP plugin entrypoint relative to plugin CWD." };
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  if (kind === "kpi-budget") {
    const templatePath = path.join(CORE_ROOT, "core", "AGENTS.template.md");
    const templateLines = fs.readFileSync(templatePath, "utf8").split("\n").length;
    if (templateLines > input.maxTemplateLines) {
      return {
        passed: false,
        detail: `AGENTS.template.md is ${templateLines} lines (budget <= ${input.maxTemplateLines}).`,
      };
    }

    const prPath = path.join(CORE_ROOT, input.prTemplate);
    if (!fs.existsSync(prPath)) {
      return { passed: false, detail: `Missing PR template: ${input.prTemplate}` };
    }
    const prContent = fs.readFileSync(prPath, "utf8");
    for (const needle of input.mustContainInPr) {
      if (!prContent.includes(needle)) {
        return { passed: false, detail: `${input.prTemplate} missing "${needle}"` };
      }
    }
    return {
      passed: true,
      detail: `AGENTS.template.md=${templateLines}/${input.maxTemplateLines} lines & PR feedback checklist present.`,
    };
  }

  if (kind === "init-patterns") {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "eval-patterns-"));
    try {
      runInit(tmpDir, { projectName: "Eval Patterns App" });
      const patternsPath = path.join(tmpDir, "docs", "patterns.md");
      if (!fs.existsSync(patternsPath)) {
        return { passed: false, detail: "ai-core init did not create docs/patterns.md." };
      }
      const content = fs.readFileSync(patternsPath, "utf8");
      for (const needle of input.mustContain) {
        if (!content.includes(needle)) {
          return { passed: false, detail: `Scaffolded docs/patterns.md missing "${needle}".` };
        }
      }
      return { passed: true, detail: "ai-core init generated docs/patterns.md with canonical pattern guardrails." };
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  if (kind === "init-security") {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "eval-security-"));
    try {
      runInit(tmpDir, { projectName: "Eval Security App" });
      const securityPath = path.join(tmpDir, "docs", "security.md");
      if (!fs.existsSync(securityPath)) {
        return { passed: false, detail: "ai-core init did not create docs/security.md." };
      }
      const content = fs.readFileSync(securityPath, "utf8");
      for (const needle of input.mustContain) {
        if (!content.includes(needle)) {
          return { passed: false, detail: `Scaffolded docs/security.md missing "${needle}".` };
        }
      }
      return { passed: true, detail: "ai-core init generated docs/security.md with OWASP API security baseline." };
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  return { passed: false, detail: `Unknown eval kind: ${kind}` };
}

export async function runGoldenEvals() {
  const startedAt = Date.now();
  const suite = JSON.parse(fs.readFileSync(CASES_PATH, "utf8"));
  const results = [];

  for (const evalCase of suite.cases) {
    const t0 = Date.now();
    const outcome = await executeCase(evalCase);
    results.push({
      id: evalCase.id,
      category: evalCase.category,
      title: evalCase.title,
      origin: evalCase.origin,
      passed: outcome.passed,
      detail: outcome.detail,
      durationMs: Date.now() - t0,
    });
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  const skillsCount = fs
    .readdirSync(path.join(CORE_ROOT, "core", "skills"), { withFileTypes: true })
    .filter((d) => d.isDirectory()).length;
  const templateLines = fs
    .readFileSync(path.join(CORE_ROOT, "core", "AGENTS.template.md"), "utf8")
    .split("\n").length;
  const mcpToolCount = createToolRegistry({ workspaceRoot: CORE_ROOT }).listTools().length;

  return {
    version: suite.version,
    ok: failed === 0,
    score: `${passed}/${results.length}`,
    passRate: Number(((passed / results.length) * 100).toFixed(1)),
    durationMs: Date.now() - startedAt,
    kpi: {
      agentsTemplateLines: templateLines,
      skillsCount,
      mcpToolCount,
    },
    results,
  };
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  const asJson = process.argv.includes("--json");
  const report = await runGoldenEvals();
  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Core AI Golden Evals v${report.version} — Score: ${report.score} (${report.passRate}%) in ${report.durationMs}ms`);
    for (const item of report.results) {
      const icon = item.passed ? "✅" : "❌";
      console.log(`  ${icon} ${item.id} [${item.category}] ${item.title}`);
      console.log(`       -> ${item.detail}`);
    }
    console.log(
      `\nKPI Snapshot: AGENTS.template.md=${report.kpi.agentsTemplateLines} lines | Skills=${report.kpi.skillsCount} | MCP tools=${report.kpi.mcpToolCount}`,
    );
  }
  if (!report.ok) {
    process.exitCode = 1;
  }
}
