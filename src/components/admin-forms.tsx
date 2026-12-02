"use client";

import { useI18n } from "@/i18n/client";
import { AccountForm, enter, Field, postJson } from "./account-ui";

export function AdminSignIn() {
  const { t } = useI18n();
  return (
    <AccountForm
      button={t("admin.open")}
      action={async (f) => {
        await postJson("/api/admin/signin", { password: f.password });
        enter("/admin");
      }}
    >
      <Field label={t("admin.password")} name="password" type="password" autoComplete="current-password" required />
    </AccountForm>
  );
}

export function AdminSignOut() {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
      onClick={async () => {
        await postJson("/api/admin/signout", {});
        enter("/admin");
      }}
    >
      {t("admin.signOut")}
    </button>
  );
}
