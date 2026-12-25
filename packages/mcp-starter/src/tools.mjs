/**
 * Core MCP Tool Definitions & Handlers (core_infra_ai v0.4.0).
 *
 * Exposes 6 focused, high-leverage tools:
 *   1. get_project_bundle      (read-only)
 *   2. search_project_knowledge (read-only)
 *   3. db_describe_schema      (read-only, external-live)
 *   4. db_query_readonly       (read-only, external-live)
 *   5. memory_remember         (memory-write)
 *   6. memory_recall           (read-only)
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { PROMOTE_CONFIRMATION_THRESHOLD, WorkingMemoryStore } from "./memory-store.mjs";
import { executeWithPolicy } from "./policy.mjs";
import { DEFAULT_SQL_LIMIT, validateReadOnlySql } from "./sql-guard.mjs";

function listMarkdownFiles(dirPath) {
  if (!fs.existsSync(dirPath)) {
    return [];
  }
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(md|sql)$/i.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

function walkKnowledgeFiles(workspaceRoot) {
  const candidates = [];
  const roots = [
    path.join(workspaceRoot, "docs"),
    path.join(workspaceRoot, "AGENTS.md"),
    path.join(workspaceRoot, "core_infra_ai", "pain-points.md"),
  ];

  function visit(targetPath) {
    if (!fs.existsSync(targetPath)) {
      return;
    }
    const stat = fs.statSync(targetPath);
    if (stat.isFile()) {
      if (/\.(md|sql)$/i.test(targetPath)) {
        candidates.push(targetPath);
      }
      return;
    }
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") {
        continue;
      }
      visit(path.join(targetPath, entry.name));
    }
  }

  for (const root of roots) {
    visit(root);
  }
  return candidates.sort();
}

function loadPgModule(workspaceRoot, env) {
  const probeBases = [
    env.MCP_PG_DRIVER_BASE ? path.resolve(env.MCP_PG_DRIVER_BASE) : null,
    path.join(workspaceRoot, "ordering_at_table", "apps", "api", "package.json"),
    path.join(workspaceRoot, "package.json"),
    import.meta.url,
  ].filter(Boolean);

  for (const base of probeBases) {
    try {
      const basePath = base.startsWith("file:")
        ? base
        : fs.existsSync(base) && fs.statSync(base).isDirectory()
          ? path.join(base, "package.json")
          : base;
      if (!base.startsWith("file:") && !fs.existsSync(basePath)) {
        continue;
      }
      const req = createRequire(basePath);
      return req("pg");
    } catch {
      // Try next probe path
    }
  }

  throw new Error(
    "PostgreSQL driver ('pg') not found. Set MCP_PG_DRIVER_BASE to a package directory containing 'pg'.",
  );
}

async function runDefaultPgQuery(sqlText, { connectionString, workspaceRoot, env }) {
  const pg = loadPgModule(workspaceRoot, env);
  const Client = pg.Client ?? pg.default?.Client;
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 4_000,
    query_timeout: 5_000,
  });

  await client.connect();
  try {
    await client.query("BEGIN TRANSACTION READ ONLY");
    await client.query("SET LOCAL statement_timeout = '5000ms'");
    const result = await client.query(sqlText);
    await client.query("COMMIT");
    return {
      fields: result.fields.map((f) => f.name),
      rows: result.rows,
      rowCount: result.rowCount ?? result.rows.length,
    };
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Ignore rollback errors on dropped connections
    }
    throw error;
  } finally {
    await client.end();
  }
}

function formatRowsAsTable(fields, rows) {
  if (rows.length === 0) {
    return "(0 rows)";
  }
  const header = `| ${fields.join(" | ")} |`;
  const sep = `| ${fields.map(() => "---").join(" | ")} |`;
  const body = rows.map((row) => {
    const cells = fields.map((field) => {
      const value = row[field];
      if (value === null || value === undefined) {
        return "NULL";
      }
      if (value instanceof Date) {
        return value.toISOString();
      }
      if (typeof value === "object") {
        return JSON.stringify(value);
      }
      return String(value).replace(/\r?\n/g, " ");
    });
    return `| ${cells.join(" | ")} |`;
  });
  return [header, sep, ...body].join("\n");
}

export const TOOL_DEFINITIONS = [
  {
    name: "get_project_bundle",
    tiers: ["read-only"],
    description:
      "Returns a concise project orientation bundle: AGENTS.md summary, synced core_infra_ai version, and exact file lists for docs/adr/, docs/specs/, docs/contracts/, and docs/gotchas.md.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "search_project_knowledge",
    tiers: ["read-only"],
    description:
      "Searches project documentation (docs/specs, docs/adr, docs/glossary, docs/gotchas, pain-points.md) by keywords and returns ranked file:line snippets.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keywords to search across project docs." },
        maxResults: { type: "integer", description: "Maximum snippets to return (1-25, default 10)." },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "db_describe_schema",
    tiers: ["read-only", "external-live"],
    description:
      "Inspects live PostgreSQL tables/columns via the read-only DB connection (gracefully falls back to docs/contracts/db-schema.sql if DB is offline or unconfigured).",
    inputSchema: {
      type: "object",
      properties: {
        tableName: {
          type: "string",
          description: "Optional specific table name to describe columns and constraints.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "db_query_readonly",
    tiers: ["read-only", "external-live"],
    description:
      "Executes a read-only SELECT or EXPLAIN query against the local/staging PostgreSQL database using a read-only role, SQL Guard, 5s timeout, and row cap.",
    inputSchema: {
      type: "object",
      properties: {
        sql: { type: "string", description: "Single SELECT, WITH ... SELECT, or EXPLAIN SELECT query." },
        limit: { type: "integer", description: "Max rows to return (1-200, default 50)." },
      },
      required: ["sql"],
      additionalProperties: false,
    },
  },
  {
    name: "memory_remember",
    tiers: ["memory-write"],
    description:
      "Saves or reinforces a short atomic working-memory note (<=240 chars) with TTL into Tier-2 local working memory. Deduplicates by topic and hints when ready to promote to Team Memory (Git).",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Short unique topic key (e.g. 'staff-lock-order')." },
        summary: { type: "string", description: "Concise lesson or working fact (<=240 chars)." },
        tags: { type: "array", items: { type: "string" }, description: "Optional tags." },
        ttlDays: { type: "integer", description: "Time-to-live in days (1-30, default 7)." },
      },
      required: ["topic", "summary"],
      additionalProperties: false,
    },
  },
  {
    name: "memory_recall",
    tiers: ["read-only"],
    description:
      "Recalls active (non-expired) notes from Tier-2 working memory, optionally filtered by query, tag, or promotion readiness.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional keyword filter." },
        tag: { type: "string", description: "Optional tag filter." },
        onlyPromotionCandidates: {
          type: "boolean",
          description: "If true, only return notes confirmed >=2 times (candidates for Git Team Memory).",
        },
        limit: { type: "integer", description: "Max notes to return (1-30, default 10)." },
      },
      additionalProperties: false,
    },
  },
];

export function createToolRegistry({
  workspaceRoot = process.env.MCP_WORKSPACE_ROOT ?? process.cwd(),
  env = process.env,
  queryExecutor,
} = {}) {
  const absRoot = path.resolve(workspaceRoot);
  const memoryPath = env.MCP_MEMORY_FILE
    ? path.resolve(env.MCP_MEMORY_FILE)
    : path.join(absRoot, ".agents", ".working-memory.json");
  const memoryStore = new WorkingMemoryStore(memoryPath);

  const runSql = async (sqlText) => {
    const connectionString = env.READONLY_DATABASE_URL ?? "";
    if (!connectionString && !queryExecutor) {
      throw new Error(
        "READONLY_DATABASE_URL is not configured. Run ./scripts/setup-readonly-db.sh and set READONLY_DATABASE_URL to connect as a DB-level READ ONLY user.",
      );
    }
    if (queryExecutor) {
      return queryExecutor(sqlText);
    }
    return runDefaultPgQuery(sqlText, { connectionString, workspaceRoot: absRoot, env });
  };

  const handlers = {
    async get_project_bundle() {
      const lines = [`Workspace: ${absRoot}`];

      const syncFile = path.join(absRoot, ".agents", ".ai-core-sync.json");
      if (fs.existsSync(syncFile)) {
        const syncMeta = JSON.parse(fs.readFileSync(syncFile, "utf8"));
        lines.push(`Core Infra: ${syncMeta.source} v${syncMeta.version} (modules: ${(syncMeta.modules ?? []).join(", ")})`);
      }

      const adrs = listMarkdownFiles(path.join(absRoot, "docs", "adr"));
      const specs = listMarkdownFiles(path.join(absRoot, "docs", "specs"));
      const contracts = listMarkdownFiles(path.join(absRoot, "docs", "contracts"));

      lines.push(`\ndocs/adr/ (${adrs.length}): ${adrs.map((f) => `docs/adr/${f}`).join(", ") || "(none)"}`);
      lines.push(`docs/specs/ (${specs.length}): ${specs.map((f) => `docs/specs/${f}`).join(", ") || "(none)"}`);
      lines.push(`docs/contracts/ (${contracts.length}): ${contracts.map((f) => `docs/contracts/${f}`).join(", ") || "(none)"}`);

      for (const rel of ["docs/architecture.md", "docs/glossary.md", "docs/gotchas.md", "core_infra_ai/pain-points.md"]) {
        if (fs.existsSync(path.join(absRoot, rel))) {
          lines.push(`- Present: ${rel}`);
        }
      }

      const promoteCandidates = memoryStore.recall({ onlyPromotionCandidates: true, limit: 5 });
      if (promoteCandidates.length > 0) {
        lines.push(`\nWorking Memory promotion candidates (${promoteCandidates.length}):`);
        for (const item of promoteCandidates) {
          lines.push(`  * [${item.topic}] (${item.confirmations}x) ${item.summary}`);
        }
      }

      return lines.join("\n");
    },

    async search_project_knowledge(args) {
      const tokens = String(args?.query ?? "")
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter((t) => t.length >= 2);
      if (tokens.length === 0) {
        throw new Error("Provide at least one search keyword (>=2 chars).");
      }

      const maxResults = Math.min(25, Math.max(1, Number(args?.maxResults) || 10));
      const files = walkKnowledgeFiles(absRoot);
      const matches = [];

      for (const filePath of files) {
        const rel = path.relative(absRoot, filePath);
        const fileLines = fs.readFileSync(filePath, "utf8").split("\n");
        for (let i = 0; i < fileLines.length; i += 1) {
          const line = fileLines[i];
          const lower = line.toLowerCase();
          let hitCount = 0;
          for (const token of tokens) {
            if (lower.includes(token)) {
              hitCount += 1;
            }
          }
          if (hitCount > 0) {
            matches.push({
              score: hitCount,
              rel,
              lineNo: i + 1,
              text: line.trim().slice(0, 180),
            });
          }
        }
      }

      matches.sort((a, b) => b.score - a.score || a.rel.localeCompare(b.rel) || a.lineNo - b.lineNo);
      if (matches.length === 0) {
        return `No matches found for "${args.query}" across ${files.length} knowledge files.`;
      }

      const top = matches.slice(0, maxResults);
      return [
        `Matches for "${args.query}" (${top.length}/${matches.length} hits across ${files.length} files):`,
        ...top.map((m) => `- ${m.rel}:${m.lineNo} | ${m.text}`),
      ].join("\n");
    },

    async db_describe_schema(args) {
      const tableName = typeof args?.tableName === "string" ? args.tableName.trim() : "";
      if (tableName && !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new Error(`Invalid tableName "${tableName}". Use alphanumeric/underscore identifiers only.`);
      }

      try {
        if (!tableName) {
          const res = await runSql(
            "SELECT table_name, (SELECT count(*) FROM information_schema.columns c WHERE c.table_schema = t.table_schema AND c.table_name = t.table_name) AS columns FROM information_schema.tables t WHERE table_schema = 'public' ORDER BY table_name",
          );
          return `Live PostgreSQL tables (public schema, ${res.rows.length} tables):\n${formatRowsAsTable(res.fields, res.rows)}`;
        }

        const res = await runSql(
          `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '${tableName}' ORDER BY ordinal_position`,
        );
        return `Live PostgreSQL schema for public.${tableName}:\n${formatRowsAsTable(res.fields, res.rows)}`;
      } catch (error) {
        const contractSql = path.join(absRoot, "docs", "contracts", "db-schema.sql");
        const reason = error instanceof Error ? error.message : String(error);
        if (fs.existsSync(contractSql)) {
          const fallbackHint = `FALLBACK: {"category":"db_unavailable","reason":${JSON.stringify(reason)}}\nRead static contract at docs/contracts/db-schema.sql instead.`;
          return fallbackHint;
        }
        throw error;
      }
    },

    async db_query_readonly(args) {
      const validation = validateReadOnlySql(args?.sql, args?.limit ?? DEFAULT_SQL_LIMIT);
      if (!validation.ok) {
        throw new Error(`SQL_GUARD_BLOCKED: ${validation.reason}`);
      }
      const res = await runSql(validation.sql);
      return [
        `Query OK (${res.rows.length} rows, read-only transaction, limit<=${validation.limit}):`,
        formatRowsAsTable(res.fields, res.rows),
      ].join("\n");
    },

    async memory_remember(args) {
      const result = memoryStore.remember({
        topic: args?.topic,
        summary: args?.summary,
        tags: args?.tags,
        ttlDays: args?.ttlDays,
      });
      const promo = result.promoteSuggested
        ? `\nPROMOTE_HINT: Topic confirmed ${result.entry.confirmations}x (>=${PROMOTE_CONFIRMATION_THRESHOLD}). Consider promoting into Team Memory (docs/adr/, docs/gotchas.md, or a unit test).`
        : "";
      return `Memory ${result.action}: [${result.entry.topic}] (${result.entry.confirmations}x, expires ${result.entry.expiresAt})\n${result.entry.summary}${promo}`;
    },

    async memory_recall(args) {
      const items = memoryStore.recall({
        query: args?.query,
        tag: args?.tag,
        onlyPromotionCandidates: Boolean(args?.onlyPromotionCandidates),
        limit: args?.limit,
      });
      if (items.length === 0) {
        return "No active working-memory entries matched.";
      }
      return [
        `Active Working Memory (${items.length} entries):`,
        ...items.map((entry) => {
          const badge = entry.confirmations >= PROMOTE_CONFIRMATION_THRESHOLD ? " [PROMOTE_CANDIDATE]" : "";
          const tagStr = entry.tags?.length ? ` #${entry.tags.join(" #")}` : "";
          return `- [${entry.topic}] (${entry.confirmations}x${badge}${tagStr}): ${entry.summary} (exp: ${entry.expiresAt.slice(0, 10)})`;
        }),
      ].join("\n");
    },
  };

  return {
    listTools() {
      return TOOL_DEFINITIONS.map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema,
      }));
    },

    async callTool(name, args = {}) {
      const def = TOOL_DEFINITIONS.find((tool) => tool.name === name);
      if (!def || !handlers[name]) {
        return {
          isError: true,
          text: `UNKNOWN_TOOL: Tool "${name}" is not registered.`,
        };
      }
      return executeWithPolicy({
        toolName: name,
        tiers: def.tiers,
        env,
        handler: () => handlers[name](args),
      });
    },
  };
}
