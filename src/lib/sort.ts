import type { NewsletterRow } from "./types";

export type NewsletterSort = "emails" | "latest";

/** Most emails first, or newest email first; ties go by the other. Sorts in place. */
export function sortNewsletters<T extends Pick<NewsletterRow, "count" | "latestDate">>(rows: T[], by: NewsletterSort): T[] {
  const latest = (n: T) => n.latestDate ?? "";
  return rows.sort((a, b) =>
    by === "emails" ? b.count - a.count || latest(b).localeCompare(latest(a)) : latest(b).localeCompare(latest(a)) || b.count - a.count,
  );
}
