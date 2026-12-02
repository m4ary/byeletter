import "server-only";
import { isIPv6 } from "node:net";
import { headers } from "next/headers";
import { bin, take } from "./rate-limit";

const HOUR = 60 * 60 * 1000;

/**
 * A limit per client address, if CLIENT_IP_HEADER names the header in which a trusted proxy puts it
 * (e.g. CF-Connecting-IP behind Cloudflare). Only a first line of defence: every other limit holds
 * without it, because such a header can be forged by anyone who can reach the server directly.
 */
export async function mayTry(what: string, perHour: number): Promise<boolean> {
  const name = process.env.CLIENT_IP_HEADER?.trim();
  const ip = name && (await headers()).get(name)?.split(",")[0].trim();
  if (!ip) return true;
  // One IPv6 customer usually has a whole /64.
  const client = isIPv6(ip) ? ip.split(":").slice(0, 4).join(":") : ip;
  return take(bin(`client:${what}`, client), perHour, HOUR);
}
