"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";
import type { MessageKey } from "@/i18n/translate";
import { sortNewsletters, type NewsletterSort } from "@/lib/sort";
import type { AccountSummary, NewsletterRow } from "@/lib/types";
import { card, secondaryButton, selectClass } from "./ui";

type StatusFilter = "review" | "kept" | "unsubscribed" | "all";

const rowKey = (n: NewsletterRow) => `${n.accountId}:${n.address}`;
const isDone = (n: NewsletterRow) => n.unsubscribeState?.status === "done";
const isQueued = (n: NewsletterRow) => n.unsubscribeState?.status === "queued";
const statusOf = (n: NewsletterRow): Exclude<StatusFilter, "all"> => (isDone(n) ? "unsubscribed" : n.kept ? "kept" : "review");

function methodBadges(n: NewsletterRow) {
  const badges: { label: MessageKey; className: string }[] = [];
  if (n.unsubscribe.oneClick && n.unsubscribe.urls.some((u) => u.startsWith("https://"))) {
    badges.push({ label: "app.table.badges.oneClick", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" });
  }
  if (n.unsubscribe.mailtos.length) {
    badges.push({ label: "app.table.badges.email", className: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300" });
  }
  if (n.unsubscribe.urls.length) {
    badges.push({ label: "app.table.badges.link", className: "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300" });
  }
  return badges;
}

async function postUnsubscribe(n: NewsletterRow, action: "unsubscribe" | "mark-done" | "reset") {
  const res = await fetch("/api/unsubscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accountId: n.accountId, address: n.address, action }),
  });
  return res.status;
}

async function postKeep(n: NewsletterRow, keep: boolean) {
  const res = await fetch("/api/keep", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accountId: n.accountId, address: n.address, keep }),
  });
  return res.status;
}

export default function NewsletterTable({
  rows,
  accounts,
  onChanged,
}: {
  rows: NewsletterRow[];
  accounts: AccountSummary[];
  onChanged: () => Promise<void>;
}) {
  const router = useRouter();
  const { t, msg, date, time } = useI18n();
  const [accountFilter, setAccountFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("review");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<NewsletterSort>("emails");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [working, setWorking] = useState<Set<string>>(new Set());
  const [bulkRunning, setBulkRunning] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matching = rows.filter(
      (n) =>
        (accountFilter === "all" || n.accountId === accountFilter) &&
        (statusFilter === "all" || statusOf(n) === statusFilter) &&
        (!q ||
          n.name.toLowerCase().includes(q) ||
          n.address.includes(q) ||
          n.latestSubject.toLowerCase().includes(q)),
    );
    return sortNewsletters(matching, sort);
  }, [rows, accountFilter, statusFilter, query, sort]);

  async function run(n: NewsletterRow, action: "unsubscribe" | "mark-done" | "reset" | "keep" | "unkeep") {
    const key = rowKey(n);
    setWorking((w) => new Set(w).add(key));
    const status = action === "keep" || action === "unkeep" ? await postKeep(n, action === "keep") : await postUnsubscribe(n, action);
    if (status === 401) router.replace("/unlock");
    setWorking((w) => {
      const next = new Set(w);
      next.delete(key);
      return next;
    });
  }

  async function unsubscribeOne(n: NewsletterRow) {
    await run(n, "unsubscribe");
    await onChanged();
  }

  async function unsubscribeSelected() {
    setBulkRunning(true);
    for (const n of visible.filter((r) => selected.has(rowKey(r)) && statusOf(r) === "review" && !isQueued(r))) {
      await run(n, "unsubscribe");
    }
    setSelected(new Set());
    setBulkRunning(false);
    await onChanged();
  }

  const selectable = visible.filter((n) => statusOf(n) === "review" && !isQueued(n));
  const allSelected = selectable.length > 0 && selectable.every((n) => selected.has(rowKey(n)));
  const showMailbox = accounts.length > 1;

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 p-3 dark:border-neutral-800">
        {showMailbox && (
          <select
            aria-label={t("app.table.mailbox")}
            className={`${selectClass} min-w-0 max-w-full`}
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
          >
            <option value="all">{t("app.table.allMailboxes")}</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label={t("app.table.status")}
          className={selectClass}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
        >
          <option value="review">{t("app.table.review")}</option>
          <option value="kept">{t("app.table.kept")}</option>
          <option value="unsubscribed">{t("app.table.unsubscribed")}</option>
          <option value="all">{t("app.table.all")}</option>
        </select>
        <select
          aria-label={t("app.table.sort")}
          className={selectClass}
          value={sort}
          onChange={(e) => setSort(e.target.value as NewsletterSort)}
        >
          <option value="emails">{t("app.table.mostEmails")}</option>
          <option value="latest">{t("app.table.latestEmail")}</option>
        </select>
        <input
          type="search"
          placeholder={t("app.table.search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`${selectClass} min-w-48 flex-1 px-3`}
        />
        <button
          onClick={unsubscribeSelected}
          disabled={selected.size === 0 || bulkRunning}
          className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-40"
        >
          {bulkRunning ? t("app.table.unsubscribing") : t("app.table.unsubscribeSelected", { count: selected.size })}
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="p-10 text-center text-sm text-neutral-500">
          {rows.length === 0
            ? t("app.table.empty")
            : statusFilter === "review" && !query && rows.every((n) => statusOf(n) !== "review")
              ? t("app.table.allReviewed")
              : t("app.table.noMatch")}
        </p>
      ) : (
        <>
          <div className="flex items-center gap-3 border-b border-neutral-200 bg-neutral-50 px-4 py-2 text-xs font-medium text-neutral-500 dark:border-neutral-800 dark:bg-neutral-950/40">
            <input
              type="checkbox"
              aria-label={t("app.table.selectAll")}
              checked={allSelected}
              onChange={(e) => setSelected(e.target.checked ? new Set(selectable.map(rowKey)) : new Set())}
            />
            <span>{t("app.table.senders", { count: visible.length })}</span>
          </div>
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {visible.map((n) => {
              const key = rowKey(n);
              const done = isDone(n);
              const kept = !done && n.kept;
              const busy = working.has(key) || bulkRunning;
              const state = n.unsubscribeState;
              const extraFolders = n.folders.filter((f) => f !== "INBOX");
              return (
                <li key={key} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${done || kept ? "opacity-60" : ""}`}>
                  <input
                    type="checkbox"
                    aria-label={t("app.table.select", { name: n.name })}
                    checked={selected.has(key)}
                    disabled={done || kept || isQueued(n)}
                    onChange={(e) =>
                      setSelected((s) => {
                        const next = new Set(s);
                        if (e.target.checked) next.add(key);
                        else next.delete(key);
                        return next;
                      })
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 truncate font-medium">{n.name}</span>
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                        {t("app.table.emails", { count: n.count })}
                      </span>
                      {methodBadges(n).map((b) => (
                        <span key={b.label} className={`rounded-full px-2 py-0.5 text-xs ${b.className}`}>
                          {t(b.label)}
                        </span>
                      ))}
                    </div>
                    <p className="truncate text-xs text-neutral-500">
                      <bdi>{n.address}</bdi>
                      {n.latestDate && ` · ${date(n.latestDate)}`}
                      {n.latestSubject && (
                        <>
                          {" · "}
                          <bdi>{n.latestSubject}</bdi>
                        </>
                      )}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                      {showMailbox && (
                        <span className="max-w-full truncate rounded bg-violet-50 px-1.5 py-0.5 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
                          {n.accountLabel}
                        </span>
                      )}
                      {extraFolders.map((f) => (
                        <span key={f} className="max-w-full truncate rounded bg-neutral-100 px-1.5 py-0.5 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                          {f}
                        </span>
                      ))}
                    </div>
                    {state && state.detail && (
                      <p
                        className={`mt-1 text-xs ${
                          state.status === "done"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : state.status === "queued"
                              ? "text-sky-700 dark:text-sky-300"
                              : state.status === "manual"
                              ? "text-amber-700 dark:text-amber-300"
                              : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {msg(state.detail)}
                      </p>
                    )}
                  </div>
                  <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
                    {done ? (
                      <>
                        <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{t("app.table.unsubscribed")}</span>
                        <button
                          onClick={async () => {
                            await run(n, "reset");
                            await onChanged();
                          }}
                          className="-m-2 p-2 text-xs text-neutral-500 hover:underline"
                        >
                          {t("app.table.undo")}
                        </button>
                      </>
                    ) : kept ? (
                      <>
                        <span className="text-sm font-medium text-neutral-600 dark:text-neutral-300">{t("app.table.kept")}</span>
                        <button
                          onClick={async () => {
                            await run(n, "unkeep");
                            await onChanged();
                          }}
                          disabled={busy}
                          className="-m-2 p-2 text-xs text-neutral-500 hover:underline"
                        >
                          {t("app.table.undo")}
                        </button>
                      </>
                    ) : state?.status === "queued" ? (
                      <>
                        <span className="text-sm font-medium text-sky-700 dark:text-sky-300">
                          {state.sendAt ? t("app.table.sendsAt", { time: time(state.sendAt) }) : t("app.table.waitingToSend")}
                        </span>
                        <button
                          onClick={async () => {
                            await run(n, "reset");
                            await onChanged();
                          }}
                          disabled={busy}
                          className="-m-2 p-2 text-xs text-neutral-500 hover:underline"
                        >
                          {t("app.table.cancel")}
                        </button>
                      </>
                    ) : state?.status === "manual" && state.url ? (
                      <>
                        <a
                          href={state.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="rounded-md border border-amber-400 px-3 py-1.5 text-sm text-amber-800 hover:bg-amber-50 dark:text-amber-200 dark:hover:bg-amber-950/40"
                        >
                          {state.url.startsWith("mailto:") ? t("app.table.sendEmail") : t("app.table.openLink")}
                        </a>
                        <button
                          onClick={async () => {
                            await run(n, "mark-done");
                            await onChanged();
                          }}
                          className={secondaryButton}
                        >
                          {t("app.table.markDone")}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={async () => {
                            await run(n, "keep");
                            setSelected((s) => {
                              const next = new Set(s);
                              next.delete(key);
                              return next;
                            });
                            await onChanged();
                          }}
                          disabled={busy}
                          title={t("app.table.keepTitle")}
                          className={secondaryButton}
                        >
                          {t("app.table.keep")}
                        </button>
                        <button
                          onClick={() => unsubscribeOne(n)}
                          disabled={busy}
                          className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/40"
                        >
                          {working.has(key)
                            ? t("app.table.working")
                            : state?.status === "failed"
                              ? t("app.table.retry")
                              : t("app.table.unsubscribe")}
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
