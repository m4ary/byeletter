import { intlLocale, type Locale } from "./config";

/** Arabic needs all six plural forms; English uses one and other. */
export interface Plural {
  zero?: string;
  one: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

export type Message = string | Plural;

export type Vars = Record<string, string | number>;

const isPlural = (m: unknown): m is Plural => typeof m === "object" && m !== null && "other" in m;

/** Fill {name} placeholders. Numbers are formatted for the language. */
export function fill(locale: Locale, template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const v = vars[name];
    if (v === undefined) return whole;
    return typeof v === "number" ? v.toLocaleString(intlLocale(locale)) : v;
  });
}

/** Pick the plural form for `vars.count`, then fill the placeholders. */
export function render(locale: Locale, message: Message, vars?: Vars): string {
  if (!isPlural(message)) return fill(locale, message, vars);
  const count = Number(vars?.count ?? 0);
  const rule = new Intl.PluralRules(locale).select(count) as keyof Plural;
  return fill(locale, message[rule] ?? message.other, vars);
}

/** Dot paths to every message in a dictionary, e.g. "dashboard.title". */
export type Paths<T> = {
  [K in keyof T & string]: T[K] extends Message ? (T[K] extends string ? K : T[K] extends Plural ? K : never) : `${K}.${Paths<T[K]>}`;
}[keyof T & string];

export function lookup(dict: unknown, key: string): Message | undefined {
  let node: unknown = dict;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" || isPlural(node) ? node : undefined;
}

export function formatNumber(locale: Locale, n: number): string {
  return n.toLocaleString(intlLocale(locale));
}

export function formatDate(locale: Locale, iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(intlLocale(locale), { year: "numeric", month: "short", day: "numeric" });
}

/** A time today ("2:41 PM"), or with the weekday when it isn't today. */
export function formatTime(locale: Locale, iso: string | null): string {
  if (!iso) return "";
  const at = new Date(iso);
  const sameDay = at.toDateString() === new Date().toDateString();
  return at.toLocaleString(
    intlLocale(locale),
    sameDay ? { hour: "numeric", minute: "2-digit" } : { weekday: "short", hour: "numeric", minute: "2-digit" },
  );
}

/** What a translation must look like: the same keys as English, any plural forms. */
export type Shape<T> = {
  [K in keyof T]: T[K] extends string ? string : T[K] extends { other: string } ? Plural : Shape<T[K]>;
};

/** "3 hours ago", "just now", or "never". */
export function formatAgo(locale: Locale, iso: string | null): string {
  if (!iso) return locale === "ar" ? "لم يحدث بعد" : "never";
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return locale === "ar" ? "الآن" : "just now";
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  const minutes = seconds / 60;
  if (minutes < 60) return rtf.format(-Math.round(minutes), "minute");
  const hours = minutes / 60;
  if (hours < 24) return rtf.format(-Math.round(hours), "hour");
  const days = hours / 24;
  if (days < 30) return rtf.format(-Math.round(days), "day");
  if (days < 365) return rtf.format(-Math.round(days / 30), "month");
  return rtf.format(-Math.round(days / 365), "year");
}
