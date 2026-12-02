import { accountsEnabled, appOrigin } from "@/lib/auth-config";
import { DEFINITION, FAQ, LANDING_UPDATED, PROVIDERS_SUPPORTED, REPOSITORY, SITE_NAME, STEPS } from "@/lib/site";

/** A plain-text summary for AI tools that look for one. Search engines don't use it. */
export async function GET() {
  if (!accountsEnabled()) return new Response("Not found", { status: 404 });
  const origin = appOrigin();
  const text = [
    `# ${SITE_NAME}`,
    `> ${DEFINITION}`,
    "## How it works",
    STEPS.map(([name, about], i) => `${i + 1}. ${name}: ${about}`).join("\n"),
    "## Supported mail providers",
    PROVIDERS_SUPPORTED.map(([name, how]) => `- ${name}: ${how}`).join("\n"),
    "## Questions",
    FAQ.map(([question, answer]) => `### ${question}\n${answer}`).join("\n\n"),
    "## Links",
    [
      `- [Home](${origin}/): what Byeletter does`,
      `- [Privacy Policy](${origin}/privacy): what is stored and how it is protected`,
      `- [Terms of Service](${origin}/terms)`,
      `- [Source code](${REPOSITORY}): MIT license`,
    ].join("\n"),
    `Last updated: ${LANDING_UPDATED}`,
  ].join("\n\n");
  return new Response(`${text}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
