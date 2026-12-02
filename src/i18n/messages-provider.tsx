import "server-only";
import type { ReactNode } from "react";
import { I18nProvider } from "./client";
import type { Paths } from "./format";
import { DICTIONARIES, type Dictionary } from "./index";
import { getLocale } from "./server";

/** A namespace, a group in it, or a single message. */
export type MessagePath = keyof Dictionary | `${keyof Dictionary}.${string}` | Paths<Dictionary>;

function pick(dict: unknown, paths: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const path of paths) {
    const parts = path.split(".");
    let from: unknown = dict;
    for (const part of parts) from = (from as Record<string, unknown> | undefined)?.[part];
    if (from === undefined) continue;
    let to = out;
    for (const part of parts.slice(0, -1)) to = (to[part] ??= {}) as Record<string, unknown>;
    to[parts.at(-1)!] = from;
  }
  return out;
}

/**
 * Hands the client components below the messages they use, in the reader's language. Only these
 * reach the browser, so a page doesn't carry the text of every other page.
 */
export default async function Messages({ paths, children }: { paths: readonly MessagePath[]; children: ReactNode }) {
  const locale = await getLocale();
  return (
    <I18nProvider locale={locale} messages={pick(DICTIONARIES[locale], paths)}>
      {children}
    </I18nProvider>
  );
}
