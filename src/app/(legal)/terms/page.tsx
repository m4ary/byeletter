import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ExternalLink, LegalPage, Section, strong } from "@/components/legal";
import { getT } from "@/i18n/server";
import { accountsEnabled, appOrigin } from "@/lib/auth-config";

export async function generateMetadata(): Promise<Metadata> {
  await connection(); // depends on environment variables; never prerender
  const { t } = await getT();
  return {
    title: t("legal.terms.metaTitle"),
    description: t("legal.terms.metaDescription"),
    ...(accountsEnabled() && {
      alternates: { canonical: `${appOrigin()}/terms` },
      robots: { index: true, follow: true },
    }),
  };
}

export default async function TermsPage() {
  await connection(); // depends on environment variables; never prerender
  const accounts = accountsEnabled();
  const { t, rich } = await getT();
  return (
    <LegalPage title={t("common.terms")}>
      <Section title={t("legal.terms.agreement.title")}>
        <p>{t("legal.terms.agreement.body")}</p>
      </Section>

      <Section title={t("legal.terms.what.title")}>
        <p>
          {rich("legal.terms.what.body", {
            link: (text) => (
              <Link className="text-violet-600 underline dark:text-violet-400" href="/privacy" prefetch={false}>
                {text}
              </Link>
            ),
          })}
        </p>
      </Section>

      <Section title={t("legal.terms.duties.title")}>
        <ul>
          <li>{t("legal.terms.duties.own")}</li>
          <li>{t("legal.terms.duties.law")}</li>
          <li>{t(accounts ? "legal.terms.duties.secretsAccounts" : "legal.terms.duties.secrets")}</li>
          <li>{t("legal.terms.duties.abuse")}</li>
        </ul>
      </Section>

      {accounts && (
        <Section title={t("legal.terms.recovery.title")}>
          <p>{t("legal.terms.recovery.body")}</p>
        </Section>
      )}

      <Section title={t("legal.terms.acting.title")}>
        <p>{rich("legal.terms.acting.body", { b: strong })}</p>
      </Section>

      <Section title={t("legal.terms.results.title")}>
        <p>{t("legal.terms.results.body")}</p>
      </Section>

      <Section title={t("legal.terms.others.title")}>
        <p>{t("legal.terms.others.body")}</p>
      </Section>

      <Section title={t("legal.terms.license.title")}>
        <p>
          {rich("legal.terms.license.body", {
            link: (text) => <ExternalLink href="https://github.com/m4ary/byeletter/blob/main/LICENSE">{text}</ExternalLink>,
          })}
        </p>
      </Section>

      <Section title={t("legal.terms.warranty.title")}>
        <p>{t("legal.terms.warranty.body")}</p>
      </Section>

      <Section title={t("legal.terms.liability.title")}>
        <p>{t("legal.terms.liability.body")}</p>
      </Section>

      <Section title={t("legal.terms.ending.title")}>
        <p>
          {t(accounts ? "legal.terms.ending.accounts" : "legal.terms.ending.single")} {t("legal.terms.ending.rest")}
        </p>
      </Section>
    </LegalPage>
  );
}
