/**
 * Sync & Rollback operations with checksum drift detection and automatic backup snapshots.
 */
import fs from "node:fs";
import path from "node:path";
import {
  CORE_ROOT,
  SYNC_MODULES,
  buildManagedFilePlan,
  copyFileEnsuringDir,
  formatBackupId,
  readCoreVersion,
  sha256File,
  walkFiles,
} from "./utils.mjs";

const MANAGED_DIRS = ["skills", "agents", "workflows", "templates", "hooks"];
const MANAGED_SINGLE_FILES = ["precedence.md", "hooks.json", ".ai-core-sync.json"];

function readSyncMeta(agentsDir) {
  const metaPath = path.join(agentsDir, ".ai-core-sync.json");
  if (!fs.existsSync(metaPath)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(metaPath, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Detects managed files inside targetDir/.agents/ that were manually modified
 * compared to the checksums recorded at the previous sync.
 */
export function detectLocalModifications(agentsDir) {
  const meta = readSyncMeta(agentsDir);
  if (!meta?.checksums || typeof meta.checksums !== "object") {
    return [];
  }

  const modified = [];
  for (const [relDest, expectedHash] of Object.entries(meta.checksums)) {
    const absPath = path.join(agentsDir, relDest);
    if (!fs.existsSync(absPath)) {
      modified.push({ file: relDest, reason: "deleted" });
      continue;
    }
    const currentHash = sha256File(absPath);
    if (currentHash !== expectedHash) {
      modified.push({ file: relDest, reason: "modified" });
    }
  }
  return modified;
}

/**
 * Snapshots currently installed managed files into .agents/.backups/<snapshotId>/
 * before overwriting so rollback is always lossless.
 */
function createBackupSnapshot(agentsDir) {
  const hasExisting =
    MANAGED_DIRS.some((d) => fs.existsSync(path.join(agentsDir, d))) ||
    MANAGED_SINGLE_FILES.some((f) => fs.existsSync(path.join(agentsDir, f)));
  if (!hasExisting) {
    return null;
  }

  const snapshotId = formatBackupId();
  const backupDir = path.join(agentsDir, ".backups", snapshotId);
  fs.mkdirSync(backupDir, { recursive: true });

  for (const dirName of MANAGED_DIRS) {
    const srcDir = path.join(agentsDir, dirName);
    if (!fs.existsSync(srcDir)) {
      continue;
    }
    for (const rel of walkFiles(srcDir, { excludeTests: false })) {
      copyFileEnsuringDir(path.join(srcDir, rel), path.join(backupDir, dirName, rel));
    }
  }

  for (const fileName of MANAGED_SINGLE_FILES) {
    const srcFile = path.join(agentsDir, fileName);
    if (fs.existsSync(srcFile)) {
      copyFileEnsuringDir(srcFile, path.join(backupDir, fileName));
    }
  }

  // Keep at most the 5 newest backups to prevent disk bloat
  const backupsRoot = path.join(agentsDir, ".backups");
  const allSnapshots = fs
    .readdirSync(backupsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  while (allSnapshots.length > 5) {
    const oldest = allSnapshots.shift();
    fs.rmSync(path.join(backupsRoot, oldest), { recursive: true, force: true });
  }

  return snapshotId;
}

/**
 * Syncs Core modules into <targetDir>/.agents/ while never touching project-owned overlays.
 */
export function runSync(
  targetDir,
  { coreRoot = CORE_ROOT, dryRun = false, force = false } = {},
) {
  const absTarget = path.resolve(targetDir);
  const absCore = path.resolve(coreRoot);

  if (absTarget === absCore) {
    throw new Error("Cannot sync core_infra_ai into itself.");
  }
  if (!fs.existsSync(absTarget)) {
    throw new Error(`Target directory does not exist: ${absTarget}`);
  }

  const version = readCoreVersion(absCore);
  const agentsDir = path.join(absTarget, ".agents");
  const plan = buildManagedFilePlan(absCore);
  const localChanges = detectLocalModifications(agentsDir);

  if (localChanges.length > 0 && !force && !dryRun) {
    const list = localChanges.map((c) => `  - .agents/${c.file} (${c.reason})`).join("\n");
    throw new Error(
      `Local edits detected in Core-managed files:\n${list}\nRe-run with --force to overwrite (a backup snapshot will still be saved).`,
    );
  }

  const summary = {
    version,
    targetDir: absTarget,
    agentsDir,
    dryRun,
    fileCount: plan.length,
    localChanges,
    backupId: null,
  };

  if (dryRun) {
    return {
      ...summary,
      files: plan.map((item) => `.agents/${item.relDest}`),
    };
  }

  fs.mkdirSync(agentsDir, { recursive: true });
  summary.backupId = createBackupSnapshot(agentsDir);

  // Clean managed subdirectories to remove orphaned files from older versions
  for (const dirName of MANAGED_DIRS) {
    fs.rmSync(path.join(agentsDir, dirName), { recursive: true, force: true });
    fs.mkdirSync(path.join(agentsDir, dirName), { recursive: true });
  }

  const checksums = {};
  for (const item of plan) {
    const destPath = path.join(agentsDir, item.relDest);
    copyFileEnsuringDir(item.srcPath, destPath, { executable: item.executable });
    checksums[item.relDest] = sha256File(destPath);
  }

  const meta = {
    source: "core_infra_ai",
    version,
    syncedAt: new Date().toISOString(),
    modules: SYNC_MODULES,
    checksums,
  };
  fs.writeFileSync(
    path.join(agentsDir, ".ai-core-sync.json"),
    `${JSON.stringify(meta, null, 2)}\n`,
    "utf8",
  );

  return summary;
}

/**
 * Lists available rollback snapshots in <targetDir>/.agents/.backups/.
 */
export function listBackups(targetDir) {
  const backupsRoot = path.join(path.resolve(targetDir), ".agents", ".backups");
  if (!fs.existsSync(backupsRoot)) {
    return [];
  }
  return fs
    .readdirSync(backupsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .reverse();
}

/**
 * Restores Core-managed files from a backup snapshot.
 */
export function runRollback(targetDir, { snapshotId = "" } = {}) {
  const absTarget = path.resolve(targetDir);
  const agentsDir = path.join(absTarget, ".agents");
  const snapshots = listBackups(absTarget);

  if (snapshots.length === 0) {
    throw new Error(`No backup snapshots found in ${path.join(agentsDir, ".backups")}`);
  }

  const chosen = snapshotId || snapshots[0];
  const backupDir = path.join(agentsDir, ".backups", chosen);
  if (!fs.existsSync(backupDir)) {
    throw new Error(`Backup snapshot not found: ${chosen} (available: ${snapshots.join(", ")})`);
  }

  for (const dirName of MANAGED_DIRS) {
    fs.rmSync(path.join(agentsDir, dirName), { recursive: true, force: true });
    const srcDir = path.join(backupDir, dirName);
    if (fs.existsSync(srcDir)) {
      for (const rel of walkFiles(srcDir, { excludeTests: false })) {
        const dest = path.join(agentsDir, dirName, rel);
        copyFileEnsuringDir(path.join(srcDir, rel), dest, {
          executable: dest.endsWith(".mjs") && (dirName === "hooks" || dest.endsWith("worktree.mjs")),
        });
      }
    }
  }

  for (const fileName of MANAGED_SINGLE_FILES) {
    const srcFile = path.join(backupDir, fileName);
    const destFile = path.join(agentsDir, fileName);
    if (fs.existsSync(srcFile)) {
      copyFileEnsuringDir(srcFile, destFile);
    } else if (fs.existsSync(destFile)) {
      fs.rmSync(destFile, { force: true });
    }
  }

  const restoredMeta = readSyncMeta(agentsDir);
  return {
    targetDir: absTarget,
    restoredSnapshot: chosen,
    restoredVersion: restoredMeta?.version ?? "unknown",
  };
}

