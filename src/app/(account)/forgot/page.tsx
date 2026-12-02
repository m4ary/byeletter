import type { Metadata } from "next";
import { ForgotForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";

export const metadata: Metadata = { title: "Forgot password · Byeletter" };

export default function ForgotPage() {
  return (
    <AccountPage title="Reset your password" text="You need your recovery code to keep your data.">
      <ForgotForm />
    </AccountPage>
  );
}
