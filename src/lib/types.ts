export type OAuthProvider = "google" | "microsoft";

/** "graph" is Outlook read through Microsoft Graph, for mailboxes added with Microsoft sign-in. */
export type Protocol = "imap" | "pop3" | "graph";

/** What a mail provider preset can offer for a mailbox added with a password. */
export type PasswordProtocol = "imap" | "pop3";

export interface ServerConfig {
  host: string;
  port: number;
  /** true = implicit TLS (e.g. 993/995/465), false = plain/STARTTLS */
  secure: boolean;
}

/** Everything needed to talk to a mailbox. Stored encrypted in the database. */
export interface MailAccount {
  providerId: string;
  protocol: Protocol;
  email: string;
  username: string;
  /** Set unless the account signs in with OAuth */
  password?: string;
  /** Set for accounts added by signing in with the mail provider */
  oauth?: { provider: OAuthProvider; refreshToken: string };
  incoming: ServerConfig;
  smtp?: ServerConfig;
  /** Accept self-signed certificates (e.g. Proton Mail Bridge on localhost). */
  allowSelfSigned?: boolean;
}

export interface UnsubscribeMethods {
  /** http(s) links from List-Unsubscribe */
  urls: string[];
  /** mailto: links from List-Unsubscribe */
  mailtos: string[];
  /** RFC 8058 List-Unsubscribe-Post: List-Unsubscribe=One-Click present */
  oneClick: boolean;
}

/** A sender that has sent the user list/bulk mail, aggregated over scanned messages. */
export interface Newsletter {
  /** Sender address, lowercased */
  address: string;
  name: string;
  listId?: string;
  count: number;
  latestSubject: string;
  latestDate: string | null;
  unsubscribe: UnsubscribeMethods;
  folders: string[];
}

export type ScanScope = "inbox" | "all";

/**
 * Where a scan stopped, so the next one with the same scope can read only newer mail. Saved
 * encrypted with the mailbox. `limit` is the depth the saved results were built with.
 */
export type ScanCursor =
  | { kind: "imap"; scope: ScanScope; limit: number; folders: Record<string, { validity: string; next: number }> }
  | { kind: "graph"; scope: ScanScope; limit: number; since: string; ids: string[] };

export type UnsubscribeOutcome =
  | { status: "done"; method: "one-click" | "mailto" | "manual"; detail: string }
  | { status: "manual"; url: string; detail: string }
  | { status: "failed"; detail: string }
  /** The unsubscribe email waits its turn; see send-pace.ts */
  | { status: "queued"; detail: string; sendAt: string | null };

/** How an unsubscribe ended, once it no longer waits. */
export type FinalOutcome = Exclude<UnsubscribeOutcome, { status: "queued" }>;

/** Unsubscribe emails waiting to go out from one mailbox. */
export interface Outbox {
  queued: number;
  /** When the next one is expected to go out */
  nextAt: string | null;
  /** Set while the mail provider has stopped this mailbox sending, or a retry is waiting */
  pausedUntil: string | null;
  pauseReason: "blocked" | "login" | "busy" | null;
  /** False when the server let go of the key; sending goes on when the user opens Byeletter */
  sending: boolean;
}

/** Public view of a saved mailbox (no credentials). */
export interface AccountSummary {
  id: string;
  label: string;
  email: string;
  providerId: string;
  protocol: Protocol;
  hasSmtp: boolean;
  /** How Byeletter signs in to the mailbox */
  auth: "password" | OAuthProvider;
  createdAt: string;
  lastScanAt: string | null;
  lastScanScope: ScanScope | null;
  lastScanScanned: number | null;
  /** Newest messages per folder the last scan was asked for */
  lastScanLimit: number | null;
  /** "new" when the last scan only read mail that arrived since the one before */
  lastScanKind: ScanKind | null;
  /** Set when the next scan with this scope, at this depth or less, can read only new mail */
  cursor: { scope: ScanScope; limit: number } | null;
  lastError: string | null;
  newsletterCount: number;
  unsubscribedCount: number;
  keptCount: number;
  /** Null when no unsubscribe email is waiting */
  outbox: Outbox | null;
}

export type ScanKind = "full" | "new";

export interface ScanProgress {
  state: "queued" | "scanning" | "done" | "error";
  scope: ScanScope;
  /** Newest messages per folder */
  limit: number;
  /** "new" reads only mail since the last scan; known once the scan starts */
  kind?: ScanKind;
  folder?: string;
  folderIndex?: number;
  folderCount?: number;
  scanned: number;
  /** Most messages this scan can read, when known */
  expected?: number;
  /** Started again after the server restarted */
  resumed?: boolean;
  error?: string;
}

export interface NewsletterRow extends Newsletter {
  accountId: string;
  accountLabel: string;
  /** The user wants to stay subscribed; hidden from the list to review */
  kept: boolean;
  unsubscribeState: {
    status: "done" | "manual" | "failed" | "queued";
    detail: string | null;
    url: string | null;
    updatedAt: string;
    /** While queued: when it is expected to go out (null while sending is paused for long) */
    sendAt?: string | null;
  } | null;
}

export interface Overview {
  accounts: AccountSummary[];
  progress: Record<string, ScanProgress>;
  newsletters: NewsletterRow[];
  stats: {
    mailboxes: number;
    newsletters: number;
    unsubscribed: number;
    kept: number;
    emails: number;
    /** Unsubscribe emails waiting to go out */
    queued: number;
  };
}
