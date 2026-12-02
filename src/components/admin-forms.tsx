"use client";

import { AccountForm, enter, Field, postJson } from "./account-ui";

export function AdminSignIn() {
  return (
    <AccountForm
      button="Open admin"
      action={async (f) => {
        await postJson("/api/admin/signin", { password: f.password });
        enter("/admin");
      }}
    >
      <Field label="Admin password" name="password" type="password" autoComplete="current-password" required />
    </AccountForm>
  );
}

export function AdminSignOut() {
  return (
    <button
      type="button"
      className="rounded-md border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
      onClick={async () => {
        await postJson("/api/admin/signout", {});
        enter("/admin");
      }}
    >
      Sign out
    </button>
  );
}
