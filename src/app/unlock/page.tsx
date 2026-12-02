import { redirect } from "next/navigation";
import { accountsEnabled, adminPassword } from "@/lib/auth-config";
import { isAdmin } from "@/lib/session";
import AccountPage from "@/components/account-page";
import UnlockForm from "@/components/unlock-form";
import { safeNext } from "@/lib/safe-next";


export default async function UnlockPage({ searchParams }: PageProps<"/unlock">) {
  const next = safeNext((await searchParams).next);
  if (accountsEnabled()) redirect("/signin");
  if (await isAdmin()) redirect(next);

  return (
    <AccountPage title="Unlock Byeletter" text="This app is private. Enter the admin password to continue." home={null}>
      <UnlockForm next={next} configured={Boolean(adminPassword())} />
    </AccountPage>
  );
}
