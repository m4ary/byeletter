import type { Metadata } from "next";
import { FinishSignUpForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";

export const metadata: Metadata = { title: "Finish signing up · Byeletter", robots: { index: false } };

export default function FinishSignUpPage() {
  return (
    <AccountPage
      title="Choose a password"
      text="Your password locks your data. We never store it and can't reset it without your recovery code, which you get next."
    >
      <FinishSignUpForm />
    </AccountPage>
  );
}
