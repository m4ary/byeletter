# Translations

Byeletter speaks English and Arabic. The reader's language comes from the `byeletter_lang` cookie
(set by the switcher in the footer, or by any page link with `?lang=ar`), else from their browser's
`Accept-Language`. Arabic pages are right to left.

## Files

- `config.ts`: languages, cookie name, `pickLocale`, `dirOf`, `intlLocale`.
- `format.ts`: `{placeholder}` filling, plurals (`Intl.PluralRules`), number and date formatting.
- `translate.tsx`: `makeTranslator`, which gives `t`, `rich`, `msg`, `num`, `date`, `time`, `ago`.
- `server.ts`: `getT()` and `getLocale()` for server components and metadata; `requestLocale(request)`
  and `translator(locale)` for route handlers.
- `client.tsx`: `useI18n()` for client components. The root layout gives them `common` only; a layout or page adds what its client components use with `<Messages paths={["app", "account.form"]}>` (`messages-provider.tsx`). Only those messages reach the browser, so pages stay small and don't carry other pages' text.
- `messages/<namespace>.ts`: `en` and `ar` for one part of the app. `ar` is typed `Shape<typeof en>`,
  so a missing or extra key fails the type check. `index.ts` puts the namespaces together.
- `messages/runtime.ts` and `runtime.ts`: English sentences the server writes (API errors, unsubscribe
  results, scan errors), with their Arabic. The API keeps answering in English; pages show these with
  `msg(text)`. `{name}` in a pattern matches any text, which is translated too when it is itself a
  known sentence.

## Writing messages

```tsx
// server component
const { t, rich, num, ago } = await getT();
// client component
const { t, rich, msg, num, date, time, ago } = useI18n();

t("app.dashboard.title");
t("app.dashboard.senders", { count: 3 }); // plural: en { one, other }; ar { zero, one, two, few, many, other }
rich("legal.privacy.contact", { link: (text) => <Link href="/terms">{text}</Link> }); // "… <link>terms</link> …"
msg(error); // a server message, in the reader's language when known
```

- Keep keys grouped by page or component: `namespace.group.key`.
- Use logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`,
  `text-end`), never `ml-`, `left-` or `text-left`.
- Put addresses, URLs and code inside Arabic sentences in `<bdi>` or `dir="ltr"`.
- Product names stay in Latin letters: Byeletter, Gmail, Outlook, Microsoft, Google, Claude, IMAP,
  POP3, SMTP, MCP, OAuth.

## Arabic terms

| English | Arabic |
| --- | --- |
| newsletter, newsletters | نشرة بريدية، النشرات البريدية |
| unsubscribe | إلغاء الاشتراك |
| unsubscribed | أُلغي الاشتراك |
| mailbox, mailboxes | صندوق بريد، صناديق البريد |
| scan (noun / verb) | فحص / افحص |
| inbox / all folders | البريد الوارد / كل المجلدات |
| sender | المرسِل |
| email (a message) | رسالة |
| email address | عنوان البريد الإلكتروني |
| keep / kept | إبقاء / مُبقاة |
| to review | للمراجعة |
| one-click | بنقرة واحدة |
| queued, waiting | في الانتظار |
| dashboard / settings | لوحة التحكم / الإعدادات |
| sign in / sign up / sign out | تسجيل الدخول / إنشاء حساب / تسجيل الخروج |
| password / recovery code | كلمة المرور / رمز الاسترداد |
| AI app | تطبيق ذكاء اصطناعي |
| connect / disconnect | ربط / إلغاء الربط |
| headers (of a message) | ترويسات الرسائل |
| encrypted | مشفّر |
| operator (who runs the server) | مشغّل الخدمة |
| resume / cancel / cancel all | استئناف / إلغاء / إلغاء الكل |
