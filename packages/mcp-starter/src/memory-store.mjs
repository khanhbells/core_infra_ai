/**
 * Tier-2 Working / Episodic Memory Store (local JSON file with TTL + dedup + promotion hints).
 *
 * Strategy (2-Tier Memory):
 *   - Tier 1 (Team Memory in Git): docs/adr/, docs/gotchas.md, docs/glossary.md, pain-points.md
 *   - Tier 2 (Working Memory local): .agents/.working-memory.json (TTL auto-expiry, dedup by topic)
 */
import fs from "node:fs";
import path from "node:path";

export const MAX_SUMMARY_LENGTH = 240;
export const DEFAULT_TTL_DAYS = 7;
export const MAX_TTL_DAYS = 30;
export const PROMOTE_CONFIRMATION_THRESHOLD = 2;

function normalizeTopic(topic) {
  return String(topic ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export class WorkingMemoryStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
  }

  _loadRaw(nowMs = Date.now()) {
    if (!fs.existsSync(this.filePath)) {
      return [];
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.filePath, "utf8"));
      if (!Array.isArray(parsed)) {
        return [];
      }
      // Auto-prune expired entries on read
      return parsed.filter(
        (item) =>
          item &&
          typeof item.topic === "string" &&
          typeof item.summary === "string" &&
          typeof item.expiresAt === "string" &&
          Date.parse(item.expiresAt) > nowMs,
      );
    } catch {
      return [];
    }
  }

  _save(entries) {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, `${JSON.stringify(entries, null, 2)}\n`, "utf8");
  }

  /**
   * Stores a short working note or reinforces an existing matching topic instead of duplicating.
   */
  remember({ topic, summary, tags = [], ttlDays = DEFAULT_TTL_DAYS }, nowMs = Date.now()) {
    const cleanTopic = String(topic ?? "").trim();
    const cleanSummary = String(summary ?? "").trim();
    if (!cleanTopic) {
      throw new Error("topic is required.");
    }
    if (!cleanSummary) {
      throw new Error("summary is required.");
    }
    if (cleanSummary.length > MAX_SUMMARY_LENGTH) {
      throw new Error(`summary exceeds ${MAX_SUMMARY_LENGTH} chars (keep memories atomic).`);
    }

    const clampedTtl = Math.min(MAX_TTL_DAYS, Math.max(1, Math.floor(Number(ttlDays) || DEFAULT_TTL_DAYS)));
    const expiresAt = new Date(nowMs + clampedTtl * 86_400_000).toISOString();
    const nowIso = new Date(nowMs).toISOString();
    const cleanTags = Array.isArray(tags)
      ? Array.from(new Set(tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))).slice(0, 8)
      : [];

    const entries = this._loadRaw(nowMs);
    const topicKey = normalizeTopic(cleanTopic);
    const existing = entries.find((entry) => normalizeTopic(entry.topic) === topicKey);

    if (existing) {
      existing.summary = cleanSummary;
      existing.tags = Array.from(new Set([...(existing.tags ?? []), ...cleanTags])).slice(0, 8);
      existing.confirmations = (existing.confirmations ?? 1) + 1;
      existing.updatedAt = nowIso;
      existing.expiresAt = expiresAt;
      this._save(entries);
      return {
        action: "reinforced",
        entry: existing,
        promoteSuggested: existing.confirmations >= PROMOTE_CONFIRMATION_THRESHOLD,
      };
    }

    const entry = {
      topic: cleanTopic,
      summary: cleanSummary,
      tags: cleanTags,
      confirmations: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
      expiresAt,
    };
    entries.push(entry);
    this._save(entries);
    return {
      action: "created",
      entry,
      promoteSuggested: false,
    };
  }

  /**
   * Recalls active (non-expired) notes filtered by optional query/tag and sorted by relevance.
   */
  recall({ query = "", tag = "", onlyPromotionCandidates = false, limit = 10 } = {}, nowMs = Date.now()) {
    const active = this._loadRaw(nowMs);
    // Persist pruned state if expired records were dropped
    if (fs.existsSync(this.filePath)) {
      this._save(active);
    }

    const qTokens = String(query ?? "")
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    const cleanTag = String(tag ?? "").trim().toLowerCase();

    const scored = [];
    for (const entry of active) {
      if (onlyPromotionCandidates && (entry.confirmations ?? 1) < PROMOTE_CONFIRMATION_THRESHOLD) {
        continue;
      }
      if (cleanTag && !(entry.tags ?? []).includes(cleanTag)) {
        continue;
      }

      const haystack = `${entry.topic} ${entry.summary} ${(entry.tags ?? []).join(" ")}`.toLowerCase();
      let score = entry.confirmations ?? 1;

      if (qTokens.length > 0) {
        let matched = 0;
        for (const token of qTokens) {
          if (haystack.includes(token)) {
            matched += 1;
          }
        }
        if (matched === 0) {
          continue;
        }
        score += matched * 10;
      }

      scored.push({ entry, score });
    }

    scored.sort((a, b) => b.score - a.score || b.entry.updatedAt.localeCompare(a.entry.updatedAt));
    const maxItems = Math.min(30, Math.max(1, Number(limit) || 10));
    return scored.slice(0, maxItems).map((item) => item.entry);
  }
}
