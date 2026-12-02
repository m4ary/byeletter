import "server-only";
import { lookup } from "node:dns/promises";
import net from "node:net";
import { accountsEnabled } from "./auth-config";
import { withDeadline } from "./limits";
import type { ServerConfig } from "./types";

const blocked = new net.BlockList();
for (const [subnet, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const) {
  blocked.addSubnet(subnet, bits, "ipv4");
}

/** True for anything that isn't a public internet address. */
export function isPrivateAddress(address: string): boolean {
  const ip = address.replace(/^\[|\]$/g, "").split("%")[0];
  if (net.isIPv4(ip)) return blocked.check(ip, "ipv4");
  if (!net.isIPv6(ip)) return true;
  // Public IPv6 is 2000::/3. Within it, refuse Teredo, documentation and 6to4, which can embed IPv4.
  const allowed = new net.BlockList();
  allowed.addSubnet("2000::", 3, "ipv6");
  const special = new net.BlockList();
  special.addSubnet("2001::", 23, "ipv6");
  special.addSubnet("2001:db8::", 32, "ipv6");
  special.addSubnet("2002::", 16, "ipv6");
  return !allowed.check(ip, "ipv6") || special.check(ip, "ipv6");
}

const MAIL_PORTS = { imap: [143, 993], pop3: [995], smtp: [465, 587, 2525] };

/**
 * In accounts mode strangers choose mail servers, so the server must not become a way into its own
 * network: only usual mail ports, always encrypted. Returns what's wrong, or null.
 */
export function refuseServer(server: ServerConfig, protocol: keyof typeof MAIL_PORTS): string | null {
  if (!accountsEnabled()) return null;
  if (!MAIL_PORTS[protocol].includes(server.port)) {
    return `Use one of the usual ${protocol.toUpperCase()} ports: ${MAIL_PORTS[protocol].join(", ")}.`;
  }
  if (protocol === "pop3" && !server.secure) return "POP3 needs SSL/TLS.";
  return null;
}

export interface DialTarget {
  host: string;
  /** Name to verify the certificate against when `host` is an address */
  servername?: string;
}

/** Where to connect. In accounts mode the name is resolved here and only public addresses are used. */
export async function dialTarget(server: ServerConfig, protocol: keyof typeof MAIL_PORTS): Promise<DialTarget> {
  if (!accountsEnabled()) return { host: server.host };
  const refusal = refuseServer(server, protocol);
  if (refusal) throw new Error(refusal);
  // The same answer for unknown and internal names, so it doesn't reveal what exists inside.
  const addresses = await withDeadline(lookup(server.host, { all: true }), 10_000).catch(() => []);
  if (addresses.length === 0 || addresses.some((a) => isPrivateAddress(a.address))) {
    throw new Error("Server not found on the public internet. Check the host name.");
  }
  // Connecting to the address just checked, so a changed DNS answer can't slip through.
  const { address } = addresses.find((a) => a.family === 4) ?? addresses[0];
  return { host: address, servername: net.isIP(server.host) ? undefined : server.host };
}
