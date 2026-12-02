import { revokeToken } from "@/lib/ai-auth";
import { disabled, json, preflight, readParams } from "@/lib/ai-http";

/** Token revocation (RFC 7009): ends the connection the token belongs to. Always answers 200. */
export async function POST(request: Request) {
  const off = disabled();
  if (off) return off;
  const { token } = await readParams(request);
  if (token) await revokeToken(token);
  return json({});
}

export const OPTIONS = preflight;
