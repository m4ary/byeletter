import { connection } from "next/server";
import MailboxForm from "@/components/mailbox-form";
import { PageHeader } from "@/components/ui";
import { googleConfig } from "@/lib/google-oauth";
import { PROVIDERS } from "@/lib/providers";

export default async function NewMailboxPage() {
  await connection(); // reads environment variables; never prerender
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title="Add mailbox"
        subtitle="Connect over IMAP or POP3. The login is checked first, then saved encrypted and scanned right away."
      />
      <MailboxForm providers={PROVIDERS} googleSignIn={googleConfig() !== null} />
    </div>
  );
}
