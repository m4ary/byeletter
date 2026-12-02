import type { Metadata } from "next";
import { connection } from "next/server";
import { code, ExternalLink, LegalPage, Section, strong } from "@/components/legal";
import { getT } from "@/i18n/server";
import { accountsEnabled, appOrigin } from "@/lib/auth-config";

export async function generateMetadata(): Promise<Metadata> {
  await connection(); // depends on environment variables; never prerender
  const { t } = await getT();
  return {
    title: t("legal.privacy.metaTitle"),
    description: t("legal.privacy.metaDescription"),
    ...(accountsEnabled() && {
      alternates: { canonical: `${appOrigin()}/privacy` },
      robots: { index: true, follow: true },
    }),
  };
}

export default async function PrivacyPage() {
  await connection(); // depends on environment variables; never prerender
  const accounts = accountsEnabled();
  const { t, rich } = await getT();
  const b = { b: strong };
  return (
    <LegalPage title={t("common.privacy")}>
      <Section title={t("legal.privacy.who.title")}>
        <p>{t("legal.privacy.who.body")}</p>
      </Section>

      <Section title={t("legal.privacy.reads.title")}>
        <p>{t("legal.privacy.reads.intro")}</p>
        <ul>
          <li>{t("legal.privacy.reads.basics")}</li>
          <li>{t("legal.privacy.reads.list")}</li>
        </ul>
        <p>{t("legal.privacy.reads.pop3")}</p>
      </Section>

      <Section title={t("legal.privacy.stores.title")}>
        <p>{t("legal.privacy.stores.intro")}</p>
        <ul>
          {accounts && <li>{rich("legal.privacy.stores.account", b)}</li>}
          <li>{rich("legal.privacy.stores.mailboxes", b)}</li>
          <li>{rich("legal.privacy.stores.credentials", b)}</li>
          <li>{rich("legal.privacy.stores.newsletters", b)}</li>
          <li>{rich("legal.privacy.stores.history", b)}</li>
          <li>{rich("legal.privacy.stores.kept", b)}</li>
          <li>{rich("legal.privacy.stores.apps", b)}</li>
        </ul>
        <p>{t(accounts ? "legal.privacy.stores.encryptedAccounts" : "legal.privacy.stores.encrypted")}</p>
        <p>{t(accounts ? "legal.privacy.stores.limitsAccounts" : "legal.privacy.stores.limits")}</p>
      </Section>

      {accounts && (
        <Section title={t("legal.privacy.operator.title")}>
          <p>{t("legal.privacy.operator.key")}</p>
          <p>{t("legal.privacy.operator.trust")}</p>
        </Section>
      )}

      <Section title={t("legal.privacy.use.title")}>
        <p>
          {t("legal.privacy.use.body")}{" "}
          {t(accounts ? "legal.privacy.use.analyticsAccounts" : "legal.privacy.use.analytics")}
        </p>
      </Section>

      {accounts && (
        <Section title={t("legal.privacy.counting.title")}>
          <p>{t("legal.privacy.counting.body")}</p>
        </Section>
      )}

      <Section title={t("legal.privacy.shared.title")}>
        <ul>
          <li>{rich("legal.privacy.shared.provider", b)}</li>
          <li>{rich("legal.privacy.shared.oauth", b)}</li>
          {accounts && (
            <li>
              {rich("legal.privacy.shared.resend", {
                // "<b>Resend,</b>": the name links to its policy; the comma stays in the language's own form.
                b: (text) => (
                  <strong>
                    <ExternalLink href="https://resend.com/legal/privacy-policy">Resend</ExternalLink>
                    {text.replace("Resend", "")}
                  </strong>
                ),
              })}
            </li>
          )}
          <li>{rich("legal.privacy.shared.senders", b)}</li>
          <li>
            {rich("legal.privacy.shared.apps", b)}{" "}
            {t(accounts ? "legal.privacy.shared.appTokensAccounts" : "legal.privacy.shared.appTokens")}
          </li>
        </ul>
        {!accounts && <p>{t("legal.privacy.shared.admin")}</p>}
      </Section>

      <Section title={t("legal.privacy.google.title")}>
        <p>{rich("legal.privacy.google.scope", { code })}</p>
        <p>
          {rich("legal.privacy.google.policy", {
            link: (text) => (
              <ExternalLink href="https://developers.google.com/terms/api-services-user-data-policy">{text}</ExternalLink>
            ),
          })}
        </p>
      </Section>

      <Section title={t("legal.privacy.microsoft.title")}>
        <p>{t("legal.privacy.microsoft.body")}</p>
      </Section>

      <Section title={t("legal.privacy.cookies.title")}>
        <p>{t("legal.privacy.cookies.intro")}</p>
        <ul>
          <li>{rich(accounts ? "legal.privacy.cookies.sessionAccounts" : "legal.privacy.cookies.session", { code })}</li>
          <li>{rich("legal.privacy.cookies.device", { code })}</li>
          <li>{rich(accounts ? "legal.privacy.cookies.oauthAccounts" : "legal.privacy.cookies.oauth", { code })}</li>
          <li>{rich("legal.privacy.cookies.lang", { code })}</li>
        </ul>
      </Section>

      <Section title={t("legal.privacy.keep.title")}>
        <p>{t("legal.privacy.keep.body")}</p>
        {accounts && <p>{t("legal.privacy.keep.account")}</p>}
        <p>
          {rich("legal.privacy.keep.revoke", {
            google: (text) => <ExternalLink href="https://myaccount.google.com/connections">{text}</ExternalLink>,
            microsoft: (text) => <ExternalLink href="https://account.live.com/consent/Manage">{text}</ExternalLink>,
            myapps: (text) => <ExternalLink href="https://myapps.microsoft.com">{text}</ExternalLink>,
          })}
        </p>
      </Section>

      <Section title={t("legal.privacy.security.title")}>
        <p>
          {t(accounts ? "legal.privacy.security.accounts" : "legal.privacy.security.single")}{" "}
          {t("legal.privacy.security.rest")}
        </p>
      </Section>

      <Section title={t("legal.privacy.rights.title")}>
        <p>{t("legal.privacy.rights.body")}</p>
      </Section>
    </LegalPage>
  );
}
