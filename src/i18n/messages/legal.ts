import type { Shape } from "../format";

// The privacy policy and terms. Tags such as <b>, <code> and <link> are filled in by the pages.
export const en = {
  updated: "Last updated <time>{date}</time>",
  translationNote: "This is a translation. If it differs from the English version, the English version prevails.",
  privacy: {
    metaTitle: "Privacy Policy · Byeletter",
    metaDescription: "What Byeletter reads and stores, how your data is encrypted with your own key, and who it is shared with.",
    who: {
      title: "Who this covers",
      body: "Byeletter is free, open-source software that people host themselves. The person or organisation running this installation (the “operator”) controls the data in it. The authors of Byeletter run no service behind it and receive none of your data.",
    },
    reads: {
      title: "What Byeletter reads",
      intro:
        "When you add a mailbox and scan it, Byeletter connects to your mail server over IMAP or POP3, or to Microsoft Graph for Outlook mailboxes added with Microsoft sign-in, and downloads message headers only:",
      basics: "sender, subject, date and message ID;",
      list: "mailing-list headers, including the unsubscribe links and addresses.",
      pop3: "Over POP3 the server sends every header of a message, and Byeletter discards the ones it doesn’t use. It doesn’t download message bodies or attachments, and it doesn’t change or delete your email.",
    },
    stores: {
      title: "What it stores",
      intro: "Everything is kept in a database on the operator’s server:",
      account:
        "<b>Your account:</b> a keyed hash of your email address, to find your account when you sign in; the address itself, encrypted with your key; and your key, locked by your password and by your recovery code. The password and the recovery code are not stored.",
      mailboxes:
        "<b>Mailboxes:</b> email address, name, server settings, the date and result of the last scan, and where it stopped (folder names and message numbers, or the time of the newest message) so the next scan can read only newer mail.",
      credentials:
        "<b>Credentials:</b> the mailbox password, or the refresh token from Google or Microsoft. Access tokens are kept in memory only.",
      newsletters:
        "<b>Newsletters:</b> for each sender, the name, address, list ID, number of messages, latest subject and date, folders, and unsubscribe links.",
      history: "<b>Unsubscribe history:</b> the sender, result and date of each unsubscribe.",
      kept: "<b>Kept senders:</b> the addresses you chose to stay subscribed to.",
      apps: "<b>Connected AI apps:</b> the name each app gave, the address it returns to after you allow it, and when it was connected and last used.",
      encryptedAccounts:
        "Mailboxes, credentials, newsletters, history, kept senders and connected AI apps are encrypted with AES-256-GCM using your own key. The operator can see how many mailboxes and AI apps an account has, roughly how much data, and while a scan is waiting or running, which mailbox it is for, whether it covers the inbox or all folders, and how many messages per folder; and when unsubscribe emails went out from each mailbox in the last day. Not what is in any of it, or who the emails went to.",
      encrypted:
        "Mailboxes, credentials, newsletters, history, kept senders and connected AI apps are encrypted with AES-256-GCM using a key derived from the server's secret.",
      limitsAccounts:
        "Wrong passwords and requests for emails are counted in memory to block abuse, using a shortened hash of your email or network address. The operator’s server or reverse proxy may keep its own logs.",
      limits:
        "Wrong passwords and requests for emails are counted in memory to block abuse. The operator’s server or reverse proxy may keep its own logs.",
    },
    operator: {
      title: "What the operator can and can't see",
      key: "Your key is created when you sign up and can only be opened with your password or recovery code. The stored data, backups and server secrets aren’t enough to read it, for the operator or the developers.",
      trust:
        "To work for you, the server has to hold your password for a moment when you sign in, and your key, mailbox login and message headers while it handles your requests and scans, and while unsubscribe emails wait to go out within the next hour. Your key is otherwise kept in your browser’s encrypted cookie, not on the server. Someone who changed the running software could capture data at those moments, so you still need to trust whoever runs this installation. The same goes for any service the operator puts in front of it, such as a content delivery network: it carries your traffic, including your password, and could read it.",
    },
    use: {
      title: "How it is used",
      body: "Only to show you the newsletters in your mailboxes and unsubscribe you when you ask. It isn’t used for advertising or profiling, isn’t sold, and isn’t used to train AI models.",
      analyticsAccounts: "There is no third-party analytics.",
      analytics: "Byeletter has no analytics or telemetry.",
    },
    counting: {
      title: "Counting visits and use",
      body: "The operator sees daily totals, such as landing page views, the kind of site visitors came from, new accounts, mailboxes added, scans and unsubscribes. Each is only a number per day. No cookie, IP address, user or time is recorded with it, so nobody can be identified. The totals are kept for 400 days.",
    },
    shared: {
      title: "Who it is shared with",
      provider: "<b>Your mail provider,</b> to sign in, read headers and send unsubscribe emails.",
      oauth: "<b>Google or Microsoft,</b> to sign in and renew access, if you connect a mailbox that way.",
      // "Resend" inside <b> becomes a link to its privacy policy.
      resend:
        "<b>Resend,</b> which delivers our emails: your address and the message confirming it, resetting your password, or telling you about a security change. Resend keeps its own delivery records.",
      senders:
        "<b>Newsletter senders,</b> when you unsubscribe. A one-click request shows them the unsubscribe link and the server’s IP address. An unsubscribe email comes from your own address. If you open a link yourself, the sender’s site sees your browser.",
      apps: "<b>AI apps you connect,</b> such as Claude. When you allow one, it can list your mailboxes and the newsletters found (senders, number of emails, latest subject and date), start scans, and unsubscribe you or mark senders. What it reads is handled by that app’s provider under its own privacy policy. It never gets your mail passwords or the contents of your emails.",
      appTokensAccounts:
        "The app holds tokens that let it act as you, which carry your key sealed with the server's secret, like your browser's cookie; they stop working when you disconnect the app in Settings, change your password or sign out everywhere, or after 30 days without use.",
      appTokens:
        "The app holds tokens that let it act as you; they stop working when you disconnect the app in Settings, or after 30 days without use.",
      admin: "Anyone with this installation’s admin password or API key can see every mailbox’s results in it.",
    },
    google: {
      title: "Google user data",
      scope:
        "If you add Gmail with Sign in with Google, Byeletter asks for your email address, to identify the mailbox, and for the <code>https://mail.google.com/</code> permission, the only one that allows IMAP and SMTP. Google’s wording for that permission is broad, but Byeletter uses it only to read headers and to send the unsubscribe emails you ask for.",
      policy:
        "Byeletter’s use and transfer to any other app of information received from Google APIs will adhere to the <link>Google API Services User Data Policy</link>, including the Limited Use requirements.",
    },
    microsoft: {
      title: "Microsoft user data",
      body: "If you add Outlook with Sign in with Microsoft, Byeletter asks for your basic profile and email address, to identify the mailbox, and through Microsoft Graph for permission to read and send mail and to stay connected. Microsoft’s wording for reading mail is broad, but Byeletter only ever requests message headers, and only sends the unsubscribe emails you ask for, which are saved in your Sent Items. Mailboxes added before version 2.0 use IMAP and SMTP access instead.",
    },
    cookies: {
      title: "Cookies",
      intro: "Byeletter sets only the cookies it needs to work. All but the language choice are encrypted and can’t be read by scripts:",
      sessionAccounts: "<code>byeletter_session</code> keeps you signed in for up to 8 hours, and carries your key.",
      session: "<code>byeletter_session</code> keeps you signed in for up to 8 hours.",
      device:
        "<code>byeletter_device</code> remembers for up to 180 days that you have signed in on this browser, so that other people’s wrong guesses don’t lock you out. It doesn’t unlock anything.",
      oauthAccounts:
        "<code>byeletter_oauth</code> completes a Google or Microsoft sign-in and lasts up to 10 minutes. Until then it carries your key.",
      oauth: "<code>byeletter_oauth</code> completes a Google or Microsoft sign-in and lasts up to 10 minutes.",
      lang: "<code>byeletter_lang</code> remembers the language you picked, for a year. It is only set when you pick one.",
    },
    keep: {
      title: "Keeping and deleting data",
      body: "Data is kept until you remove it. Removing a mailbox deletes its credentials, newsletters and unsubscribe history from the database; copies may remain in the operator’s backups. A full scan replaces that mailbox’s newsletter results; a scan of new mail adds to them.",
      account:
        "You can delete your account and everything in it under Settings. If you lose both your password and your recovery code, your data can’t be opened by anyone; resetting your password then erases it. Changing your password or recovery code encrypts your data with a new key; older backups can still be opened with the old password or code.",
      revoke:
        "Removing a mailbox doesn’t revoke access at your provider. For Google, remove Byeletter from <google>your account’s connections</google>. For Microsoft, use <microsoft>your account’s app permissions</microsoft> (or <myapps>My Apps</myapps> for work accounts). For other providers, delete the app password.",
    },
    security: {
      title: "Security",
      accounts: "Every account is protected by its own password.",
      single: "The app is locked behind an admin password.",
      rest: "No system is perfectly secure, and the operator is responsible for the server, its secrets, HTTPS and backups.",
    },
    rights: {
      title: "Your rights and contact",
      body: "Depending on where you live, you may have the right to see, correct, export or delete your personal data. For that, or any question about this installation, contact its operator. Changes to this policy appear on this page with a new date.",
    },
  },
  terms: {
    metaTitle: "Terms of Service · Byeletter",
    metaDescription: "The terms for using Byeletter to find newsletters in your mailboxes and unsubscribe from them.",
    agreement: {
      title: "Agreement",
      body: "These terms apply when you use this installation of Byeletter. It is run by the person or organisation hosting it (the “operator”), not by the authors of the software. If you don’t agree, don’t use it.",
    },
    what: {
      title: "What Byeletter does",
      body: "Byeletter finds newsletters in the mailboxes you connect and helps you unsubscribe. The <link>Privacy Policy</link> explains what data it handles.",
    },
    duties: {
      title: "Your responsibilities",
      own: "Connect only mailboxes that are yours or that you have permission to use.",
      law: "Follow the law and your email provider’s terms.",
      secretsAccounts: "Keep your password and recovery code safe and secret. Use your own email address.",
      secrets: "Keep the admin password, API key and mailbox credentials secret.",
      abuse: "Don’t use Byeletter to send spam, attack other systems or get into someone else’s account.",
    },
    recovery: {
      title: "Your password and recovery code",
      body: "Your data is locked with your password and recovery code, and nobody else has them. If you lose both, your data is gone and neither the operator nor the developers can recover it. You accept that risk by using Byeletter.",
    },
    acting: {
      title: "Acting for you",
      body: "When you choose to unsubscribe, you authorise Byeletter to contact the sender for you, including by sending an email from your own address. Unsubscribing often can’t be undone from Byeletter: <b>undo</b> only clears its own record. Check your selection before unsubscribing in bulk.",
    },
    results: {
      title: "No guarantee of results",
      body: "Senders decide whether to honour a request. Byeletter may miss newsletters or list messages that aren’t newsletters, and it may stop working with a provider that changes its rules.",
    },
    others: {
      title: "Other services",
      body: "Your email provider and the senders you contact have their own terms and privacy policies. Byeletter isn’t affiliated with or endorsed by Google, Microsoft or any other email provider.",
    },
    license: {
      title: "Software license",
      body: "The Byeletter software is available under the <link>MIT License</link>. Nothing in these terms limits your rights under it.",
    },
    warranty: {
      title: "No warranty",
      body: "Byeletter is provided “as is” and “as available”, without warranty of any kind, to the extent the law allows. There is no guaranteed support, availability or security maintenance.",
    },
    liability: {
      title: "Limitation of liability",
      body: "To the extent the law allows, the operator and the authors aren’t liable for any loss or damage from using Byeletter, including lost email, missed messages or problems with your email account. Nothing here excludes liability that can’t legally be excluded.",
    },
    ending: {
      title: "Ending use, changes and contact",
      accounts: "You can delete your account at any time under Settings.",
      single: "You can stop at any time by removing your mailboxes.",
      rest: "The operator may change, restrict or shut down this installation, and may update these terms; changes appear on this page with a new date. For questions, contact the operator.",
    },
  },
};

export const ar: Shape<typeof en> = {
  updated: "آخر تحديث: <time>{date}</time>",
  translationNote: "هذه ترجمة للنص الإنجليزي، وفي حال وجود أي اختلاف بينهما تُعتمد النسخة الإنجليزية.",
  privacy: {
    metaTitle: "سياسة الخصوصية · Byeletter",
    metaDescription: "ما يقرؤه Byeletter وما يحفظه، وكيف تُشفَّر بياناتك بمفتاحك الخاص، ومع من تُشارَك.",
    who: {
      title: "على من تنطبق هذه السياسة",
      body: "Byeletter برنامج مجاني مفتوح المصدر يستضيفه الناس بأنفسهم. والشخص أو الجهة التي تشغّل هذه النسخة («مشغّل الخدمة») هي المتحكمة في البيانات المحفوظة فيها. أما مطوّرو Byeletter فلا يديرون أي خدمة خلفها، ولا يصلهم شيء من بياناتك.",
    },
    reads: {
      title: "ما يقرؤه Byeletter",
      intro:
        "عندما تضيف صندوق بريد وتفحصه، يتصل Byeletter بخادم بريدك عبر IMAP أو POP3، أو بـ Microsoft Graph لصناديق Outlook المضافة بتسجيل الدخول عبر Microsoft، ولا ينزّل إلا ترويسات الرسائل:",
      basics: "المرسِل والموضوع والتاريخ ومعرّف الرسالة؛",
      list: "ترويسات القوائم البريدية، بما فيها روابط إلغاء الاشتراك وعناوينه.",
      pop3: "عبر POP3 يرسل الخادم جميع ترويسات الرسالة، فيتجاهل Byeletter ما لا يحتاج إليه منها. ولا ينزّل نصوص الرسائل ولا مرفقاتها، ولا يغيّر بريدك ولا يحذف منه شيئًا.",
    },
    stores: {
      title: "ما يحفظه",
      intro: "يُحفظ كل شيء في قاعدة بيانات على خادم مشغّل الخدمة:",
      account:
        "<b>حسابك:</b> بصمة مُفتاحية (hash) لعنوان بريدك الإلكتروني للعثور على حسابك عند تسجيل الدخول، والعنوان نفسه مشفّرًا بمفتاحك، ومفتاحك مقفلًا بكلمة المرور وبرمز الاسترداد. ولا تُحفظ كلمة المرور ولا رمز الاسترداد.",
      mailboxes:
        "<b>صناديق البريد:</b> عنوان البريد الإلكتروني والاسم وإعدادات الخادم وتاريخ آخر فحص ونتيجته، والموضع الذي توقف عنده (أسماء المجلدات وأرقام الرسائل، أو وقت أحدث رسالة) حتى لا يقرأ الفحص التالي إلا البريد الأحدث.",
      credentials:
        "<b>بيانات الدخول:</b> كلمة مرور صندوق البريد، أو رمز التحديث (refresh token) من Google أو Microsoft. أما رموز الوصول فتبقى في الذاكرة فقط.",
      newsletters:
        "<b>النشرات البريدية:</b> لكل مرسِل: الاسم والعنوان ومعرّف القائمة وعدد الرسائل وآخر موضوع وتاريخه والمجلدات وروابط إلغاء الاشتراك.",
      history: "<b>سجل إلغاء الاشتراك:</b> المرسِل والنتيجة والتاريخ لكل عملية إلغاء اشتراك.",
      kept: "<b>المرسِلون المُبقون:</b> العناوين التي اخترت البقاء مشتركًا فيها.",
      apps: "<b>تطبيقات الذكاء الاصطناعي المربوطة:</b> الاسم الذي قدّمه كل تطبيق، والعنوان الذي يعود إليه بعد أن تأذن له، ووقت ربطه وآخر استخدام له.",
      encryptedAccounts:
        "تُشفَّر صناديق البريد وبيانات الدخول والنشرات البريدية والسجل والمرسِلون المُبقون وتطبيقات الذكاء الاصطناعي المربوطة بخوارزمية AES-256-GCM باستخدام مفتاحك الخاص. ويستطيع مشغّل الخدمة أن يرى عدد صناديق البريد وتطبيقات الذكاء الاصطناعي في كل حساب، وحجم البيانات تقريبًا، وأثناء انتظار الفحص أو تشغيله: أي صندوق بريد يخصّه، وهل يشمل البريد الوارد أم كل المجلدات، وعدد الرسائل في كل مجلد؛ ومتى أُرسلت رسائل إلغاء الاشتراك من كل صندوق بريد خلال اليوم الأخير. لكنه لا يرى محتوى أي من ذلك، ولا لمن أُرسلت الرسائل.",
      encrypted:
        "تُشفَّر صناديق البريد وبيانات الدخول والنشرات البريدية والسجل والمرسِلون المُبقون وتطبيقات الذكاء الاصطناعي المربوطة بخوارزمية AES-256-GCM باستخدام مفتاح مشتق من المفتاح السري للخادم.",
      limitsAccounts:
        "تُعدّ محاولات كلمة المرور الخاطئة وطلبات الرسائل في الذاكرة لمنع إساءة الاستخدام، باستخدام بصمة مختصرة لبريدك الإلكتروني أو لعنوان شبكتك. وقد يحتفظ خادم مشغّل الخدمة أو الوكيل العكسي (reverse proxy) بسجلاته الخاصة.",
      limits:
        "تُعدّ محاولات كلمة المرور الخاطئة وطلبات الرسائل في الذاكرة لمنع إساءة الاستخدام. وقد يحتفظ خادم مشغّل الخدمة أو الوكيل العكسي (reverse proxy) بسجلاته الخاصة.",
    },
    operator: {
      title: "ما يراه مشغّل الخدمة وما لا يراه",
      key: "يُنشأ مفتاحك عند إنشاء حسابك، ولا يُفتح إلا بكلمة المرور أو برمز الاسترداد. ولا تكفي البيانات المحفوظة ولا النسخ الاحتياطية ولا أسرار الخادم لقراءته، لا لمشغّل الخدمة ولا للمطوّرين.",
      trust:
        "لكي يعمل الخادم لصالحك، عليه أن يحتفظ بكلمة المرور لحظةَ تسجيل دخولك، وبمفتاحك وبيانات دخول صندوق بريدك وترويسات الرسائل أثناء معالجة طلباتك وعمليات الفحص، وأثناء انتظار رسائل إلغاء الاشتراك لإرسالها خلال الساعة التالية. وفيما عدا ذلك يبقى مفتاحك في ملف تعريف ارتباط مشفّر في متصفحك، لا على الخادم. ومن يغيّر البرنامج العامل يستطيع التقاط البيانات في تلك اللحظات، لذا يظل عليك أن تثق بمن يشغّل هذه النسخة. والأمر نفسه ينطبق على أي خدمة يضعها مشغّل الخدمة أمامها، مثل شبكة توصيل المحتوى (CDN): فهي تنقل حركة بياناتك، بما فيها كلمة المرور، وقد تقرؤها.",
    },
    use: {
      title: "كيف تُستخدم",
      body: "تُستخدم فقط لعرض النشرات البريدية في صناديق بريدك وإلغاء اشتراكك عندما تطلب ذلك. ولا تُستخدم للإعلانات أو بناء الملفات الشخصية، ولا تُباع، ولا تُستخدم لتدريب نماذج الذكاء الاصطناعي.",
      analyticsAccounts: "ولا توجد أدوات تحليلات تابعة لجهات خارجية.",
      analytics: "ولا يحتوي Byeletter على أي أدوات تحليلات أو قياس عن بُعد.",
    },
    counting: {
      title: "إحصاء الزيارات والاستخدام",
      body: "يرى مشغّل الخدمة مجاميع يومية، مثل عدد مشاهدات الصفحة الرئيسية، ونوع المواقع التي جاء منها الزوار، والحسابات الجديدة، وصناديق البريد المضافة، وعمليات الفحص وإلغاء الاشتراك. وكل منها مجرد رقم لكل يوم، لا يُسجَّل معه أي ملف تعريف ارتباط أو عنوان IP أو مستخدم أو وقت، فلا يمكن التعرف على أحد. وتُحفظ هذه المجاميع 400 يوم.",
    },
    shared: {
      title: "مع من تُشارَك",
      provider: "<b>مزوّد بريدك،</b> لتسجيل الدخول وقراءة الترويسات وإرسال رسائل إلغاء الاشتراك.",
      oauth: "<b>Google أو Microsoft،</b> لتسجيل الدخول وتجديد الوصول، إن ربطت صندوق بريد بهذه الطريقة.",
      resend:
        "<b>Resend،</b> التي توصل رسائلنا: عنوانك والرسالة التي تؤكده، أو تعيد تعيين كلمة المرور، أو تخبرك بتغيير أمني. وتحتفظ Resend بسجلات التوصيل الخاصة بها.",
      senders:
        "<b>مرسِلو النشرات البريدية،</b> عند إلغاء اشتراكك. فطلب الإلغاء بنقرة واحدة يُطلعهم على رابط إلغاء الاشتراك وعنوان IP للخادم. ورسالة إلغاء الاشتراك تُرسل من عنوانك أنت. وإذا فتحت رابطًا بنفسك فسيرى موقع المرسِل متصفحك.",
      apps: "<b>تطبيقات الذكاء الاصطناعي التي تربطها،</b> مثل Claude. عندما تأذن لأحدها، يمكنه عرض صناديق بريدك والنشرات البريدية التي عُثر عليها (المرسِلون وعدد الرسائل وآخر موضوع وتاريخه)، وبدء الفحص، وإلغاء اشتراكك أو وضع علامات على المرسِلين. وما يقرؤه يتولاه مزوّد ذلك التطبيق وفق سياسة الخصوصية الخاصة به. ولا يحصل أبدًا على كلمات مرور بريدك ولا على محتوى رسائلك.",
      appTokensAccounts:
        "ويحتفظ التطبيق برموز تتيح له التصرف نيابةً عنك، وهي تحمل مفتاحك مختومًا بالمفتاح السري للخادم، تمامًا كملف تعريف الارتباط في متصفحك؛ وتتوقف عن العمل عندما تلغي ربط التطبيق من الإعدادات، أو تغيّر كلمة المرور، أو تسجّل الخروج من كل الأجهزة، أو بعد 30 يومًا دون استخدام.",
      appTokens:
        "ويحتفظ التطبيق برموز تتيح له التصرف نيابةً عنك؛ وتتوقف عن العمل عندما تلغي ربط التطبيق من الإعدادات، أو بعد 30 يومًا دون استخدام.",
      admin: "يستطيع كل من يملك كلمة مرور المسؤول أو مفتاح API لهذه النسخة رؤية نتائج جميع صناديق البريد فيها.",
    },
    google: {
      title: "بيانات مستخدمي Google",
      scope:
        "إذا أضفت Gmail عبر تسجيل الدخول باستخدام Google، يطلب Byeletter عنوان بريدك الإلكتروني لتحديد صندوق البريد، وصلاحية <code>https://mail.google.com/</code>، وهي الصلاحية الوحيدة التي تتيح IMAP وSMTP. وصياغة Google لهذه الصلاحية واسعة، لكن Byeletter لا يستخدمها إلا لقراءة الترويسات وإرسال رسائل إلغاء الاشتراك التي تطلبها.",
      policy:
        "يلتزم Byeletter في استخدامه للمعلومات الواردة من واجهات Google البرمجية ونقلها إلى أي تطبيق آخر بـ<link>سياسة بيانات المستخدمين في خدمات Google API</link>، بما في ذلك متطلبات الاستخدام المحدود (Limited Use).",
    },
    microsoft: {
      title: "بيانات مستخدمي Microsoft",
      body: "إذا أضفت Outlook عبر تسجيل الدخول باستخدام Microsoft، يطلب Byeletter ملفك الشخصي الأساسي وعنوان بريدك الإلكتروني لتحديد صندوق البريد، ويطلب عبر Microsoft Graph صلاحية قراءة البريد وإرساله والبقاء متصلًا. وصياغة Microsoft لصلاحية قراءة البريد واسعة، لكن Byeletter لا يطلب أبدًا إلا ترويسات الرسائل، ولا يرسل إلا رسائل إلغاء الاشتراك التي تطلبها، وتُحفظ في مجلد العناصر المرسلة لديك. أما صناديق البريد المضافة قبل الإصدار 2.0 فتستخدم IMAP وSMTP بدلًا من ذلك.",
    },
    cookies: {
      title: "ملفات تعريف الارتباط",
      intro: "لا يضع Byeletter إلا ملفات تعريف الارتباط التي يحتاج إليها ليعمل، وكلها مشفّرة ولا تستطيع البرامج النصية قراءتها، عدا ملف اختيار اللغة:",
      sessionAccounts: "<code>byeletter_session</code> يُبقيك مسجّل الدخول لمدة تصل إلى 8 ساعات، ويحمل مفتاحك.",
      session: "<code>byeletter_session</code> يُبقيك مسجّل الدخول لمدة تصل إلى 8 ساعات.",
      device:
        "<code>byeletter_device</code> يتذكّر لمدة تصل إلى 180 يومًا أنك سجّلت الدخول من هذا المتصفح، حتى لا تُقفل خارج حسابك بسبب محاولات الآخرين الخاطئة. ولا يفتح أي شيء.",
      oauthAccounts:
        "<code>byeletter_oauth</code> يُكمل تسجيل الدخول عبر Google أو Microsoft ويبقى 10 دقائق على الأكثر، ويحمل مفتاحك حتى ذلك الحين.",
      oauth: "<code>byeletter_oauth</code> يُكمل تسجيل الدخول عبر Google أو Microsoft ويبقى 10 دقائق على الأكثر.",
      lang: "<code>byeletter_lang</code> يتذكّر اللغة التي اخترتها لمدة سنة، ولا يُوضع إلا عندما تختار لغة.",
    },
    keep: {
      title: "الاحتفاظ بالبيانات وحذفها",
      body: "تُحفظ البيانات إلى أن تزيلها. وإزالة صندوق بريد تحذف بيانات دخوله ونشراته البريدية وسجل إلغاء الاشتراك الخاص به من قاعدة البيانات، وقد تبقى نسخ منها في النسخ الاحتياطية لدى مشغّل الخدمة. والفحص الكامل يستبدل نتائج النشرات البريدية لذلك الصندوق، أما فحص البريد الجديد فيضيف إليها.",
      account:
        "يمكنك حذف حسابك وكل ما فيه من الإعدادات. وإذا فقدت كلمة المرور ورمز الاسترداد معًا، فلن يتمكن أحد من فتح بياناتك، وعندها تؤدي إعادة تعيين كلمة المرور إلى محوها. وتغيير كلمة المرور أو رمز الاسترداد يشفّر بياناتك بمفتاح جديد، لكن النسخ الاحتياطية الأقدم تظل قابلة للفتح بكلمة المرور أو الرمز القديم.",
      revoke:
        "إزالة صندوق البريد لا تلغي الوصول لدى مزوّدك. في Google، أزل Byeletter من <google>الاتصالات في حسابك</google>. وفي Microsoft، استخدم <microsoft>أذونات التطبيقات في حسابك</microsoft> (أو <myapps>My Apps</myapps> لحسابات العمل). أما لدى المزوّدين الآخرين فاحذف كلمة مرور التطبيق.",
    },
    security: {
      title: "الأمان",
      accounts: "كل حساب محمي بكلمة مرور خاصة به.",
      single: "التطبيق مقفل بكلمة مرور المسؤول.",
      rest: "لا يوجد نظام آمن تمامًا، ومشغّل الخدمة مسؤول عن الخادم وأسراره وHTTPS والنسخ الاحتياطية.",
    },
    rights: {
      title: "حقوقك والتواصل",
      body: "بحسب مكان إقامتك، قد يحق لك الاطلاع على بياناتك الشخصية أو تصحيحها أو تصديرها أو حذفها. ولذلك، أو لأي سؤال عن هذه النسخة، تواصل مع مشغّل الخدمة. وتظهر أي تغييرات على هذه السياسة في هذه الصفحة مع تاريخ جديد.",
    },
  },
  terms: {
    metaTitle: "شروط الخدمة · Byeletter",
    metaDescription: "شروط استخدام Byeletter للعثور على النشرات البريدية في صناديق بريدك وإلغاء الاشتراك منها.",
    agreement: {
      title: "الاتفاق",
      body: "تنطبق هذه الشروط عند استخدامك لهذه النسخة من Byeletter، التي يشغّلها الشخص أو الجهة المستضيفة لها («مشغّل الخدمة»)، لا مطوّرو البرنامج. وإن لم توافق عليها فلا تستخدمها.",
    },
    what: {
      title: "ما يفعله Byeletter",
      body: "يعثر Byeletter على النشرات البريدية في صناديق البريد التي تربطها ويساعدك على إلغاء الاشتراك منها. وتوضح <link>سياسة الخصوصية</link> البيانات التي يتعامل معها.",
    },
    duties: {
      title: "مسؤولياتك",
      own: "لا تربط إلا صناديق البريد التي تملكها أو التي لديك إذن باستخدامها.",
      law: "التزم بالقانون وبشروط مزوّد بريدك.",
      secretsAccounts: "احفظ كلمة المرور ورمز الاسترداد في مكان آمن ولا تُطلع عليهما أحدًا، واستخدم عنوان بريدك الإلكتروني الخاص.",
      secrets: "حافظ على سرية كلمة مرور المسؤول ومفتاح API وبيانات دخول صناديق البريد.",
      abuse: "لا تستخدم Byeletter لإرسال رسائل مزعجة أو مهاجمة أنظمة أخرى أو الدخول إلى حساب شخص آخر.",
    },
    recovery: {
      title: "كلمة المرور ورمز الاسترداد",
      body: "بياناتك مقفلة بكلمة المرور ورمز الاسترداد، ولا يملكهما أحد غيرك. وإذا فقدتهما معًا ضاعت بياناتك، ولن يستطيع مشغّل الخدمة ولا المطوّرون استعادتها. وباستخدامك Byeletter فإنك تقبل هذه المخاطرة.",
    },
    acting: {
      title: "التصرف نيابةً عنك",
      body: "عندما تختار إلغاء الاشتراك، فإنك تفوّض Byeletter بالتواصل مع المرسِل نيابةً عنك، بما في ذلك إرسال رسالة من عنوانك. وكثيرًا ما يتعذّر التراجع عن إلغاء الاشتراك من داخل Byeletter: فخيار <b>التراجع</b> لا يمحو إلا سجله الخاص. لذا راجع اختيارك قبل إلغاء الاشتراك من عدة مرسِلين دفعة واحدة.",
    },
    results: {
      title: "لا ضمان للنتائج",
      body: "المرسِلون هم من يقررون الاستجابة للطلب أو لا. وقد يفوت Byeletter بعض النشرات البريدية أو يُدرج رسائل ليست نشرات، وقد يتوقف عن العمل مع مزوّد يغيّر قواعده.",
    },
    others: {
      title: "الخدمات الأخرى",
      body: "لمزوّد بريدك وللمرسِلين الذين تتواصل معهم شروطهم وسياسات الخصوصية الخاصة بهم. وByeletter غير تابع لـ Google أو Microsoft أو أي مزوّد بريد آخر، ولا يحظى بتأييد أي منها.",
    },
    license: {
      title: "ترخيص البرنامج",
      body: "برنامج Byeletter متاح بموجب <link>ترخيص MIT</link>. ولا شيء في هذه الشروط يقيّد حقوقك بموجبه.",
    },
    warranty: {
      title: "إخلاء الضمان",
      body: "يُقدَّم Byeletter «كما هو» و«حسب توفره»، دون أي ضمان من أي نوع، في الحدود التي يسمح بها القانون. ولا يوجد دعم أو توفر أو صيانة أمنية مضمونة.",
    },
    liability: {
      title: "حدود المسؤولية",
      body: "في الحدود التي يسمح بها القانون، لا يتحمل مشغّل الخدمة ولا المطوّرون المسؤولية عن أي خسارة أو ضرر ناتج عن استخدام Byeletter، بما في ذلك فقدان البريد أو فوات رسائل أو مشكلات في حساب بريدك. ولا يستبعد أي شيء هنا مسؤوليةً لا يجوز استبعادها قانونًا.",
    },
    ending: {
      title: "إنهاء الاستخدام والتغييرات والتواصل",
      accounts: "يمكنك حذف حسابك في أي وقت من الإعدادات.",
      single: "يمكنك التوقف في أي وقت بإزالة صناديق بريدك.",
      rest: "ويجوز لمشغّل الخدمة تغيير هذه النسخة أو تقييدها أو إيقافها، وتحديث هذه الشروط؛ وتظهر التغييرات في هذه الصفحة مع تاريخ جديد. ولأي سؤال، تواصل مع مشغّل الخدمة.",
    },
  },
};
