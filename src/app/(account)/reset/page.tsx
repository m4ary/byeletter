import type { Metadata } from "next";
import { ResetForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("account.reset.meta"), robots: { index: false } };
}

export default async function ResetPage() {
  const { t } = await getT();
  return (
    <AccountPage title={t("account.reset.title")}>
      <ResetForm />
    </AccountPage>
  );
}
