import type { Metadata } from "next";
import { ResetForm } from "@/components/account-forms";
import AccountPage from "@/components/account-page";

export const metadata: Metadata = { title: "Choose a new password · Byeletter", robots: { index: false } };

export default function ResetPage() {
  return (
    <AccountPage title="Choose a new password">
      <ResetForm />
    </AccountPage>
  );
}
