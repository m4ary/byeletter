import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { card } from "./ui";

export default function AccountPage({
  title,
  text,
  children,
  footer,
}: {
  title: string;
  text?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <Link href="/welcome" prefetch={false} className="mb-8 flex items-center gap-2 font-semibold tracking-tight">
        <Image src="/logo.svg" alt="" width={28} height={28} />
        Byeletter
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {text && <p className="mt-2 text-sm text-neutral-500">{text}</p>}
      <div className={`${card} mt-6 p-6`}>{children}</div>
      {footer && <p className="mt-4 text-center text-sm text-neutral-500">{footer}</p>}
    </main>
  );
}
