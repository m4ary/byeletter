import Mailboxes from "@/components/mailboxes";
import { getOverview } from "@/lib/overview";
import { requireVaultPage } from "@/lib/page-auth";

export default async function MailboxesPage() {
  return <Mailboxes initial={getOverview(await requireVaultPage())} />;
}
