import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ExternalLink, LegalPage, Section } from "@/components/legal";
import { accountsEnabled, appOrigin } from "@/lib/auth-config";

export async function generateMetadata(): Promise<Metadata> {
  await connection(); // depends on environment variables; never prerender
  return {
    title: "Terms of Service · Byeletter",
    description: "The terms for using Byeletter to find newsletters in your mailboxes and unsubscribe from them.",
    ...(accountsEnabled() && {
      alternates: { canonical: `${appOrigin()}/terms` },
      robots: { index: true, follow: true },
    }),
  };
}

export default async function TermsPage() {
  await connection(); // depends on environment variables; never prerender
  const accounts = accountsEnabled();
  return (
    <LegalPage title="Terms of Service">
      <Section title="Agreement">
        <p>
          These terms apply when you use this installation of Byeletter. It is run by the person or organisation hosting it
          (the &ldquo;operator&rdquo;), not by the authors of the software. If you don&rsquo;t agree, don&rsquo;t use it.
        </p>
      </Section>

      <Section title="What Byeletter does">
        <p>
          Byeletter finds newsletters in the mailboxes you connect and helps you unsubscribe. The{" "}
          <Link className="text-violet-600 underline dark:text-violet-400" href="/privacy" prefetch={false}>
            Privacy Policy
          </Link>{" "}
          explains what data it handles.
        </p>
      </Section>

      <Section title="Your responsibilities">
        <ul>
          <li>Connect only mailboxes that are yours or that you have permission to use.</li>
          <li>Follow the law and your email provider&rsquo;s terms.</li>
          <li>
            {accounts
              ? "Keep your password and recovery code safe and secret. Use your own email address."
              : "Keep the admin password, API key and mailbox credentials secret."}
          </li>
          <li>Don&rsquo;t use Byeletter to send spam, attack other systems or get into someone else&rsquo;s account.</li>
        </ul>
      </Section>

      {accounts && (
        <Section title="Your password and recovery code">
          <p>
            Your data is locked with your password and recovery code, and nobody else has them. If you lose both, your data
            is gone and neither the operator nor the developers can recover it. You accept that risk by using Byeletter.
          </p>
        </Section>
      )}

      <Section title="Acting for you">
        <p>
          When you choose to unsubscribe, you authorise Byeletter to contact the sender for you, including by sending an
          email from your own address. Unsubscribing often can&rsquo;t be undone from Byeletter: <strong>undo</strong> only
          clears its own record. Check your selection before unsubscribing in bulk.
        </p>
      </Section>

      <Section title="No guarantee of results">
        <p>
          Senders decide whether to honour a request. Byeletter may miss newsletters or list messages that aren&rsquo;t
          newsletters, and it may stop working with a provider that changes its rules.
        </p>
      </Section>

      <Section title="Other services">
        <p>
          Your email provider and the senders you contact have their own terms and privacy policies. Byeletter isn&rsquo;t
          affiliated with or endorsed by Google, Microsoft or any other email provider.
        </p>
      </Section>

      <Section title="Software license">
        <p>
          The Byeletter software is available under the{" "}
          <ExternalLink href="https://github.com/m4ary/byeletter/blob/main/LICENSE">MIT License</ExternalLink>. Nothing in
          these terms limits your rights under it.
        </p>
      </Section>

      <Section title="No warranty">
        <p>
          Byeletter is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranty of any kind, to the
          extent the law allows. There is no guaranteed support, availability or security maintenance.
        </p>
      </Section>

      <Section title="Limitation of liability">
        <p>
          To the extent the law allows, the operator and the authors aren&rsquo;t liable for any loss or damage from using
          Byeletter, including lost email, missed messages or problems with your email account. Nothing here excludes
          liability that can&rsquo;t legally be excluded.
        </p>
      </Section>

      <Section title="Ending use, changes and contact">
        <p>
          {accounts ? "You can delete your account at any time under Settings." : "You can stop at any time by removing your mailboxes."} The operator may change, restrict or shut down this
          installation, and may update these terms; changes appear on this page with a new date. For questions, contact the
          operator.
        </p>
      </Section>
    </LegalPage>
  );
}
