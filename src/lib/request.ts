import "server-only";
import { NextResponse } from "next/server";
import { accountsEnabled, appOrigin } from "./auth-config";
import { BusyError } from "./crypto";
import { MailError } from "./mailer";

const MAX_BODY = 16 * 1024;

export const errorResponse = (error: string, status: number) => NextResponse.json({ error }, { status });

/** A small JSON object from the request, or null. Reading stops at the limit, whatever the headers say. */
async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (!request.body) return null;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk);
  }
  try {
    const data: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Wraps the public account routes: accounts mode only, same origin only, small JSON bodies only. */
export function accountRoute(handler: (body: Record<string, unknown>) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    if (!accountsEnabled()) return errorResponse("Not found", 404);
    // Browsers always send Origin on these; this keeps other sites from signing people in or out.
    if (request.headers.get("origin") !== appOrigin()) return errorResponse(`Open Byeletter at ${appOrigin()}.`, 403);
    const body = await readBody(request);
    if (!body) return errorResponse("Invalid request", 400);
    try {
      return await handler(body);
    } catch (err) {
      if (err instanceof BusyError) return errorResponse(err.message, 503);
      if (err instanceof MailError) return errorResponse(err.message, 502);
      throw err;
    }
  };
}
