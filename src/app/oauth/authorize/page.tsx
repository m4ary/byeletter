import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import AccountPage from "@/components/account-page";
import ConnectForm from "@/components/connect-form";
import { Alert } from "@/components/ui";
import { getT } from "@/i18n/server";
import { checkAuthorize, mcpEnabled, redirectWith } from "@/lib/ai-auth";
import { accountsEnabled } from "@/lib/auth-config";
import { currentVault } from "@/lib/session";
import { userEmail } from "@/lib/users";
import Messages from "@/i18n/messages-provider";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("account.connect.meta"), robots: { index: false } };
}

/** OAuth authorization endpoint: the user signs in, then allows or denies the AI app. */
export default async function AuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (!mcpEnabled()) notFound();
  const raw = await searchParams;
  const params = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const checked = await checkAuthorize(params);
  if (!checked.ok && "redirect" in checked) redirect(checked.redirect);
  const { t, rich, msg } = await getT();
  if (!checked.ok) {
    return (
      <AccountPage title={t("account.connect.cantConnect")}>
        <Alert>{msg(checked.show)}</Alert>
      </AccountPage>
    );
  }

  const vault = await currentVault();
  if (!vault) {
    const back = `/oauth/authorize?${new URLSearchParams(params as Record<string, string>)}`;
    redirect(`${accountsEnabled() ? "/signin" : "/unlock"}?next=${encodeURIComponent(back)}`);
  }

  const { client, request } = checked;
  const destination = /^https?:$/.test(new URL(request.redirectUri).protocol)
    ? new URL(request.redirectUri).host
    : request.redirectUri.split(":")[0] + "://";
  return (
    <AccountPage
      title={t("account.connect.title", { client: client.name })}
      text={accountsEnabled() ? rich("account.connect.signedInAs", { email: <bdi>{userEmail(vault)}</bdi> }) : undefined}
    >
      <Messages paths={["account.connect", "account.form"]}>
        <ConnectForm
          params={params as Record<string, string>}
          client={client.name}
          destination={destination}
          cancel={redirectWith(request.redirectUri, { error: "access_denied", state: request.state })}
        />
      </Messages>
    </AccountPage>
  );
}
