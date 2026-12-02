import { COMPARISON, DEFINITION, FAQ, PROVIDERS_SUPPORTED, SITE_DESCRIPTION, SITE_TITLE, STEPS } from "@/lib/site";
import type { Shape } from "../format";

// The landing page. English for the shared facts comes from lib/site.ts, which llms.txt also uses,
// so the two can't drift apart; the Arabic follows the same order there.
export const en = {
  meta: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    ogAlt: "Byeletter: unsubscribe in one click",
    browser: "A current web browser",
  },
  signIn: "Sign in",
  hero: {
    title: "Unsubscribe from every newsletter you never read",
    lead: "Byeletter finds the newsletters in all your mailboxes and unsubscribes you in one click. Your saved data is locked with your password, so not even we can read it.",
    shotAlt: "Byeletter dashboard listing newsletters from two mailboxes with Unsubscribe buttons",
  },
  cta: {
    button: "Find my newsletters",
    note: "Free. Delete your account at any time.",
  },
  what: {
    title: "What is Byeletter?",
    body: DEFINITION,
  },
  steps: {
    title: "How do you unsubscribe from newsletters with Byeletter?",
    connect: { name: STEPS[0][0], text: STEPS[0][1] },
    see: { name: STEPS[1][0], text: STEPS[1][1] },
    unsubscribe: { name: STEPS[2][0], text: STEPS[2][1] },
  },
  manual: {
    title: "Why not unsubscribe by hand?",
    body: "Every unsubscribe link hides somewhere else, and the next mailbox has its own pile. Byeletter uses the standard behind them: Gmail <gmail>requires one-click unsubscribe</gmail> in marketing mail from bulk senders, those sending around 5,000 messages or more a day, as defined in <rfc>RFC 8058</rfc>.",
    caption: "Byeletter compared with unsubscribing by hand",
    task: "Task",
    ours: "Byeletter",
    hand: "By hand",
    finds: { what: COMPARISON[0][0], ours: COMPARISON[0][1], hand: COMPARISON[0][2] },
    bulk: { what: COMPARISON[1][0], ours: COMPARISON[1][1], hand: COMPARISON[1][2] },
    mailboxes: { what: COMPARISON[2][0], ours: COMPARISON[2][1], hand: COMPARISON[2][2] },
    counts: { what: COMPARISON[3][0], ours: COMPARISON[3][1], hand: COMPARISON[3][2] },
    record: { what: COMPARISON[4][0], ours: COMPARISON[4][1], hand: COMPARISON[4][2] },
  },
  providers: {
    title: "Which email providers does it work with?",
    body: "Byeletter works with any provider that offers IMAP or POP3, and you can connect several at once.",
    caption: "Supported email providers and how to connect them",
    provider: "Provider",
    how: "How you connect",
    google: { name: PROVIDERS_SUPPORTED[0][0], how: PROVIDERS_SUPPORTED[0][1] },
    microsoft: { name: PROVIDERS_SUPPORTED[1][0], how: PROVIDERS_SUPPORTED[1][1] },
    yahoo: { name: PROVIDERS_SUPPORTED[2][0], how: PROVIDERS_SUPPORTED[2][1] },
    icloud: { name: PROVIDERS_SUPPORTED[3][0], how: PROVIDERS_SUPPORTED[3][1] },
    others: { name: PROVIDERS_SUPPORTED[4][0], how: PROVIDERS_SUPPORTED[4][1] },
    imap: { name: PROVIDERS_SUPPORTED[5][0], how: PROVIDERS_SUPPORTED[5][1] },
  },
  privacy: {
    title: "Is Byeletter private?",
    encrypted: {
      name: "We can't read your saved data",
      text: "Your own AES-256 key locks your mailboxes, results and history. Only your password or recovery code opens it.",
    },
    headers: {
      name: "Headers only",
      text: "Scans read senders, subjects and unsubscribe links. Message bodies and attachments are never downloaded.",
    },
    noAds: {
      name: "No ads, no trackers",
      text: "Your data isn't sold, profiled or used to train AI. We count page views in total, without cookies and without identifying anyone.",
    },
    openSource: { name: "Open source", text: "Every line is public, so anyone can check how it works." },
  },
  faq: {
    title: "Questions",
    bulk: { q: FAQ[0][0], a: FAQ[0][1] },
    oneClick: { q: FAQ[1][0], a: FAQ[1][1] },
    read: { q: FAQ[2][0], a: FAQ[2][1] },
    data: { q: FAQ[3][0], a: FAQ[3][1] },
    forgot: { q: FAQ[4][0], a: FAQ[4][1] },
    stop: { q: FAQ[5][0], a: FAQ[5][1] },
    cost: { q: FAQ[6][0], a: FAQ[6][1] },
  },
  ready: "Ready for a quieter inbox?",
  updated: "Last updated <time>{date}</time>.",
  source: "Source code on GitHub",
};

export const ar: Shape<typeof en> = {
  meta: {
    title: "ألغِ اشتراكك في النشرات البريدية بنقرة واحدة | Byeletter",
    description:
      "Byeletter أداة مجانية مفتوحة المصدر لإلغاء الاشتراك في النشرات البريدية. اعثر على كل نشرة بريدية في Gmail أو Outlook أو أي صندوق بريد، وألغِ اشتراكك بنقرة واحدة.",
    ogAlt: "Byeletter: إلغاء الاشتراك بنقرة واحدة",
    browser: "متصفح ويب حديث",
  },
  signIn: "تسجيل الدخول",
  hero: {
    title: "ألغِ اشتراكك في كل نشرة بريدية لا تقرؤها",
    lead: "يعثر Byeletter على النشرات البريدية في جميع صناديق بريدك ويلغي اشتراكك منها بنقرة واحدة. وبياناتك المحفوظة مقفلة بكلمة مرورك، فلا نستطيع نحن أنفسنا قراءتها.",
    shotAlt: "لوحة تحكم Byeletter تعرض نشرات بريدية من صندوقَي بريد مع أزرار إلغاء الاشتراك",
  },
  cta: {
    button: "اعثر على نشراتي البريدية",
    note: "مجاني. ويمكنك حذف حسابك في أي وقت.",
  },
  what: {
    title: "ما هو Byeletter؟",
    body: "Byeletter أداة مجانية مفتوحة المصدر لإلغاء الاشتراك في النشرات البريدية. يتصل بصناديق بريدك عبر IMAP أو POP3 أو Microsoft Graph، ولا يقرأ إلا ترويسات الرسائل، ثم يعرض كل مرسِل يوفّر رابطًا لإلغاء الاشتراك، ويلغي اشتراكك فيما تختاره منها. وتُشفَّر البيانات المحفوظة لكل مستخدم بمفتاحه الخاص، الذي لا يفتحه إلا كلمة مروره أو رمز الاسترداد.",
  },
  steps: {
    title: "كيف تلغي اشتراكك في النشرات البريدية باستخدام Byeletter؟",
    connect: {
      name: "اربط صناديق بريدك",
      text: "سجّل الدخول عبر Google أو Microsoft حيث يتوفر ذلك، أو استخدم كلمة مرور تطبيق مع أي مزوّد يدعم IMAP أو POP3.",
    },
    see: {
      name: "شاهد كل النشرات البريدية",
      text: "يفحص Byeletter أحدث الرسائل ويعرض قائمة واحدة تجمع كل صناديق بريدك، مع عدد الرسائل التي أرسلها إليك كل مرسِل.",
    },
    unsubscribe: {
      name: "ألغِ الاشتراك",
      text: "انقر مرة واحدة على أي مرسِل، أو حدّد عدة مرسِلين وألغِ اشتراكك فيهم دفعة واحدة.",
    },
  },
  manual: {
    title: "لماذا لا تلغي الاشتراك يدويًا؟",
    body: "كل رابط لإلغاء الاشتراك مخبّأ في مكان مختلف، ولكل صندوق بريد كومته الخاصة. يعتمد Byeletter على المعيار الذي تقوم عليه هذه الروابط: إذ <gmail>تشترط Gmail إلغاء الاشتراك بنقرة واحدة</gmail> في الرسائل التسويقية من المرسِلين بالجملة، أي من يرسلون نحو 5000 رسالة أو أكثر يوميًا، وفق ما يحدده المعيار <rfc>RFC 8058</rfc>.",
    caption: "مقارنة Byeletter بإلغاء الاشتراك يدويًا",
    task: "المهمة",
    ours: "Byeletter",
    hand: "يدويًا",
    finds: { what: "يعثر لك على كل النشرات البريدية", ours: "نعم، في كل صناديق البريد", hand: "لا، عليك البحث عن كل واحدة" },
    bulk: { what: "يتعامل مع عدة مرسِلين دفعة واحدة", ours: "نعم", hand: "لا، رسالة تلو الأخرى" },
    mailboxes: { what: "عدة صناديق بريد في قائمة واحدة", ours: "نعم", hand: "لا" },
    counts: { what: "يعرض عدد الرسائل التي أرسلها كل مرسِل", ours: "نعم", hand: "لا" },
    record: { what: "يحتفظ بسجل لما ألغيت اشتراكك فيه", ours: "نعم", hand: "لا" },
  },
  providers: {
    title: "ما مزوّدو البريد الذين يعمل معهم؟",
    body: "يعمل Byeletter مع أي مزوّد يوفّر IMAP أو POP3، ويمكنك ربط عدة صناديق بريد في وقت واحد.",
    caption: "مزوّدو البريد المدعومون وطريقة ربطهم",
    provider: "المزوّد",
    how: "طريقة الربط",
    google: { name: "Gmail وGoogle Workspace", how: "تسجيل الدخول عبر Google أو كلمة مرور تطبيق" },
    microsoft: { name: "Outlook وHotmail وMicrosoft 365", how: "تسجيل الدخول عبر Microsoft، دون الحاجة إلى إعداد IMAP" },
    yahoo: { name: "Yahoo وAOL", how: "كلمة مرور تطبيق" },
    icloud: { name: "iCloud", how: "كلمة مرور خاصة بالتطبيق" },
    others: { name: "Fastmail وZoho وYandex وGMX وMail.com", how: "كلمة مرور تطبيق، أو كلمة المرور العادية حيث يُسمح بذلك" },
    imap: { name: "أي خادم IMAP أو POP3 آخر", how: "كلمة المرور وإعدادات الخادم" },
  },
  privacy: {
    title: "هل Byeletter يحفظ خصوصيتي؟",
    encrypted: {
      name: "لا نستطيع قراءة بياناتك المحفوظة",
      text: "مفتاح AES-256 الخاص بك يقفل صناديق بريدك ونتائجك وسجلك، ولا يفتحه إلا كلمة مرورك أو رمز الاسترداد.",
    },
    headers: {
      name: "الترويسات فقط",
      text: "يقرأ الفحص المرسِلين والمواضيع وروابط إلغاء الاشتراك، ولا تُنزَّل نصوص الرسائل ولا مرفقاتها أبدًا.",
    },
    noAds: {
      name: "بلا إعلانات ولا أدوات تتبّع",
      text: "لا تُباع بياناتك، ولا يُبنى منها ملف شخصي عنك، ولا تُستخدم لتدريب الذكاء الاصطناعي. ونحصي مشاهدات الصفحات إجمالًا فقط، دون ملفات تعريف ارتباط ودون التعرف على أي شخص.",
    },
    openSource: { name: "مفتوح المصدر", text: "كل سطر من الشيفرة متاح للجميع، فيستطيع أي شخص التحقق من طريقة عمله." },
  },
  faq: {
    title: "أسئلة شائعة",
    bulk: {
      q: "كيف ألغي اشتراكي في عدة نشرات بريدية دفعة واحدة؟",
      a: "اربط صندوق بريدك، ودع Byeletter يفحصه، ثم حدّد المرسِلين الذين لم تعد تريدهم واختر «إلغاء الاشتراك من المحدد». سيتواصل Byeletter بعدها مع كل مرسِل نيابةً عنك. أما المرسِل الذي لا يوفّر إلا صفحة ويب فيُعلَّم حتى تُكمل الإلغاء هناك.",
    },
    oneClick: {
      q: "كيف يعمل إلغاء الاشتراك بنقرة واحدة؟",
      a: "تحمل كثير من النشرات البريدية ترويسة List-Unsubscribe فيها عنوان للإلغاء بنقرة واحدة، يحدده المعيار RFC 8058. يرسل Byeletter الطلب إلى ذلك العنوان. وإن لم يوجد، يرسل رسالة إلغاء الاشتراك الخاصة بالمرسِل من عنوانك، أو يعطيك الرابط.",
    },
    read: {
      q: "هل يستطيع Byeletter قراءة رسائلي؟",
      a: "يقرأ الترويسات فقط: المرسِل والموضوع والتاريخ وروابط إلغاء الاشتراك، ولا يطلب غيرها. ولا ينزّل أبدًا نصوص الرسائل أو مرفقاتها، ويفتح صندوق بريدك للقراءة فقط، فلا يُنقل شيء ولا يُغيَّر ولا يُحذف.",
    },
    data: {
      q: "هل تستطيعون رؤية بياناتي؟",
      a: "لا نرى ما هو محفوظ. فمفتاحك مقفل بكلمة مرورك التي لا نحفظها. لكن أثناء تشغيل الفحص أو إلغاء الاشتراك، يحتاج الخادم إلى استخدام بيانات دخول صندوق بريدك والترويسات في الذاكرة، ويمكن نظريًا للشركة التي تنقل حركة بياناتنا أن ترى ما ترسله. أما البيانات المحفوظة فهي مشفّرة دائمًا.",
    },
    forgot: {
      q: "ماذا لو نسيت كلمة المرور؟",
      a: "استخدم رمز الاسترداد الذي تحصل عليه عند إنشاء حسابك. فبدون كلمة المرور والرمز معًا لا يستطيع أحد فتح بياناتك، وستبدأ من جديد بحساب فارغ.",
    },
    stop: {
      q: "هل سيوقف إلغاء الاشتراك الرسائل فورًا؟",
      a: "غالبًا نعم، لكن القرار للمرسِل. تطلب Gmail من المرسِلين بالجملة تنفيذ الطلبات خلال 48 ساعة. أما المرسِلون الذين يتجاهلون الطلبات فالأفضل حظرهم أو الإبلاغ عنهم كرسائل مزعجة في تطبيق بريدك.",
    },
    cost: { q: "كم يكلّف Byeletter؟", a: "لا شيء. Byeletter مجاني، وشيفرته المصدرية متاحة للجميع بموجب ترخيص MIT." },
  },
  ready: "مستعد لبريد وارد أكثر هدوءًا؟",
  updated: "آخر تحديث: <time>{date}</time>.",
  source: "الشيفرة المصدرية على GitHub",
};
