"use client";

import { useI18n } from "@/i18n/client";
import type { ScanProgress } from "@/lib/types";

/** Live status for a mailbox scan: what it reads, where it is, and how far along. */
export default function ScanStatus({ progress }: { progress?: ScanProgress }) {
  const { t, msg } = useI18n();
  if (!progress || progress.state === "done") return null;

  if (progress.state === "error") {
    return <p className="text-xs text-red-600 dark:text-red-400">{t("app.scan.failed", { error: msg(progress.error) })}</p>;
  }

  const what =
    progress.kind === "new"
      ? t("app.scan.newMail")
      : t(progress.scope === "all" ? "app.scan.whatAll" : "app.scan.whatInbox", { count: progress.limit });
  const where =
    progress.state === "queued"
      ? progress.resumed
        ? t("app.scan.restarting")
        : t("app.scan.waitingToStart")
      : progress.folder
        ? progress.folderCount && progress.folderCount > 1
          ? t("app.scan.folderOf", { folder: progress.folder, index: String(progress.folderIndex), total: progress.folderCount })
          : progress.folder
        : t("app.scan.connecting");
  const total = progress.state === "scanning" ? progress.expected : undefined;
  const share = total ? Math.min(100, Math.max(2, (progress.scanned / total) * 100)) : 0;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
        <span className="min-w-0 truncate">
          {what} · <bdi>{where}</bdi>
        </span>
        <span className="shrink-0 tabular-nums">
          {total
            ? t("app.scan.progressOf", { scanned: progress.scanned, total })
            : t("app.scan.read", { scanned: progress.scanned })}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
        role="progressbar"
        aria-label={t("app.scan.progress")}
        aria-valuemin={0}
        aria-valuemax={total || undefined}
        aria-valuenow={total ? progress.scanned : undefined}
        // The indeterminate sweep (keyframes "scan") moves left to right; keep it on screen in RTL.
        dir={total ? undefined : "ltr"}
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
