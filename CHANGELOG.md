# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [2.2.0] - 2026-12-02

### Added
- **Arabic.** Every page, account email and message is available in Arabic, laid out right to left with an Arabic typeface. Byeletter follows the browser's language; a switch at the bottom of every page changes it and is remembered in a `byeletter_lang` cookie, and a link can pick a language with `?lang=ar` or `?lang=en`. Numbers and dates follow the language (with Latin digits). The privacy policy and terms in Arabic say the English version prevails. The API and the AI app tools still answer in English.
- Unsubscribe emails that can't go out yet wait in a queue and are sent in the background. The list shows when each is expected to go out, with **Cancel**; the dashboard and Mailboxes page show what is waiting per mailbox, with **Cancel all**. The AI app tools report them as `queued`, and a new `waiting_emails` tool resumes or cancels them. `POST /api/outbox` does the same over the API.
- When a mail provider refuses to send (account blocked, sending limit reached, sign-in no longer works), Byeletter pauses that mailbox's emails for a day instead of trying the rest, and says how to unblock it. **Resume** tries again within a minute; reconnecting the mailbox also lifts a sign-in pause. A server that is only busy is tried again after 15 minutes, up to three times.
- The admin page counts queued unsubscribe emails and mailboxes stopped by their provider.

### Fixed
- **Unsubscribe emails no longer get your mailbox blocked.** Unsubscribing from many senders at once (for example 80 through an AI app) sent the unsubscribe emails back to back, and Outlook blocked the account from sending. They now go out one at a time: at most one a minute, 20 an hour and 50 a day per mailbox. One-click unsubscribes, which send no email, are not limited. The limits survive restarts.

### Changed
- To send waiting emails, the server keeps the user's key in memory while the next one is due within the hour. Otherwise, and after a restart, sending goes on when the user next opens Byeletter. The database only stores when emails went out from each mailbox, never to whom.

## [2.1.1] - 2026-12-02

### Added
- **Connect an AI app (MCP).** Byeletter is now a remote MCP server at `/mcp`, so Claude and other AI apps can list mailboxes, start scans and follow them, list newsletters with their number of emails and latest email (filter, search, sort, paging), unsubscribe from up to 50 senders at once, keep senders, and mark senders unsubscribed. Apps connect with OAuth 2.1 (PKCE, dynamic client registration, rotating refresh tokens) after the user allows them on a consent page. Each user's key is sealed into the app's tokens like in the browser cookie, so data stays encrypted at rest. **Settings → AI apps** shows the connector address and lists connected apps, with Disconnect. Changing the password, signing out everywhere, or 30 days without use also ends a connection. Needs an https `APP_URL`.
- Sort newsletters by most emails or by latest email.
- Settings is now also available in single-user mode, for AI apps.

### Changed
- New logo and icons: a letter flying away. The browser tab shows it instead of the default Next.js icon, and phones get a home screen icon.
- Sign-in, sign-up, password reset, unlock and admin pages center the logo and title, and the unlock page shows the logo. The privacy and terms pages show the logo in their header.

## [2.1.0] - 2026-12-02

### Added
- **Scans read only new mail after the first one.** IMAP mailboxes remember each folder's message numbers and Outlook remembers the newest message's time, so the next scan with the same scope (at the same depth or less) reads only what arrived since and adds it to the results. **Full rescan** reads everything again. POP3 still reads the newest messages each time.
- **Scans survive restarts.** Waiting and running scans are kept in the database (mailbox, scope and depth only) and start again when their owner next opens Byeletter. The key needed to save results stays in memory only, so a scan can't restart before then. Scans nobody comes back for are dropped after 7 days.
- **Keep list.** Mark senders you want to stay subscribed to. They leave the "To review" list and can't be picked for bulk unsubscribe. `POST /api/keep` does the same over the API.
- **`BYELETTER_MODE`** (`accounts`, `single` or `auto`, default `auto`). With `accounts`, the server refuses to start and lists what's missing when a setting accounts mode needs isn't set, instead of falling back to single-user mode. `single` keeps single-user mode even when those settings are present. `auto` behaves as before. The mode in use is logged at startup.
- Scan progress shows how many messages there are to read ("1,200 of 2,500"), with a bar that fills, and what the scan covers. Before a scan starts, a line says what it will read.

### Changed
- The scan controls show the settings of the scan in progress and, on each mailbox, those of its last scan, instead of resetting after a reload.

### Fixed
- An IMAP scan that reached the 50,000-message limit part way through a folder failed with "The server sent more messages than requested".

## [2.0.0] - 2026-12-02

### Changed
- **Sign in with Microsoft now reads Outlook through Microsoft Graph instead of IMAP**, so outlook.com, hotmail.com and Microsoft 365 mailboxes work without turning on IMAP, even where an admin blocks it. Unsubscribe emails are sent through Graph and saved in Sent Items. The app registration needs the delegated Graph permissions `Mail.Read` and `Mail.Send` (see the README).
- Outlook mailboxes added with 1.5 keep working over IMAP. Reconnecting one with Microsoft moves it to Graph.

### Added
- Clear messages when a Microsoft account has no Outlook mailbox, or an organisation hasn't approved Byeletter.

## [1.5.0] - 2026-12-02

### Added
- **Accounts mode** (`RESEND_API_KEY`, `MAIL_FROM`): a landing page, email sign-up with verification, sign-in, password reset and settings. Every user's data is encrypted with their own key, which only their password or recovery code opens.
- Admin page in accounts mode (`/admin`): users, mailboxes, landing page views and other daily totals, counted without cookies or identifying anyone.
- Landing page metadata, structured data, sitemap, `robots.txt`, `llms.txt` and share image.
- "Sign in with Microsoft" for Outlook and Microsoft 365 (`MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT`).

### Changed
- All mailbox data is now stored encrypted, including addresses, newsletters and history. Existing data is converted the first time you unlock. **Back up first: older versions can't read the converted data.** A mailbox whose credentials can't be decrypted is left as it was.
- Phone and tablet layouts.
- The Compose health check uses `/privacy`.

### Security
- Security headers, including a Content Security Policy. The image optimization endpoint is turned off.
- A mail server can no longer stall scans forever, or make the server use unlimited memory.
- Updated nodemailer, mailparser and other dependencies; `npm audit` reports no known vulnerabilities.
- One-click unsubscribes refuse more kinds of non-public IPv6 address, including IPv4-mapped ones.

## [1.4.0] - 2026-12-02

### Added
- "Sign in with Google" for Gmail mailboxes, using your own OAuth client (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL`), with **Reconnect with Google** when a sign-in expires. App passwords still work.
- Privacy Policy (`/privacy`) and Terms of Service (`/terms`), linked in the footer and readable without unlocking.
- `auth` (`password` or `google`) on mailboxes returned by the API.

### Security
- Next.js 16.4.6, which fixes a critical remote code execution in image optimization and other advisories. Updating is recommended.
- The limit on wrong admin passwords can no longer be bypassed with forged `X-Forwarded-For` or `X-Real-IP` headers.

## [1.3.0] - 2026-10-04

### Added
- API access with `API_KEY` (`Authorization: Bearer`). Add a mailbox with just an email and app password, choose the first scan, and list provider presets at `GET /api/providers`. See `docs/API.md`.
- MIT license, contributing guide, security policy and a README screenshot.

### Changed
- A failed mailbox login when adding a mailbox returns `422` instead of `401`.

## [1.2.0] - 2026-09-29

### Removed
- The Outlook OAuth proxy service and its "Outlook / Microsoft 365 (OAuth proxy)" provider. Outlook still works with an app password where Microsoft allows it.

### Changed
- Multi-arch images are built on native amd64 and arm64 runners (the emulated arm64 build could hang).
- Release notes come from this changelog.

## [1.1.0] - 2026-09-29

### Added
- Optional `outlook-proxy` Compose service (Email OAuth 2.0 Proxy) and an "Outlook / Microsoft 365 (OAuth proxy)" provider, so Outlook works without an app password.

### Changed
- Releases are automatic: bumping the version in `package.json` on `main` publishes the image, tag and GitHub release.

## [1.0.0] - 2026-09-29

### Added
- Multiple mailboxes, saved in a SQLite database with AES-256-GCM encrypted credentials.
- Dashboard with totals and a newsletter list across all mailboxes, filterable by mailbox and status.
- Scan every mailbox together, or one at a time; IMAP mailboxes can scan all folders.
- Background scans with live progress; duplicates across folders are counted once by Message-ID.
- Unsubscribe history is stored on the server, with "mark done" and undo.

### Changed
- The single-mailbox login is replaced by the Mailboxes page; the Docker image now uses a `/app/data` volume.

## [0.1.0]

### Added
- Mailbox sign-in over IMAP and POP3, with presets for Gmail, Outlook, Yahoo, iCloud, AOL, Zoho, Yandex, GMX, Mail.com, Fastmail and Proton Mail Bridge.
- Newsletter detection from `List-Unsubscribe` headers, grouped by sender.
- Unsubscribe by RFC 8058 one-click, a `mailto:` sent over SMTP, or a manual link; bulk unsubscribe.
- App-wide login page protected by `ADMIN_PASSWORD`.
- Docker image, docker-compose, and a GitHub Actions workflow that publishes to GHCR.
