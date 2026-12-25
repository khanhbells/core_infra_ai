import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runGoldenEvals } from "./run-evals.mjs";

describe("core_infra_ai Golden Evals Suite (Phase 7)", () => {
  it("passes 100% of >= 10 deterministic Golden Cases with 0 regressions", async () => {
    const report = await runGoldenEvals();
    assert.ok(report.results.length >= 10, `Expected >= 10 golden cases, got ${report.results.length}`);
    assert.equal(report.ok, true, JSON.stringify(report.results.filter((r) => !r.passed), null, 2));
    assert.equal(report.passRate, 100);
  });
});

