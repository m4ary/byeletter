import { connection } from "next/server";
import { accountsModeOnly } from "@/lib/page-auth";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await connection(); // depends on environment variables; never prerender
  accountsModeOnly();
  return children;
}
