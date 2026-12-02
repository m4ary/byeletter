# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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
