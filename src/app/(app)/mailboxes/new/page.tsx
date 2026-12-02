import MailboxForm from "@/components/mailbox-form";
import { PageHeader } from "@/components/ui";
import { accountsEnabled } from "@/lib/auth-config";
import { oauthPresets } from "@/lib/oauth";
import { requireVaultPage } from "@/lib/page-auth";
import { availableProviders } from "@/lib/providers";

export default async function NewMailboxPage() {
  await requireVaultPage();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Add mailbox"
        subtitle="Connect over IMAP or POP3. The login is checked first, then saved encrypted and scanned right away."
      />
      <MailboxForm
        providers={availableProviders(accountsEnabled())}
        oauth={oauthPresets()}
        allowInsecure={!accountsEnabled()}
      />
    </div>
  );
}
