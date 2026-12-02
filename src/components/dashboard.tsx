"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import type { Overview } from "@/lib/types";
import NewsletterTable from "./newsletter-table";
import OutboxNotice from "./outbox-notice";
import { runningSettings, scanAllHint } from "./scan-hints";
import ScanControls from "./scan-controls";
import ScanStatus from "./scan-status";
import { Alert, card, PageHeader, primaryButton, StatCard } from "./ui";
import { useOverview } from "./use-overview";

export default function Dashboard({ initial }: { initial: Overview }) {
  const { t, num, ago } = useI18n();
  const { data, refresh, scan, active, error } = useOverview(initial);
  const { accounts, progress, stats } = data;

  if (accounts.length === 0) {
    return (
      <div className={`${card} mx-auto mt-10 max-w-lg p-10 text-center`}>
        <h1 className="text-2xl font-semibold tracking-tight">{t("app.dashboard.welcomeTitle")}</h1>
        <p className="mt-2 text-sm text-neutral-500">{t("app.dashboard.welcomeBody")}</p>
        <Link href="/mailboxes/new" className={`${primaryButton} mt-6`}>
          {t("app.dashboard.addMailbox")}
        </Link>
      </div>
    );
  }

  const lastScan = accounts
    .map((a) => a.lastScanAt)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);
  const hasImap = accounts.some((a) => a.protocol !== "pop3");
  const scanning = accounts.filter((a) => progress[a.id] && progress[a.id].state !== "done");

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("app.dashboard.title")}
        subtitle={t("app.dashboard.subtitle", { ago: ago(lastScan ?? null), count: accounts.length })}
        actions={
          <ScanControls
            label={accounts.length > 1 ? t("app.dashboard.scanAll") : t("app.dashboard.scan")}
            busy={active}
            allowAllFolders={hasImap}
            running={runningSettings(progress)}
            canFull={accounts.some((a) => a.protocol !== "pop3" && a.cursor !== null)}
            describe={(scope, limit, full) => scanAllHint(t, accounts, scope, limit, full)}
            onScan={(scope, limit, full) => scan(undefined, scope, limit, full)}
          />
        }
      />

      {error && <Alert>{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("app.dashboard.stats.mailboxes")} value={stats.mailboxes} />
        <StatCard
          label={t("app.dashboard.stats.newsletters")}
          value={stats.newsletters}
          hint={stats.kept ? t("app.dashboard.stats.sendersKept", { kept: stats.kept }) : t("app.dashboard.stats.senders")}
        />
        <StatCard
          label={t("app.dashboard.stats.emails")}
          value={num(stats.emails)}
          hint={t("app.dashboard.stats.emailsHint")}
        />
        <StatCard
          label={t("app.dashboard.stats.unsubscribed")}
          value={stats.unsubscribed}
          hint={
            stats.newsletters
              ? t("app.dashboard.stats.share", { percent: Math.round((stats.unsubscribed / stats.newsletters) * 100) })
              : undefined
          }
        />
      </div>

      {scanning.length > 0 && (
        <section className={`${card} divide-y divide-neutral-200 dark:divide-neutral-800`}>
          {scanning.map((a) => (
            <div key={a.id} className="space-y-1 px-4 py-3">
              <p className="text-sm font-medium">{a.label}</p>
              <ScanStatus progress={progress[a.id]} />
            </div>
          ))}
        </section>
      )}

      <OutboxNotice accounts={accounts} onChanged={refresh} />

      <NewsletterTable rows={data.newsletters} accounts={accounts} onChanged={refresh} />
    </div>
  );
}
