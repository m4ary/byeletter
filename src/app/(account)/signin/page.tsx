import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";
import { safeNext } from "@/lib/safe-next";
import { currentVault } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in · Byeletter" };

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const next = safeNext((await searchParams).next);
  if (await currentVault()) redirect(next);
  return (
    <AccountPage
      title="Sign in"
      footer={
        <>
          <Link className="underline" href="/forgot" prefetch={false}>
            Forgot your password?
          </Link>
          {" · "}
          <Link className="underline" href="/signup" prefetch={false}>
            Create an account
          </Link>
        </>
      }
    >
      <SignInForm next={next} />
    </AccountPage>
  );
}
