import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";
import { getT } from "@/i18n/server";
import { safeNext } from "@/lib/safe-next";
import { currentVault } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("account.signin.meta") };
}

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const next = safeNext((await searchParams).next);
  if (await currentVault()) redirect(next);
  const { t } = await getT();
  return (
    <AccountPage
      title={t("account.signin.title")}
      footer={
        <>
          <Link className="underline" href="/forgot" prefetch={false}>
            {t("account.signin.forgot")}
          </Link>
          {" · "}
          <Link className="underline" href="/signup" prefetch={false}>
            {t("account.signin.create")}
          </Link>
        </>
      }
    >
      <SignInForm next={next} />
    </AccountPage>
  );
}
