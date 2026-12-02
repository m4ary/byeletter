# Byeletter API

Everything the web interface does is available over HTTP with JSON, so you can add mailboxes and run scans from scripts or other tools.

## Authentication

The API is for single-user mode. In [accounts mode](../README.md#accounts-mode) it only works from a signed-in browser, because a server-wide key couldn't open anyone's data.

Set `API_KEY` to a random value of **at least 32 characters** and restart Byeletter:

```bash
openssl rand -hex 32
```

Send it as a bearer token on every request:

```
Authorization: Bearer <API_KEY>
```

- Without `API_KEY`, the API only works from a browser that has unlocked the app with `ADMIN_PASSWORD`.
- A missing or wrong key returns `401`. Keys shorter than 32 characters are ignored, so they never work.
- The key gives full access, the same as the admin password. Keep it secret, and use HTTPS when calling Byeletter from another machine.

The examples assume:

```bash
BYELETTER=http://localhost:3000
API_KEY=your-key
```

## Add a mailbox

`POST /api/accounts`

Byeletter logs in to check the credentials, saves the mailbox encrypted, and starts a first scan.

For a known provider, the email address and an app password are enough; the provider is picked from the email domain:

```bash
curl -X POST "$BYELETTER/api/accounts" \
  -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d '{"email": "me@gmail.com", "password": "your-app-password", "label": "Personal"}'
```

Signing in with Google or Microsoft needs a browser, so it can't be done with the API key alone. Mailboxes added that way work with every other endpoint and have `"auth": "google"` or `"microsoft"`. Outlook mailboxes added with Microsoft have `"protocol": "graph"`.

For any other server:

```bash
curl -X POST "$BYELETTER/api/accounts" \
  -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d '{
    "providerId": "custom",
    "email": "me@example.com",
    "password": "secret",
    "protocol": "imap",
    "incoming": { "host": "mail.example.com", "port": 993, "secure": true },
    "smtp": { "host": "mail.example.com", "port": 465, "secure": true },
    "scan": "all"
  }'
```

| Field | Required | Description |
| --- | --- | --- |
| `email` | yes | Email address |
| `password` | yes | Password or app password |
| `providerId` | no | A preset from [`GET /api/providers`](#list-providers), or `custom`. Detected from the email domain when omitted |
| `protocol` | no | `imap` (default) or `pop3` |
| `username` | no | Login name, if different from the email address |
| `label` | no | Display name, e.g. `Work` (defaults to the email address) |
| `incoming` | `custom` only | `{ "host", "port", "secure" }`. `secure: true` means SSL/TLS (usually 993 or 995), `false` means STARTTLS or plain |
| `smtp` | no, `custom` only | Same shape, used to send email unsubscribes |
| `allowSelfSigned` | no, `custom` only | `true` to accept self-signed certificates |
| `scan` | no | First scan: `"inbox"` (default), `"all"` for all folders (IMAP), or `false` for none |

**Response** `201 Created`:

```json
{
  "id": "353e3c3c-4330-4911-b534-a8637686b1f9",
  "account": { "id": "353e3c3c-…", "label": "Personal", "email": "me@gmail.com", "providerId": "gmail", "protocol": "imap", "hasSmtp": true, "…": "…" },
  "scanning": "inbox"
}
```

| Status | Meaning |
| --- | --- |
| `201` | Added |
| `400` | Missing or invalid fields, unknown provider, or no preset for the email domain |
| `401` | Missing or wrong API key |
| `409` | That mailbox (same email and protocol) is already added |
| `422` | The mail server rejected the login, or couldn't be reached. The `error` field says why |

Errors look like `{ "error": "message" }`.

## Other endpoints

| Method and path | Body | Description |
| --- | --- | --- |
| `GET /api/providers` | | Provider presets: `id`, `name`, email `domains`, supported `protocols`, whether `smtp` is included, and setup `note` |
| `GET /api/accounts` | | All mailboxes, with newsletter counts and last scan details. Passwords are never returned |
| `PATCH /api/accounts/{id}` | `{ "label": "New name" }` | Rename a mailbox |
| `DELETE /api/accounts/{id}` | | Remove a mailbox with its saved credentials and results |
| `POST /api/scan` | `{ "accountIds": ["…"], "scope": "inbox" \| "all", "limit": 500, "full": false }` | Start background scans. Omit `accountIds` to scan every mailbox. `limit` is the newest messages per folder (1–5000). A mailbox scanned before with the same `scope` and at least this `limit` reads only mail that arrived since, and adds it to the saved results; `"full": true` reads the newest messages again and replaces them. POP3 always reads the newest. Returns `202` |
| `GET /api/scan` | | Live progress of running scans, by mailbox id: `state`, `scope`, `limit`, `kind` (`"new"` or `"full"`), `scanned` and, when known, `expected` |
| `GET /api/overview` | | Mailboxes, scan progress, every newsletter found and totals |
| `POST /api/unsubscribe` | `{ "accountId": "…", "address": "news@example.com", "action": "unsubscribe" }` | Unsubscribe from a sender found by a scan. `action` can also be `mark-done` or `reset` (which also cancels a waiting email). An unsubscribe email that can't go out yet comes back as `{ "status": "queued", "sendAt": "…" }` and is sent in the background |
| `POST /api/outbox` | `{ "accountId": "…", "action": "resume" }` | For a mailbox with unsubscribe emails waiting: `resume` tries the next one within a minute (after the mailbox with its provider), `cancel` drops them all |
| `GET /api/connections` | | AI apps connected over MCP, and the connector address |
| `DELETE /api/connections/{id}` | | Disconnect an AI app |
| `POST /api/keep` | `{ "accountId": "…", "address": "news@example.com", "keep": true }` | Mark a sender as one you want to stay subscribed to (`"keep": false` undoes it). Kept senders show `"kept": true` in the overview |

### Example: add a mailbox, scan all folders, list newsletters

```bash
ID=$(curl -s -X POST "$BYELETTER/api/accounts" \
  -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d '{"email": "me@gmail.com", "password": "your-app-password", "scan": false}' | jq -r .id)

curl -s -X POST "$BYELETTER/api/scan" \
  -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d "{\"accountIds\": [\"$ID\"], \"scope\": \"all\"}"

# a minute later
curl -s "$BYELETTER/api/overview" -H "Authorization: Bearer $API_KEY" \
  | jq '.newsletters[] | {name, address, count}'
```

## List providers

`GET /api/providers` returns entries like:

```json
{ "id": "gmail", "name": "Gmail", "domains": ["gmail.com", "googlemail.com"], "protocols": ["imap", "pop3"], "smtp": true, "note": "Requires 2-Step Verification and an App Password…" }
```

## MCP

AI apps connect to `https://your-byeletter/mcp` (Streamable HTTP, JSON responses, no sessions) with an OAuth 2.1 bearer token. Discovery: `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`. Endpoints: `/oauth/register` (RFC 7591, public clients), `/oauth/authorize` (the user signs in and allows the app; PKCE S256 required), `/oauth/token` (`authorization_code` and `refresh_token`; refresh tokens rotate and work once), `/oauth/revoke`. Access tokens last 1 hour; a connection unused for 30 days ends. See the [README](../README.md#connect-an-ai-app) for the tools.
