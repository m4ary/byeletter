import type { OAuthProvider } from "@/lib/types";

export const OAUTH_NAMES: Record<OAuthProvider, string> = { google: "Google", microsoft: "Microsoft" };

/** Ask the server for a sign-in link at the mail provider and go there. Throws a readable error if it can't start. */
export async function startOAuth(
  provider: OAuthProvider,
  body: { label?: string; email?: string } | { accountId: string },
) {
  const res = await fetch(`/api/oauth/${provider}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not start the sign-in");
  window.location.assign(data.url);
}
