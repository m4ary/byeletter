import type { Metadata } from "next";
import { FinishSignUpForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("account.finish.meta"), robots: { index: false } };
}

export default async function FinishSignUpPage() {
  const { t } = await getT();
  return (
    <AccountPage title={t("account.finish.title")} text={t("account.finish.text")}>
      <FinishSignUpForm />
    </AccountPage>
  );
}
