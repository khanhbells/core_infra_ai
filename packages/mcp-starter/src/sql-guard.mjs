/**
 * Read-Only SQL Guard (Defense-in-Depth Layer 2 alongside DB-level READ ONLY roles).
 *
 * Allows ONLY a single SELECT / WITH ... SELECT / EXPLAIN SELECT statement,
 * rejects mutations, sensitive system catalogs, file/sleep functions, and enforces a row cap.
 */

export const DEFAULT_SQL_LIMIT = 50;
export const MAX_SQL_LIMIT = 200;

const FORBIDDEN_KEYWORDS = [
  "INSERT",
  "UPDATE",
  "DELETE",
  "DROP",
  "ALTER",
  "TRUNCATE",
  "CREATE",
  "REPLACE",
  "MERGE",
  "GRANT",
  "REVOKE",
  "COPY",
  "CALL",
  "DO",
  "SET",
  "RESET",
  "LOCK",
  "VACUUM",
  "REINDEX",
  "CLUSTER",
  "LISTEN",
  "NOTIFY",
  "PREPARE",
  "EXECUTE",
  "DEALLOCATE",
  "DISCARD",
  "COMMENT",
  "SECURITY",
];

const FORBIDDEN_PATTERNS = [
  { pattern: /\bINTO\s+(?:TEMP|TEMPORARY|UNLOGGED|OUTFILE|DUMPFILE)\b/i, reason: "SELECT INTO / OUTFILE is forbidden." },
  { pattern: /\bFOR\s+(?:UPDATE|NO\s+KEY\s+UPDATE|SHARE|KEY\s+SHARE)\b/i, reason: "Row-locking clauses (FOR UPDATE/SHARE) are forbidden in read-only queries." },
  { pattern: /\bEXPLAIN\s*\([^)]*\bANALYZE\b/i, reason: "EXPLAIN (ANALYZE) is forbidden to avoid side effects and heavy execution." },
  { pattern: /\bEXPLAIN\s+ANALYZE\b/i, reason: "EXPLAIN ANALYZE is forbidden in read-only guard." },
  { pattern: /\b(pg_read_file|pg_read_binary_file|pg_ls_dir|pg_sleep|pg_terminate_backend|pg_cancel_backend|lo_import|lo_export|dblink)\b/i, reason: "Privileged or blocking PostgreSQL functions are forbidden." },
  { pattern: /\b(pg_authid|pg_shadow|pg_roles|pg_user|pg_stat_activity)\b/i, reason: "Querying sensitive PostgreSQL system catalogs is forbidden." },
];

/**
 * Strips SQL comments and string literals so keyword/semicolon checks cannot be fooled
 * or falsely triggered by text inside single quotes.
 */
function stripCommentsAndStrings(sql) {
  let out = "";
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    // Single-line comment --
    if (ch === "-" && next === "-") {
      i += 2;
      while (i < sql.length && sql[i] !== "\n") {
        i += 1;
      }
      out += " ";
      continue;
    }

    // Block comment /* ... */
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < sql.length && !(sql[i] === "*" && sql[i + 1] === "/")) {
        i += 1;
      }
      i += 2;
      out += " ";
      continue;
    }

    // Single-quoted string literal
    if (ch === "'") {
      i += 1;
      while (i < sql.length) {
        if (sql[i] === "'" && sql[i + 1] === "'") {
          i += 2;
          continue;
        }
        if (sql[i] === "'") {
          i += 1;
          break;
        }
        i += 1;
      }
      out += " '' ";
      continue;
    }

    // Dollar-quoted string (block entirely in read-only guard for safety)
    if (ch === "$") {
      const rest = sql.slice(i);
      if (/^\$[a-zA-Z0-9_]*\$/.test(rest)) {
        return "__DOLLAR_QUOTE_FORBIDDEN__";
      }
    }

    out += ch;
    i += 1;
  }
  return out;
}

/**
 * Validates and normalizes a read-only SQL query, appending a LIMIT when missing.
 * @returns {{ ok: true, sql: string, limit: number, isExplain: boolean } | { ok: false, reason: string }}
 */
export function validateReadOnlySql(rawSql, requestedLimit = DEFAULT_SQL_LIMIT) {
  if (typeof rawSql !== "string" || rawSql.trim().length === 0) {
    return { ok: false, reason: "SQL query must be a non-empty string." };
  }

  const trimmed = rawSql.trim().replace(/;\s*$/, "");
  const sanitized = stripCommentsAndStrings(trimmed);

  if (sanitized === "__DOLLAR_QUOTE_FORBIDDEN__") {
    return { ok: false, reason: "Dollar-quoted blocks ($...$) are forbidden in read-only SQL." };
  }

  if (sanitized.includes(";")) {
    return { ok: false, reason: "Multiple SQL statements (;) are forbidden." };
  }

  const firstTokenMatch = sanitized.trim().match(/^([A-Za-z]+)/);
  const firstToken = firstTokenMatch ? firstTokenMatch[1].toUpperCase() : "";
  if (!["SELECT", "WITH", "EXPLAIN"].includes(firstToken)) {
    return {
      ok: false,
      reason: `Only SELECT, WITH ... SELECT, or EXPLAIN SELECT queries are allowed (got "${firstToken || "unknown"}").`,
    };
  }

  for (const kw of FORBIDDEN_KEYWORDS) {
    const regex = new RegExp(`\\b${kw}\\b`, "i");
    if (regex.test(sanitized)) {
      return { ok: false, reason: `Forbidden SQL keyword "${kw}" detected.` };
    }
  }

  for (const rule of FORBIDDEN_PATTERNS) {
    if (rule.pattern.test(sanitized)) {
      return { ok: false, reason: rule.reason };
    }
  }

  const safeLimit = Math.min(
    MAX_SQL_LIMIT,
    Math.max(1, Number.isFinite(Number(requestedLimit)) ? Math.floor(Number(requestedLimit)) : DEFAULT_SQL_LIMIT),
  );

  const isExplain = firstToken === "EXPLAIN";
  let finalSql = trimmed;

  if (!isExplain) {
    // Wrap in a bounded subquery if no top-level LIMIT is present, or cap explicit high LIMIT
    const limitMatch = sanitized.match(/\bLIMIT\s+(\d+)\b/i);
    if (!limitMatch) {
      finalSql = `SELECT * FROM (${trimmed}) AS _mcp_ro LIMIT ${safeLimit}`;
    } else if (Number(limitMatch[1]) > MAX_SQL_LIMIT) {
      return {
        ok: false,
        reason: `Requested LIMIT ${limitMatch[1]} exceeds maximum allowed rows (${MAX_SQL_LIMIT}).`,
      };
    }
  }

  return { ok: true, sql: finalSql, limit: safeLimit, isExplain };
}
