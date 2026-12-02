"use client";

import { useState } from "react";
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
      if (!res.ok || !data.redirect) throw new Error(data.error ?? "Could not connect. Try again from the app.");
      window.location.assign(data.redirect);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5 text-sm">
      <div>
        <p className="font-medium">{client} will be able to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-neutral-600 dark:text-neutral-300">
          <li>see your mailboxes and the newsletters found in them: senders, number of emails, latest subject and date</li>
          <li>start scans</li>
          <li>unsubscribe you from senders, and mark senders kept or unsubscribed</li>
        </ul>
        <p className="mt-3 text-neutral-500">
          It can&rsquo;t see your mail passwords or the contents of your emails, add or remove mailboxes, or change your
          account. You can disconnect it any time in Settings.
        </p>
      </div>
      <p className="rounded-md bg-neutral-100 px-3 py-2 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
        After you allow it, you go back to <strong className="break-all">{destination}</strong>. Only continue if you
        started connecting {client} yourself.
      </p>
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <a href={cancel} className={`${secondaryButton} justify-center py-2`}>
          Cancel
        </a>
        <button onClick={allow} disabled={busy} className={primaryButton}>
          {busy ? "Connecting…" : "Allow"}
        </button>
      </div>
    </div>
  );
}
