import Link from "next/link";
import { getT } from "@/i18n/server";
import LanguageSwitcher from "./language-switcher";

export default async function AppVersion() {
  const { t } = await getT();
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-3 px-4 py-2 text-xs text-neutral-400">
      <span dir="ltr">Byeletter v{process.env.NEXT_PUBLIC_APP_VERSION}</span>
      <Link href="/privacy" prefetch={false} className="py-2 hover:underline">
        {t("common.privacy")}
      </Link>
      <Link href="/terms" prefetch={false} className="py-2 hover:underline">
        {t("common.terms")}
      </Link>
      <LanguageSwitcher />
    </footer>
  );
}
