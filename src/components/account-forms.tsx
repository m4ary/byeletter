"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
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

const email = <Field label="Email address" name="email" type="email" autoComplete="email" maxLength={254} required />;

export function SignUpForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return (
      <p role="status">
        Check <strong>{sentTo}</strong> for a link to finish signing up. It works for 30 minutes. If it isn&rsquo;t there,
        look in your spam folder.
      </p>
    );
  }
  return (
    <AccountForm
      button="Create my account"
      action={async (f) => {
        await postAccount("signup", { email: f.email });
        setSentTo(f.email);
      }}
    >
      {email}
    </AccountForm>
  );
}

export function FinishSignUpForm() {
  const token = useLinkToken();
  const [code, setCode] = useState<string | null>(null);
  if (code) return <RecoveryCode code={code} onDone={() => enter("/mailboxes/new")} />;
  if (token === "") return <Alert>This link is incomplete. Open the whole link from the email.</Alert>;
  return (
    <AccountForm
      button="Create my account"
      busyLabel="Creating your keys…"
      action={async (f) => {
        if (f.password !== f.repeat) throw new Error("The passwords don't match.");
        const body = { token, password: f.password, agree: f.agree === "on" };
        const { recoveryCode } = await postAccount<{ recoveryCode: string }>("signup/finish", body);
        history.replaceState(null, "", window.location.pathname);
        setCode(recoveryCode);
      }}
    >
      <NewPassword label="Choose a password" name="password" />
      <Field label="Repeat password" name="repeat" type="password" autoComplete="new-password" required />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="agree" className="mt-1" required />
        <span>
          I agree to the{" "}
          <Link className={linkClass} href="/terms" target="_blank" prefetch={false}>
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link className={linkClass} href="/privacy" target="_blank" prefetch={false}>
            Privacy Policy
          </Link>
          .
        </span>
      </label>
    </AccountForm>
  );
}

export function SignInForm({ next = "/" }: { next?: string }) {
  return (
    <AccountForm
      button="Sign in"
      busyLabel="Unlocking your data…"
      action={async (f) => {
        await postAccount("signin", { email: f.email, password: f.password });
        enter(next);
      }}
    >
      {email}
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
    </AccountForm>
  );
}

export function ForgotForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  if (sentTo) {
    return (
      <p role="status">
        If <strong>{sentTo}</strong> has an account, a reset link is on its way. Have your recovery code ready.
      </p>
    );
  }
  return (
    <AccountForm
      button="Email me a reset link"
      action={async (f) => {
        await postAccount("forgot", { email: f.email });
        setSentTo(f.email);
      }}
    >
      {email}
    </AccountForm>
  );
}

export function ResetForm() {
  const token = useLinkToken();
  const [code, setCode] = useState<string | null>(null);
  const [erase, setErase] = useState(false);
  if (code) return <RecoveryCode code={code} onDone={() => enter()} />;
  if (token === "") return <Alert>This link is incomplete. Open the whole link from the email.</Alert>;
  return (
    <AccountForm
      key={erase ? "erase" : "recover"}
      button={erase ? "Erase my data and reset" : "Reset password"}
      busyLabel="Updating your keys…"
      danger={erase}
      action={async (f) => {
        if (f.password !== f.repeat) throw new Error("The passwords don't match.");
        const body = { token, password: f.password, ...(erase ? { erase: true } : { recoveryCode: f.recoveryCode }) };
        const { recoveryCode } = await postAccount<{ recoveryCode: string }>("reset", body);
        history.replaceState(null, "", window.location.pathname);
        setCode(recoveryCode);
      }}
    >
      {erase ? (
        <Alert tone="warning">
          Without your recovery code nobody can open your data. This permanently deletes your mailboxes, newsletters and
          history, and gives you an empty account.
        </Alert>
      ) : (
        <Field label="Recovery code" name="recoveryCode" autoComplete="off" spellCheck={false} required />
      )}
      <NewPassword label="New password" name="password" />
      <Field label="Repeat password" name="repeat" type="password" autoComplete="new-password" required />
      <button type="button" className={`${linkClass} text-sm`} onClick={() => setErase(!erase)}>
        {erase ? "I have my recovery code" : "I lost my recovery code"}
      </button>
    </AccountForm>
  );
}
