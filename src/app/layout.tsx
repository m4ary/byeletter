import type { Metadata } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import AppVersion from "@/components/app-version";
import { I18nProvider } from "@/i18n/client";
import { dirOf } from "@/i18n/config";
import { DICTIONARIES } from "@/i18n/index";
import { getLocale, getT } from "@/i18n/server";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: "Byeletter",
    description: t("common.description"),
    // Pages meant for search engines say so themselves.
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      className={`${geistSans.variable} ${geistMono.variable} ${plexArabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Shared messages only; each area adds its own (see i18n/messages-provider.tsx). */}
        <I18nProvider locale={locale} messages={{ common: DICTIONARIES[locale].common }}>
          {children}
          <AppVersion />
        </I18nProvider>
      </body>
    </html>
  );
}
