import { issuer, SCOPE } from "@/lib/ai-auth";
import { disabled, json, preflight } from "@/lib/ai-http";

/** OAuth server metadata (RFC 8414), for AI apps connecting over MCP. */
export function GET() {
  const off = disabled();
  if (off) return off;
  const base = issuer();
  return json({
    issuer: base,
    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/oauth/token`,
    registration_endpoint: `${base}/oauth/register`,
    revocation_endpoint: `${base}/oauth/revoke`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    scopes_supported: [SCOPE],
    service_documentation: "https://github.com/m4ary/byeletter#connect-an-ai-app",
  });
}

export const OPTIONS = preflight;
