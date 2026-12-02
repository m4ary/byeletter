"use client";

import { useCallback, useEffect, useState } from "react";
import { card, secondaryButton, timeAgo } from "./ui";

interface Connection {
  id: string;
  client: string;
  redirectHost: string;
  createdAt: string;
  lastUsedAt: string | null;
}

/** Settings: the MCP address for AI apps, and the apps connected so far. */
export default function ConnectedApps() {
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
    if (!confirm(`Disconnect ${c.client}? It will no longer be able to use Byeletter.`)) return;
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
        <h2 className="font-semibold">AI apps</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Let Claude or another AI app with MCP connectors scan your mailboxes, list newsletters and unsubscribe for
          you. It never sees your mail passwords or the contents of your emails.
        </p>
      </div>
      {!data ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : !data.enabled ? (
        <p className="text-sm text-neutral-500">
          To connect AI apps, the server needs <code>APP_URL</code> set to its https address.
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <p className="text-xs font-medium text-neutral-600 dark:text-neutral-400">Connector address</p>
            <div className="flex items-stretch gap-2">
              <code className="min-w-0 flex-1 select-all break-all rounded-md border border-neutral-300 bg-neutral-50 px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-950">
                {data.url}
              </code>
              <button onClick={copy} className={`${secondaryButton} shrink-0`} aria-label="Copy connector address">
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-xs text-neutral-500">
              In Claude, open <strong>Settings → Connectors → Add custom connector</strong>, paste this address, then
              click <strong>Connect</strong> and allow access here. Other apps that support remote MCP servers work the
              same way.
            </p>
          </div>
          {data.connections.length > 0 && (
            <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {data.connections.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{c.client}</p>
                    <p className="truncate text-xs text-neutral-500">
                      {c.redirectHost} · connected {timeAgo(c.createdAt)}
                      {c.lastUsedAt && ` · last used ${timeAgo(c.lastUsedAt)}`}
                    </p>
                  </div>
                  <button onClick={() => disconnect(c)} className={secondaryButton}>
                    Disconnect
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
