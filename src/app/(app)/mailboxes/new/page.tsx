import MailboxForm from "@/components/mailbox-form";
import { PageHeader } from "@/components/ui";
import { getT } from "@/i18n/server";
import { accountsEnabled } from "@/lib/auth-config";
import { oauthPresets } from "@/lib/oauth";
import { requireVaultPage } from "@/lib/page-auth";
import { availableProviders } from "@/lib/providers";

export default async function NewMailboxPage() {
  await requireVaultPage();
  const { t } = await getT();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title={t("mailbox.newPage.title")} subtitle={t("mailbox.newPage.subtitle")} />
      <MailboxForm
        providers={availableProviders(accountsEnabled())}
        oauth={oauthPresets()}
        allowInsecure={!accountsEnabled()}
      />
    </div>
  );
}
