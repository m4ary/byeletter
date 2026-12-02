import { issuer, mcpUrl, SCOPE } from "@/lib/ai-auth";
import { disabled, json, preflight } from "@/lib/ai-http";

/** Protected resource metadata (RFC 9728): where AI apps get a token for /mcp. */
export function GET() {
  const off = disabled();
  if (off) return off;
  return json({
    resource: mcpUrl(),
    authorization_servers: [issuer()],
    scopes_supported: [SCOPE],
    bearer_methods_supported: ["header"],
    resource_name: "Byeletter",
    resource_documentation: "https://github.com/m4ary/byeletter#connect-an-ai-app",
  });
}

export const OPTIONS = preflight;
