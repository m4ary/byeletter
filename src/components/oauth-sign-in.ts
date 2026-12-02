import type { Translator } from "@/i18n/translate";
import type { OAuthProvider } from "@/lib/types";

export const OAUTH_NAMES: Record<OAuthProvider, string> = { google: "Google", microsoft: "Microsoft" };

/**
 * Ask the server for a sign-in link at the mail provider and go there. Throws a readable error,
 * in the reader's language, if it can't start.
 */
export async function startOAuth(
  provider: OAuthProvider,
  body: { label?: string; email?: string } | { accountId: string },
  { t, msg }: Pick<Translator, "t" | "msg">,
) {
  const res = await fetch(`/api/oauth/${provider}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ? msg(data.error) : t("mailbox.oauth.couldNotStart"));
  window.location.assign(data.url);
}
