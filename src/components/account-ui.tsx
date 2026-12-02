"use client";

import { useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import { Alert, primaryButton } from "./ui";

const inputClass =
  "w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 outline-none focus:border-neutral-900 dark:border-neutral-700 dark:focus:border-neutral-100";

export const linkClass = "text-violet-600 underline dark:text-violet-400";

// A full page load, so nothing from before signing in or out stays in the router's cache.
export const enter = (path = "/") => window.location.assign(path);

export const postAccount = <T = Record<string, unknown>,>(path: string, body: object) =>
  postJson<T>(`/api/auth/${path}`, body);

export async function postJson<T = Record<string, unknown>>(path: string, body: object): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.");
  return data as T;
}

export function Field({ label, hint, ...props }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input className={inputClass} {...props} />
      {hint && <span className="mt-1 block text-xs text-neutral-500">{hint}</span>}
    </label>
  );
}

export function NewPassword({ name, label }: { name: string; label: string }) {
  const { t } = useI18n();
  return (
    <Field
      label={label}
      name={name}
      type="password"
      autoComplete="new-password"
      minLength={12}
      maxLength={256}
      required
      hint={t("account.form.passwordHint")}
    />
  );
}

/** A form that posts through `action`, showing its error. `action` gets the fields by name. */
export function AccountForm({
  action,
  button,
  busyLabel,
  danger,
  children,
}: {
  action: (fields: Record<string, string>) => Promise<void>;
  button: string;
  busyLabel?: string;
  danger?: boolean;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { t, msg } = useI18n();

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setError(null);
    try {
      const entries = [...new FormData(form).entries()].filter((x): x is [string, string] => typeof x[1] === "string");
      await action(Object.fromEntries(entries));
      form.reset();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {children}
      {error && <Alert>{msg(error)}</Alert>}
      <button
        type="submit"
        disabled={busy}
        className={`${primaryButton} min-h-12 w-full ${danger ? "!bg-red-600 hover:!bg-red-500" : ""}`}
      >
        {busy ? (busyLabel ?? t("account.form.oneMoment")) : button}
      </button>
    </form>
  );
}

/** The only time a recovery code is shown. `onDone` runs once the user confirms they saved it. */
export function RecoveryCode({ code, onDone }: { code: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const { t, rich } = useI18n();
  return (
    <div className="space-y-4">
      <p className="text-sm">{rich("account.recovery.intro", { b: (text) => <strong>{text}</strong> })}</p>
      <p
        dir="ltr"
        className="break-words rounded-md bg-neutral-100 p-4 text-center font-mono text-lg dark:bg-neutral-800"
        data-recovery-code
      >
        {code}
      </p>
      <button
        type="button"
        className="w-full rounded-md border border-neutral-300 px-4 py-2 text-sm dark:border-neutral-700"
        onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true), () => {})}
      >
        {copied ? t("account.recovery.copied") : t("account.recovery.copy")}
      </button>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={saved} onChange={(e) => setSaved(e.target.checked)} />
        {t("account.recovery.saved")}
      </label>
      <button type="button" disabled={!saved} onClick={onDone} className={`${primaryButton} min-h-12 w-full`}>
        {t("account.recovery.continue")}
      </button>
    </div>
  );
}
