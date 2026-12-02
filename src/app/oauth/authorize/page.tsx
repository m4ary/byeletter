import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import AccountPage from "@/components/account-page";
import ConnectForm from "@/components/connect-form";
import { Alert } from "@/components/ui";
import { checkAuthorize, mcpEnabled, redirectWith } from "@/lib/ai-auth";
import { accountsEnabled } from "@/lib/auth-config";
import { currentVault } from "@/lib/session";
import { userEmail } from "@/lib/users";

export const metadata: Metadata = { title: "Connect an AI app · Byeletter", robots: { index: false } };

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
  if (!checked.ok) {
    return (
      <AccountPage title="Can't connect this app">
        <Alert>{checked.show}</Alert>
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
      title={`Connect ${client.name} to Byeletter?`}
      text={accountsEnabled() ? <>Signed in as {userEmail(vault)}</> : undefined}
    >
      <ConnectForm
        params={params as Record<string, string>}
        client={client.name}
        destination={destination}
        cancel={redirectWith(request.redirectUri, { error: "access_denied", state: request.state })}
      />
    </AccountPage>
  );
}
