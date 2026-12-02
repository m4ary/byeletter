import "server-only";
import { cookies, headers } from "next/headers";
import { LANG_COOKIE, pickLocale, type Locale } from "./config";
import { DICTIONARIES, ENGLISH } from "./index";
import { makeTranslator, type Translator } from "./translate";

/** The reader's language: their saved choice, else their browser's. */
export async function getLocale(): Promise<Locale> {
  const [c, h] = await Promise.all([cookies(), headers()]);
  return pickLocale(c.get(LANG_COOKIE)?.value, h.get("accept-language"));
}

/** For server components and metadata. */
export async function getT(): Promise<Translator> {
  return translator(await getLocale());
}

export function translator(locale: Locale): Translator {
  return makeTranslator(locale, DICTIONARIES[locale], ENGLISH);
}

/** For route handlers, e.g. to write an email in the language of the page that asked for it. */
export function requestLocale(request: Request): Locale {
  const cookie = request.headers
    .get("cookie")
    ?.split(";")
    .map((c) => c.trim().split("="))
    .find(([k]) => k === LANG_COOKIE)?.[1];
  return pickLocale(cookie, request.headers.get("accept-language"));
}
