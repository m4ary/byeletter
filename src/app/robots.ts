import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { accountsEnabled, appOrigin } from "@/lib/auth-config";

/**
 * One rule for every crawler, AI crawlers included: the landing page and policies are public, the
 * rest isn't. A single-user installation is private, so nothing in it is for search engines.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection(); // depends on environment variables; never prerender
  if (!accountsEnabled()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/mailboxes", "/settings", "/reset", "/signup/finish"] },
    sitemap: `${appOrigin()}/sitemap.xml`,
  };
}
