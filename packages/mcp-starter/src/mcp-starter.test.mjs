import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { WorkingMemoryStore } from "./memory-store.mjs";
import { checkToolPolicy, truncateOutput } from "./policy.mjs";
import { createStreamableHttpServer, handleJsonRpcMessage } from "./server.mjs";
import { validateReadOnlySql } from "./sql-guard.mjs";
import { createToolRegistry } from "./tools.mjs";

const SERVER_PATH = path.resolve(path.dirname(new URL(import.meta.url).pathname), "server.mjs");

describe("SQL Guard (Layer 2 defense-in-depth)", () => {
  it("allows safe SELECT, WITH ... SELECT, and EXPLAIN SELECT and wraps unbounded SELECT with LIMIT", () => {
    const simple = validateReadOnlySql("SELECT id, name FROM menu_items", 25);
    assert.equal(simple.ok, true);
    if (simple.ok) {
      assert.match(simple.sql, /LIMIT 25$/);
      assert.equal(simple.isExplain, false);
    }

    const withCte = validateReadOnlySql(
      "WITH active AS (SELECT id FROM table_sessions WHERE status = 'OPEN') SELECT * FROM active LIMIT 10",
    );
    assert.equal(withCte.ok, true);

    const explain = validateReadOnlySql("EXPLAIN SELECT * FROM orders WHERE status = 'PENDING'");
    assert.equal(explain.ok, true);
    if (explain.ok) {
      assert.equal(explain.isExplain, true);
    }

    // String literals containing forbidden words should NOT cause false positives
    const withQuotedWord = validateReadOnlySql(
      "SELECT id FROM orders WHERE note = 'please DELETE onion; DROP ice' LIMIT 5",
    );
    assert.equal(withQuotedWord.ok, true);
  });

  it("blocks mutations, multi-statement injection, FOR UPDATE, EXPLAIN ANALYZE, and sensitive catalogs", () => {
    const blockedQueries = [
      "DELETE FROM orders",
      "UPDATE menu_items SET base_price = 0",
      "INSERT INTO users VALUES ('x')",
      "DROP TABLE orders",
      "SELECT 1; DROP TABLE orders",
      "SELECT * FROM orders FOR UPDATE",
      "EXPLAIN ANALYZE SELECT * FROM orders",
      "SELECT pg_read_file('/etc/passwd')",
      "SELECT * FROM pg_authid",
      "SELECT * FROM orders LIMIT 5000",
      "SELECT $$DROP TABLE orders$$",
    ];

    for (const sql of blockedQueries) {
      const res = validateReadOnlySql(sql);
      assert.equal(res.ok, false, `Expected SQL Guard to block: ${sql}`);
    }
  });
});

describe("Tool Policy & Output Limiter", () => {
  it("enforces MCP_BLOCKED_TOOLS and expensive-tool gate, and truncates oversized text", () => {
    assert.equal(
      checkToolPolicy("db_query_readonly", ["read-only"], {
        MCP_BLOCKED_TOOLS: "db_query_readonly,memory_remember",
      }).allowed,
      false,
    );
    assert.equal(checkToolPolicy("heavy_scan", ["expensive"], {}).allowed, false);
    assert.equal(
      checkToolPolicy("heavy_scan", ["expensive"], { MCP_ENABLE_EXPENSIVE_TOOLS: "1" }).allowed,
      true,
    );

    const huge = Array.from({ length: 300 }, (_, i) => `line-${i + 1}`).join("\n");
    const capped = truncateOutput(huge, { maxLines: 20, maxChars: 10_000 });
    assert.match(capped, /truncated 280 lines/);
  });
});

describe("Tier-2 Working Memory Store", () => {
  it("deduplicates by topic, tracks promotion candidates, and auto-expires past TTL", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "core-infra-mem-"));
    const memFile = path.join(dir, ".working-memory.json");
    try {
      const store = new WorkingMemoryStore(memFile);
      const t0 = Date.parse("2026-12-25T00:00:00Z");

      const first = store.remember(
        {
          topic: "staff-lock-order",
          summary: "Lock table_sessions before orders to avoid deadlocks.",
          tags: ["pg", "concurrency"],
          ttlDays: 7,
        },
        t0,
      );
      assert.equal(first.action, "created");
      assert.equal(first.promoteSuggested, false);

      const second = store.remember(
        {
          topic: "  Staff-Lock-Order  ",
          summary: "Always lock table_sessions -> orders consistently across checkout & transitions.",
          tags: ["spec-004"],
          ttlDays: 7,
        },
        t0 + 1000,
      );
      assert.equal(second.action, "reinforced");
      assert.equal(second.entry.confirmations, 2);
      assert.equal(second.promoteSuggested, true);

      const candidates = store.recall({ onlyPromotionCandidates: true }, t0 + 2000);
      assert.equal(candidates.length, 1);
      assert.equal(candidates[0].topic, "staff-lock-order");

      // Past 7-day TTL -> automatically pruned
      const afterExpiry = store.recall({}, t0 + 8 * 86_400_000);
      assert.equal(afterExpiry.length, 0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("MCP Protocol: Stdio & Streamable HTTP transports", () => {
  it("completes real stdio JSON-RPC initialize, tools/list, and tools/call roundtrips", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "core-infra-mcp-stdio-"));
    try {
      fs.mkdirSync(path.join(dir, "docs", "adr"), { recursive: true });
      fs.writeFileSync(
        path.join(dir, "docs", "adr", "0001-sample.md"),
        "# ADR-0001\nUse integer VND currency.\n",
      );

      const child = spawn(process.execPath, [SERVER_PATH], {
        env: {
          ...process.env,
          MCP_WORKSPACE_ROOT: dir,
          MCP_MEMORY_FILE: path.join(dir, ".working-memory.json"),
        },
        stdio: ["pipe", "pipe", "pipe"],
      });

      const responses = [];
      const done = new Promise((resolve, reject) => {
        let buffer = "";
        child.stdout.on("data", (chunk) => {
          buffer += chunk.toString("utf8");
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (line.trim()) {
              responses.push(JSON.parse(line));
            }
          }
          if (responses.length === 4) {
            resolve();
          }
        });
        child.on("error", reject);
        setTimeout(() => reject(new Error(`Timed out waiting for MCP stdio responses (got ${responses.length})`)), 5000);
      });

      const send = (msg) => child.stdin.write(`${JSON.stringify(msg)}\n`);
      send({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } });
      send({ jsonrpc: "2.0", method: "notifications/initialized" });
      send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
      send({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_project_bundle", arguments: {} } });
      send({
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "search_project_knowledge", arguments: { query: "VND currency" } },
      });

      await done;
      child.kill();

      assert.equal(responses[0].result.serverInfo.name, "core-infra-ai-mcp");
      assert.equal(responses[1].result.tools.length, 6);
      assert.match(responses[2].result.content[0].text, /0001-sample\.md/);
      assert.match(responses[3].result.content[0].text, /Use integer VND currency/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("supports Streamable HTTP POST /mcp with Bearer token auth and injectable DB executor", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "core-infra-mcp-http-"));
    const registry = createToolRegistry({
      workspaceRoot: dir,
      env: { MCP_MEMORY_FILE: path.join(dir, ".working-memory.json") },
      queryExecutor: async () => ({
        fields: ["total_tables"],
        rows: [{ total_tables: 14 }],
        rowCount: 1,
      }),
    });

    // Direct JSON-RPC check with mocked read-only executor
    const sqlRes = await handleJsonRpcMessage(
      {
        jsonrpc: "2.0",
        id: 10,
        method: "tools/call",
        params: { name: "db_query_readonly", arguments: { sql: "SELECT 14 AS total_tables" } },
      },
      registry,
    );
    assert.equal(sqlRes.result.isError, false);
    assert.match(sqlRes.result.content[0].text, /total_tables/);

    const blockedRes = await handleJsonRpcMessage(
      {
        jsonrpc: "2.0",
        id: 11,
        method: "tools/call",
        params: { name: "db_query_readonly", arguments: { sql: "DROP TABLE orders" } },
      },
      registry,
    );
    assert.equal(blockedRes.result.isError, true);
    assert.match(blockedRes.result.content[0].text, /SQL_GUARD_BLOCKED/);

    // Real HTTP server on ephemeral localhost port
    const server = createStreamableHttpServer(registry, { authToken: "secret-team-token" });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();

    try {
      const unauth = await fetch(`http://127.0.0.1:${port}/mcp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
      });
      assert.equal(unauth.status, 401);

      const authOk = await fetch(`http://127.0.0.1:${port}/mcp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer secret-team-token",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
      });
      assert.equal(authOk.status, 200);
      const body = await authOk.json();
      assert.equal(body.result.tools.length, 6);
    } finally {
      server.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
