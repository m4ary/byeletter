/** Languages Byeletter speaks. Pure, so the proxy, server and browser can all use it. */
export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Remembers the language someone picked; without it, the browser's language decides. */
export const LANG_COOKIE = "byeletter_lang";

export const LANGUAGE_NAMES: Record<Locale, string> = { en: "English", ar: "العربية" };

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

export const dirOf = (locale: Locale): "rtl" | "ltr" => (locale === "ar" ? "rtl" : "ltr");

/**
 * The locale for Intl formatting. Arabic keeps Latin digits and the Gregorian calendar, which is
 * what people expect next to email addresses and dates from mail.
 */
export const intlLocale = (locale: Locale): string => (locale === "ar" ? "ar-u-nu-latn-ca-gregory" : "en");

/** From the saved choice, else the best match in an Accept-Language header. */
export function pickLocale(saved: string | undefined | null, acceptLanguage: string | undefined | null): Locale {
  if (isLocale(saved)) return saved;
  const wanted = (acceptLanguage ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      return { lang: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.trim().slice(2)) || 0 : 1 };
    })
    .filter((x) => x.lang && x.q > 0)
    .sort((a, b) => b.q - a.q);
  return wanted.map((x) => x.lang).find(isLocale) ?? DEFAULT_LOCALE;
}
