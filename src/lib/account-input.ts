import { accountsEnabled } from "./auth-config";
import { normalizeEmail } from "./crypto";
import { refuseServer } from "./net-guard";
import { availableProviders, detectProvider } from "./providers";
import type { MailAccount, PasswordProtocol, ServerConfig } from "./types";

function parseServer(value: unknown): ServerConfig | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Record<string, unknown>;
  const host = typeof v.host === "string" ? v.host.trim() : "";
  const port = Number(v.port);
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) return undefined;
  return { host, port, secure: Boolean(v.secure) };
}

/** Turn the "add mailbox" form body into a MailAccount, or an error message. */
export function parseAccountInput(
  body: Record<string, unknown>,
): { account: MailAccount; label?: string } | { error: string } {
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const username = (typeof body.username === "string" && body.username.trim()) || email;
  const protocol: PasswordProtocol = body.protocol === "pop3" ? "pop3" : "imap";
  // Without a providerId (e.g. API calls), pick the preset from the email domain.
  const providerId =
    typeof body.providerId === "string" ? body.providerId : (detectProvider(email)?.id ?? "custom");
  const provider = availableProviders(accountsEnabled()).find((p) => p.id === providerId);
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 80) : undefined;

  if (!email || !password) return { error: "Email and password are required." };
  if (accountsEnabled() && (!normalizeEmail(email) || username.length > 320 || password.length > 1000)) {
    return { error: "Enter a valid email address and password." };
  }
  if (!provider) return { error: `Unknown provider "${providerId}". See GET /api/providers.` };

  const isCustom = provider.id === "custom";
  const incoming = isCustom ? parseServer(body.incoming) : provider[protocol];
  const smtp = isCustom ? parseServer(body.smtp) : provider.smtp;

  if (!incoming) {
    return {
      error: !isCustom
        ? `${provider.name} does not support ${protocol.toUpperCase()}.`
        : typeof body.providerId === "string"
          ? "Enter a valid incoming server host and port."
          : "No preset for this email domain. Set providerId (see GET /api/providers) or incoming server settings.",
    };
  }

  const refusal = refuseServer(incoming, protocol) ?? (smtp ? refuseServer(smtp, "smtp") : null);
  if (refusal) return { error: refusal };

  return {
    label: label || undefined,
    account: {
      providerId: provider.id,
      protocol,
      email,
      username,
      password,
      incoming,
      smtp,
      allowSelfSigned: isCustom ? !accountsEnabled() && Boolean(body.allowSelfSigned) : provider.allowSelfSigned,
    },
  };
}
