import AppNav from "@/components/app-nav";
import { accountsEnabled } from "@/lib/auth-config";
import Messages from "@/i18n/messages-provider";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppNav accounts={accountsEnabled()} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Messages paths={["app", "mailbox"]}>{children}</Messages>
      </main>
    </>
  );
}
