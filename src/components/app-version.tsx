import Link from "next/link";

export default function AppVersion() {
  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-3 px-4 py-2 text-xs text-neutral-400">
      <span>Byeletter v{process.env.NEXT_PUBLIC_APP_VERSION}</span>
      <Link href="/privacy" prefetch={false} className="py-2 hover:underline">
        Privacy Policy
      </Link>
      <Link href="/terms" prefetch={false} className="py-2 hover:underline">
        Terms of Service
      </Link>
    </footer>
  );
}
