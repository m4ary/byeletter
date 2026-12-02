import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import AccountPage from "@/components/account-page";
import { AdminSignIn, AdminSignOut } from "@/components/admin-forms";
import DailyChart from "@/components/daily-chart";
import { Alert, card, StatCard } from "@/components/ui";
import { getT } from "@/i18n/server";
import { adminPageEnabled, isAdminSignedIn, MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/admin";
import { readMetrics, type Metric } from "@/lib/metrics";
import { accountsModeOnly } from "@/lib/page-auth";
import Messages from "@/i18n/messages-provider";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("admin.meta") };
}

const PERIODS = [7, 30, 90];

const percent = (part: number, whole: number) => (whole ? `${((100 * part) / whole).toFixed(1)}%` : "–");

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await connection(); // per request; never prerender
  accountsModeOnly();
  const { t, num } = await getT();

  if (!adminPageEnabled()) {
    return (
      <AccountPage title={t("admin.title")}>
        <Alert tone="warning">{t("admin.off", { count: MIN_ADMIN_PASSWORD_LENGTH })}</Alert>
      </AccountPage>
    );
  }
  if (!(await isAdminSignedIn())) {
    return (
      <AccountPage title={t("admin.title")} text={t("admin.signInText")}>
        <Messages paths={["admin.open", "admin.password", "account.form"]}>
          <AdminSignIn />
        </Messages>
      </AccountPage>
    );
  }

  const asked = Number((await searchParams).days);
  const period = PERIODS.includes(asked) ? asked : 30;
  const { users, mailboxes, usersWithMailbox, days, totals, before, series } = readMetrics(period);
  const n = (name: Metric) => totals[name] ?? 0;
  const sum = (...names: Metric[]) => names.reduce((total, name) => total + n(name), 0);
  const change = (name: Metric) => {
    const [now, then] = [n(name), before[name] ?? 0];
    if (!then) return t("admin.noEarlier");
    const delta = `${now >= then ? "+" : "−"}${Math.abs(Math.round((100 * (now - then)) / then))}%`;
    return t("admin.change", { change: delta, count: period });
  };
  const added = sum("mailbox:added:google", "mailbox:added:microsoft", "mailbox:added:password");

  const tables: [string, [string, number][]][] = [
    [
      t("admin.tables.sources"),
      [
        [t("admin.tables.direct"), n("source:direct")],
        [t("admin.tables.search"), n("source:search")],
        [t("admin.tables.ai"), n("source:ai")],
        [t("admin.tables.social"), n("source:social")],
        [t("admin.tables.otherSites"), n("source:other")],
      ],
    ],
    [
      t("admin.tables.bots"),
      [
        [t("admin.tables.searchBots"), n("view:search-bot")],
        [t("admin.tables.aiBots"), n("view:ai-bot")],
        [t("admin.tables.otherBots"), n("view:other-bot")],
      ],
    ],
    [
      t("admin.tables.mailboxes"),
      [
        [t("admin.tables.google"), n("mailbox:added:google")],
        [t("admin.tables.microsoft"), n("mailbox:added:microsoft")],
        [t("admin.tables.password"), n("mailbox:added:password")],
        [t("admin.tables.removed"), n("mailbox:removed")],
      ],
    ],
    [
      t("admin.tables.accounts"),
      [
        [t("admin.tables.signUpLinks"), n("sign-up:requested")],
        [t("admin.tables.created"), n("sign-up:completed")],
        [t("admin.tables.signIns"), n("sign-in")],
        [t("admin.tables.resets"), n("password:reset")],
        [t("admin.tables.deleted"), n("account:deleted")],
      ],
    ],
    [
      t("admin.tables.scans"),
      [
        [t("admin.tables.scansDone"), n("scan:done")],
        [t("admin.tables.scansFailed"), n("scan:failed")],
        [t("admin.tables.unsubDone"), n("unsubscribe:done")],
        [t("admin.tables.unsubQueued"), n("unsubscribe:queued")],
        [t("admin.tables.unsubPaused"), n("unsubscribe:paused")],
        [t("admin.tables.unsubManual"), n("unsubscribe:manual")],
        [t("admin.tables.unsubFailed"), n("unsubscribe:failed")],
      ],
    ],
    [
      t("admin.tables.ai_apps"),
      [
        [t("admin.tables.aiConnected"), n("ai:connected")],
        [t("admin.tables.aiTools"), n("ai:tool")],
      ],
    ],
    [
      t("admin.tables.emails"),
      [
        [t("admin.tables.emailSent"), n("email:sent")],
        [t("admin.tables.emailFailed"), n("email:failed")],
      ],
    ],
  ];

  return (
    <Messages paths={["admin.signOut", "admin.chart", "account.form"]}>
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t("admin.title")}</h1>
            <p className="mt-1 text-sm text-neutral-500">{t("admin.intro")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <nav
              aria-label={t("admin.period")}
              className="flex overflow-hidden rounded-md border border-neutral-300 text-sm dark:border-neutral-700"
            >
              {PERIODS.map((p) => (
                <Link
                  key={p}
                  href={`/admin?days=${p}`}
                  prefetch={false}
                  aria-current={p === period ? "page" : undefined}
                  className={`px-3 py-2 ${p === period ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900" : "hover:bg-neutral-100 dark:hover:bg-neutral-900"}`}
                >
                  {t("admin.days", { count: p })}
                </Link>
              ))}
            </nav>
            <AdminSignOut />
          </div>
        </header>

        <section aria-label={t("admin.now")} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label={t("admin.stats.users")}
            value={num(users)}
            hint={t("admin.stats.usersHint", {
              new: String(n("sign-up:completed")),
              count: period,
            })}
          />
          <StatCard
            label={t("admin.stats.mailboxes")}
            value={num(mailboxes)}
            hint={t("admin.stats.mailboxesHint", {
              added: String(added),
              count: period,
              percent: percent(usersWithMailbox, users),
            })}
          />
          <StatCard label={t("admin.stats.views")} value={num(n("view"))} hint={change("view")} />
          <StatCard
            label={t("admin.stats.conversion")}
            value={percent(n("sign-up:completed"), n("view"))}
            hint={t("admin.stats.conversionHint", {
              requested: String(n("sign-up:requested")),
            })}
          />
        </section>

        <section aria-label={t("admin.overTime")} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className={`${card} min-w-0 p-5`}>
            <DailyChart title={t("admin.charts.views")} unit={t("admin.charts.viewsUnit")} days={days} values={series.view} />
          </div>
          <div className={`${card} min-w-0 p-5`}>
            <DailyChart
              title={t("admin.charts.users")}
              unit={t("admin.charts.usersUnit")}
              days={days}
              values={series["sign-up:completed"]}
            />
          </div>
          <div className={`${card} min-w-0 p-5`}>
            <DailyChart
              title={t("admin.charts.mailboxes")}
              unit={t("admin.charts.mailboxesUnit")}
              days={days}
              values={series["mailbox:added"]}
            />
          </div>
        </section>

        <section aria-label={t("admin.last", { count: period })} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map(([title, rows]) => (
            <div key={title} className={`${card} min-w-0 p-5`}>
              <h2 className="font-semibold">{title}</h2>
              <table className="mt-2 w-full text-sm">
                <tbody>
                  {rows.map(([name, value]) => (
                    <tr key={name} className="border-t border-neutral-100 dark:border-neutral-800">
                      <th scope="row" className="py-1.5 pe-2 text-start font-normal text-neutral-600 dark:text-neutral-400">
                        {name}
                      </th>
                      <td className="py-1.5 text-end tabular-nums">{num(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </section>
      </main>
    </Messages>
  );
}
