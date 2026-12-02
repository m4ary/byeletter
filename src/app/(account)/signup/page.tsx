import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("account.signup.meta") };
}

export default async function SignUpPage() {
  const { t } = await getT();
  return (
    <AccountPage
      title={t("account.signup.title")}
      text={t("account.signup.text")}
      footer={
        <>
          {t("account.signup.haveAccount")}{" "}
          <Link className="underline" href="/signin" prefetch={false}>
            {t("account.signup.signIn")}
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AccountPage>
  );
}
