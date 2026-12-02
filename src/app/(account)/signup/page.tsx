import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";

export const metadata: Metadata = { title: "Create an account · Byeletter" };

export default function SignUpPage() {
  return (
    <AccountPage
      title="Create your account"
      text="Free. We email you a link to confirm your address, then you choose a password."
      footer={
        <>
          Already have an account?{" "}
          <Link className="underline" href="/signin" prefetch={false}>
            Sign in
          </Link>
        </>
      }
    >
      <SignUpForm />
    </AccountPage>
  );
}
