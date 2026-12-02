"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import type { Translator } from "@/i18n/translate";
import type { AccountSummary } from "@/lib/types";
import { card, secondaryButton } from "./ui";

function describe({ t, time }: Translator, o: NonNullable<AccountSummary["outbox"]>): string {
  const waiting = t("app.outbox.waiting", { count: o.queued });
  if (o.pauseReason === "blocked") return t("app.outbox.blocked", { waiting, time: time(o.pausedUntil) });
  if (o.pauseReason === "login") return t("app.outbox.login", { waiting });
  const next = o.nextAt ? t("app.outbox.next", { time: time(o.nextAt) }) : "";
  const later = o.sending ? "" : t("app.outbox.later");
  return `${t("app.outbox.paced", { waiting })}${next}${later}`;
}

/** Unsubscribe emails waiting to go out, per mailbox, with Resume and Cancel. */
export default function OutboxNotice({ accounts, onChanged }: { accounts: AccountSummary[]; onChanged: () => Promise<void> }) {
  const router = useRouter();
  const i18n = useI18n();
  const { t } = i18n;
  const [working, setWorking] = useState<string | null>(null);
  const waiting = accounts.filter((a) => a.outbox);
  if (waiting.length === 0) return null;

  async function act(accountId: string, action: "resume" | "cancel") {
    if (action === "cancel" && !confirm(t("app.outbox.confirmCancel"))) return;
    setWorking(accountId);
    const res = await fetch("/api/outbox", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, action }),
    });
    if (res.status === 401) router.replace("/unlock");
    setWorking(null);
    await onChanged();
  }

  return (
    <section aria-label={t("app.outbox.label")} className={`${card} divide-y divide-neutral-200 dark:divide-neutral-800`}>
      {waiting.map((a) => {
        const o = a.outbox!;
        const paused = o.pauseReason === "blocked" || o.pauseReason === "login";
        return (
          <div key={a.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{a.label}</p>
              <p className={`text-xs ${paused ? "text-amber-700 dark:text-amber-300" : "text-neutral-500"}`}>{describe(i18n, o)}</p>
            </div>
            <div className="flex w-full justify-end gap-2 sm:w-auto">
              {paused && (
                <button onClick={() => act(a.id, "resume")} disabled={working === a.id} className={secondaryButton}>
                  {t("app.outbox.resume")}
                </button>
              )}
              <button onClick={() => act(a.id, "cancel")} disabled={working === a.id} className={secondaryButton}>
                {t("app.outbox.cancelAll")}
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
