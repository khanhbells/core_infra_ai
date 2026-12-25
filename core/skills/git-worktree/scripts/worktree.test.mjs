import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  computeWorktreePath,
  createWorktree,
  listWorktrees,
  pruneWorktrees,
  removeWorktree,
} from "./worktree.mjs";

function createTempGitRepo() {
  const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), "core-infra-wt-"));
  const repoDir = path.join(sandbox, "sample_app");
  fs.mkdirSync(repoDir);

  execFileSync("git", ["-C", repoDir, "init"], { stdio: "ignore" });
  execFileSync("git", ["-C", repoDir, "config", "user.email", "test@example.com"], {
    stdio: "ignore",
  });
  execFileSync("git", ["-C", repoDir, "config", "user.name", "Test User"], { stdio: "ignore" });

  fs.writeFileSync(path.join(repoDir, "README.md"), "# Sample App\n");
  execFileSync("git", ["-C", repoDir, "add", "."], { stdio: "ignore" });
  execFileSync("git", ["-C", repoDir, "commit", "-m", "init"], { stdio: "ignore" });

  return { sandbox, repoDir };
}

describe("git-worktree helper", () => {
  it("places worktrees outside the target repository and rejects nested paths", () => {
    const { sandbox, repoDir } = createTempGitRepo();
    try {
      const target = computeWorktreePath(repoDir, "spec003-auth");
      assert.equal(target, path.join(sandbox, ".worktrees", "sample_app", "spec003-auth"));

      assert.throws(
        () => computeWorktreePath(repoDir, "bad-nested", path.join(repoDir, ".worktrees")),
        /Refusing to create worktree inside the repository itself/,
      );
      assert.throws(() => computeWorktreePath(repoDir, "../escape"), /Invalid worktree name/);
    } finally {
      fs.rmSync(sandbox, { recursive: true, force: true });
    }
  });

  it("creates two parallel worktrees with strict isolation, blocks dirty removal, and cleans up", () => {
    const { sandbox, repoDir } = createTempGitRepo();
    try {
      const wtA = createWorktree({ repo: repoDir, name: "slice-api" });
      const wtB = createWorktree({ repo: repoDir, name: "slice-ui" });

      assert.equal(wtA.branch, "wt/slice-api");
      assert.equal(wtB.branch, "wt/slice-ui");
      assert.ok(fs.existsSync(wtA.path));
      assert.ok(fs.existsSync(wtB.path));

      const listed = listWorktrees(repoDir);
      assert.equal(listed.worktrees.length, 3);

      // Edit file in wtA -> must not appear in repoDir or wtB
      fs.writeFileSync(path.join(wtA.path, "api-feature.txt"), "hello api\n");
      assert.equal(fs.existsSync(path.join(repoDir, "api-feature.txt")), false);
      assert.equal(fs.existsSync(path.join(wtB.path, "api-feature.txt")), false);

      // Refuses removing dirty worktree without --force
      assert.throws(
        () => removeWorktree({ repo: repoDir, name: "slice-api" }),
        /uncommitted changes/,
      );

      // Clean worktree removes cleanly and deletes merged branch
      const removedB = removeWorktree({
        repo: repoDir,
        name: "slice-ui",
        deleteBranch: true,
      });
      assert.equal(removedB.branchDeleted, true);
      assert.equal(fs.existsSync(wtB.path), false);

      // Dirty worktree removes when --force is passed
      const removedA = removeWorktree({
        repo: repoDir,
        name: "slice-api",
        deleteBranch: true,
        force: true,
      });
      assert.equal(removedA.branchDeleted, true);
      assert.equal(fs.existsSync(wtA.path), false);

      const afterPrune = pruneWorktrees(repoDir);
      assert.equal(afterPrune.worktrees.length, 1);
    } finally {
      fs.rmSync(sandbox, { recursive: true, force: true });
    }
  });
});
