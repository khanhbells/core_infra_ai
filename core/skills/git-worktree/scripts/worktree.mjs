#!/usr/bin/env node
/**
 * Safe Git Worktree Manager for Parallel Agent Execution (core_infra_ai v0.3.0)
 *
 * Subcommands:
 *   create --repo <path> --name <slug> [--base <ref>] [--branch <name>] [--root <dir>] [--json]
 *   list   --repo <path> [--json]
 *   remove --repo <path> --name <slug> [--root <dir>] [--delete-branch] [--force] [--json]
 *   prune  --repo <path> [--json]
 *
 * Default worktree path: <parent-of-repo>/.worktrees/<repo-name>/<slug>
 * Keeps the target Git repository strictly clean (never nests worktrees inside it).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SLUG_PATTERN = /^[a-z0-9][a-z0-9._-]{0,48}$/;

function runGit(repoPath, gitArgs) {
  try {
    return execFileSync("git", ["-C", repoPath, ...gitArgs], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trimEnd();
  } catch (error) {
    const stderr = error?.stderr ? String(error.stderr).trim() : "";
    const stdout = error?.stdout ? String(error.stdout).trim() : "";
    const detail = stderr || stdout || error.message;
    throw new Error(`git ${gitArgs.join(" ")} failed: ${detail}`);
  }
}

export function resolveRepoRoot(repoInput) {
  if (!repoInput) {
    throw new Error("Missing required option: --repo <path>");
  }
  const absInput = path.resolve(repoInput);
  if (!fs.existsSync(absInput)) {
    throw new Error(`Repository path does not exist: ${absInput}`);
  }
  const topLevel = runGit(absInput, ["rev-parse", "--show-toplevel"]);
  return fs.realpathSync(topLevel);
}

export function validateSlug(slug) {
  if (!slug || !SLUG_PATTERN.test(slug)) {
    throw new Error(
      `Invalid worktree name "${slug ?? ""}". Use 1-49 chars matching ^[a-z0-9][a-z0-9._-]{0,48}$ (lowercase, no spaces/slashes).`,
    );
  }
  if (slug === "." || slug === ".." || slug.includes("..")) {
    throw new Error(`Invalid worktree name "${slug}": cannot contain "..".`);
  }
  return slug;
}

export function computeWorktreePath(repoRoot, slug, customRoot) {
  const cleanSlug = validateSlug(slug);
  const repoName = path.basename(repoRoot);
  const baseRoot = customRoot
    ? path.resolve(customRoot)
    : path.join(path.dirname(repoRoot), ".worktrees", repoName);
  const targetPath = path.resolve(baseRoot, cleanSlug);

  // Prevent nesting a worktree inside the Git repository itself
  const relToRepo = path.relative(repoRoot, targetPath);
  if (relToRepo === "" || (!relToRepo.startsWith("..") && !path.isAbsolute(relToRepo))) {
    throw new Error(
      `Refusing to create worktree inside the repository itself (${targetPath}). Choose a --root outside ${repoRoot}.`,
    );
  }

  return targetPath;
}

export function parseWorktreeListPorcelain(rawOutput) {
  if (!rawOutput.trim()) {
    return [];
  }
  const entries = [];
  const blocks = rawOutput.trim().split(/\n\n+/);
  for (const block of blocks) {
    const entry = {
      path: "",
      head: "",
      branch: null,
      detached: false,
      bare: false,
      locked: false,
      prunable: false,
    };
    for (const line of block.split("\n")) {
      if (line.startsWith("worktree ")) {
        entry.path = line.slice("worktree ".length).trim();
      } else if (line.startsWith("HEAD ")) {
        entry.head = line.slice("HEAD ".length).trim();
      } else if (line.startsWith("branch ")) {
        entry.branch = line.slice("branch ".length).trim().replace(/^refs\/heads\//, "");
      } else if (line === "detached") {
        entry.detached = true;
      } else if (line === "bare") {
        entry.bare = true;
      } else if (line.startsWith("locked")) {
        entry.locked = true;
      } else if (line.startsWith("prunable")) {
        entry.prunable = true;
      }
    }
    if (entry.path) {
      entries.push(entry);
    }
  }
  return entries;
}

export function listWorktrees(repoInput) {
  const repoRoot = resolveRepoRoot(repoInput);
  const raw = runGit(repoRoot, ["worktree", "list", "--porcelain"]);
  return {
    repoRoot,
    worktrees: parseWorktreeListPorcelain(raw),
  };
}

function localBranchExists(repoRoot, branchName) {
  try {
    runGit(repoRoot, ["show-ref", "--verify", "--quiet", `refs/heads/${branchName}`]);
    return true;
  } catch {
    return false;
  }
}

export function createWorktree({ repo, name, base = "HEAD", branch, root }) {
  const repoRoot = resolveRepoRoot(repo);
  const slug = validateSlug(name);
  const worktreePath = computeWorktreePath(repoRoot, slug, root);
  const branchName = branch ? branch.trim() : `wt/${slug}`;

  if (!branchName || /\s/.test(branchName)) {
    throw new Error(`Invalid branch name: "${branchName}"`);
  }

  if (fs.existsSync(worktreePath)) {
    throw new Error(`Target worktree path already exists: ${worktreePath}`);
  }

  // Ensure branch is not already checked out in another worktree
  const existing = listWorktrees(repoRoot).worktrees;
  const conflict = existing.find((wt) => wt.branch === branchName);
  if (conflict) {
    throw new Error(`Branch "${branchName}" is already checked out at ${conflict.path}`);
  }

  fs.mkdirSync(path.dirname(worktreePath), { recursive: true });

  const reusedBranch = localBranchExists(repoRoot, branchName);
  if (reusedBranch) {
    runGit(repoRoot, ["worktree", "add", worktreePath, branchName]);
  } else {
    runGit(repoRoot, ["worktree", "add", "-b", branchName, worktreePath, base]);
  }

  return {
    repoRoot,
    name: slug,
    branch: branchName,
    base: reusedBranch ? null : base,
    reusedBranch,
    path: fs.realpathSync(worktreePath),
  };
}

export function removeWorktree({ repo, name, root, deleteBranch = false, force = false }) {
  const repoRoot = resolveRepoRoot(repo);
  const slug = validateSlug(name);
  const expectedPath = computeWorktreePath(repoRoot, slug, root);
  const normalizedExpected = fs.existsSync(expectedPath)
    ? fs.realpathSync(expectedPath)
    : expectedPath;

  const worktrees = listWorktrees(repoRoot).worktrees;
  const target = worktrees.find((wt) => {
    const resolvedWt = fs.existsSync(wt.path) ? fs.realpathSync(wt.path) : wt.path;
    return resolvedWt === normalizedExpected;
  });

  if (!target) {
    throw new Error(`Worktree "${slug}" not found at ${expectedPath}`);
  }

  if (fs.realpathSync(target.path) === repoRoot) {
    throw new Error("Refusing to remove the primary repository worktree.");
  }

  // Check for uncommitted changes before removal unless --force is explicitly passed
  if (!force && fs.existsSync(target.path)) {
    const status = runGit(target.path, ["status", "--porcelain"]);
    if (status.trim().length > 0) {
      throw new Error(
        `Worktree "${slug}" has uncommitted changes at ${target.path}. Commit/stash them first or pass --force.`,
      );
    }
  }

  const removeArgs = ["worktree", "remove"];
  if (force) {
    removeArgs.push("--force");
  }
  removeArgs.push(target.path);
  runGit(repoRoot, removeArgs);
  runGit(repoRoot, ["worktree", "prune"]);

  let branchDeleted = false;
  if (deleteBranch && target.branch) {
    const deleteFlag = force ? "-D" : "-d";
    runGit(repoRoot, ["branch", deleteFlag, target.branch]);
    branchDeleted = true;
  }

  return {
    repoRoot,
    name: slug,
    removedPath: target.path,
    branch: target.branch,
    branchDeleted,
  };
}

export function pruneWorktrees(repoInput) {
  const repoRoot = resolveRepoRoot(repoInput);
  runGit(repoRoot, ["worktree", "prune"]);
  return listWorktrees(repoRoot);
}

function parseCliArgs(argv) {
  const [command, ...rest] = argv;
  const opts = {};
  for (let i = 0; i < rest.length; i += 1) {
    const token = rest[i];
    if (token === "--json") {
      opts.json = true;
    } else if (token === "--force") {
      opts.force = true;
    } else if (token === "--delete-branch") {
      opts.deleteBranch = true;
    } else if (token.startsWith("--")) {
      const key = token.slice(2);
      const val = rest[i + 1];
      if (!val || val.startsWith("--")) {
        throw new Error(`Missing value for option ${token}`);
      }
      opts[key] = val;
      i += 1;
    } else {
      throw new Error(`Unexpected positional argument: ${token}`);
    }
  }
  return { command, opts };
}

function printUsage() {
  process.stdout.write(
    [
      "Usage: worktree.mjs <create|list|remove|prune> [options]",
      "  create --repo <path> --name <slug> [--base <ref>] [--branch <name>] [--root <dir>] [--json]",
      "  list   --repo <path> [--json]",
      "  remove --repo <path> --name <slug> [--root <dir>] [--delete-branch] [--force] [--json]",
      "  prune  --repo <path> [--json]",
    ].join("\n") + "\n",
  );
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    printUsage();
    return;
  }

  const { command, opts } = parseCliArgs(argv);

  if (command === "list") {
    const result = listWorktrees(opts.repo);
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      return;
    }
    process.stdout.write(`Worktrees for ${result.repoRoot} (${result.worktrees.length}):\n`);
    for (const wt of result.worktrees) {
      const label = wt.branch ?? (wt.detached ? "(detached)" : "(bare)");
      process.stdout.write(`  - ${wt.path}  [${label}]\n`);
    }
    return;
  }

  if (command === "create") {
    const result = createWorktree({
      repo: opts.repo,
      name: opts.name,
      base: opts.base ?? "HEAD",
      branch: opts.branch,
      root: opts.root,
    });
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      return;
    }
    process.stdout.write(
      `✅ Created worktree "${result.name}"\n   Path:   ${result.path}\n   Branch: ${result.branch}\n`,
    );
    return;
  }

  if (command === "remove") {
    const result = removeWorktree({
      repo: opts.repo,
      name: opts.name,
      root: opts.root,
      deleteBranch: Boolean(opts.deleteBranch),
      force: Boolean(opts.force),
    });
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      return;
    }
    const branchNote = result.branchDeleted ? ` (deleted branch ${result.branch})` : "";
    process.stdout.write(
      `✅ Removed worktree "${result.name}" at ${result.removedPath}${branchNote}\n`,
    );
    return;
  }

  if (command === "prune") {
    const result = pruneWorktrees(opts.repo);
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
      return;
    }
    process.stdout.write(
      `✅ Pruned stale worktree metadata. Active worktrees: ${result.worktrees.length}\n`,
    );
    return;
  }

  throw new Error(`Unknown command "${command}". Expected create, list, remove, or prune.`);
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectExecution) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`❌ ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
