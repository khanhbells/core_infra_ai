import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { evaluatePostEditLint } from "./post-edit-lint.mjs";
import { evaluatePreToolUse } from "./pre-tool-guard.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("pre-tool-guard", () => {
  it("blocks reading .env and private keys while allowing .env.example", () => {
    assert.equal(
      evaluatePreToolUse({
        toolCall: { name: "read_file", args: { Path: "/repo/ordering_at_table/.env" } },
      }).decision,
      "deny",
    );
    assert.equal(
      evaluatePreToolUse({
        toolCall: { name: "read_file", args: { Path: "/repo/.env.production" } },
      }).decision,
      "deny",
    );
    assert.equal(
      evaluatePreToolUse({
        toolCall: { name: "read_file", args: { Path: "/repo/server.key" } },
      }).decision,
      "deny",
    );
    assert.equal(
      evaluatePreToolUse({
        toolCall: { name: "read_file", args: { Path: "/repo/ordering_at_table/.env.example" } },
      }).decision,
      "allow",
    );
  });

  it("blocks editing generated docs/contracts and placing AI files inside configured pureCodeRepos", () => {
    const guardConfig = {
      pureCodeRepos: ["my_pure_repo"],
      generatedDirs: ["docs/contracts"],
    };

    assert.equal(
      evaluatePreToolUse(
        {
          toolCall: { name: "edit_file", args: { Path: "/ws/docs/contracts/db-schema.sql" } },
        },
        guardConfig,
      ).decision,
      "deny",
    );
    assert.equal(
      evaluatePreToolUse(
        {
          toolCall: { name: "write_file", args: { Path: "/ws/my_pure_repo/AGENTS.md" } },
        },
        guardConfig,
      ).decision,
      "deny",
    );
    assert.equal(
      evaluatePreToolUse(
        {
          toolCall: { name: "write_file", args: { Path: "/ws/my_pure_repo/.agents/hooks.json" } },
        },
        guardConfig,
      ).decision,
      "deny",
    );
    assert.equal(
      evaluatePreToolUse(
        {
          toolCall: { name: "edit_file", args: { Path: "/ws/my_pure_repo/apps/api/src/app.ts" } },
        },
        guardConfig,
      ).decision,
      "allow",
    );
  });

  it("blocks destructive shell commands and printing .env while allowing normal commands", () => {
    const blockedCommands = [
      "rm -rf /",
      "rm -rf ~",
      "git push --force origin main",
      "git push origin master -f",
      "git reset --hard HEAD~1",
      'psql -c "DROP TABLE orders;"',
      "cat ordering_at_table/.env",
      "head -n 5 .env.local",
    ];
    for (const cmd of blockedCommands) {
      const res = evaluatePreToolUse({
        toolCall: { name: "run_command", args: { CommandLine: cmd } },
      });
      assert.equal(res.decision, "deny", `Expected deny for: ${cmd}`);
    }

    const allowedCommands = [
      "pnpm --dir ordering_at_table check:all",
      "cat ordering_at_table/.env.example",
      "git -C ordering_at_table status",
      "rm -rf ordering_at_table/apps/api/dist",
    ];
    for (const cmd of allowedCommands) {
      const res = evaluatePreToolUse({
        toolCall: { name: "run_command", args: { CommandLine: cmd } },
      });
      assert.equal(res.decision, "allow", `Expected allow for: ${cmd}`);
    }
  });

  it("executes cleanly as a CLI hook via stdin/stdout JSON", () => {
    const hookScript = path.join(__dirname, "pre-tool-guard.mjs");
    const run = spawnSync(process.execPath, [hookScript], {
      input: JSON.stringify({
        toolCall: { name: "run_command", args: { CommandLine: "git push --force origin main" } },
      }),
      encoding: "utf8",
    });

    assert.equal(run.status, 0);
    const parsed = JSON.parse(run.stdout.trim());
    assert.equal(parsed.decision, "deny");
    assert.ok(parsed.reason.includes("main/master"));
  });
});

describe("post-edit-lint", () => {
  it("returns empty object when tool call errored or file is non-code", () => {
    assert.deepEqual(
      evaluatePostEditLint({
        error: "edit failed",
        toolCall: { name: "edit_file", args: { Path: "/tmp/a.ts" } },
      }),
      {},
    );
    assert.deepEqual(
      evaluatePostEditLint({
        toolCall: { name: "edit_file", args: { Path: path.join(__dirname, "hooks.json") } },
      }),
      {},
    );
  });

  it("catches explicit `any` violation in a real TypeScript file inside ordering_at_table", () => {
    const odtRoot = path.resolve(__dirname, "..", "..", "..", "ordering_at_table");
    if (!fs.existsSync(path.join(odtRoot, "biome.json"))) {
      return;
    }

    const tmpFile = path.join(odtRoot, "packages", "shared", "src", ".__hook_test_tmp__.ts");
    try {
      fs.writeFileSync(tmpFile, "export const badValue: any = 123;\n", "utf8");
      const result = evaluatePostEditLint({
        toolCall: { name: "write_file", args: { Path: tmpFile } },
      });
      assert.ok(typeof result.overwriteResult === "string");
      assert.ok(result.overwriteResult.includes("noExplicitAny"));

      // Fix the violation and confirm hook returns silent {}
      fs.writeFileSync(tmpFile, "export const goodValue: number = 123;\n", "utf8");
      const cleanResult = evaluatePostEditLint({
        toolCall: { name: "write_file", args: { Path: tmpFile } },
      });
      assert.deepEqual(cleanResult, {});
    } finally {
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    }
  });

  it("ignores files outside any Biome project cleanly", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hook-test-"));
    const tmpFile = path.join(tmpDir, "demo.ts");
    try {
      fs.writeFileSync(tmpFile, "export const x: any = 1;\n", "utf8");
      assert.deepEqual(
        evaluatePostEditLint({ toolCall: { name: "write_file", args: { Path: tmpFile } } }),
        {},
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
