"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { getProvider } from "@/lib/providers";
import type { AccountSummary, Overview } from "@/lib/types";
import { OAUTH_NAMES, startOAuth } from "./oauth-sign-in";
import OutboxNotice from "./outbox-notice";
import { runningSettings, scanAllHint, scanHint } from "./scan-hints";
import ScanControls from "./scan-controls";
import ScanStatus from "./scan-status";
import { Alert, card, PageHeader, primaryButton, secondaryButton } from "./ui";
import { useOverview } from "./use-overview";

function MailboxCard({
  account,
  busy,
  progress,
  onScan,
  onChanged,
}: {
  account: AccountSummary;
  busy: boolean;
  progress: Overview["progress"][string] | undefined;
  onScan: Parameters<typeof ScanControls>[0]["onScan"];
  onChanged: () => Promise<void>;
}) {
  const i18n = useI18n();
  const { t, msg, ago } = i18n;
  const [renaming, setRenaming] = useState(false);
  const [label, setLabel] = useState(account.label);
  const [reconnectError, setReconnectError] = useState<string | null>(null);
  const signInWith = account.auth === "password" ? undefined : account.auth;
  const provider =
    account.providerId === "custom" ? t("mailbox.form.customProvider") : (getProvider(account.providerId)?.name ?? t("mailbox.card.customServer"));

  async function saveLabel() {
    setRenaming(false);
    if (!label.trim() || label === account.label) return setLabel(account.label);
    await fetch(`/api/accounts/${account.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label }),
    });
    await onChanged();
  }

  async function remove() {
    if (!confirm(t("mailbox.card.confirmRemove", { email: account.email }))) return;
    await fetch(`/api/accounts/${account.id}`, { method: "DELETE" });
    await onChanged();
  }

  return (
    <article className={`${card} flex min-w-0 flex-col gap-4 p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {renaming ? (
            <input
              autoFocus
              value={label}
              maxLength={80}
              onChange={(e) => setLabel(e.target.value)}
              onBlur={saveLabel}
              onKeyDown={(e) => e.key === "Enter" && saveLabel()}
              className="w-full rounded border border-neutral-300 bg-transparent px-2 py-0.5 font-semibold dark:border-neutral-700"
            />
          ) : (
            <button onClick={() => setRenaming(true)} className="block max-w-full truncate text-start font-semibold hover:underline" title={t("mailbox.card.rename")}>
              {account.label}
            </button>
          )}
          <p className="truncate text-sm text-neutral-500">{account.email}</p>
          <p className="mt-1 text-xs text-neutral-400">
            {provider} · {account.protocol === "graph" ? "Microsoft Graph" : account.protocol.toUpperCase()}
            {account.hasSmtp && account.protocol !== "graph" ? " · SMTP" : ""}
            {account.auth !== "password" ? ` · ${t("mailbox.card.signIn", { provider: OAUTH_NAMES[account.auth] })}` : ""}
          </p>
        </div>
        <button onClick={remove} className="-m-2 shrink-0 p-2 text-xs text-neutral-400 hover:text-red-600" aria-label={t("mailbox.card.removeLabel", { email: account.email })}>
          {t("mailbox.card.remove")}
        </button>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-neutral-50 p-2 dark:bg-neutral-950/50">
          <dt className="text-xs text-neutral-500">{t("mailbox.card.newsletters")}</dt>
          <dd className="text-lg font-semibold tabular-nums">{account.newsletterCount}</dd>
        </div>
        <div className="rounded-lg bg-neutral-50 p-2 dark:bg-neutral-950/50">
          <dt className="text-xs text-neutral-500">{t("mailbox.card.unsubscribed")}</dt>
          <dd className="text-lg font-semibold tabular-nums">{account.unsubscribedCount}</dd>
        </div>
        <div className="rounded-lg bg-neutral-50 p-2 dark:bg-neutral-950/50">
          <dt className="text-xs text-neutral-500">{t("mailbox.card.lastScan")}</dt>
          <dd className="truncate pt-1 text-sm font-medium">{ago(account.lastScanAt)}</dd>
        </div>
      </dl>

      {account.lastScanAt && (
        <p className="-mt-2 text-xs text-neutral-500">
          {t(
            account.lastScanKind === "new"
              ? account.lastScanScope === "all"
                ? "mailbox.card.readNewAll"
                : "mailbox.card.readNewInbox"
              : account.lastScanScope === "all"
                ? "mailbox.card.readAll"
                : "mailbox.card.readInbox",
            { count: account.lastScanScanned ?? 0 },
          )}
          {account.keptCount > 0 && t("mailbox.card.kept", { count: account.keptCount })}
        </p>
      )}

      {busy ? (
        <ScanStatus progress={progress} />
      ) : (
        account.lastError && <p className="text-xs text-red-600 dark:text-red-400">{t("mailbox.card.lastFailed", { error: msg(account.lastError) })}</p>
      )}

      {!busy && signInWith && account.lastError && (
        <button
          onClick={() =>
            startOAuth(signInWith, { accountId: account.id }, i18n).catch((err: Error) => setReconnectError(err.message))
          }
          className={secondaryButton}
        >
          {t("mailbox.card.reconnect", { provider: OAUTH_NAMES[signInWith] })}
        </button>
      )}
      {reconnectError && <p className="text-xs text-red-600 dark:text-red-400">{reconnectError}</p>}

      <div className="mt-auto">
        <ScanControls
          label={t("mailbox.card.scan")}
          variant="secondary"
          busy={busy}
          allowAllFolders={account.protocol !== "pop3"}
          initial={
            account.lastScanScope && account.lastScanLimit
              ? { scope: account.lastScanScope, limit: account.lastScanLimit }
              : undefined
          }
          running={progress && { scope: progress.scope, limit: progress.limit }}
          canFull={account.protocol !== "pop3" && account.cursor !== null}
          describe={(scope, limit, full) => scanHint(t, account, scope, limit, full)}
          onScan={onScan}
        />
      </div>
    </article>
  );
}

export default function Mailboxes({ initial }: { initial: Overview }) {
  const { t, rich } = useI18n();
  const { data, refresh, scan, active, error } = useOverview(initial);
  const { accounts, progress } = data;
  const isBusy = (id: string) => progress[id]?.state === "queued" || progress[id]?.state === "scanning";

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("mailbox.page.title")}
        subtitle={t("mailbox.page.subtitle")}
        actions={
          <>
            {accounts.length > 1 && (
              <ScanControls
                label={t("mailbox.page.scanAll")}
                variant="secondary"
                busy={active}
                allowAllFolders={accounts.some((a) => a.protocol !== "pop3")}
                running={runningSettings(progress)}
                canFull={accounts.some((a) => a.protocol !== "pop3" && a.cursor !== null)}
                describe={(scope, limit, full) => scanAllHint(t, accounts, scope, limit, full)}
                onScan={(scope, limit, full) => scan(undefined, scope, limit, full)}
              />
            )}
            <Link href="/mailboxes/new" className={primaryButton}>
              {t("mailbox.page.add")}
            </Link>
          </>
        }
      />

      {error && <Alert>{error}</Alert>}

      <OutboxNotice accounts={accounts} onChanged={refresh} />

      {accounts.length === 0 ? (
        <div className={`${card} p-10 text-center text-sm text-neutral-500`}>
          {rich("mailbox.page.empty", {
            link: (text) => (
              <Link href="/mailboxes/new" className="text-violet-600 hover:underline">
                {text}
              </Link>
            ),
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => (
            <MailboxCard
              key={a.id}
              account={a}
              busy={isBusy(a.id)}
              progress={progress[a.id]}
              onScan={(scope, limit, full) => scan([a.id], scope, limit, full)}
              onChanged={refresh}
            />
          ))}
        </div>
      )}

      {accounts.length > 0 && (
        <p className="text-xs text-neutral-500">
          {rich("mailbox.page.dashboardNote", {
            link: (text) => (
              <Link href="/" className="text-violet-600 hover:underline dark:text-violet-400">
                {text}
              </Link>
            ),
          })}
        </p>
      )}
    </div>
  );
}
