import type { Metadata } from "next";
import { connection } from "next/server";
import { ExternalLink, LegalPage, Section } from "@/components/legal";
import { accountsEnabled, appOrigin } from "@/lib/auth-config";

export async function generateMetadata(): Promise<Metadata> {
  await connection(); // depends on environment variables; never prerender
  return {
    title: "Privacy Policy · Byeletter",
    description: "What Byeletter reads and stores, how your data is encrypted with your own key, and who it is shared with.",
    ...(accountsEnabled() && {
      alternates: { canonical: `${appOrigin()}/privacy` },
      robots: { index: true, follow: true },
    }),
  };
}

export default async function PrivacyPage() {
  await connection(); // depends on environment variables; never prerender
  const accounts = accountsEnabled();
  return (
    <LegalPage title="Privacy Policy">
      <Section title="Who this covers">
        <p>
          Byeletter is free, open-source software that people host themselves. The person or organisation running this
          installation (the &ldquo;operator&rdquo;) controls the data in it. The authors of Byeletter run no service
          behind it and receive none of your data.
        </p>
      </Section>

      <Section title="What Byeletter reads">
        <p>
          When you add a mailbox and scan it, Byeletter connects to your mail server over IMAP or POP3, or to Microsoft Graph
          for Outlook mailboxes added with Microsoft sign-in, and downloads message headers only:
        </p>
        <ul>
          <li>sender, subject, date and message ID;</li>
          <li>mailing-list headers, including the unsubscribe links and addresses.</li>
        </ul>
        <p>
          Over POP3 the server sends every header of a message, and Byeletter discards the ones it doesn&rsquo;t use. It
          doesn&rsquo;t download message bodies or attachments, and it doesn&rsquo;t change or delete your email.
        </p>
      </Section>

      <Section title="What it stores">
        <p>Everything is kept in a database on the operator&rsquo;s server:</p>
        <ul>
          {accounts && (
            <li>
              <strong>Your account:</strong> a keyed hash of your email address, to find your account when you sign in; the
              address itself, encrypted with your key; and your key, locked by your password and by your recovery code. The
              password and the recovery code are not stored.
            </li>
          )}
          <li>
            <strong>Mailboxes:</strong> email address, name, server settings, the date and result of the last scan, and
            where it stopped (folder names and message numbers, or the time of the newest message) so the next scan can read
            only newer mail.
          </li>
          <li>
            <strong>Credentials:</strong> the mailbox password, or the refresh token from Google or Microsoft. Access tokens are
            kept in memory only.
          </li>
          <li>
            <strong>Newsletters:</strong> for each sender, the name, address, list ID, number of messages, latest subject
            and date, folders, and unsubscribe links.
          </li>
          <li>
            <strong>Unsubscribe history:</strong> the sender, result and date of each unsubscribe.
          </li>
          <li>
            <strong>Kept senders:</strong> the addresses you chose to stay subscribed to.
          </li>
          <li>
            <strong>Connected AI apps:</strong> the name each app gave, the address it returns to after you allow it, and
            when it was connected and last used.
          </li>
        </ul>
        <p>
          {accounts
            ? "Mailboxes, credentials, newsletters, history, kept senders and connected AI apps are encrypted with AES-256-GCM using your own key. The operator can see how many mailboxes and AI apps an account has, roughly how much data, and while a scan is waiting or running, which mailbox it is for, whether it covers the inbox or all folders, and how many messages per folder; not what is in any of it."
            : "Mailboxes, credentials, newsletters, history, kept senders and connected AI apps are encrypted with AES-256-GCM using a key derived from the server's secret."}
        </p>
        <p>
          Wrong passwords and requests for emails are counted in memory to block abuse{accounts && ", using a shortened hash of your email or network address"}. The operator&rsquo;s server or reverse proxy may keep its own logs.
        </p>
      </Section>

      {accounts && (
        <Section title="What the operator can and can't see">
          <p>
            Your key is created when you sign up and can only be opened with your password or recovery code. The stored
            data, backups and server secrets aren&rsquo;t enough to read it, for the operator or the developers.
          </p>
          <p>
            To work for you, the server has to hold your password for a moment when you sign in, and your key, mailbox
            login and message headers while it handles your requests and scans. Your key is otherwise kept in your
            browser&rsquo;s encrypted cookie, not on the server. Someone who changed the running software could capture
            data at those moments, so you still need to trust whoever runs this installation.
            The same goes for any service the operator puts in front of it, such as a content delivery network: it carries
            your traffic, including your password, and could read it.
          </p>
        </Section>
      )}

      <Section title="How it is used">
        <p>
          Only to show you the newsletters in your mailboxes and unsubscribe you when you ask. It isn&rsquo;t used for
          advertising or profiling, isn&rsquo;t sold, and isn&rsquo;t used to train AI models. {accounts
            ? "There is no third-party analytics."
            : "Byeletter has no analytics or telemetry."}
        </p>
      </Section>

      {accounts && (
        <Section title="Counting visits and use">
          <p>
            The operator sees daily totals, such as landing page views, the kind of site visitors came from, new accounts,
            mailboxes added, scans and unsubscribes. Each is only a number per day. No cookie, IP address, user or time is
            recorded with it, so nobody can be identified. The totals are kept for 400 days.
          </p>
        </Section>
      )}

      <Section title="Who it is shared with">
        <ul>
          <li>
            <strong>Your mail provider,</strong> to sign in, read headers and send unsubscribe emails.
          </li>
          <li>
            <strong>Google or Microsoft,</strong> to sign in and renew access, if you connect a mailbox that way.
          </li>
          {accounts && (
            <li>
              <strong><ExternalLink href="https://resend.com/legal/privacy-policy">Resend</ExternalLink>,</strong> which
              delivers our emails: your address and the message confirming it, resetting your password, or telling you
              about a security change. Resend keeps its own delivery records.
            </li>
          )}
          <li>
            <strong>Newsletter senders,</strong> when you unsubscribe. A one-click request shows them the unsubscribe link
            and the server&rsquo;s IP address. An unsubscribe email comes from your own address. If you open a link
            yourself, the sender&rsquo;s site sees your browser.
          </li>
          <li>
            <strong>AI apps you connect,</strong> such as Claude. When you allow one, it can list your mailboxes and the
            newsletters found (senders, number of emails, latest subject and date), start scans, and unsubscribe you or
            mark senders. What it reads is handled by that app&rsquo;s provider under its own privacy policy. It never
            gets your mail passwords or the contents of your emails. The app holds tokens that let it act as you
            {accounts ? ", which carry your key sealed with the server's secret, like your browser's cookie" : ""}; they
            stop working when you disconnect the app in Settings{accounts ? ", change your password or sign out everywhere" : ""}, or
            after 30 days without use.
          </li>
        </ul>
        {!accounts && (
          <p>
            Anyone with this installation&rsquo;s admin password or API key can see every mailbox&rsquo;s results in it.
          </p>
        )}
      </Section>

      <Section title="Google user data">
        <p>
          If you add Gmail with Sign in with Google, Byeletter asks for your email address, to identify the mailbox, and
          for the <code>https://mail.google.com/</code> permission, the only one that allows IMAP and SMTP. Google&rsquo;s
          wording for that permission is broad, but Byeletter uses it only to read headers and to send the unsubscribe
          emails you ask for.
        </p>
        <p>
          Byeletter&rsquo;s use and transfer to any other app of information received from Google APIs will adhere to the{" "}
          <ExternalLink href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </ExternalLink>
          , including the Limited Use requirements.
        </p>
      </Section>

      <Section title="Microsoft user data">
        <p>
          If you add Outlook with Sign in with Microsoft, Byeletter asks for your basic profile and email address, to
          identify the mailbox, and through Microsoft Graph for permission to read and send mail and to stay connected.
          Microsoft&rsquo;s wording for reading mail is broad, but Byeletter only ever requests message headers, and only
          sends the unsubscribe emails you ask for, which are saved in your Sent Items. Mailboxes added before version 2.0
          use IMAP and SMTP access instead.
        </p>
      </Section>

      <Section title="Cookies">
        <p>Byeletter sets only the cookies it needs to work. They are encrypted and can&rsquo;t be read by scripts:</p>
        <ul>
          <li>
            <code>byeletter_session</code> keeps you signed in for up to 8 hours{accounts && ", and carries your key"}.
          </li>
          <li>
            <code>byeletter_device</code> remembers for up to 180 days that you have signed in on this browser, so that other
            people&rsquo;s wrong guesses don&rsquo;t lock you out. It doesn&rsquo;t unlock anything.
          </li>
          <li>
            <code>byeletter_oauth</code> completes a Google or Microsoft sign-in and lasts up to 10 minutes{accounts && ". Until then it carries your key"}.
          </li>
        </ul>
      </Section>

      <Section title="Keeping and deleting data">
        <p>
          Data is kept until you remove it. Removing a mailbox deletes its credentials, newsletters and unsubscribe history
          from the database; copies may remain in the operator&rsquo;s backups. A full scan replaces that mailbox&rsquo;s
          newsletter results; a scan of new mail adds to them.
        </p>
        {accounts && (
          <p>
            You can delete your account and everything in it under Settings. If you lose both your password and your
            recovery code, your data can&rsquo;t be opened by anyone; resetting your password then erases it. Changing your password or recovery code encrypts your data with a new key;
            older backups can still be opened with the old password or code.
          </p>
        )}
        <p>
          Removing a mailbox doesn&rsquo;t revoke access at your provider. For Google, remove Byeletter from{" "}
          <ExternalLink href="https://myaccount.google.com/connections">your account&rsquo;s connections</ExternalLink>.
          For Microsoft, use{" "}
          <ExternalLink href="https://account.live.com/consent/Manage">your account&rsquo;s app permissions</ExternalLink>{" "}
          (or{" "}
          <ExternalLink href="https://myapps.microsoft.com">My Apps</ExternalLink> for work accounts). For other providers,
          delete the app password.
        </p>
      </Section>

      <Section title="Security">
        <p>
          {accounts ? "Every account is protected by its own password." : "The app is locked behind an admin password."} No system is perfectly secure, and the operator is responsible for the
          server, its secrets, HTTPS and backups.
        </p>
      </Section>

      <Section title="Your rights and contact">
        <p>
          Depending on where you live, you may have the right to see, correct, export or delete your personal data. For
          that, or any question about this installation, contact its operator. Changes to this policy appear on this page
          with a new date.
        </p>
      </Section>
    </LegalPage>
  );
}
