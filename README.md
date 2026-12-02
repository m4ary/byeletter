<p align="center">
  <img src="public/logo.svg" alt="Byeletter logo" width="120" height="120">
</p>

<h1 align="center">Byeletter</h1>

<p align="center">
  Find every newsletter in all your mailboxes and unsubscribe in one click.<br>
  Works with Gmail, Outlook and any IMAP or POP3 account. Reads message headers only, never your emails.
</p>

<p align="center">
  <a href="https://byeletter.enqood.com"><strong>Use it online</strong></a> ·
  <a href="#quick-start">Self-host with Docker</a> ·
  <a href="docs/API.md">API</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <a href="https://github.com/m4ary/byeletter/releases"><img src="https://img.shields.io/github/v/release/m4ary/byeletter" alt="Latest release"></a>
  <a href="https://github.com/m4ary/byeletter/pkgs/container/byeletter"><img src="https://img.shields.io/badge/docker-ghcr.io%2Fm4ary%2Fbyeletter-blue?logo=docker&logoColor=white" alt="Docker image"></a>
  <a href="https://github.com/m4ary/byeletter/actions/workflows/docker-publish.yml"><img src="https://img.shields.io/github/actions/workflow/status/m4ary/byeletter/docker-publish.yml?branch=main" alt="Build status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/screenshot.png" alt="Byeletter dashboard listing newsletters from two mailboxes" width="900">
</p>

## Features

- **All your mailboxes in one place.** Add as many accounts as you like. Gmail and Outlook connect with **Sign in with Google** or **Sign in with Microsoft**, no app password needed. Presets cover Gmail, Outlook/Hotmail, Yahoo, iCloud, AOL, Zoho, Yandex, GMX, Mail.com, Fastmail and Proton Mail Bridge, and any other server works with custom settings.
- **One dashboard.** See totals and a single newsletter list across every mailbox. Filter it by mailbox, status or search text.
- **Scan everything, or one mailbox deeply.** Scan all mailboxes together or one at a time, the inbox or every folder, reading the newest 100–5,000 messages per folder. Scans run in the background with live progress, and keep going if you close the browser.
- **Only new mail on the next scan.** After the first scan, IMAP and Outlook mailboxes read only mail that arrived since, and add it to the results. Tick **Full rescan** to read everything again.
- **Survives restarts.** Waiting and running scans are remembered. After a restart or update they start again the next time their owner opens Byeletter (the key needed to save the results is never written to disk).
- **Keep what you want.** Mark senders you want to stay subscribed to, and they move out of the list to review. Sort the rest by most emails or by latest email.
- **Ask your AI.** Connect Claude or another AI app over [MCP](#connect-an-ai-app) and say "unsubscribe me from the shopping newsletters I never open".
- **Smart detection.** Any message with a `List-Unsubscribe` header counts as a newsletter. Messages are grouped by sender, and a message found in several folders (Gmail labels, for example) is counted once. Only headers are downloaded, so scans are fast.
- **One-click unsubscribe.** Byeletter tries the most automatic method first:
  1. **One-click** ([RFC 8058](https://www.rfc-editor.org/rfc/rfc8058)): a request to the sender's unsubscribe endpoint.
  2. **Email**: an unsubscribe email sent from your own account. These go out one at a time (at most one a minute, 20 an hour and 50 a day per mailbox), because mail providers block accounts that suddenly mail dozens of strangers. If your provider stops your mailbox sending anyway, Byeletter pauses it and tells you how to unblock it.
  3. **Manual**: a link to finish on the sender's site, then **Mark done**.
- **Bulk actions and history.** Select many senders and unsubscribe from them together. Results are saved, so you can come back later or undo.
- **For you or for many.** Run it for yourself behind one password, or let people [sign up](#accounts-mode), each with their own encrypted data.
- **English and Arabic.** The interface, account emails and messages come in English or Arabic, right to left for Arabic. Byeletter follows the browser's language; the switch at the bottom of every page changes it, and a link can pick one with `?lang=ar`.
- **Private by design.** Only headers are read, never message bodies or attachments. Everything is stored encrypted (in accounts mode, with each user's own key), and there's no telemetry.

## Quick start

You need [Docker](https://docs.docker.com/get-docker/) with Compose.

```bash
curl -O https://raw.githubusercontent.com/m4ary/byeletter/main/docker-compose.yml
curl -o .env https://raw.githubusercontent.com/m4ary/byeletter/main/.env.example
# edit .env: set ADMIN_PASSWORD, and SESSION_SECRET (openssl rand -hex 32)
docker compose up -d
```

Open http://localhost:3000.

1. **Unlock** the app with your `ADMIN_PASSWORD`.
2. **Add a mailbox:** enter your email address and the provider is picked for you. Most providers need an [app password](#app-passwords). Byeletter checks the login, saves it encrypted and scans your inbox straight away.
3. **Scan:** use **Scan all mailboxes** on the dashboard, or scan one mailbox from the **Mailboxes** page. Choose **All folders** to include folders like Promotions or Spam.
4. **Unsubscribe:** click **Unsubscribe** on a sender, or select several and use **Unsubscribe selected**.

## App passwords

Most big providers don't accept your normal password for IMAP or POP. Create an **app password** and use it instead. The add-mailbox form links to instructions where the provider has them.

| Provider | How |
| --- | --- |
| Gmail | Turn on 2-Step Verification, create an [App Password](https://myaccount.google.com/apppasswords), and enable IMAP in Gmail settings |
| Yahoo / AOL | Account Security → Generate app password |
| iCloud | IMAP only. Create an app-specific password at [appleid.apple.com](https://appleid.apple.com) |
| Outlook / Microsoft 365 | Use [Sign in with Microsoft](#sign-in-with-microsoft), which needs no IMAP setting. Microsoft is removing password logins |
| Proton Mail | Run [Proton Mail Bridge](https://proton.me/mail/bridge) and use the password it generates (see [Docker notes](#docker-notes)) |

Gmail and Outlook can also be added without an app password; see [Sign in with Google](#sign-in-with-google) and [Sign in with Microsoft](#sign-in-with-microsoft).

Email unsubscribes are sent through your provider's SMTP server. For custom servers you can add SMTP settings; without them, Byeletter opens the unsubscribe email in your own mail app instead.

## Accounts mode

By default Byeletter is for one person, behind `ADMIN_PASSWORD`. In accounts mode it has a public landing page, and people sign up with their email. Each user only sees their own mailboxes, and their data is encrypted with their own key.

1. Add and verify your domain at [Resend](https://resend.com), and create an API key with sending access.
2. Set `BYELETTER_MODE=accounts`, `RESEND_API_KEY`, `MAIL_FROM` (an address on that domain), `APP_URL` and a `SESSION_SECRET` of 32+ characters, and restart.

All four settings are needed. With `BYELETTER_MODE=accounts`, Byeletter refuses to start and logs what's missing if one isn't set, so a typo can't quietly turn a public server into a single-user one. Without `BYELETTER_MODE` (or with `auto`), it switches to accounts mode only when all four are set, and stays in single-user mode otherwise. `ADMIN_PASSWORD` only opens the admin page in accounts mode, `API_KEY` isn't used, and mailboxes saved in single-user mode don't carry over.

**How the data is protected**

- Every user gets a random 256-bit key. Everything about their mailboxes is encrypted with it using AES-256-GCM: addresses, credentials, newsletters and history.
- The key is stored only in wrapped form: once by the user's password (scrypt, N=2^17, plus the server's secret) and once by a 160-bit recovery code shown at sign-up. The password and code are never stored.
- The unwrapped key travels in the user's own encrypted cookie. The server has it in memory only while handling that user's requests and scans.
- Changing the password or recovery code re-encrypts everything with a new key. Backups from before still open with the old password or code.
- So the database, backups and server secrets together aren't enough to read anyone's data. **The limit:** the server does the scanning, so someone who changes the running code could capture data while a user is active.
- A user who loses both their password and recovery code loses their data. Nobody can restore it.
- **Keep `SESSION_SECRET` safe and stable.** If it changes, nobody can sign in and all data is lost.

Because strangers choose which mail servers to connect to, accounts mode only connects to public addresses, on the usual mail ports, and always encrypted. `APP_URL` must be `https://` (or `localhost`).

**Admin page:** `/admin` shows totals such as users, mailboxes, landing page views and where they come from. It opens with `ADMIN_PASSWORD`, which must be at least 12 characters, and can't show anyone's addresses or data. Counting uses no cookies and stores only one number per day.

**Search engines:** the landing page has structured data, a sitemap, `robots.txt` and `llms.txt`. Everything else is kept out of search results, and so is all of a single-user installation.

**Before opening it to the public**

- Publish the port only to your reverse proxy, not to the network.
- Set `CLIENT_IP_HEADER` to the header your proxy sets (`CF-Connecting-IP` behind Cloudflare) to limit sign-ups and sign-ins per client, and consider a bot check on `/api/auth/*` there. Someone with many addresses can otherwise use up the hourly limits for everyone.
- Don't log cookies or cache pages in the proxy. A proxy or CDN that ends HTTPS can see everything users send.
- Stop the server reaching your own network, as a second line of defence: an egress firewall, or a separate network.

## Sign in with Microsoft

Optional. For outlook.com, hotmail.com and Microsoft 365. Byeletter reads these mailboxes through [Microsoft Graph](https://learn.microsoft.com/en-us/graph/api/resources/message), so nobody has to turn on IMAP, and an admin who blocks IMAP doesn't block it. You need your own app registration:

1. In the [Microsoft Entra admin center](https://entra.microsoft.com), go to **App registrations → New registration**. Choose **Accounts in any organizational directory and personal Microsoft accounts**.
2. Add a **Web** redirect URI: `<APP_URL>/api/oauth/microsoft/callback`.
3. Under **API permissions**, add these **delegated** Microsoft Graph permissions: `openid`, `email`, `profile`, `offline_access`, `Mail.Read` and `Mail.Send`.
4. Under **Certificates & secrets**, create a client secret and copy its **Value**, not its Secret ID. It expires after at most 24 months.
5. Set `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET` and `APP_URL`, and restart. `MICROSOFT_TENANT` is `common` unless you only want one organisation.

`Mail.Read` is broader than Byeletter needs, but Microsoft doesn't document that the narrower `Mail.ReadBasic` returns message headers. Byeletter only ever requests headers. Unsubscribe emails are sent with `Mail.Send` and appear in the user's Sent Items.

Work and school accounts may need an admin to approve the app, especially while its publisher isn't verified. Mailboxes added with version 1.5 keep using IMAP and SMTP until they are reconnected, which moves them to Graph; for those, keep the `IMAP.AccessAsUser.All` and `SMTP.Send` permissions of Office 365 Exchange Online.

## Sign in with Google

Optional. Byeletter has no cloud service, so you create your own Google OAuth client once. You need an address Google accepts: `https://` with a domain name, or `http://localhost`. Google rejects IP addresses such as `http://192.168.1.10:3000`. The domain only has to work in your browser, so it doesn't need to be reachable from the internet.

1. In the [Google Cloud console](https://console.cloud.google.com/auth/overview), create a project and set up the Google Auth platform. Choose **External** for Gmail accounts.
2. Under **Data Access**, add the scope `https://mail.google.com/`. It's the only one that allows IMAP and SMTP.
3. Under **Audience**, publish the app to **In production**. While it's in **Testing**, only listed test users can sign in, and every sign-in expires after 7 days.
4. Under **Branding**, enter your `APP_URL` as the home page, `<APP_URL>/privacy` as the privacy policy and `<APP_URL>/terms` as the terms of service. Both pages open without the admin password.
5. Under **Clients**, create a **Web application** client with the authorised redirect URI `<APP_URL>/api/oauth/google/callback`.
6. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `APP_URL`, restart, and open Byeletter at that same `APP_URL`. **Sign in with Google** appears when you add a Gmail mailbox.

Your app isn't verified by Google, so it shows a warning when you sign in: choose **Advanced** to continue. Workspace admins can block unverified apps. If a sign-in expires or is revoked, use **Reconnect with Google** on the mailbox.

Google mailboxes always use IMAP. Removing one from Byeletter deletes its saved token; to revoke access at Google too, use [your Google account's connections](https://myaccount.google.com/connections).

## Connect an AI app

Byeletter is an [MCP](https://modelcontextprotocol.io) server, so Claude and other AI apps that support remote MCP connectors can work with your newsletters for you.

1. In Byeletter, open **Settings** and copy the **Connector address** (`https://your-byeletter/mcp`).
2. In Claude, open **Settings → Connectors → Add custom connector**, paste the address and click **Connect**.
3. Sign in to Byeletter if asked, check what the app will be able to do, and click **Allow**.

Then ask things like "scan my inboxes and show the newsletters that send me the most email" or "unsubscribe me from the ones I haven't opened this year".

| Tool | What it does |
| --- | --- |
| `list_mailboxes` | Mailboxes, their last scan, totals and waiting unsubscribe emails |
| `scan_mailboxes` | Start scans: inbox or all folders, depth, full rescan |
| `get_scan_status` | Progress of running scans |
| `list_newsletters` | Newsletters with number of emails and latest email; filter, search, sort by most emails or latest email, paging |
| `unsubscribe` | Unsubscribe from up to 50 senders at once. Unsubscribe emails are queued and go out one at a time |
| `waiting_emails` | Resume a mailbox's waiting unsubscribe emails after unblocking it, or cancel them |
| `keep_senders` | Mark senders to keep, or undo |
| `mark_unsubscribed` | Record a sender you finished unsubscribing from by hand, or undo |

**How access works.** Connecting uses OAuth 2.1 with PKCE and dynamic client registration, as MCP expects. Nothing to configure, but `APP_URL` must be the server's https address. The app never gets your mail passwords or message contents, can't add or remove mailboxes, and can't change your account. In accounts mode, each user's key is sealed into the app's tokens, the same way it is in their browser's cookie. Access ends when you click **Disconnect** in Settings, change your password, sign out everywhere, or don't use the app for 30 days. Unsubscribing still contacts senders, so AI apps are told to confirm senders with you first.

## Configuration

Set these in `.env` (Compose) or as container environment variables.

| Variable | Required | Description |
| --- | --- | --- |
| `BYELETTER_MODE` | no | `accounts`, `single` or `auto` (default). `accounts` refuses to start if a setting [accounts mode](#accounts-mode) needs is missing; `single` stays single-user even if they're set; `auto` picks accounts mode only when all are set |
| `ADMIN_PASSWORD` | single-user mode | Password for the app's login page. If it's not set, nobody can unlock the app |
| `SESSION_SECRET` | recommended | 32+ random characters (`openssl rand -hex 32`). Encrypts the login cookie **and the saved data**. If unset, a key is derived from `ADMIN_PASSWORD`. Keep it stable: if it changes, saved mailboxes must be added again, and in [accounts mode](#accounts-mode) all data is lost |
| `COOKIE_SECURE` | no | `true` makes the login cookie HTTPS-only. Compose sets `false` so plain `http://` works on your network; set `true` behind HTTPS |
| `RESEND_API_KEY`, `MAIL_FROM` | no | Turn on [accounts mode](#accounts-mode) |
| `CLIENT_IP_HEADER` | no | Accounts mode: header with the client address, set by a trusted proxy |
| `API_KEY` | no | Single-user mode only. Enables the [API](#api) for scripts and other tools. At least 32 random characters (`openssl rand -hex 32`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Your OAuth client for [Sign in with Google](#sign-in-with-google) |
| `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT` | no | Your app registration for [Sign in with Microsoft](#sign-in-with-microsoft) |
| `APP_URL` | with accounts, Google or Microsoft | Address you open Byeletter on, e.g. `https://byeletter.example.com` |
| `PORT` | no | Host port in Compose (default `3000`) |
| `BYELETTER_VERSION` | no | Image version in Compose (default `latest`) |
| `DATA_DIR` | no | Where the SQLite database is stored. Defaults to `./data`; the Docker image uses `/app/data` |

## API

Set `API_KEY` and you can add mailboxes, start scans and unsubscribe from scripts or other tools:

```bash
curl -X POST http://localhost:3000/api/accounts \
  -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d '{"email": "me@gmail.com", "password": "your-app-password", "label": "Personal"}'
```

For known providers the email address and app password are enough. See [docs/API.md](docs/API.md) for custom servers and every endpoint.

## Updating and backups

```bash
docker compose pull && docker compose up -d
```

To stay on a specific release, set `BYELETTER_VERSION` in `.env`: an exact version like `1.2.0`, `1.2` for its latest patch, or `1` for the latest 1.x. The [releases page](https://github.com/m4ary/byeletter/releases) and [CHANGELOG.md](CHANGELOG.md) list what changed.

Your mailboxes and scan results live in the `byeletter-data` volume (`/app/data` in the container). Back it up together with your `SESSION_SECRET`, since you need both to read the saved mailboxes.

## Docker notes

- Images are published at `ghcr.io/m4ary/byeletter` for `linux/amd64` and `linux/arm64`. They run as a non-root user.
- **Without Compose:**
  ```bash
  docker run -d -p 3000:3000 -v byeletter-data:/app/data \
    -e ADMIN_PASSWORD=change-me -e SESSION_SECRET=$(openssl rand -hex 32) -e COOKIE_SECURE=false \
    ghcr.io/m4ary/byeletter:latest
  ```
- **Build from source** instead of pulling: `docker compose -f docker-compose.yml -f docker-compose.build.yml up -d --build`
- **Proton Mail Bridge on the same machine:** inside a container, `127.0.0.1` is the container itself. Pick the **Other** provider and use `host.docker.internal` as the server; Compose already maps it to your host.
- **Behind a reverse proxy with HTTPS:** set `COOKIE_SECURE=true`.

## Privacy and security

- **Your data stays with you.** Byeletter only talks to your mail servers, the sign-in services you use, Resend in accounts mode and, when you unsubscribe, the sender's unsubscribe link or address. There's no telemetry, and no cloud service behind it.
- **Everything about your mailboxes** is stored encrypted with AES-256-GCM. Mailbox passwords are checked with a real login first, and never sent back to the browser.
- **Google and Microsoft sign-in** store only a refresh token, encrypted the same way. Access tokens stay in memory.
- **In single-user mode the whole app**, except the privacy policy and terms, is behind `ADMIN_PASSWORD` (and the API behind `API_KEY`, if you set one), with an encrypted, `httpOnly`, `SameSite=Strict` session cookie that expires after 8 hours. Wrong guesses are limited to 10 every 15 minutes across all unknown browsers together. A browser that has unlocked before has its own limit, so other people's guesses can't lock you out of it.
- **Unsubscribe links come from untrusted emails**, so one-click requests refuse private and local network addresses and don't follow redirects. Links are always read from the saved scan, never from the browser.
- In single-user mode, once unlocked, the app can connect to any mail server you enter. Use a strong `ADMIN_PASSWORD`, and put the app behind HTTPS if you expose it to the internet.

Every installation has a **Privacy Policy** at `/privacy` and **Terms of Service** at `/terms`. They describe the unmodified app and are a starting point, not legal advice. If other people use your installation, check that they fit your situation.

Found a vulnerability? Please report it privately (best effort, no guarantees); see [SECURITY.md](SECURITY.md).

## Contributing

Bug reports, ideas and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) explains how to run Byeletter locally (Node.js 22.13 or newer), the project layout, and how releases work. Please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Disclaimer

Byeletter is provided **as is, without warranty of any kind**, and the authors accept no liability for how it's used (see [LICENSE](LICENSE)). You use it at your own risk and are responsible for your installation, the mailboxes you connect, the credentials you store, and following your email providers' terms. There's no guaranteed support or security maintenance.

Byeletter isn't affiliated with or endorsed by any email provider. Provider names are used only to describe compatibility.

## License

[MIT](LICENSE). Free to use, change and share, with no warranty.
