import "server-only";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { accountsEnabled } from "./auth-config";
import { isPrivateAddress } from "./net-guard";

/**
 * Unsubscribe URLs come from untrusted email headers, so the server must not
 * be tricked into calling internal addresses. Every resolved IP is checked at
 * connect time (via a custom `lookup`), which also defeats DNS rebinding.
 */
const safeLookup: net.LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 0);
    const list = addresses as LookupAddress[];
    const bad = list.find((a) => isPrivateAddress(a.address));
    if (bad || list.length === 0) {
      return callback(new Error(`Refusing to connect to non-public address for ${hostname}`), "", 0);
    }
    if (options.all) return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

export interface SafeResponse {
  status: number;
  location?: string;
}

/** POST a form body to a public http(s) URL without following redirects. */
export function safePost(rawUrl: string, body: string, timeoutMs = 15_000): Promise<SafeResponse> {
  const url = new URL(rawUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return Promise.reject(new Error("Only http(s) URLs are allowed"));
  }
  if (net.isIP(url.hostname.replace(/^\[|\]$/g, "")) && isPrivateAddress(url.hostname.replace(/^\[|\]$/g, ""))) {
    return Promise.reject(new Error("Refusing to connect to a private address"));
  }
  const mod = url.protocol === "https:" ? https : http;

  // Only the usual ports where strangers decide what is unsubscribed from.
  if (accountsEnabled() && url.port) return Promise.reject(new Error("Only the usual web ports are allowed"));

  return new Promise((resolve, reject) => {
    const req = mod.request(
      url,
      {
        method: "POST",
        lookup: safeLookup,
        timeout: timeoutMs,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Content-Length": Buffer.byteLength(body),
          "User-Agent": "byeletter/1.0 (+RFC 8058 one-click unsubscribe)",
        },
      },
      (res) => {
        resolve({ status: res.statusCode ?? 0, location: res.headers.location });
        // The answer is only the status; the body could be endless.
        res.destroy();
      },
    );
    req.on("timeout", () => req.destroy(new Error("Request timed out")));
    // `timeout` only counts idle time, so a server that drips bytes needs an overall limit too.
    const deadline = setTimeout(() => req.destroy(new Error("Request timed out")), timeoutMs);
    req.on("close", () => clearTimeout(deadline));
    req.on("error", reject);
    req.end(body);
  });
}
