"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/client";
import { AccountForm, enter, Field, linkClass, NewPassword, postAccount, RecoveryCode } from "./account-ui";
import { Alert } from "./ui";

const noSubscribe = () => () => {};

/** The token after the # in an emailed link. Null until the page runs in the browser. */
function useLinkToken(): string | null {
  return useSyncExternalStore(
    noSubscribe,
    () => window.location.hash.slice(1),
    () => null,
  );
}

function EmailField() {
  const { t } = useI18n();
  return <Field label={t("account.form.email")} name="email" type="email" dir="ltr" autoComplete="email" maxLength={254} required />;
}

export function SignUpForm() {
  const { t, rich } = useI18n();
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return <p role="status">{rich("account.signup.sent", { email: <strong dir="ltr">{sentTo}</strong> })}</p>;
  }
  return (
    <AccountForm
      button={t("account.signup.button")}
      action={async (f) => {
        await postAccount("signup", { email: f.email });
        setSentTo(f.email);
      }}
    >
      <EmailField />
    </AccountForm>
  );
}

export function FinishSignUpForm() {
  const { t, rich } = useI18n();
  const token = useLinkToken();
  const [code, setCode] = useState<string | null>(null);
  if (code) return <RecoveryCode code={code} onDone={() => enter("/mailboxes/new")} />;
  if (token === "") return <Alert>{t("account.form.incompleteLink")}</Alert>;
  return (
    <AccountForm
      button={t("account.signup.button")}
      busyLabel={t("account.finish.busy")}
      action={async (f) => {
        if (f.password !== f.repeat) throw new Error(t("account.form.mismatch"));
        const body = { token, password: f.password, agree: f.agree === "on" };
        const { recoveryCode } = await postAccount<{ recoveryCode: string }>("signup/finish", body);
        history.replaceState(null, "", window.location.pathname);
        setCode(recoveryCode);
      }}
    >
      <NewPassword label={t("account.finish.password")} name="password" />
      <Field label={t("account.form.repeat")} name="repeat" type="password" autoComplete="new-password" required />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="agree" className="mt-1" required />
        <span>
          {rich("account.finish.agree", {
            terms: (text) => (
              <Link className={linkClass} href="/terms" target="_blank" prefetch={false}>
                {text}
              </Link>
            ),
            privacy: (text) => (
              <Link className={linkClass} href="/privacy" target="_blank" prefetch={false}>
                {text}
              </Link>
            ),
          })}
        </span>
      </label>
    </AccountForm>
  );
}

export function SignInForm({ next = "/" }: { next?: string }) {
  const { t } = useI18n();
  return (
    <AccountForm
      button={t("account.signin.button")}
      busyLabel={t("account.signin.busy")}
      action={async (f) => {
        await postAccount("signin", { email: f.email, password: f.password });
        enter(next);
      }}
    >
      <EmailField />
      <Field label={t("account.form.password")} name="password" type="password" autoComplete="current-password" required />
    </AccountForm>
  );
}

export function ForgotForm() {
  const { t, rich } = useI18n();
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return <p role="status">{rich("account.forgot.sent", { email: <strong dir="ltr">{sentTo}</strong> })}</p>;
  }
  return (
    <AccountForm
      button={t("account.forgot.button")}
      action={async (f) => {
        await postAccount("forgot", { email: f.email });
        setSentTo(f.email);
      }}
    >
      <EmailField />
    </AccountForm>
  );
}

export function ResetForm() {
  const { t } = useI18n();
  const token = useLinkToken();
  const [code, setCode] = useState<string | null>(null);
  const [erase, setErase] = useState(false);
  if (code) return <RecoveryCode code={code} onDone={() => enter()} />;
  if (token === "") return <Alert>{t("account.form.incompleteLink")}</Alert>;
  return (
    <AccountForm
      key={erase ? "erase" : "recover"}
      button={erase ? t("account.reset.erase") : t("account.reset.button")}
      busyLabel={t("account.form.updatingKeys")}
      danger={erase}
      action={async (f) => {
        if (f.password !== f.repeat) throw new Error(t("account.form.mismatch"));
        const body = { token, password: f.password, ...(erase ? { erase: true } : { recoveryCode: f.recoveryCode }) };
        const { recoveryCode } = await postAccount<{ recoveryCode: string }>("reset", body);
        history.replaceState(null, "", window.location.pathname);
        setCode(recoveryCode);
      }}
    >
      {erase ? (
        <Alert tone="warning">{t("account.reset.eraseWarning")}</Alert>
      ) : (
        <Field label={t("account.form.recoveryCode")} name="recoveryCode" dir="ltr" autoComplete="off" spellCheck={false} required />
      )}
      <NewPassword label={t("account.form.newPassword")} name="password" />
      <Field label={t("account.form.repeat")} name="repeat" type="password" autoComplete="new-password" required />
      <button type="button" className={`${linkClass} text-sm`} onClick={() => setErase(!erase)}>
        {erase ? t("account.reset.haveCode") : t("account.reset.lostCode")}
      </button>
    </AccountForm>
  );
}
