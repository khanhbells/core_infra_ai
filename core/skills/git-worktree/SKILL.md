---
name: git-worktree
description: >-
  Creates, lists, and cleans up isolated Git worktrees for running parallel coding tasks
  or parallel builder agents safely without file collisions or polluting pure-code repos.
  Use when splitting a feature into 2+ independent branches to work in parallel, setting
  up an isolated branch workspace, or cleaning up stale worktrees (e.g., "tạo worktree",
  "chạy song song 2 nhánh", "dọn worktree").
---

# Git Worktree Parallelization Helper

Use this skill to run 2+ independent coding tasks in parallel on the same Git repository without stashing, switching branches mid-work, or letting parallel agents overwrite each other's files.

## Helper CLI
Executable script: [worktree.mjs](./scripts/worktree.mjs)

Default worktree location: `<parent-of-repo>/.worktrees/<repo-name>/<slug>`
- Keeps pure-code repositories (such as `ordering_at_table/`) 100% clean — **never** creates a worktree inside the repository directory itself.
- Default branch name: `wt/<slug>` (override with `--branch <name>`).

## Commands

### 1. Create an isolated worktree
```bash
node .agents/skills/git-worktree/scripts/worktree.mjs create \
  --repo <path-to-git-repo> \
  --name <short-slug> \
  [--base <ref-or-branch>] \
  [--branch <custom-branch-name>] \
  [--json]
```
Example:
```bash
node .agents/skills/git-worktree/scripts/worktree.mjs create \
  --repo ordering_at_table \
  --name spec003-auth
```

### 2. List active worktrees
```bash
node .agents/skills/git-worktree/scripts/worktree.mjs list --repo <path-to-git-repo> [--json]
```

### 3. Remove a finished worktree safely
- Refuses to remove if the worktree has uncommitted changes (prevents accidental loss). Pass `--force` only after confirming changes are saved/discarded.
- Pass `--delete-branch` after the branch has been merged into the main branch.
```bash
node .agents/skills/git-worktree/scripts/worktree.mjs remove \
  --repo <path-to-git-repo> \
  --name <short-slug> \
  [--delete-branch] \
  [--force] \
  [--json]
```

### 4. Prune stale worktree metadata
```bash
node .agents/skills/git-worktree/scripts/worktree.mjs prune --repo <path-to-git-repo>
```

## Parallel Workflow Checklist
1. **Pick truly independent slices** (e.g., Worktree A: backend API + unit tests; Worktree B: E2E tests or separate module) to minimize merge conflicts.
2. **Install / link dependencies if needed** inside the new worktree (e.g., `pnpm install --frozen-lockfile` when `node_modules` is not shared).
3. **Verify each worktree independently** (`pnpm check:all` inside the worktree) before merging back into the primary branch.
4. **Always clean up** with `remove --delete-branch` once merged so stale branches and worktrees do not accumulate.
