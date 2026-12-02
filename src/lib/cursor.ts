import type { ScanCursor, ScanScope } from "./types";

/** The saved cursor, if the next scan can carry on from it. */
export function usableCursor<K extends ScanCursor["kind"]>(
  cursor: ScanCursor | null | undefined,
  kind: K,
  scope: ScanScope,
  limit: number,
): Extract<ScanCursor, { kind: K }> | null {
  return cursor?.kind === kind && cursor.scope === scope && cursor.limit >= limit
    ? (cursor as Extract<ScanCursor, { kind: K }>)
    : null;
}
