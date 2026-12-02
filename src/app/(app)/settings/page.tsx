import type { Metadata } from "next";
import AccountSettings from "@/components/account-settings";
import ConnectedApps from "@/components/connected-apps";
import { PageHeader } from "@/components/ui";
import { accountsEnabled } from "@/lib/auth-config";
import { requireVaultPage } from "@/lib/page-auth";
import { userEmail } from "@/lib/users";

export const metadata: Metadata = { title: "Settings · Byeletter" };

export default async function SettingsPage() {
  const vault = await requireVaultPage();
  const accounts = accountsEnabled();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="Settings" subtitle={accounts ? userEmail(vault) : undefined} />
      <ConnectedApps />
      {accounts && <AccountSettings />}
    </div>
  );
}
