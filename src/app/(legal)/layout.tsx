import Image from "next/image";
import Link from "next/link";

// Public pages: no AppNav, because these also open without the admin password (see proxy.ts).
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center px-4">
          <Link href="/" prefetch={false} className="flex items-center gap-2 font-semibold tracking-tight">
            <Image src="/logo.svg" alt="" width={28} height={28} />
            Byeletter
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}
