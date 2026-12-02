import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { LEGAL_UPDATED } from "@/components/legal";
import { accountsEnabled, appOrigin } from "@/lib/auth-config";
import { LANDING_UPDATED } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // depends on environment variables; never prerender
  if (!accountsEnabled()) return [];
  const origin = appOrigin()!;
  return [
    { url: `${origin}/`, lastModified: LANDING_UPDATED },
    { url: `${origin}/privacy`, lastModified: LEGAL_UPDATED },
    { url: `${origin}/terms`, lastModified: LEGAL_UPDATED },
  ];
}
