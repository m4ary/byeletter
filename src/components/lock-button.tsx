"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { enter } from "./account-ui";

export default function LockButton({ accounts, className = "" }: { accounts: boolean; className?: string }) {
  const router = useRouter();
  const { t } = useI18n();

  async function lock() {
    await fetch(accounts ? "/api/auth/signout" : "/api/lock", { method: "POST", body: "{}" });
    if (accounts) return enter("/signin");
    router.replace("/unlock");
    router.refresh();
  }

  return (
    <button
      onClick={lock}
      className={`whitespace-nowrap rounded-md border border-neutral-300 px-2 py-1.5 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900 ${className}`}
    >
      {accounts ? t("common.nav.signOut") : t("common.nav.lock")}
    </button>
  );
}
