"use client";

import { useState, type ReactNode } from "react";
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

const current = <Field label="Current password" name="password" type="password" autoComplete="current-password" required />;

export default function AccountSettings() {
  const [code, setCode] = useState<string | null>(null);

  async function replaceKeys(body: object) {
    setCode((await postAccount<{ recoveryCode: string }>("account", body)).recoveryCode);
    window.scrollTo({ top: 0 });
  }

  if (code) {
    return (
      <Panel title="Your new recovery code" text="Your data has a new key. All your other sessions are signed out.">
        <RecoveryCode code={code} onDone={() => setCode(null)} />
      </Panel>
    );
  }

  return (
    <>
      <Panel
        title="Change password"
        text="Encrypts your data with a new key, gives you a new recovery code, and signs out your other sessions."
      >
        <AccountForm
          button="Change password"
          busyLabel="Updating your keys…"
          action={async (f) => {
            if (f.newPassword !== f.repeat) throw new Error("The passwords don't match.");
            await replaceKeys({ action: "password", password: f.password, newPassword: f.newPassword });
          }}
        >
          {current}
          <NewPassword label="New password" name="newPassword" />
          <Field label="Repeat password" name="repeat" type="password" autoComplete="new-password" required />
        </AccountForm>
      </Panel>

      <Panel
        title="Recovery code"
        text="Get a new code if you lost the old one. Your data gets a new key, and your other sessions are signed out."
      >
        <AccountForm
          button="Get a new recovery code"
          busyLabel="Updating your keys…"
          action={(f) => replaceKeys({ action: "recovery", password: f.password })}
        >
          {current}
        </AccountForm>
      </Panel>

      <Panel title="Sign out everywhere" text="Ends every session on every device, including this one.">
        <AccountForm
          button="Sign out everywhere"
          action={async (f) => {
            await postAccount("account", { action: "sign-out-everywhere", password: f.password });
            enter("/signin");
          }}
        >
          {current}
        </AccountForm>
      </Panel>

      <Panel
        title="Delete account"
        text="Permanently deletes your account, mailboxes, newsletters and history. To revoke access at Google or Microsoft too, remove Byeletter in your account there."
      >
        <AccountForm
          button="Delete my account"
          danger
          action={async (f) => {
            if (!confirm("Delete your account and all its data? This can't be undone.")) return;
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
