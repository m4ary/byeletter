import { redirect } from "next/navigation";
import { accountsEnabled, adminPassword } from "@/lib/auth-config";
import { isAdmin } from "@/lib/session";
import AccountPage from "@/components/account-page";
import UnlockForm from "@/components/unlock-form";
import { getT } from "@/i18n/server";
import { safeNext } from "@/lib/safe-next";
import Messages from "@/i18n/messages-provider";

export default async function UnlockPage({ searchParams }: PageProps<"/unlock">) {
  const next = safeNext((await searchParams).next);
  if (accountsEnabled()) redirect("/signin");
  if (await isAdmin()) redirect(next);
  const { t } = await getT();

  return (
    <AccountPage title={t("account.unlock.title")} text={t("account.unlock.text")} home={null}>
      <Messages paths={["account.unlock"]}>
        <UnlockForm next={next} configured={Boolean(adminPassword())} />
      </Messages>
    </AccountPage>
  );
}
