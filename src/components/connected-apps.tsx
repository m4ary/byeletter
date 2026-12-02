"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { useI18n } from "@/i18n/client";
import { card, secondaryButton } from "./ui";

/** Claude's own menu names, kept in English as Claude shows them. */
const CLAUDE_MENU = ["Settings", "Connectors", "Add custom connector"];

interface Connection {
  id: string;
  client: string;
  redirectHost: string;
  createdAt: string;
  lastUsedAt: string | null;
}

/** Settings: the MCP address for AI apps, and the apps connected so far. */
export default function ConnectedApps() {
  const { t, rich, ago } = useI18n();
  const [data, setData] = useState<{ enabled: boolean; url: string | null; connections: Connection[] } | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/connections", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    // Loads once on mount; the list is small and changes only here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function disconnect(c: Connection) {
    if (!confirm(t("settings.ai.confirmDisconnect", { client: c.client }))) return;
    await fetch(`/api/connections/${encodeURIComponent(c.id)}`, { method: "DELETE" });
    await load();
  }

  async function copy() {
    if (!data?.url) return;
    await navigator.clipboard.writeText(data.url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className={`${card} space-y-4 p-6`}>
      <div>
        <h2 className="font-semibold">{t("settings.ai.title")}</h2>
        <p className="mt-1 text-sm text-neutral-500">{t("settings.ai.text")}</p>
      </div>
      {!data ? (
        <p className="text-sm text-neutral-500">{t("settings.ai.loading")}</p>
      ) : !data.enabled ? (
        <p className="text-sm text-neutral-500">
          {rich("settings.ai.needsUrl", { code: (text) => <code>{text}</code> })}
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400">{t("settings.ai.address")}</p>
            <div className="flex items-stretch gap-2">
              <code
                dir="ltr"
                className="min-w-0 flex-1 select-all break-all rounded-md border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-950">
                {data.url}
              </code>
              <button onClick={copy} className={`${secondaryButton} shrink-0`} aria-label={t("settings.ai.copyLabel")}>
                {copied ? t("settings.ai.copied") : t("settings.ai.copy")}
              </button>
            </div>
            <p className="text-xs text-neutral-500">
              {rich("settings.ai.howTo", {
                path: (
                  <strong>
                    {CLAUDE_MENU.map((item, i) => (
                      <Fragment key={item}>
                        {i > 0 && t("settings.ai.arrow")}
                        <bdi>{item}</bdi>
                      </Fragment>
                    ))}
                  </strong>
                ),
                b: (text) => <strong>{text}</strong>,
              })}
            </p>
          </div>
          {data.connections.length > 0 && (
            <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {data.connections.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.client}</p>
                    <p className="truncate text-xs text-neutral-500">
                      <bdi>{c.redirectHost}</bdi> · {t("settings.ai.connected", { when: ago(c.createdAt) })}
                      {c.lastUsedAt && ` · ${t("settings.ai.lastUsed", { when: ago(c.lastUsedAt) })}`}
                    </p>
                  </div>
                  <button onClick={() => disconnect(c)} className={secondaryButton}>
                    {t("settings.ai.disconnect")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
