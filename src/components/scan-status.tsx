import type { ScanProgress } from "@/lib/types";

const n = (x: number) => x.toLocaleString("en-US");

/** Live status for a mailbox scan: what it reads, where it is, and how far along. */
export default function ScanStatus({ progress }: { progress?: ScanProgress }) {
  if (!progress || progress.state === "done") return null;

  if (progress.state === "error") {
    return <p className="text-xs text-red-600 dark:text-red-400">Scan failed: {progress.error}</p>;
  }

  const what =
    progress.kind === "new"
      ? "New mail"
      : `${progress.scope === "all" ? "All folders" : "Inbox"} · newest ${n(progress.limit)}${progress.scope === "all" ? " per folder" : ""}`;
  const where =
    progress.state === "queued"
      ? progress.resumed
        ? "Starting again after a server restart…"
        : "Waiting to start…"
      : progress.folder
        ? `${progress.folder}${progress.folderCount && progress.folderCount > 1 ? ` (${progress.folderIndex}/${progress.folderCount})` : ""}`
        : "Connecting…";
  const total = progress.state === "scanning" ? progress.expected : undefined;
  const share = total ? Math.min(100, Math.max(2, (progress.scanned / total) * 100)) : 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
        <span className="min-w-0 truncate">
          {what} · {where}
        </span>
        <span className="shrink-0 tabular-nums">
          {total ? `${n(progress.scanned)} of ${n(total)}` : `${n(progress.scanned)} read`}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
        role="progressbar"
        aria-label="Scan progress"
        aria-valuemin={0}
        aria-valuemax={total || undefined}
        aria-valuenow={total ? progress.scanned : undefined}
      >
        {total ? (
          <div className="h-full rounded-full bg-violet-500 transition-[width] duration-500" style={{ width: `${share}%` }} />
        ) : (
          <div
            className={`h-full rounded-full bg-violet-500 ${progress.state === "queued" ? "w-1/12 opacity-40" : "w-1/3 animate-[scan_1.2s_ease-in-out_infinite]"}`}
          />
        )}
      </div>
    </div>
  );
}
