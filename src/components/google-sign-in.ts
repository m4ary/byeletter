/** Ask the server for a Google sign-in link and go there. Throws a readable error if it can't start. */
export async function startGoogleSignIn(body: { label?: string; email?: string } | { accountId: string }) {
  const res = await fetch("/api/oauth/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Could not start the Google sign-in");
  window.location.assign(data.url);
}
