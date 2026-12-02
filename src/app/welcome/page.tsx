import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { connection } from "next/server";
import { card } from "@/components/ui";
import { appOrigin } from "@/lib/auth-config";
import { countView } from "@/lib/metrics";
import { accountsModeOnly } from "@/lib/page-auth";
import {
  COMPARISON,
  DEFINITION,
  FAQ,
  LANDING_UPDATED,
  PROVIDERS_SUPPORTED,
  REPOSITORY,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  STEPS,
} from "@/lib/site";

// Size of public/screenshot.png, so the page doesn't shift while it loads.
const SHOT = { width: 1400, height: 808 };

export async function generateMetadata(): Promise<Metadata> {
  await connection(); // depends on environment variables; never prerender
  const origin = appOrigin();
  if (!origin) return {};
  const image = { url: `${origin}/og.png`, width: 1200, height: 630, alt: "Byeletter: unsubscribe in one click" };
  return {
    metadataBase: new URL(origin),
    title: { absolute: SITE_TITLE },
    description: SITE_DESCRIPTION,
    // The page is shown at /; /welcome is the same page for people who are signed in.
    alternates: { canonical: `${origin}/` },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    openGraph: {
      type: "website",
      url: `${origin}/`,
      siteName: SITE_NAME,
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      locale: "en",
      images: [image],
    },
    twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESCRIPTION, images: [image] },
  };
}

function structuredData(origin: string) {
  const site = { "@id": `${origin}/#website` };
  const org = { "@id": `${origin}/#organization` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", ...org, name: SITE_NAME, url: `${origin}/`, logo: `${origin}/og.png`, sameAs: [REPOSITORY] },
      { "@type": "WebSite", ...site, name: SITE_NAME, url: `${origin}/`, inLanguage: "en", publisher: org },
      {
        "@type": "WebPage",
        "@id": `${origin}/#page`,
        url: `${origin}/`,
        name: SITE_TITLE,
        description: SITE_DESCRIPTION,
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
        description: DEFINITION,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: "Any",
        browserRequirements: "A current web browser",
        isAccessibleForFree: true,
        license: `${REPOSITORY}/blob/main/LICENSE`,
        screenshot: `${origin}/screenshot.png`,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        featureList: STEPS.map(([name, text]) => `${name}: ${text}`),
        publisher: org,
      },
    ],
  };
}

const FEATURES = [
  [
    "We can't read your saved data",
    "Your own AES-256 key locks your mailboxes, results and history. Only your password or recovery code opens it.",
  ],
  [
    "Headers only",
    "Scans read senders, subjects and unsubscribe links. Message bodies and attachments are never downloaded.",
  ],
  [
    "No ads, no trackers",
    "Your data isn't sold, profiled or used to train AI. We count page views in total, without cookies and without identifying anyone.",
  ],
  ["Open source", "Every line is public, so anyone can check how it works."],
];

const cta =
  "inline-flex min-h-12 items-center justify-center rounded-md bg-violet-600 px-6 text-base font-medium text-white hover:bg-violet-500";

function Cta() {
  return (
    <div>
      <Link href="/signup" prefetch={false} className={cta}>
        Find my newsletters
      </Link>
      <p className="mt-2 text-sm text-neutral-500">Free. Delete your account at any time.</p>
    </div>
  );
}

const link = "text-violet-600 underline dark:text-violet-400";
const h2 = "text-2xl font-semibold tracking-tight";
const muted = "text-neutral-600 dark:text-neutral-400";
const cell = "border-t border-neutral-200 px-3 py-2 text-left align-top dark:border-neutral-800";

export default async function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  await connection(); // counts each view; never prerender
  accountsModeOnly();
  const { utm_source: utm } = await searchParams;
  countView(await headers(), typeof utm === "string" ? utm : "");
  const updated = new Date(`${LANDING_UPDATED}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4">
        <span className="flex items-center gap-2 font-semibold tracking-tight">
          <Image src="/logo.svg" alt="" width={32} height={32} />
          {SITE_NAME}
        </span>
        <Link href="/signin" prefetch={false} className="rounded-md px-3 py-2 text-sm font-medium hover:underline">
          Sign in
        </Link>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-20 px-4 pb-16">
        <section className="pt-8 text-center sm:pt-16">
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Unsubscribe from every newsletter you never read
          </h1>
          <p className={`mx-auto mt-4 max-w-2xl text-lg text-pretty ${muted}`}>
            Byeletter finds the newsletters in all your mailboxes and unsubscribes you in one click. Your saved data is
            locked with your password, so not even we can read it.
          </p>
          <div className="mt-8">
            <Cta />
          </div>
          <Image
            src="/screenshot.png"
            alt="Byeletter dashboard listing newsletters from two mailboxes with Unsubscribe buttons"
            width={SHOT.width}
            height={SHOT.height}
            preload
            className="mt-12 h-auto w-full rounded-xl border border-neutral-200 shadow-lg dark:border-neutral-800"
          />
        </section>

        <section className="mx-auto max-w-2xl">
          <h2 className={h2}>What is Byeletter?</h2>
          <p className={`mt-3 text-lg text-pretty ${muted}`}>{DEFINITION}</p>
        </section>

        <section>
          <h2 className={`text-center ${h2}`}>How do you unsubscribe from newsletters with Byeletter?</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {STEPS.map(([name, text], i) => (
              <li key={name} className={`${card} p-6`}>
                <span className="text-sm font-semibold text-violet-600 dark:text-violet-400">{i + 1}</span>
                <h3 className="mt-1 font-semibold">{name}</h3>
                <p className={`mt-2 ${muted}`}>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className={`text-center ${h2}`}>Why not unsubscribe by hand?</h2>
          <p className={`mx-auto mt-3 max-w-2xl text-center ${muted}`}>
            Every unsubscribe link hides somewhere else, and the next mailbox has its own pile. Byeletter uses the
            standard behind them: Gmail{" "}
            <a className={link} href="https://support.google.com/a/answer/81126" rel="noreferrer">
              requires one-click unsubscribe
            </a>{" "}
            in marketing mail from bulk senders, those sending around 5,000 messages or more a day, as defined in{" "}
            <a className={link} href="https://www.rfc-editor.org/rfc/rfc8058" rel="noreferrer">
              RFC 8058
            </a>
            .
          </p>
          <div className={`${card} mx-auto mt-6 max-w-2xl overflow-x-auto`}>
            <table className="w-full text-sm">
              <caption className="sr-only">Byeletter compared with unsubscribing by hand</caption>
              <thead>
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-medium text-neutral-500">
                    Task
                  </th>
                  <th scope="col" className="px-3 py-2 text-left font-semibold">
                    Byeletter
                  </th>
                  <th scope="col" className="px-3 py-2 text-left font-semibold">
                    By hand
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map(([what, ours, hand]) => (
                  <tr key={what}>
                    <th scope="row" className={`${cell} font-normal`}>
                      {what}
                    </th>
                    <td className={cell}>{ours}</td>
                    <td className={`${cell} ${muted}`}>{hand}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className={`text-center ${h2}`}>Which email providers does it work with?</h2>
          <p className={`mx-auto mt-3 max-w-2xl text-center ${muted}`}>
            Byeletter works with any provider that offers IMAP or POP3, and you can connect several at once.
          </p>
          <div className={`${card} mx-auto mt-6 max-w-2xl overflow-x-auto`}>
            <table className="w-full text-sm">
              <caption className="sr-only">Supported email providers and how to connect them</caption>
              <thead>
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-semibold">
                    Provider
                  </th>
                  <th scope="col" className="px-3 py-2 text-left font-semibold">
                    How you connect
                  </th>
                </tr>
              </thead>
              <tbody>
                {PROVIDERS_SUPPORTED.map(([name, how]) => (
                  <tr key={name}>
                    <th scope="row" className={`${cell} font-normal`}>
                      {name}
                    </th>
                    <td className={`${cell} ${muted}`}>{how}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className={`text-center ${h2}`}>Is Byeletter private?</h2>
          <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {FEATURES.map(([name, text]) => (
              <div key={name}>
                <h3 className="font-semibold">{name}</h3>
                <p className={`mt-1 ${muted}`}>{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Cta />
          </div>
        </section>

        <section className="mx-auto max-w-2xl">
          <h2 className={`text-center ${h2}`}>Questions</h2>
          <div className="mt-6 divide-y divide-neutral-200 dark:divide-neutral-800">
            {FAQ.map(([question, answer]) => (
              <details key={question} className="py-4">
                <summary className="cursor-pointer">
                  <h3 className="inline font-medium">{question}</h3>
                </summary>
                <p className={`mt-2 ${muted}`}>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="text-center">
          <h2 className={h2}>Ready for a quieter inbox?</h2>
          <div className="mt-6">
            <Cta />
          </div>
          <p className="mt-8 text-sm text-neutral-500">
            Last updated <time dateTime={LANDING_UPDATED}>{updated}</time>.{" "}
            <a className="underline" href={REPOSITORY} rel="noreferrer">
              Source code on GitHub
            </a>
          </p>
        </section>
      </main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(appOrigin()!)).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
