import { readFileSync } from "node:fs";
import type { NextConfig } from "next";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// Nothing is loaded from, or sent to, any other site. Next.js needs inline scripts (and eval in development).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image.
  output: "standalone",
  // Mail libraries use Node sockets/streams; load them from node_modules instead of bundling.
  serverExternalPackages: ["imapflow", "node-pop3", "mailparser", "nodemailer"],
  // Images are served as they are, which also turns off the public image optimization endpoint.
  images: { unoptimized: true },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "same-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
    { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
  ],
  // package.json is the single source of truth for the app version.
  env: { NEXT_PUBLIC_APP_VERSION: version },
};

export default nextConfig;
