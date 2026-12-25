/**
 * Tool Policy Preflight & Output Limiter for core_infra_ai MCP Starter (v0.4.0).
 *
 * Classifies tools by risk tier, blocks disabled/expensive tools before execution,
 * and caps output length so raw payloads never bloat the LLM context window.
 */

export const DEFAULT_MAX_OUTPUT_LINES = 220;
export const DEFAULT_MAX_OUTPUT_CHARS = 12_000;

/** @typedef {"read-only" | "memory-write" | "external-live" | "expensive"} ToolPolicyTier */

/**
 * Parses comma-separated MCP_BLOCKED_TOOLS into a normalized lowercase Set.
 */
export function parseBlockedTools(rawValue = process.env.MCP_BLOCKED_TOOLS ?? "") {
  return new Set(
    String(rawValue)
      .split(",")
      .map((name) => name.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Evaluates whether a tool call is permitted under current environment policy.
 */
export function checkToolPolicy(
  toolName,
  tiers = ["read-only"],
  env = process.env,
) {
  const normalizedName = String(toolName).trim().toLowerCase();
  const blocked = parseBlockedTools(env.MCP_BLOCKED_TOOLS ?? "");
  if (blocked.has(normalizedName)) {
    return {
      allowed: false,
      reason: `Tool "${toolName}" is blocked by MCP_BLOCKED_TOOLS policy.`,
    };
  }

  if (tiers.includes("expensive") && env.MCP_ENABLE_EXPENSIVE_TOOLS !== "1") {
    return {
      allowed: false,
      reason: `Tool "${toolName}" is marked expensive. Set MCP_ENABLE_EXPENSIVE_TOOLS=1 to enable it.`,
    };
  }

  return { allowed: true };
}

/**
 * Truncates plain-text output to stay safely within line and character caps.
 */
export function truncateOutput(
  text,
  options = { maxLines: DEFAULT_MAX_OUTPUT_LINES, maxChars: DEFAULT_MAX_OUTPUT_CHARS },
) {
  const maxLines = options.maxLines ?? DEFAULT_MAX_OUTPUT_LINES;
  const maxChars = options.maxChars ?? DEFAULT_MAX_OUTPUT_CHARS;
  const normalized = String(text ?? "");

  const lines = normalized.split("\n");
  let output = normalized;
  let truncatedLines = 0;

  if (lines.length > maxLines) {
    truncatedLines = lines.length - maxLines;
    output = lines.slice(0, maxLines).join("\n");
  }

  let truncatedChars = 0;
  if (output.length > maxChars) {
    truncatedChars = output.length - maxChars;
    output = output.slice(0, maxChars);
  }

  if (truncatedLines > 0 || truncatedChars > 0) {
    const parts = [];
    if (truncatedLines > 0) {
      parts.push(`${truncatedLines} lines`);
    }
    if (truncatedChars > 0) {
      parts.push(`${truncatedChars} chars`);
    }
    output += `\n... [truncated ${parts.join(", ")} by MCP Output Limiter — narrow your query or filter]`;
  }

  return output;
}

/**
 * Wraps tool execution through: Policy Preflight -> Execution -> Safe Error Handling -> Output Truncation.
 */
export async function executeWithPolicy({
  toolName,
  tiers,
  env = process.env,
  maxLines = DEFAULT_MAX_OUTPUT_LINES,
  maxChars = DEFAULT_MAX_OUTPUT_CHARS,
  handler,
}) {
  const decision = checkToolPolicy(toolName, tiers, env);
  if (!decision.allowed) {
    return {
      isError: true,
      text: `POLICY_BLOCKED: ${decision.reason}`,
    };
  }

  try {
    const rawText = await handler();
    return {
      isError: false,
      text: truncateOutput(rawText, { maxLines, maxChars }),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      isError: true,
      text: truncateOutput(`TOOL_ERROR (${toolName}): ${message}`, { maxLines: 40, maxChars: 2000 }),
    };
  }
}
