import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { card } from "./ui";

/** Centered page for signing in and similar steps: logo, title, then a card. */
export default function AccountPage({
  title,
  text,
  children,
  footer,
  home = "/welcome",
}: {
  title: string;
  text?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** Where the logo leads; null for no link */
  home?: string | null;
}) {
  const logo = (
    <>
      <Image src="/logo.svg" alt="" width={40} height={40} priority />
      <span className="text-lg">Byeletter</span>
    </>
  );
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      {home ? (
        <Link href={home} prefetch={false} className="mx-auto mb-8 flex items-center gap-2.5 font-semibold tracking-tight">
          {logo}
        </Link>
      ) : (
        <div className="mx-auto mb-8 flex items-center gap-2.5 font-semibold tracking-tight">{logo}</div>
      )}
      <h1 className="text-balance text-center text-2xl font-semibold tracking-tight">{title}</h1>
      {text && <p className="mt-2 text-balance text-center text-sm text-neutral-500">{text}</p>}
      <div className={`${card} mt-6 p-6`}>{children}</div>
      {footer && <p className="mt-4 text-balance text-center text-sm text-neutral-500">{footer}</p>}
    </main>
  );
}
