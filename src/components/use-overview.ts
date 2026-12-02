"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import type { Overview, ScanScope } from "@/lib/types";

const POLL_MS = 1500;
/** While unsubscribe emails wait; they go out a minute or more apart. */
const SENDING_POLL_MS = 20_000;

/** Dashboard state from /api/overview; polls while any scan is queued or running, or emails wait. */
export function useOverview(initial: Overview) {
  const router = useRouter();
  const { t, msg } = useI18n();
  const [data, setData] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/overview", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/unlock");
        return;
      }
      if (res.ok) setData(await res.json());
    } catch {
      // transient network error; next poll retries
    }
  }, [router]);

  const active = Object.values(data.progress).some((p) => p.state === "queued" || p.state === "scanning");

  const sending = data.accounts.some((a) => a.outbox);

  useEffect(() => {
    if (!active && !sending) return;
    const timer = setInterval(refresh, active ? POLL_MS : SENDING_POLL_MS);
    return () => clearInterval(timer);
  }, [active, sending, refresh]);

  const scan = useCallback(
    async (accountIds: string[] | undefined, scope: ScanScope, limit: number, full = false) => {
      setError(null);
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountIds, scope, limit, full }),
      });
      if (!res.ok) {
        const serverError: string | undefined = (await res.json().catch(() => null))?.error;
        // The API answers in English; show it in the reader's language.
        setError(serverError ? msg(serverError) : t("app.scan.couldNotStart"));
      }
      await refresh();
    },
    [refresh, t, msg],
  );

  return { data, refresh, scan, active, error };
}
