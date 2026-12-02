import { connection } from "next/server";
import { accountsModeOnly } from "@/lib/page-auth";
import Messages from "@/i18n/messages-provider";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await connection(); // depends on environment variables; never prerender
  accountsModeOnly();
  return <Messages paths={["account"]}>{children}</Messages>;
}
