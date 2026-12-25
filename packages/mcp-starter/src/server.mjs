#!/usr/bin/env node
/**
 * Zero-Dependency MCP Server Starter (core_infra_ai v0.4.0)
 *
 * Supports:
 *   1. Stdio transport (default):       node src/server.mjs
 *   2. Streamable HTTP (2025-03-26):    node src/server.mjs --http --port 3845
 *
 * Environment variables:
 *   MCP_WORKSPACE_ROOT          Workspace root directory (default: process.cwd())
 *   READONLY_DATABASE_URL       PostgreSQL connection URL using a READ ONLY DB role
 *   MCP_PG_DRIVER_BASE          Optional package path containing the 'pg' driver
 *   MCP_MEMORY_FILE             Optional path for Tier-2 working memory JSON
 *   MCP_BLOCKED_TOOLS           Comma-separated tool names to block via policy
 *   MCP_ENABLE_EXPENSIVE_TOOLS  Set "1" to unlock expensive-tier tools
 *   MCP_AUTH_TOKEN              Optional Bearer token required in --http mode
 */
import http from "node:http";
import path from "node:path";
import readline from "node:readline";
import { createToolRegistry } from "./tools.mjs";

export const SERVER_INFO = {
  name: "core-infra-ai-mcp",
  version: "1.0.0",
};

export const SUPPORTED_PROTOCOL_VERSION = "2025-03-26";

/**
 * Handles a single JSON-RPC 2.0 MCP message and returns a response object (or null for notifications).
 */
export async function handleJsonRpcMessage(message, registry) {
  if (!message || typeof message !== "object" || message.jsonrpc !== "2.0") {
    return {
      jsonrpc: "2.0",
      id: message?.id ?? null,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request." },
    };
  }

  const { id, method, params } = message;

  // Notifications carry no id and expect no response
  if (id === undefined && typeof method === "string" && method.startsWith("notifications/")) {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params?.protocolVersion ?? SUPPORTED_PROTOCOL_VERSION,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: SERVER_INFO,
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        tools: registry.listTools(),
      },
    };
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const toolArgs = params?.arguments ?? {};
    const outcome = await registry.callTool(toolName, toolArgs);
    return {
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: outcome.text }],
        isError: outcome.isError,
      },
    };
  }

  return {
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

/**
 * Starts the MCP server over stdin/stdout (newline-delimited JSON-RPC 2.0).
 */
export function startStdioServer(registry) {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Number.POSITIVE_INFINITY,
  });

  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return;
    }
    try {
      const payload = JSON.parse(trimmed);
      const response = await handleJsonRpcMessage(payload, registry);
      if (response !== null) {
        process.stdout.write(`${JSON.stringify(response)}\n`);
      }
    } catch {
      process.stdout.write(
        `${JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Parse error: invalid JSON." },
        })}\n`,
      );
    }
  });
}

/**
 * Creates a Streamable HTTP MCP server (POST /mcp + GET /health).
 */
export function createStreamableHttpServer(registry, { authToken = "" } = {}) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");

    if (req.method === "GET" && url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok", server: SERVER_INFO }));
      return;
    }

    if (url.pathname !== "/mcp") {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Not found. Use POST /mcp or GET /health." }));
      return;
    }

    if (authToken) {
      const header = String(req.headers.authorization ?? "");
      if (header !== `Bearer ${authToken}`) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Unauthorized: valid Bearer token required." }));
        return;
      }
    }

    if (req.method !== "POST") {
      res.writeHead(405, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Method not allowed. Use POST /mcp." }));
      return;
    }

    const chunks = [];
    for await (const chunk of req) {
      chunks.push(chunk);
    }
    const rawBody = Buffer.concat(chunks).toString("utf8");

    try {
      const parsed = JSON.parse(rawBody);
      const response = await handleJsonRpcMessage(parsed, registry);
      if (response === null) {
        res.writeHead(202);
        res.end();
        return;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(response));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: "Parse error: invalid JSON body." },
        }),
      );
    }
  });
}

function parseArgs(argv) {
  const opts = { http: false, host: "127.0.0.1", port: 3845 };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--http") {
      opts.http = true;
    } else if (argv[i] === "--port" && argv[i + 1]) {
      opts.port = Number(argv[i + 1]);
      i += 1;
    } else if (argv[i] === "--host" && argv[i + 1]) {
      opts.host = argv[i + 1];
      i += 1;
    }
  }
  return opts;
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectExecution) {
  const opts = parseArgs(process.argv.slice(2));
  const registry = createToolRegistry();

  if (opts.http) {
    const server = createStreamableHttpServer(registry, {
      authToken: process.env.MCP_AUTH_TOKEN ?? "",
    });
    server.listen(opts.port, opts.host, () => {
      process.stderr.write(
        `[mcp-starter] Streamable HTTP listening on http://${opts.host}:${opts.port}/mcp\n`,
      );
    });
  } else {
    startStdioServer(registry);
  }
}
