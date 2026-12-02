import "server-only";
import { accountsEnabled, appOrigin } from "./auth-config";
import { db } from "./db";

/**
 * Daily totals for the admin page: one number per day and name. Nothing about who, so no cookies,
 * addresses, user ids or times of day are involved, and none can be worked out from the table later.
 */
export type Metric =
  | "view"
  | "view:search-bot"
  | "view:ai-bot"
  | "view:other-bot"
  | `source:${Source}`
  | "sign-up:requested"
  | "sign-up:completed"
  | "sign-in"
  | "password:reset"
  | "account:deleted"
  | `mailbox:added:${"google" | "microsoft" | "password"}`
  | "mailbox:removed"
  | "scan:done"
  | "scan:failed"
  | "unsubscribe:done"
  | "unsubscribe:manual"
  | "unsubscribe:failed"
  | "unsubscribe:queued"
  | "unsubscribe:paused"
  | "email:sent"
  | "email:failed"
  | "ai:connected"
  | "ai:tool";

export type Source = "direct" | "search" | "ai" | "social" | "other";

const FLUSH_MS = 5_000;
const KEEP_DAYS = 400;

// Kept on globalThis because route bundles don't share module state.
const g = globalThis as unknown as { byeletterCounts?: Map<string, number>; byeletterFlush?: NodeJS.Timeout };
const pending = (g.byeletterCounts ??= new Map());

const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Count one event. Writes are gathered for a few seconds, so a busy page doesn't mean busy disk. */
export function count(metric: Metric) {
  if (!accountsEnabled()) return;
  const key = `${dayOf(Date.now())} ${metric}`;
  pending.set(key, (pending.get(key) ?? 0) + 1);
  g.byeletterFlush ??= setTimeout(flush, FLUSH_MS).unref();
}

function flush() {
  clearTimeout(g.byeletterFlush);
  g.byeletterFlush = undefined;
  const add = db().prepare(
    "INSERT INTO daily_counts (day, name, count) VALUES (?, ?, ?) ON CONFLICT (day, name) DO UPDATE SET count = count + excluded.count",
  );
  for (const [key, n] of pending) {
    const [day, name] = key.split(" ");
    add.run(day, name, n);
  }
  pending.clear();
  db()
    .prepare("DELETE FROM daily_counts WHERE day < ?")
    .run(dayOf(Date.now() - KEEP_DAYS * 86_400_000));
}

const AI_BOTS =
  /GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|PerplexityBot|Perplexity-User|CCBot|Bytespider|cohere-ai|Google-Agent|Google-GeminiNotebook|Google-NotebookLM|meta-externalagent|MistralAI|Amazonbot|DuckAssistBot/i;
const SEARCH_BOTS = /Googlebot|bingbot|DuckDuckBot|YandexBot|Baiduspider|Applebot|Slurp|SeznamBot|Qwantbot|Yeti/i;
const OTHER_BOTS =
  /bot\b|crawl|spider|slurp|preview|monitor|uptime|curl|wget|python|axios|node-fetch|undici|^node$|Go-http|Java\/|okhttp|headless|lighthouse|facebookexternalhit|WhatsApp|Telegram|Slack|Discord|scan/i;

const host = (url: string) => (URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : "");
const isOrUnder = (name: string, domains: string[]) => domains.some((d) => name === d || name.endsWith(`.${d}`));

/** Where a visitor came from, as one of a few kinds. Null when they were already on this site. */
function sourceOf(referrer: string, utm: string): Source | null {
  // ChatGPT and others label their links this way, and often send no referrer.
  const name = host(referrer) || (/^[\w-]+(\.[\w-]+)+$/.test(utm) ? utm.toLowerCase() : "");
  if (!name) return "direct";
  if (name === host(appOrigin() ?? "")) return null;
  const ai = ["chatgpt.com", "chat.openai.com", "claude.ai", "perplexity.ai", "gemini.google.com", "copilot.microsoft.com"];
  if (isOrUnder(name, ai)) return "ai";
  // google.com, google.co.uk, search.yahoo.com, but not google.com.example.org
  if (/(^|\.)(google|bing|yahoo|yandex|duckduckgo|ecosia|baidu|qwant|startpage|kagi)\.((com?\.)?[a-z]{2}|com|org|net)$/.test(name)) {
    return "search";
  }
  if (name === "search.brave.com") return "search";
  const social = ["t.co", "x.com", "twitter.com", "facebook.com", "instagram.com", "linkedin.com", "lnkd.in"];
  if (isOrUnder(name, [...social, "reddit.com", "youtube.com", "tiktok.com", "threads.net", "news.ycombinator.com"])) {
    return "social";
  }
  return "other";
}

/** Count a landing page view, keeping people and bots apart. Only the kind of visit is kept. */
export function countView(headers: Headers, utmSource: string) {
  // Not a visit: the browser loading the page ahead of time. (Our own links to it don't prefetch.)
  const purpose = headers.get("sec-purpose") ?? headers.get("purpose") ?? "";
  if (purpose.includes("prefetch")) return;
  const agent = headers.get("user-agent") ?? "";
  if (AI_BOTS.test(agent)) return count("view:ai-bot");
  if (SEARCH_BOTS.test(agent)) return count("view:search-bot");
  if (!agent || OTHER_BOTS.test(agent)) return count("view:other-bot");
  count("view");
  const source = sourceOf(headers.get("referer") ?? "", utmSource);
  if (source) count(`source:${source}`);
}

export interface Metrics {
  users: number;
  mailboxes: number;
  usersWithMailbox: number;
  /** Every day of the period, oldest first */
  days: string[];
  /** Totals per metric over the period */
  totals: Partial<Record<Metric, number>>;
  /** Totals per metric over the period of equal length before it */
  before: Partial<Record<Metric, number>>;
  series: Record<"view" | "sign-up:completed" | "mailbox:added", number[]>;
}

export function readMetrics(period: number): Metrics {
  flush();
  const one = (sql: string) => Number(db().prepare(sql).get()!.n);
  const today = Date.now();
  const days = Array.from({ length: period }, (_, i) => dayOf(today - (period - 1 - i) * 86_400_000));
  const since = dayOf(today - (2 * period - 1) * 86_400_000);
  const rows = db().prepare("SELECT day, name, count FROM daily_counts WHERE day >= ?").all(since);

  const totals: Metrics["totals"] = {};
  const before: Metrics["before"] = {};
  const index = new Map(days.map((d, i) => [d, i]));
  const empty = () => days.map(() => 0);
  const series: Metrics["series"] = { view: empty(), "sign-up:completed": empty(), "mailbox:added": empty() };
  for (const row of rows) {
    const name = String(row.name) as Metric;
    const i = index.get(String(row.day));
    const into = i === undefined ? before : totals;
    into[name] = (into[name] ?? 0) + Number(row.count);
    const key = name.startsWith("mailbox:added:") ? "mailbox:added" : name;
    if (i !== undefined && Object.hasOwn(series, key)) series[key as keyof Metrics["series"]][i] += Number(row.count);
  }
  return {
    users: one("SELECT COUNT(*) n FROM users"),
    mailboxes: one("SELECT COUNT(*) n FROM boxes WHERE kind = 'account' AND user_id IN (SELECT id FROM users)"),
    usersWithMailbox: one(
      "SELECT COUNT(DISTINCT user_id) n FROM boxes WHERE kind = 'account' AND user_id IN (SELECT id FROM users)",
    ),
    days,
    totals,
    before,
    series,
  };
}
