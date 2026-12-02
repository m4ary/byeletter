import type { Metadata } from "next";
import AccountSettings from "@/components/account-settings";
import ConnectedApps from "@/components/connected-apps";
import { PageHeader } from "@/components/ui";
import { getT } from "@/i18n/server";
import { accountsEnabled } from "@/lib/auth-config";
import { requireVaultPage } from "@/lib/page-auth";
import { userEmail } from "@/lib/users";
import Messages from "@/i18n/messages-provider";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("settings.meta") };
}

export default async function SettingsPage() {
  const vault = await requireVaultPage();
  const accounts = accountsEnabled();
  const { t } = await getT();
  const email = accounts ? userEmail(vault) : "";
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title={t("settings.title")} subtitle={email ? <bdi>{email}</bdi> : undefined} />
      <Messages paths={["settings.ai"]}>
        <ConnectedApps />
      </Messages>
      {accounts && (
        <Messages paths={["settings.account", "account.form", "account.recovery"]}>
          <AccountSettings />
        </Messages>
      )}
    </div>
  );
}
