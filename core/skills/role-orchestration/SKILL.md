---
name: role-orchestration
description: >-
  Orchestrates a disciplined 3-role delivery pipeline (planner -> builder -> reviewer)
  with strict read/write separation, Model Tiering, concise Handoff Contracts (<=30 lines),
  and structured routing of review findings. Use when the user asks to run a multi-role
  feature delivery flow, separate planning/building/reviewing with subagents, or prevent
  self-review bias on medium-to-large features (e.g., "chạy luồng 3 vai", "tách vai
  planner builder reviewer", "orchestrate feature").
---

# Role Orchestration (Planner → Builder → Reviewer)

Use this skill to separate **design**, **implementation**, and **adversarial review** so the same agent context never grades its own code.

## Reference Files (Load on demand)
- Handoff rules & Model Tiering: `.agents/agents/handoff-contract.md`
- Role configs & personas:
  - `.agents/agents/planner/config.json` & `.agents/agents/planner/persona.md`
  - `.agents/agents/builder/config.json` & `.agents/agents/builder/persona.md`
  - `.agents/agents/reviewer/config.json` & `.agents/agents/reviewer/persona.md`

## Step-by-Step Procedure

### 1. Decide Execution Mode
- **Mode A (Single-Session Subagents — Preferred for end-to-end orchestration):**
  1. Read each role's `config.json` and `persona.md`.
  2. Register roles with `define_subagent`:
     - `planner`: `EnableWriteTools: false`, `EnableSubagentTools: false`, `EnableMCPTools: false`, `SystemPrompt` from `planner/persona.md`.
     - `builder`: `EnableWriteTools: true`, `EnableSubagentTools: false`, `EnableMCPTools: true`, `SystemPrompt` from `builder/persona.md`.
     - `reviewer`: `EnableWriteTools: false`, `EnableSubagentTools: false`, `EnableMCPTools: false`, `SystemPrompt` from `reviewer/persona.md`.
  3. Launch via `invoke_subagent` using Model Tiering from `config.json`:
     - `planner` & `reviewer`: `Model: "pro"` (or `"inherit"` if user specifies).
     - `builder`: `Model: "inherit"` (or `"flash"` only for small, mechanical tasks with crystal-clear specs).
     - If launching **multiple `builder` subagents in parallel** on independent tasks, either pass `Workspace: "share"` or create isolated **Git Worktrees** using the `git-worktree` skill first.
- **Mode B (Multi-Session Manual Handoff):**
  - Guide the user to open separate chats per role and pass only the **Handoff Summary (≤ 30 lines)** + paths to `docs/specs/<NN>-*.md` / `.plan.md`.

### 2. Pre-Flight Context Packet for Read-Only Subagents (Mandatory!)
Because Antigravity disables shell tools (`run_command`) when `EnableWriteTools: false`, read-only `planner` and `reviewer` subagents **cannot** run `ls` or `git diff` themselves. Before calling `invoke_subagent`:
- **For `planner` and `reviewer`:** The Coordinator MUST list `docs/adr/*.md` (and `docs/specs/*.md`) beforehand and pass the **exact file paths** in the subagent prompt so they can read every relevant `ACCEPTED` ADR with `read_file` instead of guessing filenames.
- **For `reviewer`:** The Coordinator MUST run `git status --short` and `git diff <base>...HEAD` (3-dot diff, or `git diff` for uncommitted local work), save the full diff to a scratch file (e.g., `<scratch>/review.diff`) if large, and pass both the diff path and the list of untracked/changed files to `reviewer` so it reviews the real diff rather than relying on memory or partial lists.

### 3. Enforce Stage Gates (Never Skip!)
1. **Gate 1 (Planner → User Approval):**
   - `planner` cross-checks `docs/glossary.md` and **every relevant `ACCEPTED` ADR** in `docs/adr/` (using the exact paths supplied by Coordinator).
   - Coordinator writes/updates `docs/specs/<NN>-*.md` & `.plan.md` and gets **explicit User approval** before invoking `builder`.
2. **Gate 2 (Builder → Verification):**
   - `builder` implements only approved `AC-1..AC-n`, runs the full project verification gate (`check:all` / `check-workspace.sh`), and returns a concise Handoff Summary (≤ 30 lines, never 500 lines of raw logs).
   - If `builder` hits a Spec/ADR contradiction, it MUST stop and escalate to Coordinator instead of guessing.
3. **Gate 3 (Reviewer → Deterministic Routing):**
   - `reviewer` inspects the supplied 3-dot `git diff` + changed/untracked files, reads every supplied `docs/adr/*.md`, maps both `AC-1..n` and `docs/adr/`, applies the Anti-False-Positive Gate, and outputs `Verdict`, per-finding `Confidence: X/10`, and `RouteTarget`:
     - `RouteTarget: "none"` → Ready for final user handoff / commit.
     - `RouteTarget: "builder"` → Re-message the existing `builder` subagent (via `send_message`) to fix code/test gaps, then re-verify with `reviewer`.
     - `RouteTarget: "planner"` → Spec/ADR mismatch detected! Route back to `planner` + User to resolve Spec/ADR **before** `builder` edits code.

### 4. Close the Feedback Loop
- If `reviewer` uncovers a real `Critical` or `Major` issue, log a concise 1–3 line lesson into the project's Pain Points Log (`pain-points.md`) before closing the task.
