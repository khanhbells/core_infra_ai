import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const CORE_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const AGENTS_DIR = path.join(CORE_DIR, "agents");
const SKILLS_DIR = path.join(CORE_DIR, "skills");

const EXPECTED_ROLES = ["planner", "builder", "reviewer"];

describe("core/agents role definitions & separation of concerns", () => {
  it("includes handoff-contract.md and complete config.json + persona.md for all 3 roles", () => {
    const handoffPath = path.join(AGENTS_DIR, "handoff-contract.md");
    assert.ok(fs.existsSync(handoffPath), "handoff-contract.md must exist");
    const handoffText = fs.readFileSync(handoffPath, "utf8");
    assert.match(handoffText, /RouteTarget/);
    assert.match(handoffText, /30 dòng/);

    for (const role of EXPECTED_ROLES) {
      const configPath = path.join(AGENTS_DIR, role, "config.json");
      const personaPath = path.join(AGENTS_DIR, role, "persona.md");
      assert.ok(fs.existsSync(configPath), `Missing ${role}/config.json`);
      assert.ok(fs.existsSync(personaPath), `Missing ${role}/persona.md`);

      const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
      const persona = fs.readFileSync(personaPath, "utf8");

      assert.equal(config.name, role);
      assert.ok(typeof config.description === "string" && config.description.length > 20);
      assert.equal(config.handoffOutput?.maxSummaryLines, 30);
      assert.ok(Array.isArray(config.handoffOutput?.requiredFields));
      assert.ok(config.handoffOutput.requiredFields.length >= 4);
      assert.ok(persona.trim().length > 200, `${role}/persona.md is unexpectedly short`);
    }
  });

  it("enforces strict read-only separation for planner & reviewer and spec-immutability for builder", () => {
    const planner = JSON.parse(
      fs.readFileSync(path.join(AGENTS_DIR, "planner", "config.json"), "utf8"),
    );
    const builder = JSON.parse(
      fs.readFileSync(path.join(AGENTS_DIR, "builder", "config.json"), "utf8"),
    );
    const reviewer = JSON.parse(
      fs.readFileSync(path.join(AGENTS_DIR, "reviewer", "config.json"), "utf8"),
    );

    // Planner & Reviewer MUST NEVER edit application code
    assert.equal(planner.permissions.writeCode, false);
    assert.equal(planner.antigravity.enableWriteTools, false);
    assert.equal(reviewer.permissions.writeCode, false);
    assert.equal(reviewer.permissions.writeSpecs, false);
    assert.equal(reviewer.antigravity.enableWriteTools, false);

    // Builder edits code, never silently rewrites specs, never runs destructive commands
    assert.equal(builder.permissions.writeCode, true);
    assert.equal(builder.permissions.writeSpecs, false);
    assert.equal(builder.permissions.runDestructiveCommands, false);
    assert.equal(builder.antigravity.enableWriteTools, true);
  });
});

describe("core/skills open-standard SKILL.md frontmatter validation", () => {
  it("validates every skill folder has valid YAML frontmatter matching its directory name", () => {
    const entries = fs
      .readdirSync(SKILLS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();

    assert.ok(entries.length >= 5, `Expected at least 5 skills, found: ${entries.join(", ")}`);

    for (const skillDir of entries) {
      const skillFile = path.join(SKILLS_DIR, skillDir, "SKILL.md");
      assert.ok(fs.existsSync(skillFile), `Missing SKILL.md in ${skillDir}`);
      const content = fs.readFileSync(skillFile, "utf8");
      const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
      assert.ok(fmMatch, `Invalid or missing YAML frontmatter in ${skillDir}/SKILL.md`);
      const frontmatter = fmMatch[1];

      const nameMatch = frontmatter.match(/^name:\s*([a-z0-9-]+)\s*$/m);
      assert.ok(nameMatch, `Invalid frontmatter name in ${skillDir}/SKILL.md`);
      assert.equal(
        nameMatch[1],
        skillDir,
        `Frontmatter name "${nameMatch[1]}" must match directory "${skillDir}"`,
      );
      assert.match(frontmatter, /^description:/m, `Missing description in ${skillDir}/SKILL.md`);
    }

    const orchestrationSkill = fs.readFileSync(
      path.join(SKILLS_DIR, "role-orchestration", "SKILL.md"),
      "utf8",
    );
    assert.match(orchestrationSkill, /docs\/adr\/\*\.md/);
    assert.match(orchestrationSkill, /git diff/);
  });
});
