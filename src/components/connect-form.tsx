"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { Alert, primaryButton, secondaryButton } from "./ui";

/** Consent for an AI app connecting over MCP. */
export default function ConnectForm({
  params,
  client,
  destination,
  cancel,
}: {
  params: Record<string, string>;
  client: string;
  destination: string;
  cancel: string;
}) {
  const { t, rich, msg } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function allow() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      const data = (await res.json().catch(() => ({}))) as { redirect?: string; error?: string };
      if (!res.ok || !data.redirect) throw new Error(data.error ?? t("account.connect.failed"));
      window.location.assign(data.redirect);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 text-sm">
      <div>
        <p className="font-medium">{t("account.connect.willBeAble", { client })}</p>
        <ul className="mt-2 list-disc space-y-1 ps-5 text-neutral-600 dark:text-neutral-300">
          <li>{t("account.connect.see")}</li>
          <li>{t("account.connect.scan")}</li>
          <li>{t("account.connect.unsubscribe")}</li>
        </ul>
        <p className="mt-3 text-neutral-500">{t("account.connect.cannot")}</p>
      </div>
      <p className="rounded-md bg-neutral-100 px-3 py-2 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
        {rich(
          "account.connect.after",
          { destination: <strong className="break-all" dir="ltr">{destination}</strong> },
          { client },
        )}
      </p>
      {error && <Alert>{msg(error)}</Alert>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <a href={cancel} className={`${secondaryButton} justify-center py-2`}>
          {t("account.connect.cancel")}
        </a>
        <button onClick={allow} disabled={busy} className={primaryButton}>
          {busy ? t("account.connect.busy") : t("account.connect.allow")}
        </button>
      </div>
    </div>
  );
}
