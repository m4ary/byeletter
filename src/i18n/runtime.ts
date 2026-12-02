import type { Locale } from "./config";
import { RUNTIME_AR } from "./messages/runtime";

/**
 * Messages the server writes in English (API errors, unsubscribe results, scan errors) are kept
 * and sent as they are, so the API stays the same. The web pages show them in the reader's
 * language: each known English sentence has a template, and {name} matches any text, which is
 * translated too when it is itself a known message (e.g. a reason inside "Paused: …").
 */
interface Pattern {
  re: RegExp;
  names: string[];
  to: string;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function compile(pairs: readonly (readonly [string, string])[]): Pattern[] {
  return pairs.map(([from, to]) => {
    const names: string[] = [];
    const source = from
      .split(/(\{\w+\})/)
      .map((part) => {
        const m = part.match(/^\{(\w+)\}$/);
        if (!m) return escape(part);
        names.push(m[1]);
        return "([\\s\\S]+?)";
      })
      .join("");
    return { re: new RegExp(`^${source}$`), names, to };
  });
}

let compiled: Pattern[] | null = null;

export function translateMessage(locale: Locale, english: string, depth = 0): string {
  if (locale === "en" || depth > 6) return english;
  compiled ??= compile(RUNTIME_AR);
  const text = english.trim();
  for (const p of compiled) {
    const m = text.match(p.re);
    if (!m) continue;
    return p.to.replace(/\{(\w+)\}/g, (whole, name: string) => {
      const i = p.names.indexOf(name);
      return i === -1 ? whole : translateMessage(locale, m[i + 1], depth + 1);
    });
  }
  // Several results joined with " · ", or several sentences: translate each one we know.
  const joined = text.split(" · ");
  if (joined.length > 1) return joined.map((part) => translateMessage(locale, part, depth + 1)).join(" · ");
  const sentences = text.split(/(?<=[.!?])\s+/);
  if (sentences.length > 1) return sentences.map((part) => translateMessage(locale, part, depth + 1)).join(" ");
  return english;
}
