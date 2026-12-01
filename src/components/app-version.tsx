import Link from "next/link";

export default function AppVersion() {
  return (
    <footer className="flex flex-wrap justify-center gap-x-3 px-4 py-4 text-xs text-neutral-400">
      <span>Byeletter v{process.env.NEXT_PUBLIC_APP_VERSION}</span>
      <Link href="/privacy" prefetch={false} className="hover:underline">
        Privacy Policy
      </Link>
      <Link href="/terms" prefetch={false} className="hover:underline">
        Terms of Service
      </Link>
    </footer>
  );
}
