import type { Metadata } from "next";
import AccountSettings from "@/components/account-settings";
import { PageHeader } from "@/components/ui";
import { accountsModeOnly, requireVaultPage } from "@/lib/page-auth";
import { userEmail } from "@/lib/users";

export const metadata: Metadata = { title: "Settings · Byeletter" };

export default async function SettingsPage() {
  const vault = await requireVaultPage();
  accountsModeOnly();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="Settings" subtitle={userEmail(vault)} />
      <AccountSettings />
    </div>
  );
}
