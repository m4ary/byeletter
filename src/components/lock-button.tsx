"use client";

import { useRouter } from "next/navigation";
import { enter } from "./account-ui";

export default function LockButton({ accounts, className = "" }: { accounts: boolean; className?: string }) {
  const router = useRouter();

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
      {accounts ? "Sign out" : "Lock app"}
    </button>
  );
}
