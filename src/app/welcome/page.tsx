import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { connection } from "next/server";
import { longDate } from "@/components/legal";
import { card } from "@/components/ui";
import type { Translator } from "@/i18n/translate";
import { getT } from "@/i18n/server";
import { appOrigin } from "@/lib/auth-config";
import { countView } from "@/lib/metrics";
import { accountsModeOnly } from "@/lib/page-auth";
import { LANDING_UPDATED, REPOSITORY, SITE_NAME } from "@/lib/site";

// Size of public/screenshot.png, so the page doesn't shift while it loads.
const SHOT = { width: 1400, height: 808 };

// The rows of each list, in order; their text is in messages/welcome.ts.
const STEPS = ["connect", "see", "unsubscribe"] as const;
const COMPARISON = ["finds", "bulk", "mailboxes", "counts", "record"] as const;
const PROVIDERS = ["google", "microsoft", "yahoo", "icloud", "others", "imap"] as const;
const FEATURES = ["encrypted", "headers", "noAds", "openSource"] as const;
const FAQ = ["bulk", "oneClick", "read", "data", "forgot", "stop", "cost"] as const;

export async function generateMetadata(): Promise<Metadata> {
  await connection(); // depends on environment variables; never prerender
  const origin = appOrigin();
  if (!origin) return {};
  const { locale, t } = await getT();
  const title = t("welcome.meta.title");
  const description = t("welcome.meta.description");
  const image = { url: `${origin}/og.png`, width: 1200, height: 630, alt: t("welcome.meta.ogAlt") };
  return {
    metadataBase: new URL(origin),
    title: { absolute: title },
    description,
    // The page is shown at /; /welcome is the same page for people who are signed in.
    alternates: { canonical: `${origin}/` },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    openGraph: {
      type: "website",
      url: `${origin}/`,
      siteName: SITE_NAME,
      title,
      description,
      locale,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

function structuredData(origin: string, { locale, t }: Translator) {
  const site = { "@id": `${origin}/#website` };
  const org = { "@id": `${origin}/#organization` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", ...org, name: SITE_NAME, url: `${origin}/`, logo: `${origin}/og.png`, sameAs: [REPOSITORY] },
      { "@type": "WebSite", ...site, name: SITE_NAME, url: `${origin}/`, inLanguage: locale, publisher: org },
      {
        "@type": "WebPage",
        "@id": `${origin}/#page`,
        url: `${origin}/`,
        name: t("welcome.meta.title"),
        description: t("welcome.meta.description"),
        dateModified: LANDING_UPDATED,
        isPartOf: site,
        primaryImageOfPage: `${origin}/og.png`,
        about: { "@id": `${origin}/#app` },
      },
      {
        "@type": "WebApplication",
        "@id": `${origin}/#app`,
        name: SITE_NAME,
        url: `${origin}/`,
        description: t("welcome.what.body"),
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        browserRequirements: t("welcome.meta.browser"),
        isAccessibleForFree: true,
        license: `${REPOSITORY}/blob/main/LICENSE`,
        screenshot: `${origin}/screenshot.png`,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: STEPS.map((k) => `${t(`welcome.steps.${k}.name`)}: ${t(`welcome.steps.${k}.text`)}`),
        publisher: org,
      },
    ],
  };
}

const cta =
  "inline-flex min-h-12 items-center justify-center rounded-md bg-violet-600 px-6 text-base font-medium text-white hover:bg-violet-500";

function Cta({ t }: { t: Translator["t"] }) {
  return (
    <div>
      <Link href="/signup" prefetch={false} className={cta}>
        {t("welcome.cta.button")}
      </Link>
      <p className="mt-2 text-sm text-neutral-500">{t("welcome.cta.note")}</p>
    </div>
  );
}

const link = "text-violet-600 underline dark:text-violet-400";
const h2 = "text-2xl font-semibold tracking-tight";
const muted = "text-neutral-600 dark:text-neutral-400";
const cell = "border-t border-neutral-200 px-3 py-2 text-start align-top dark:border-neutral-800";

export default async function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  await connection(); // counts each view; never prerender
  accountsModeOnly();
  const { utm_source: utm } = await searchParams;
  countView(await headers(), typeof utm === "string" ? utm : "");
  const i18n = await getT();
  const { t, rich, num, locale } = i18n;

  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
        <span className="flex items-center gap-2 font-semibold tracking-tight">
          <Image src="/logo.svg" alt="" width={32} height={32} />
          {SITE_NAME}
        </span>
        <Link href="/signin" prefetch={false} className="rounded-md px-3 py-2 text-sm font-medium hover:underline">
          {t("welcome.signIn")}
        </Link>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-20 px-4 pb-16">
        <section className="pt-8 text-center sm:pt-16">
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {t("welcome.hero.title")}
          </h1>
          <p className={`mx-auto mt-4 max-w-2xl text-lg text-pretty ${muted}`}>
            {t("welcome.hero.lead")}
          </p>
          <div className="mt-8">
            <Cta t={t} />
          </div>
          <Image
            src="/screenshot.png"
            alt={t("welcome.hero.shotAlt")}
            width={SHOT.width}
            height={SHOT.height}
            preload
            className="mt-12 h-auto w-full rounded-xl border border-neutral-200 shadow-lg dark:border-neutral-800"
          />
        </section>

        <section className="mx-auto max-w-2xl">
          <h2 className={h2}>{t("welcome.what.title")}</h2>
          <p className={`mt-3 text-lg text-pretty ${muted}`}>{t("welcome.what.body")}</p>
        </section>

        <section>
          <h2 className={`text-center ${h2}`}>{t("welcome.steps.title")}</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {STEPS.map((k, i) => (
              <li key={k} className={`${card} p-6`}>
                <span className="text-sm font-semibold text-violet-600 dark:text-violet-400">{num(i + 1)}</span>
                <h3 className="mt-1 font-semibold">{t(`welcome.steps.${k}.name`)}</h3>
                <p className={`mt-2 ${muted}`}>{t(`welcome.steps.${k}.text`)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className={`text-center ${h2}`}>{t("welcome.manual.title")}</h2>
          <p className={`mx-auto mt-3 max-w-2xl text-center ${muted}`}>
            {rich("welcome.manual.body", {
              gmail: (text) => (
                <a className={link} href="https://support.google.com/a/answer/81126" rel="noreferrer">
                  {text}
                </a>
              ),
              rfc: (text) => (
                <a className={link} href="https://www.rfc-editor.org/rfc/rfc8058" rel="noreferrer">
                  <bdi>{text}</bdi>
                </a>
              ),
            })}
          </p>
          <div className={`${card} mx-auto mt-6 max-w-2xl overflow-x-auto`}>
            <table className="w-full text-sm">
              <caption className="sr-only">{t("welcome.manual.caption")}</caption>
              <thead>
                <tr>
                  <th scope="col" className="px-3 py-2 text-start font-medium text-neutral-500">
                    {t("welcome.manual.task")}
                  </th>
                  <th scope="col" className="px-3 py-2 text-start font-semibold">
                    {t("welcome.manual.ours")}
                  </th>
                  <th scope="col" className="px-3 py-2 text-start font-semibold">
                    {t("welcome.manual.hand")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((k) => (
                  <tr key={k}>
                    <th scope="row" className={`${cell} font-normal`}>
                      {t(`welcome.manual.${k}.what`)}
                    </th>
                    <td className={cell}>{t(`welcome.manual.${k}.ours`)}</td>
                    <td className={`${cell} ${muted}`}>{t(`welcome.manual.${k}.hand`)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className={`text-center ${h2}`}>{t("welcome.providers.title")}</h2>
          <p className={`mx-auto mt-3 max-w-2xl text-center ${muted}`}>
            {t("welcome.providers.body")}
          </p>
          <div className={`${card} mx-auto mt-6 max-w-2xl overflow-x-auto`}>
            <table className="w-full text-sm">
              <caption className="sr-only">{t("welcome.providers.caption")}</caption>
              <thead>
                <tr>
                  <th scope="col" className="px-3 py-2 text-start font-semibold">
                    {t("welcome.providers.provider")}
                  </th>
                  <th scope="col" className="px-3 py-2 text-start font-semibold">
                    {t("welcome.providers.how")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {PROVIDERS.map((k) => (
                  <tr key={k}>
                    <th scope="row" className={`${cell} font-normal`}>
                      {t(`welcome.providers.${k}.name`)}
                    </th>
                    <td className={`${cell} ${muted}`}>{t(`welcome.providers.${k}.how`)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className={`text-center ${h2}`}>{t("welcome.privacy.title")}</h2>
          <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {FEATURES.map((k) => (
              <div key={k}>
                <h3 className="font-semibold">{t(`welcome.privacy.${k}.name`)}</h3>
                <p className={`mt-1 ${muted}`}>{t(`welcome.privacy.${k}.text`)}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Cta t={t} />
          </div>
        </section>

        <section className="mx-auto max-w-2xl">
          <h2 className={`text-center ${h2}`}>{t("welcome.faq.title")}</h2>
          <div className="mt-6 divide-y divide-neutral-200 dark:divide-neutral-800">
            {FAQ.map((k) => (
              <details key={k} className="py-4">
                <summary className="cursor-pointer">
                  <h3 className="inline font-medium">{t(`welcome.faq.${k}.q`)}</h3>
                </summary>
                <p className={`mt-2 ${muted}`}>{t(`welcome.faq.${k}.a`)}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="text-center">
          <h2 className={h2}>{t("welcome.ready")}</h2>
          <div className="mt-6">
            <Cta t={t} />
          </div>
          <p className="mt-8 text-sm text-neutral-500">
            {rich(
              "welcome.updated",
              { time: (text) => <time dateTime={LANDING_UPDATED}>{text}</time> },
              { date: longDate(locale, LANDING_UPDATED) },
            )}{" "}
            <a className="underline" href={REPOSITORY} rel="noreferrer">
              {t("welcome.source")}
            </a>
          </p>
        </section>
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(appOrigin()!, i18n)).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
