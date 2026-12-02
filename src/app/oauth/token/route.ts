import { exchangeCode, refresh, TokenError } from "@/lib/ai-auth";
import { disabled, json, preflight, readParams } from "@/lib/ai-http";
import { mayTry } from "@/lib/client-limit";
import { count } from "@/lib/metrics";
import { take } from "@/lib/rate-limit";

/** Token endpoint: authorization codes (with PKCE) and refresh tokens. Public clients only. */
export async function POST(request: Request) {
  const off = disabled();
  if (off) return off;
  if (!take("ai:token", 3000, 60 * 60 * 1000) || !(await mayTry("ai-token", 600))) {
    return json({ error: "slow_down", error_description: "Too many requests. Try again later." }, 429);
  }
  const params = await readParams(request);
  try {
    if (params.grant_type === "authorization_code") {
      const tokens = await exchangeCode(params);
      count("ai:connected");
      return json(tokens);
    }
    if (params.grant_type === "refresh_token") return json(await refresh(params));
    return json({ error: "unsupported_grant_type", error_description: "Use authorization_code or refresh_token." }, 400);
  } catch (err) {
    if (err instanceof TokenError) return json({ error: err.code, error_description: err.message }, 400);
    throw err;
  }
}

export const OPTIONS = preflight;
