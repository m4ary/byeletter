import type { Metadata } from "next";
import { ExternalLink, LegalPage, Section } from "@/components/legal";

export const metadata: Metadata = { title: "Privacy Policy · Byeletter" };

export default function PrivacyPage() {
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
        <p>When you add a mailbox and scan it, Byeletter connects to your mail server and downloads message headers only:</p>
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
          <li>
            <strong>Mailboxes:</strong> email address, name, server settings, and the date and result of the last scan.
          </li>
          <li>
            <strong>Credentials:</strong> the mailbox password or Google refresh token, encrypted with AES-256-GCM.
            Google access tokens are kept in memory only.
          </li>
          <li>
            <strong>Newsletters:</strong> for each sender, the name, address, list ID, number of messages, latest subject
            and date, folders, and unsubscribe links.
          </li>
          <li>
            <strong>Unsubscribe history:</strong> the sender, result and date of each unsubscribe.
          </li>
        </ul>
        <p>
          Wrong password attempts are counted in memory, without IP addresses, to block guessing. The operator&rsquo;s server
          or reverse proxy may keep its own logs.
        </p>
      </Section>

      <Section title="How it is used">
        <p>
          Only to show you the newsletters in your mailboxes and unsubscribe you when you ask. It isn&rsquo;t used for
          advertising or profiling, isn&rsquo;t sold, and isn&rsquo;t used to train AI models. Byeletter has no analytics
          or telemetry.
        </p>
      </Section>

      <Section title="Who it is shared with">
        <ul>
          <li>
            <strong>Your mail provider,</strong> to sign in, read headers and send unsubscribe emails.
          </li>
          <li>
            <strong>Google,</strong> to sign in and renew access, if you use Sign in with Google.
          </li>
          <li>
            <strong>Newsletter senders,</strong> when you unsubscribe. A one-click request shows them the unsubscribe link
            and the server&rsquo;s IP address. An unsubscribe email comes from your own address. If you open a link
            yourself, the sender&rsquo;s site sees your browser.
          </li>
        </ul>
        <p>
          Anyone with this installation&rsquo;s admin password or API key can see every mailbox&rsquo;s results in it.
        </p>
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

      <Section title="Cookies">
        <p>Byeletter sets only the cookies it needs to work. They are encrypted and can&rsquo;t be read by scripts:</p>
        <ul>
          <li>
            <code>byeletter_session</code> keeps the app unlocked for up to 8 hours.
          </li>
          <li>
            <code>byeletter_device</code> remembers for up to 180 days that this browser has unlocked the app, so that other
            people&rsquo;s wrong guesses don&rsquo;t lock you out. It holds a random ID and doesn&rsquo;t unlock anything.
          </li>
          <li>
            <code>byeletter_google</code> completes a Google sign-in and lasts up to 10 minutes.
          </li>
        </ul>
      </Section>

      <Section title="Keeping and deleting data">
        <p>
          Data is kept until you remove it. Removing a mailbox deletes its credentials, newsletters and unsubscribe history
          from the database; copies may remain in the operator&rsquo;s backups. A new scan replaces that mailbox&rsquo;s
          newsletter results.
        </p>
        <p>
          Removing a mailbox doesn&rsquo;t revoke access at your provider. For Google, remove Byeletter from{" "}
          <ExternalLink href="https://myaccount.google.com/connections">your account&rsquo;s connections</ExternalLink>.
          For other providers, delete the app password.
        </p>
      </Section>

      <Section title="Security">
        <p>
          The app is locked behind an admin password. No system is perfectly secure, and the operator is responsible for the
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
