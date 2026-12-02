"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Locale } from "./config";
import { makeTranslator, type Translator } from "./translate";

const Context = createContext<{ locale: Locale; messages: unknown } | null>(null);

function merge(a: unknown, b: unknown): unknown {
  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null) return b ?? a;
  const out: Record<string, unknown> = { ...(a as Record<string, unknown>) };
  for (const [k, v] of Object.entries(b)) out[k] = merge(out[k], v);
  return out;
}

/**
 * The reader's language and the messages client components below need. Nested providers add to
 * their parent's messages (see Messages in server.tsx), so each page sends only what it uses.
 */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: unknown; children: ReactNode }) {
  const parent = useContext(Context);
  const value = useMemo(() => ({ locale, messages: merge(parent?.messages, messages) }), [locale, messages, parent]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Messages and formatting in the reader's language, for client components. */
export function useI18n(): Translator {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useI18n needs I18nProvider");
  // English is the fallback on the server; in the browser a missing key shows as its name.
  return useMemo(() => makeTranslator(ctx.locale, ctx.messages, null), [ctx]);
}
