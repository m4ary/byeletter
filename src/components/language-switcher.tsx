"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, LANGUAGE_NAMES, LOCALES } from "@/i18n/config";
import { useI18n } from "@/i18n/client";

/** Links to the other languages; the choice is remembered in a cookie for a year. */
export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const router = useRouter();
  const { locale, t } = useI18n();
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label={t("common.language")}>
      {LOCALES.filter((l) => l !== locale).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => {
            document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
            router.refresh();
          }}
          className="py-2 hover:underline"
        >
          {LANGUAGE_NAMES[l]}
        </button>
      ))}
    </span>
  );
}
