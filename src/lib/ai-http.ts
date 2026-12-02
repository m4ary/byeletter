import "server-only";
import { NextResponse } from "next/server";
import { mcpEnabled } from "./ai-auth";

/**
 * The OAuth and MCP endpoints are called by AI apps, some from a browser, with a bearer token and
 * never a cookie, so any origin may call them.
 */
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

export function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...CORS, "Cache-Control": "no-store", ...extra } });
}

export const preflight = () => new NextResponse(null, { status: 204, headers: CORS });

/** 404 unless AI apps can connect (APP_URL must be https). */
export const disabled = () => (mcpEnabled() ? null : json({ error: "not_found" }, 404));

/** Form or JSON body, as strings. */
export async function readParams(request: Request): Promise<Record<string, string>> {
  const text = (await request.text().catch(() => "")).slice(0, 16_384);
  let entries: [string, unknown][] = [];
  if ((request.headers.get("content-type") ?? "").includes("application/json")) {
    try {
      const body = JSON.parse(text);
      if (body && typeof body === "object" && !Array.isArray(body)) entries = Object.entries(body);
    } catch {
      // empty
    }
  } else {
    entries = [...new URLSearchParams(text)];
  }
  return Object.fromEntries(entries.filter((e): e is [string, string] => typeof e[1] === "string"));
}
