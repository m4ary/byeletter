import type { ReactNode } from "react";
import { intlLocale, type Locale } from "@/i18n/config";
import { getT } from "@/i18n/server";

/** When the privacy policy and terms last changed. Update it whenever either page's meaning changes. */
export const LEGAL_UPDATED = "2026-12-02";

/** A calendar day ("2026-12-02") written out in full: "2 December 2026" in English. */
export function longDate(locale: Locale, day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString(locale === "en" ? "en-GB" : intlLocale(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export async function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  const { locale, t, rich } = await getT();
  return (
    <article className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {rich(
            "legal.updated",
            { time: (text) => <time dateTime={LEGAL_UPDATED}>{text}</time> },
            { date: longDate(locale, LEGAL_UPDATED) },
          )}
        </p>
        {locale !== "en" && (
          <p className="mt-3 rounded-md bg-neutral-100 px-3 py-2 text-sm text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
            {t("legal.translationNote")}
          </p>
        )}
      </header>
      {children}
    </article>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 text-sm leading-6 text-neutral-700 dark:text-neutral-300 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:ps-5">
      <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{title}</h2>
      {children}
    </section>
  );
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="text-violet-600 underline dark:text-violet-400" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

/** For <code> in a translated sentence: names and addresses read left to right. */
export const code = (text: string) => <code dir="ltr">{text}</code>;
export const strong = (text: string) => <strong>{text}</strong>;
