#!/usr/bin/env node
/**
 * `ai-core` CLI (core_infra_ai v1.0.0)
 *
 * Usage:
 *   ai-core init <target-dir> [--project-name "..."] [--pure-code-repo <name>] [--dry-run]
 *   ai-core sync <target-dir> [--dry-run] [--force]
 *   ai-core doctor <target-dir> [--json]
 *   ai-core rollback <target-dir> [--snapshot <id>] [--list]
 */
import { runDoctor } from "../src/doctor.mjs";
import { runInit } from "../src/init.mjs";
import { listBackups, runRollback, runSync } from "../src/sync.mjs";
import { readCoreVersion } from "../src/utils.mjs";

function parseCli(argv) {
  const [command, ...rest] = argv;
  const positionals = [];
  const flags = {};

  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (token === "--dry-run" || token === "--force" || token === "--json" || token === "--list") {
      flags[token.slice(2)] = true;
    } else if (token.startsWith("--") && rest[i + 1] && !rest[i + 1].startsWith("--")) {
      flags[token.slice(2)] = rest[i + 1];
      i += 1;
    } else {
      positionals.push(token);
    }
  }

  return { command, targetDir: positionals[0] ?? ".", flags };
}

function printHelp() {
  const version = readCoreVersion();
  console.log(`ai-core v${version} — Core AI Infrastructure CLI

Commands:
  init <dir>       Bootstrap a new project (AGENTS.md, docs/, guard-config.json) + sync Core
                   Options: --project-name <name>, --pure-code-repo <dir>, --dry-run
  sync <dir>       Sync Core modules to <dir>/.agents/ with automatic backup snapshot
                   Options: --dry-run, --force
  doctor <dir>     Run health, token-budget, hooks, MCP CWD, boundary, and doc-link checks
                   Options: --json
  rollback <dir>   Restore <dir>/.agents/ from a backup snapshot
                   Options: --list, --snapshot <id>`);
}

function main() {
  const { command, targetDir, flags } = parseCli(process.argv.slice(2));

  if (!command || command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  if (command === "--version" || command === "-v") {
    console.log(readCoreVersion());
    return;
  }

  try {
    if (command === "init") {
      const result = runInit(targetDir, {
        projectName: flags["project-name"] ?? "",
        pureCodeRepo: flags["pure-code-repo"] ?? "",
        dryRun: Boolean(flags["dry-run"]),
      });
      if (flags.json) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }
      const mode = result.dryRun ? "[DRY-RUN] " : "";
      console.log(`${mode}Initialized "${result.projectName}" at ${result.targetDir}`);
      if (result.created.length > 0) {
        console.log(`  Created: ${result.created.join(", ")}`);
      }
      if (result.skipped.length > 0) {
        console.log(`  Preserved existing: ${result.skipped.join(", ")}`);
      }
      console.log(`  Core synced: v${result.sync.version} (${result.sync.fileCount} managed files)`);
      return;
    }

    if (command === "sync") {
      const result = runSync(targetDir, {
        dryRun: Boolean(flags["dry-run"]),
        force: Boolean(flags.force),
      });
      if (flags.json) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }
      if (result.dryRun) {
        console.log(`[DRY-RUN] Would sync core_infra_ai v${result.version} -> ${result.agentsDir} (${result.fileCount} files)`);
        if (result.localChanges.length > 0) {
          console.log(`  Local edits detected (${result.localChanges.length}):`);
          for (const c of result.localChanges) {
            console.log(`    - .agents/${c.file} (${c.reason})`);
          }
        }
        return;
      }
      console.log(`✅ Synced core_infra_ai v${result.version} -> ${result.agentsDir} (${result.fileCount} files)`);
      if (result.backupId) {
        console.log(`   Backup snapshot: .agents/.backups/${result.backupId}`);
      }
      return;
    }

    if (command === "rollback") {
      if (flags.list) {
        const snapshots = listBackups(targetDir);
        if (snapshots.length === 0) {
          console.log("No backup snapshots found.");
        } else {
          console.log("Available backup snapshots (newest first):");
          for (const id of snapshots) {
            console.log(`  - ${id}`);
          }
        }
        return;
      }
      const result = runRollback(targetDir, { snapshotId: flags.snapshot ?? "" });
      console.log(`✅ Rolled back ${result.targetDir}/.agents/ to snapshot ${result.restoredSnapshot} (v${result.restoredVersion})`);
      return;
    }

    if (command === "doctor") {
      const report = runDoctor(targetDir);
      if (flags.json) {
        console.log(JSON.stringify(report, null, 2));
        if (!report.ok) process.exitCode = 1;
        return;
      }
      console.log(`ai-core doctor (core v${report.coreVersion}) — ${report.targetDir}`);
      for (const check of report.checks) {
        const icon = check.status === "PASS" ? "✅" : check.status === "WARN" ? "⚠️" : "❌";
        console.log(`  ${icon} [${check.status}] ${check.id}: ${check.message}`);
      }
      console.log(
        `\nSummary: ${report.summary.pass} pass, ${report.summary.warn} warn, ${report.summary.fail} fail`,
      );
      if (!report.ok) {
        process.exitCode = 1;
      }
      return;
    }

    console.error(`Unknown command: ${command}`);
    printHelp();
    process.exitCode = 1;
  } catch (err) {
    console.error(`❌ Error: ${err.message}`);
    process.exitCode = 1;
  }
}

main();

