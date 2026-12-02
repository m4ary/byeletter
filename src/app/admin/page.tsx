import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import AccountPage from "@/components/account-page";
import { AdminSignIn, AdminSignOut } from "@/components/admin-forms";
import DailyChart from "@/components/daily-chart";
import { Alert, card, StatCard } from "@/components/ui";
import { adminPageEnabled, isAdminSignedIn, MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/admin";
import { readMetrics, type Metric } from "@/lib/metrics";
import { accountsModeOnly } from "@/lib/page-auth";

export const metadata: Metadata = { title: "Admin · Byeletter" };

const PERIODS = [7, 30, 90];

const percent = (part: number, whole: number) => (whole ? `${((100 * part) / whole).toFixed(1)}%` : "–");

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  await connection(); // per request; never prerender
  accountsModeOnly();

  if (!adminPageEnabled()) {
    return (
      <AccountPage title="Admin">
        <Alert tone="warning">
          The admin page is off. Set ADMIN_PASSWORD to at least {MIN_ADMIN_PASSWORD_LENGTH} characters and restart.
        </Alert>
      </AccountPage>
    );
  }
  if (!(await isAdminSignedIn())) {
    return (
      <AccountPage title="Admin" text="Totals only. Nobody's mailboxes or addresses can be seen here.">
        <AdminSignIn />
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
    return then ? `${now >= then ? "+" : "−"}${Math.abs(Math.round((100 * (now - then)) / then))}% on the ${period} days before` : "No earlier data";
  };
  const added = sum("mailbox:added:google", "mailbox:added:microsoft", "mailbox:added:password");

  const tables: [string, [string, number][]][] = [
    [
      "Where visitors come from",
      [
        ["Direct or unknown", n("source:direct")],
        ["Search engines", n("source:search")],
        ["AI assistants", n("source:ai")],
        ["Social", n("source:social")],
        ["Other sites", n("source:other")],
      ],
    ],
    [
      "Bots reading the landing page",
      [
        ["Search engines", n("view:search-bot")],
        ["AI crawlers", n("view:ai-bot")],
        ["Other", n("view:other-bot")],
      ],
    ],
    [
      "Mailboxes",
      [
        ["Added with Google", n("mailbox:added:google")],
        ["Added with Microsoft", n("mailbox:added:microsoft")],
        ["Added with a password", n("mailbox:added:password")],
        ["Removed", n("mailbox:removed")],
      ],
    ],
    [
      "Accounts",
      [
        ["Sign-up links requested", n("sign-up:requested")],
        ["Accounts created", n("sign-up:completed")],
        ["Sign-ins", n("sign-in")],
        ["Password resets", n("password:reset")],
        ["Accounts deleted", n("account:deleted")],
      ],
    ],
    [
      "Scans and unsubscribes",
      [
        ["Scans finished", n("scan:done")],
        ["Scans failed", n("scan:failed")],
        ["Unsubscribed automatically", n("unsubscribe:done")],
        ["Left for the user to finish", n("unsubscribe:manual")],
        ["Unsubscribes failed", n("unsubscribe:failed")],
      ],
    ],
    [
      "AI apps",
      [
        ["AI apps connected", n("ai:connected")],
        ["Tool calls from AI apps", n("ai:tool")],
      ],
    ],
    [
      "Emails we sent",
      [
        ["Accepted by Resend", n("email:sent")],
        ["Failed", n("email:failed")],
      ],
    ],
  ];

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
          <p className="mt-1 text-sm text-neutral-500">Totals only, by UTC day. Nobody can be identified from them.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <nav aria-label="Period" className="flex overflow-hidden rounded-md border border-neutral-300 text-sm dark:border-neutral-700">
            {PERIODS.map((p) => (
              <Link
                key={p}
                href={`/admin?days=${p}`}
                prefetch={false}
                aria-current={p === period ? "page" : undefined}
                className={`px-3 py-2 ${p === period ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900" : "hover:bg-neutral-100 dark:hover:bg-neutral-900"}`}
              >
                {p} days
              </Link>
            ))}
          </nav>
          <AdminSignOut />
        </div>
      </header>

      <section aria-label="Now" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={users.toLocaleString("en")} hint={`${n("sign-up:completed")} new in ${period} days`} />
        <StatCard
          label="Mailboxes added"
          value={mailboxes.toLocaleString("en")}
          hint={`${added} added in ${period} days. ${percent(usersWithMailbox, users)} of users have one`}
        />
        <StatCard label="Landing page views" value={n("view").toLocaleString("en")} hint={change("view")} />
        <StatCard
          label="Views that became accounts"
          value={percent(n("sign-up:completed"), n("view"))}
          hint={`${n("sign-up:requested")} asked for a sign-up link`}
        />
      </section>

      <section aria-label="Over time" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className={`${card} min-w-0 p-5`}>
          <DailyChart title="Landing page views" unit="views" days={days} values={series.view} />
        </div>
        <div className={`${card} min-w-0 p-5`}>
          <DailyChart title="New users" unit="new users" days={days} values={series["sign-up:completed"]} />
        </div>
        <div className={`${card} min-w-0 p-5`}>
          <DailyChart title="Mailboxes added" unit="mailboxes" days={days} values={series["mailbox:added"]} />
        </div>
      </section>

      <section aria-label={`Last ${period} days`} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map(([title, rows]) => (
          <div key={title} className={`${card} min-w-0 p-5`}>
            <h2 className="font-semibold">{title}</h2>
            <table className="mt-2 w-full text-sm">
              <tbody>
                {rows.map(([name, value]) => (
                  <tr key={name} className="border-t border-neutral-100 dark:border-neutral-800">
                    <th scope="row" className="py-1.5 pr-2 text-left font-normal text-neutral-600 dark:text-neutral-400">
                      {name}
                    </th>
                    <td className="py-1.5 text-right tabular-nums">{value.toLocaleString("en")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>
    </main>
  );
}
