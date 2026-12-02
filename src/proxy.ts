import { NextResponse, type NextRequest } from "next/server";
import { unsealData } from "iron-session";
import { isLocale, LANG_COOKIE } from "@/i18n/config";
import {
  accountsEnabled,
  appOrigin,
  isValidApiKey,
  sessionPassword,
  sessionCookie,
  SESSION_TTL_SECONDS,
  type SessionData,
} from "@/lib/auth-config";

/** Public in accounts mode. The admin page and the /api/auth and /api/admin routes do their own checks. */
const ACCOUNT_PAGES = new Set(["/welcome", "/signin", "/signup", "/signup/finish", "/forgot", "/reset", "/admin"]);

async function readSession(request: NextRequest): Promise<SessionData> {
  const sealed = request.cookies.get(sessionCookie())?.value;
  if (!sealed) return {};
  return unsealData<SessionData>(sealed, { password: sessionPassword(), ttl: SESSION_TTL_SECONDS }).catch(() => ({}));
}

/**
 * A first check that turns away anyone who isn't signed in (accounts mode) or hasn't entered the
 * admin password (single-user mode). Pages and routes check again and find out whose data to use.
 * The mail provider callbacks check their own cookie (see lib/oauth-flow.ts). The privacy policy,
 * terms, landing page images and static assets are public.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // A link with ?lang=ar picks the language: remember it and drop it from the address.
  const lang = request.nextUrl.searchParams.get("lang");
  if (lang !== null && request.method === "GET" && !pathname.startsWith("/api/")) {
    const url = request.nextUrl.clone();
    url.searchParams.delete("lang");
    const res = NextResponse.redirect(url);
    if (isLocale(lang)) res.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return res;
  }
  const accounts = accountsEnabled();
  const isApi = pathname.startsWith("/api/");

  if (accounts && (ACCOUNT_PAGES.has(pathname) || pathname.startsWith("/api/auth/") || pathname.startsWith("/api/admin/"))) return NextResponse.next();

  // Cookies are sent from any site on the same domain, so in accounts mode changes need our own origin.
  if (accounts && isApi && !["GET", "HEAD"].includes(request.method) && request.headers.get("origin") !== appOrigin()) {
    return NextResponse.json({ error: `Open Byeletter at ${appOrigin()}.` }, { status: 403 });
  }

  const authorization = request.headers.get("authorization");
  if (isApi && authorization) {
    return !accounts && isValidApiKey(authorization)
      ? NextResponse.next()
      : NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const session = await readSession(request);
  if (accounts ? session.uid && session.k : session.admin) return NextResponse.next();

  if (isApi) return NextResponse.json({ error: accounts ? "Signed out" : "Locked" }, { status: 401 });

  const url = request.nextUrl.clone();
  if (accounts && pathname === "/") {
    url.pathname = "/welcome";
    return NextResponse.rewrite(url);
  }
  url.pathname = accounts ? "/signin" : "/unlock";
  url.search = accounts || pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!unlock|api/unlock|\\.well-known/|oauth/|mcp$|api/oauth/google/callback$|api/oauth/microsoft/callback$|privacy$|terms$|logo.svg$|screenshot.png$|og.png$|robots.txt$|sitemap.xml$|llms.txt$|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png).*)",
  ],
};
