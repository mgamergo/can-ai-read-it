// robots.txt parsing (RFC 9309 semantics) and per-bot Openness verdicts. Pure.
// Ported from the earlier CLI; verdicts are now computed for a Surface's Entry Page path, because a
// Docs Surface at /docs can be open while the rest of the host is closed (or the other way round).

export type BotKind = "training" | "search" | "user";
export interface Bot {
  token: string; // robots.txt product token
  operator: string;
  kind: BotKind;
}

// Documented AI crawler tokens. "training" collects data for model training; "search" builds an AI
// search/answer index; "user" fetches a page live because a person asked an assistant to.
// The first 15 are the ones SPEC.md names; the rest are other documented AI crawlers.
export const AI_BOTS: Bot[] = [
  { token: "GPTBot", operator: "OpenAI", kind: "training" },
  { token: "ChatGPT-User", operator: "OpenAI", kind: "user" },
  { token: "OAI-SearchBot", operator: "OpenAI", kind: "search" },
  { token: "ClaudeBot", operator: "Anthropic", kind: "training" },
  { token: "Claude-User", operator: "Anthropic", kind: "user" },
  { token: "Claude-SearchBot", operator: "Anthropic", kind: "search" },
  { token: "anthropic-ai", operator: "Anthropic (legacy)", kind: "training" },
  { token: "Google-Extended", operator: "Google", kind: "training" },
  { token: "PerplexityBot", operator: "Perplexity", kind: "search" },
  { token: "Perplexity-User", operator: "Perplexity", kind: "user" },
  { token: "CCBot", operator: "Common Crawl", kind: "training" },
  { token: "Applebot-Extended", operator: "Apple", kind: "training" },
  { token: "Bytespider", operator: "ByteDance", kind: "training" },
  { token: "Meta-ExternalAgent", operator: "Meta", kind: "training" },
  { token: "Amazonbot", operator: "Amazon", kind: "training" },
  { token: "Meta-ExternalFetcher", operator: "Meta", kind: "user" },
  { token: "MistralAI-User", operator: "Mistral", kind: "user" },
  { token: "DuckAssistBot", operator: "DuckDuckGo", kind: "search" },
  { token: "cohere-training-data-crawler", operator: "Cohere", kind: "training" },
  { token: "AI2Bot", operator: "Allen Institute for AI", kind: "training" },
  { token: "PanguBot", operator: "Huawei", kind: "training" },
];

export interface Rule {
  allow: boolean;
  path: string;
}
export interface Group {
  agents: string[]; // lower-cased product tokens
  rules: Rule[];
}
export interface ParsedRobots {
  groups: Group[];
  sitemaps: string[];
  contentSignal: Record<string, string> | null; // Content-Signal directive (search / ai-input / ai-train)
  contentUsage: string[]; // IETF aipref "Content-Usage" lines
}

export function parseRobots(text: string): ParsedRobots {
  const out: ParsedRobots = { groups: [], sitemaps: [], contentSignal: null, contentUsage: [] };
  let cur: Group | null = null;
  let lastWasAgent = false;
  for (const raw of text.replace(/^﻿/, "").split(/\r\n|\r|\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = /^([A-Za-z-]+)\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [] };
        out.groups.push(cur);
      }
      cur.agents.push(val.toLowerCase().split("/")[0].trim());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (key === "allow" || key === "disallow") {
      if (cur) cur.rules.push({ allow: key === "allow", path: val });
    } else if (key === "sitemap") {
      out.sitemaps.push(val);
    } else if (key === "content-signal") {
      out.contentSignal ??= {};
      for (const kv of val.split(",")) {
        const [k, v] = kv.split("=").map((s) => s.trim().toLowerCase());
        if (k) out.contentSignal[k] = v ?? "";
      }
    } else if (key === "content-usage") {
      out.contentUsage.push(val);
    }
  }
  return out;
}

function patternToRegex(p: string): RegExp {
  const anchored = p.endsWith("$");
  const body = (anchored ? p.slice(0, -1) : p)
    .split("*")
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp("^" + body + (anchored ? "$" : ""));
}

/** RFC 9309: the longest matching rule wins; on a tie, allow wins. No matching rule = allowed. */
export function isAllowed(rules: Rule[], path: string): boolean {
  let best: Rule | null = null;
  for (const r of rules) {
    if (r.path === "") continue; // "Disallow:" with no value disallows nothing
    if (!patternToRegex(r.path).test(path)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r;
  }
  return best ? best.allow : true;
}

/** The rules that apply to a bot: its own group(s) if named, else the "*" group(s). */
export function rulesFor(robots: ParsedRobots, token: string): { rules: Rule[]; named: boolean } {
  const t = token.toLowerCase();
  const named = robots.groups.filter((g) => g.agents.includes(t));
  const groups = named.length ? named : robots.groups.filter((g) => g.agents.includes("*"));
  return { rules: groups.flatMap((g) => g.rules), named: named.length > 0 };
}

export type Verdict = "allowed" | "partial" | "blocked";

/**
 * Verdict for one bot on one Surface, judged at the Surface's Entry Page path:
 *  - blocked: the Entry Page path is disallowed and nothing under it is explicitly allowed
 *  - partial: the Entry Page path is disallowed but some deeper paths are allowed, OR the Entry Page
 *    is allowed but the bot is singled out by name with Disallow rules inside the Surface
 *  - allowed: otherwise (including no robots.txt at all)
 */
export function classifyBot(robots: ParsedRobots, token: string, entryPath = "/"): Verdict {
  const { rules, named } = rulesFor(robots, token);
  const path = entryPath || "/";
  const entryOk = isAllowed(rules, path);
  const hasAllowBelow = rules.some((r) => r.allow && r.path !== "" && r.path !== path && r.path.startsWith(path));
  const hasDisallowInside = rules.some((r) => !r.allow && r.path !== "" && r.path.startsWith(path));
  if (!entryOk) return hasAllowBelow ? "partial" : "blocked";
  return named && hasDisallowInside ? "partial" : "allowed";
}

export function classifyAll(robots: ParsedRobots, entryPath = "/"): Record<string, Verdict> {
  const out: Record<string, Verdict> = {};
  for (const b of AI_BOTS) out[b.token] = classifyBot(robots, b.token, entryPath);
  return out;
}

/** True when two Surfaces disagree on any bot. Openness is never averaged, only compared. */
export function opennessDiffers(a: Record<string, Verdict> | null, b: Record<string, Verdict> | null): boolean {
  if (!a || !b) return false;
  return AI_BOTS.some((bot) => (a[bot.token] ?? "allowed") !== (b[bot.token] ?? "allowed"));
}

/** One-word summary of a Surface's Openness across all AI bots. */
export function opennessSummary(bots: Record<string, Verdict> | null): "open" | "closed" | "partial" | "unknown" {
  if (!bots) return "unknown";
  const vs = AI_BOTS.map((b) => bots[b.token] ?? "allowed");
  if (vs.every((v) => v === "allowed")) return "open";
  if (vs.every((v) => v === "blocked")) return "closed";
  return "partial";
}
