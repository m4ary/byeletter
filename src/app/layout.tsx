import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AppVersion from "@/components/app-version";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Byeletter",
  description: "Find the newsletters in your inbox and unsubscribe in one click.",
  // Pages meant for search engines say so themselves.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <AppVersion />
      </body>
    </html>
  );
}
