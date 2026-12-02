import { cleanClientName, MAX_REDIRECTS, redirectAllowed, registerClient } from "@/lib/ai-auth";
import { disabled, json, preflight } from "@/lib/ai-http";
import { mayTry } from "@/lib/client-limit";
import { take } from "@/lib/rate-limit";

/**
 * Dynamic client registration (RFC 7591). Nothing is stored: the client id is the registration,
 * sealed. Anyone can register, so every app is shown with its redirect address on the consent page.
 */
export async function POST(request: Request) {
  const off = disabled();
  if (off) return off;
  if (!take("ai:register", 600, 60 * 60 * 1000) || !(await mayTry("ai-register", 30))) {
    return json({ error: "slow_down", error_description: "Too many registrations. Try again later." }, 429);
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const uris = Array.isArray(body?.redirect_uris) ? body.redirect_uris : [];
  if (uris.length === 0 || uris.length > MAX_REDIRECTS || !uris.every((u) => typeof u === "string" && redirectAllowed(u))) {
    return json(
      {
        error: "invalid_redirect_uri",
        error_description: `Give 1–${MAX_REDIRECTS} redirect_uris: https, http on localhost, or an app's own scheme.`,
      },
      400,
    );
  }
  const grantTypes = Array.isArray(body?.grant_types) ? body.grant_types : ["authorization_code", "refresh_token"];
  if (!grantTypes.every((g) => g === "authorization_code" || g === "refresh_token")) {
    return json({ error: "invalid_client_metadata", error_description: "Only authorization_code and refresh_token are supported." }, 400);
  }
  const name = cleanClientName(body?.client_name);
  const clientId = await registerClient(name, uris as string[]);
  return json(
    {
      client_id: clientId,
      client_id_issued_at: Math.floor(Date.now() / 1000),
      client_name: name,
      redirect_uris: uris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    201,
  );
}

export const OPTIONS = preflight;
