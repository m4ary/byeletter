import type { Metadata } from "next";
import { ForgotForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("account.forgot.meta") };
}

export default async function ForgotPage() {
  const { t } = await getT();
  return (
    <AccountPage title={t("account.forgot.title")} text={t("account.forgot.text")}>
      <ForgotForm />
    </AccountPage>
  );
}
