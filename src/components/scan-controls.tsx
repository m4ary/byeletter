"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import type { ScanScope } from "@/lib/types";
import { primaryButton, secondaryButton, selectClass } from "./ui";

const DEPTHS = [100, 500, 1000, 2000, 5000];

type Settings = { scope: ScanScope; limit: number };

/** Scope + depth pickers with a scan button, and a line saying what the scan will read. */
export default function ScanControls({
  label,
  busy,
  allowAllFolders = true,
  variant = "primary",
  initial,
  running,
  canFull = false,
  describe,
  onScan,
}: {
  label: string;
  busy?: boolean;
  allowAllFolders?: boolean;
  variant?: "primary" | "secondary";
  /** Starting values, e.g. those of the last scan */
  initial?: Settings;
  /** Settings of the scan in progress, shown while it runs */
  running?: Settings;
  /** Offer reading everything again instead of only new mail */
  canFull?: boolean;
  describe?: (scope: ScanScope, limit: number, full: boolean) => string;
  onScan: (scope: ScanScope, limit: number, full: boolean) => void | Promise<void>;
}) {
  const { t } = useI18n();
  const [scope, setScope] = useState<ScanScope>(initial?.scope ?? "inbox");
  const [limit, setLimit] = useState(initial?.limit ?? 500);
  const [full, setFull] = useState(false);

  const shown = busy && running ? running : { scope: allowAllFolders ? scope : "inbox", limit };
  const depths = DEPTHS.includes(shown.limit) ? DEPTHS : [...DEPTHS, shown.limit].sort((a, b) => a - b);
  const hint = busy ? undefined : describe?.(shown.scope, shown.limit, canFull && full);

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={t("app.scan.folders")}
          className={selectClass}
          value={shown.scope}
          disabled={busy}
          onChange={(e) => setScope(e.target.value as ScanScope)}
        >
          <option value="inbox">{t("app.scan.inbox")}</option>
          <option value="all" disabled={!allowAllFolders}>
            {t("app.scan.allFolders") + (allowAllFolders ? "" : t("app.scan.imapOnly"))}
          </option>
        </select>
        <select
          aria-label={t("app.scan.depth")}
          className={selectClass}
          value={shown.limit}
          disabled={busy}
          onChange={(e) => setLimit(Number(e.target.value))}
        >
          {depths.map((d) => (
            <option key={d} value={d}>
              {t("app.scan.newest", { count: d })}
            </option>
          ))}
        </select>
        <button
          className={variant === "primary" ? primaryButton : secondaryButton}
          disabled={busy}
          onClick={() => onScan(shown.scope, shown.limit, canFull && full)}
        >
          {busy ? t("app.scan.scanning") : label}
        </button>
      </div>
      {(hint || (canFull && !busy)) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
          {hint && <span>{hint}</span>}
          {canFull && !busy && (
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} />
              {t("app.scan.fullRescan")}
            </label>
          )}
        </div>
      )}
    </div>
  );
}
