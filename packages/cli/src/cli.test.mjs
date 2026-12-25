import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { runDoctor } from "./doctor.mjs";
import { runInit } from "./init.mjs";
import { listBackups, runRollback, runSync } from "./sync.mjs";

function makeTempWorkspace(prefix = "ai-core-cli-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

describe("ai-core CLI (init, sync, doctor, rollback)", () => {
  it("initializes a brand-new project in one command and passes doctor 100%", () => {
    const tmpDir = makeTempWorkspace();
    try {
      const initResult = runInit(tmpDir, {
        projectName: "Demo App",
        pureCodeRepo: "app_code",
      });

      assert.equal(initResult.dryRun, false);
      assert.ok(fs.existsSync(path.join(tmpDir, "AGENTS.md")));
      assert.ok(fs.existsSync(path.join(tmpDir, "docs", "architecture.md")));
      assert.ok(fs.existsSync(path.join(tmpDir, "docs", "glossary.md")));
      assert.ok(fs.existsSync(path.join(tmpDir, ".agents", "guard-config.json")));
      assert.ok(fs.existsSync(path.join(tmpDir, ".agents", ".ai-core-sync.json")));

      // Pure-code repo dir exists and is clean
      fs.mkdirSync(path.join(tmpDir, "app_code"), { recursive: true });

      const report = runDoctor(tmpDir);
      assert.equal(report.ok, true, JSON.stringify(report.checks, null, 2));
      assert.equal(report.summary.fail, 0);
      assert.equal(report.summary.warn, 0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("never overwrites project-owned files on re-init or sync, detects local edits, backs up, and rolls back", () => {
    const tmpDir = makeTempWorkspace();
    try {
      runInit(tmpDir, { projectName: "Preserve Test" });

      // Customize project-owned AGENTS.md
      const customAgentsContent = "# Custom Project AGENTS\nDo not touch me.\n";
      fs.writeFileSync(path.join(tmpDir, "AGENTS.md"), customAgentsContent, "utf8");

      // Re-init preserves AGENTS.md
      const reInit = runInit(tmpDir, { projectName: "Ignored" });
      assert.ok(reInit.skipped.includes("AGENTS.md"));
      assert.equal(fs.readFileSync(path.join(tmpDir, "AGENTS.md"), "utf8"), customAgentsContent);

      // Tamper with a Core-managed file
      const managedFile = path.join(tmpDir, ".agents", "precedence.md");
      const originalContent = fs.readFileSync(managedFile, "utf8");
      const localTamper = `${originalContent}\n<!-- local edit -->\n`;
      fs.writeFileSync(managedFile, localTamper, "utf8");

      // Dry-run reports local modification without mutating
      const dry = runSync(tmpDir, { dryRun: true });
      assert.equal(dry.localChanges.length, 1);
      assert.equal(dry.localChanges[0].file, "precedence.md");

      // Regular sync refuses to clobber local edit unless --force
      assert.throws(() => runSync(tmpDir), /Local edits detected/);

      // Forced sync backs up the edited state and restores clean Core file
      const forced = runSync(tmpDir, { force: true });
      assert.ok(forced.backupId);
      assert.equal(fs.readFileSync(managedFile, "utf8"), originalContent);
      assert.ok(listBackups(tmpDir).includes(forced.backupId));

      // Rollback restores the pre-sync snapshot (including local edit)
      const rolled = runRollback(tmpDir, { snapshotId: forced.backupId });
      assert.equal(rolled.restoredSnapshot, forced.backupId);
      assert.equal(fs.readFileSync(managedFile, "utf8"), localTamper);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("doctor catches broken MCP plugin CWD entrypoints, broken markdown links, and pure-code violations", () => {
    const tmpDir = makeTempWorkspace();
    try {
      runInit(tmpDir, { projectName: "Broken Check", pureCodeRepo: "pure_app" });

      // 1. Simulate the exact Phase 5 plugin CWD bug
      const pluginDir = path.join(tmpDir, ".agents", "plugins", "bad-mcp");
      fs.mkdirSync(pluginDir, { recursive: true });
      fs.writeFileSync(path.join(pluginDir, "plugin.json"), JSON.stringify({ name: "bad-mcp" }));
      fs.writeFileSync(
        path.join(pluginDir, "mcp_config.json"),
        JSON.stringify({
          mcpServers: {
            broken: { command: "node", args: ["./does-not-exist/server.mjs"] },
          },
        }),
      );

      // 2. Introduce broken markdown link in docs/gotchas.md
      fs.appendFileSync(path.join(tmpDir, "docs", "gotchas.md"), "\nSee [missing](./no-such-file.md).\n");

      // 3. Introduce pure-code boundary violation
      fs.mkdirSync(path.join(tmpDir, "pure_app", ".agents"), { recursive: true });

      const report = runDoctor(tmpDir);
      assert.equal(report.ok, false);
      const failedIds = report.checks.filter((c) => c.status === "FAIL").map((c) => c.id);
      assert.ok(failedIds.includes("plugins.mcp"), `Expected plugins.mcp FAIL, got ${failedIds}`);
      assert.ok(failedIds.includes("docs.links"), `Expected docs.links FAIL, got ${failedIds}`);
      assert.ok(failedIds.includes("boundary.pure_code"), `Expected boundary.pure_code FAIL, got ${failedIds}`);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

