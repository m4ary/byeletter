import type { ReactNode } from "react";

/** When the privacy policy and terms last changed. Update it whenever either page's meaning changes. */
export const LEGAL_UPDATED = "2026-12-02";

const shown = new Date(`${LEGAL_UPDATED}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-neutral-500">Last updated <time dateTime={LEGAL_UPDATED}>{shown}</time></p>
      </header>
      {children}
    </article>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 text-sm leading-6 text-neutral-700 dark:text-neutral-300 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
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
