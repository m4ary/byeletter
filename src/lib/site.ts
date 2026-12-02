// Public facts about Byeletter, used by the landing page, structured data and llms.txt. Keep them true.

export const SITE_NAME = "Byeletter";
export const SITE_TITLE = "Unsubscribe from newsletters in one click | Byeletter";
export const SITE_DESCRIPTION =
  "Byeletter is a free, open-source newsletter unsubscriber. Find every newsletter in Gmail, Outlook or any mailbox and unsubscribe in one click.";
export const REPOSITORY = "https://github.com/m4ary/byeletter";

/** When the landing page's content last changed. */
export const LANDING_UPDATED = "2026-12-02";

export const DEFINITION =
  "Byeletter is a free, open-source newsletter unsubscriber. It connects to your mailboxes over IMAP, POP3 or Microsoft Graph, reads only message headers, lists every sender that offers an unsubscribe link, and unsubscribes you from the ones you choose. Each user's saved data is encrypted with their own key, which only their password or recovery code can open.";

export const STEPS = [
  [
    "Connect your mailboxes",
    "Sign in with Google or Microsoft where available, or use an app password with any IMAP or POP3 provider.",
  ],
  [
    "See every newsletter",
    "Byeletter scans the newest messages and shows one list across all your mailboxes, with how many emails each sender has sent you.",
  ],
  ["Unsubscribe", "Click once on a sender, or select many and unsubscribe from them together."],
] as const;

export const PROVIDERS_SUPPORTED = [
  ["Gmail and Google Workspace", "Google sign-in or app password"],
  ["Outlook, Hotmail and Microsoft 365", "Microsoft sign-in, no IMAP setting needed"],
  ["Yahoo and AOL", "App password"],
  ["iCloud", "App-specific password"],
  ["Fastmail, Zoho, Yandex, GMX and Mail.com", "App password, or password where allowed"],
  ["Any other IMAP or POP3 server", "Password and server settings"],
] as const;

export const COMPARISON = [
  ["Finds every newsletter for you", "Yes, across all mailboxes", "No, you find each one"],
  ["Works on many senders at once", "Yes", "No, one email at a time"],
  ["Several mailboxes in one list", "Yes", "No"],
  ["Shows how many emails each sender sent", "Yes", "No"],
  ["Keeps a record of what you left", "Yes", "No"],
] as const;

export const FAQ = [
  [
    "How do I unsubscribe from many newsletters at once?",
    "Connect your mailbox, let Byeletter scan it, tick the senders you no longer want, and choose Unsubscribe selected. Byeletter then contacts each sender for you. A sender that offers only a web page is marked so you can finish it there.",
  ],
  [
    "How does one-click unsubscribe work?",
    "Many newsletters carry a List-Unsubscribe header with a one-click address, defined by the RFC 8058 standard. Byeletter sends the request to that address. If there is none, it sends the sender's unsubscribe email from your own address, or gives you the link.",
  ],
  [
    "Can Byeletter read my email?",
    "It reads headers: sender, subject, date and unsubscribe links, and requests only those. It never downloads message bodies or attachments, and it opens your mailbox read-only, so nothing is moved, changed or deleted.",
  ],
  [
    "Can you see my data?",
    "Not what is saved. Your key is locked with your password, which we don't store. While a scan or unsubscribe runs, the server has to use your mailbox login and the headers in memory, and the company that carries our traffic could in principle see what you send. Saved data is always encrypted.",
  ],
  [
    "What if I forget my password?",
    "Use the recovery code you get when you sign up. Without your password and your code nobody can open your data, and you would start again with an empty account.",
  ],
  [
    "Will unsubscribing stop the emails at once?",
    "Often, but the sender decides. Gmail tells bulk senders to honour requests within 48 hours. Senders that ignore requests are best blocked or reported as spam in your mail app.",
  ],
  ["How much does Byeletter cost?", "Nothing. Byeletter is free, and its source code is public under the MIT license."],
] as const;
