import { Fragment, type ReactNode } from "react";
import type { Locale } from "./config";
import { formatAgo, formatDate, formatNumber, formatTime, lookup, render, type Paths, type Vars } from "./format";
import type { Dictionary } from "./index";
import { translateMessage } from "./runtime";

export type MessageKey = Paths<Dictionary>;

/** A part of a rich message: a node for {name}, or a wrapper for <name>text</name>. */
export type RichPart = ReactNode | ((text: string) => ReactNode);

function richText(text: string, parts: Record<string, RichPart>): ReactNode {
  const out: ReactNode[] = [];
  const re = /<(\w+)>(.*?)<\/\1>|\{(\w+)\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const name = m[1] ?? m[3];
    const part = parts[name];
    if (m[1]) out.push(typeof part === "function" ? part(m[2]) : m[2]);
    else out.push(typeof part === "function" ? part("") : (part ?? m[0]));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.map((node, i) => <Fragment key={i}>{node}</Fragment>);
}

export interface Translator {
  locale: Locale;
  /** A message by key, with {placeholders} filled; `count` picks the plural form. */
  t: (key: MessageKey, vars?: Vars) => string;
  /** A message with links or emphasis: <link>text</link> and {name} become the given parts. */
  rich: (key: MessageKey, parts: Record<string, RichPart>, vars?: Vars) => ReactNode;
  /** A message the server wrote in English (errors, results), in this language when known. */
  msg: (english: string | null | undefined) => string;
  num: (n: number) => string;
  date: (iso: string | null) => string;
  time: (iso: string | null) => string;
  /** "3 hours ago", "just now", "never" */
  ago: (iso: string | null) => string;
}

export function makeTranslator(locale: Locale, dict: unknown, fallback: unknown): Translator {
  const get = (key: string) => lookup(dict, key) ?? lookup(fallback, key) ?? key;
  const t = (key: MessageKey, vars?: Vars) => render(locale, get(key), vars);
  return {
    locale,
    t,
    rich: (key, parts, vars) => richText(t(key, vars), parts),
    msg: (english) => (english ? translateMessage(locale, english) : ""),
    num: (n) => formatNumber(locale, n),
    date: (iso) => formatDate(locale, iso),
    time: (iso) => formatTime(locale, iso),
    ago: (iso) => formatAgo(locale, iso),
  };
}
