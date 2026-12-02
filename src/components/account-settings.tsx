"use client";

import { useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { AccountForm, enter, Field, NewPassword, postAccount, RecoveryCode } from "./account-ui";
import { card } from "./ui";

function Panel({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className={`${card} space-y-4 p-6`}>
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-neutral-500">{text}</p>
      </div>
      {children}
    </section>
  );
}

export default function AccountSettings() {
  const { t } = useI18n();
  const [code, setCode] = useState<string | null>(null);

  const current = (
    <Field label={t("settings.account.currentPassword")} name="password" type="password" autoComplete="current-password" required />
  );

  async function replaceKeys(body: object) {
    setCode((await postAccount<{ recoveryCode: string }>("account", body)).recoveryCode);
    window.scrollTo({ top: 0 });
  }

  if (code) {
    return (
      <Panel title={t("settings.account.newCode")} text={t("settings.account.newCodeText")}>
        <RecoveryCode code={code} onDone={() => setCode(null)} />
      </Panel>
    );
  }

  return (
    <>
      <Panel title={t("settings.account.changePassword")} text={t("settings.account.changePasswordText")}>
        <AccountForm
          button={t("settings.account.changePassword")}
          busyLabel={t("account.form.updatingKeys")}
          action={async (f) => {
            if (f.newPassword !== f.repeat) throw new Error(t("account.form.mismatch"));
            await replaceKeys({ action: "password", password: f.password, newPassword: f.newPassword });
          }}
        >
          {current}
          <NewPassword label={t("account.form.newPassword")} name="newPassword" />
          <Field label={t("account.form.repeat")} name="repeat" type="password" autoComplete="new-password" required />
        </AccountForm>
      </Panel>

      <Panel title={t("settings.account.recoveryCode")} text={t("settings.account.recoveryCodeText")}>
        <AccountForm
          button={t("settings.account.newRecoveryCode")}
          busyLabel={t("account.form.updatingKeys")}
          action={(f) => replaceKeys({ action: "recovery", password: f.password })}
        >
          {current}
        </AccountForm>
      </Panel>

      <Panel title={t("settings.account.signOutEverywhere")} text={t("settings.account.signOutEverywhereText")}>
        <AccountForm
          button={t("settings.account.signOutEverywhere")}
          action={async (f) => {
            await postAccount("account", { action: "sign-out-everywhere", password: f.password });
            enter("/signin");
          }}
        >
          {current}
        </AccountForm>
      </Panel>

      <Panel title={t("settings.account.deleteAccount")} text={t("settings.account.deleteAccountText")}>
        <AccountForm
          button={t("settings.account.deleteButton")}
          danger
          action={async (f) => {
            if (!confirm(t("settings.account.confirmDelete"))) return;
            await postAccount("account", { action: "delete", password: f.password });
            enter();
          }}
        >
          {current}
        </AccountForm>
      </Panel>
    </>
  );
}
