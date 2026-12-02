import { mcpEnabled, resourceMetadataUrl, vaultFromAccessToken } from "@/lib/ai-auth";
import { CORS, json, preflight } from "@/lib/ai-http";
import type { Vault } from "@/lib/crypto";
import { callTool, INSTRUCTIONS, toolList } from "@/lib/mcp";
import { take } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

/**
 * MCP over Streamable HTTP, stateless: every POST carries one JSON-RPC message (or a batch) and gets
 * a JSON answer. No server-sent events: nothing here needs to reach the app on its own.
 */

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER = { name: "byeletter", title: "Byeletter", version: process.env.NEXT_PUBLIC_APP_VERSION ?? "dev" };

function unauthorized(hadToken: boolean) {
  const challenge = `Bearer resource_metadata="${resourceMetadataUrl()}"${hadToken ? ', error="invalid_token"' : ""}`;
  return json(
    { error: hadToken ? "invalid_token" : "unauthorized", error_description: "Connect Byeletter again to get a new token." },
    401,
    { "WWW-Authenticate": challenge },
  );
}

async function authorize(request: Request): Promise<Vault | NextResponse> {
  const header = request.headers.get("authorization");
  const vault = await vaultFromAccessToken(header);
  return vault ?? unauthorized(Boolean(header));
}

type Message = { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: Record<string, unknown> };

const reply = (id: unknown, result: unknown) => ({ jsonrpc: "2.0", id, result });
const failure = (id: unknown, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

async function handle(vault: Vault, message: Message) {
  // Notifications and responses need no answer.
  if (message.id === undefined || typeof message.method !== "string") return null;
  const { id, method, params = {} } = message;
  switch (method) {
    case "initialize": {
      const asked = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      return reply(id, {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[1],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER,
        instructions: INSTRUCTIONS,
      });
    }
    case "ping":
      return reply(id, {});
    case "tools/list":
      return reply(id, { tools: toolList() });
    case "tools/call": {
      const result = await callTool(vault, params.name, params.arguments);
      return result ? reply(id, result) : failure(id, -32602, `Unknown tool: ${String(params.name)}`);
    }
    case "resources/list":
      return reply(id, { resources: [] });
    case "prompts/list":
      return reply(id, { prompts: [] });
    default:
      return failure(id, -32601, `Method not found: ${method}`);
  }
}

export async function POST(request: Request) {
  if (!mcpEnabled()) return json({ error: "not_found" }, 404);
  const vault = await authorize(request);
  if (vault instanceof NextResponse) return vault;
  if (!take(`mcp:${vault.uid}`, 1200, 60 * 60 * 1000)) {
    return json(failure(null, -32000, "Too many requests. Try again later."), 429);
  }
  let body: unknown;
  try {
    body = JSON.parse((await request.text()).slice(0, 262_144));
  } catch {
    return json(failure(null, -32700, "Parse error"), 400);
  }
  const messages = (Array.isArray(body) ? body : [body]).slice(0, 20) as Message[];
  const answers = [];
  for (const m of messages) {
    if (!m || typeof m !== "object") {
      answers.push(failure(null, -32600, "Invalid request"));
      continue;
    }
    const answer = await handle(vault, m);
    if (answer) answers.push(answer);
  }
  if (answers.length === 0) return new NextResponse(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? answers : answers[0]);
}

/** No event stream to open; tells clients to use POST only. Unauthenticated callers learn where to sign in. */
export async function GET(request: Request) {
  if (!mcpEnabled()) return json({ error: "not_found" }, 404);
  const vault = await authorize(request);
  if (vault instanceof NextResponse) return vault;
  return json({ error: "Use POST." }, 405, { Allow: "POST" });
}

export async function DELETE() {
  return json({ error: "No sessions to end." }, 405, { Allow: "POST" });
}

export const OPTIONS = preflight;
