import type { Shape } from "../format";

export const en = {
  meta: "Settings · Byeletter",
  title: "Settings",
  ai: {
    title: "AI apps",
    text: "Let Claude or another AI app with MCP connectors scan your mailboxes, list newsletters and unsubscribe for you. It never sees your mail passwords or the contents of your emails.",
    loading: "Loading…",
    needsUrl: "To connect AI apps, the server needs <code>APP_URL</code> set to its https address.",
    address: "Connector address",
    copyLabel: "Copy connector address",
    copied: "Copied",
    copy: "Copy",
    /** Claude's own menu names stay in English; {path} joins them with `arrow`. */
    howTo:
      "In Claude, open {path}, paste this address, then click <b>Connect</b> and allow access here. Other apps that support remote MCP servers work the same way.",
    arrow: " → ",
    connected: "connected {when}",
    lastUsed: "last used {when}",
    disconnect: "Disconnect",
    confirmDisconnect: "Disconnect {client}? It will no longer be able to use Byeletter.",
  },
  account: {
    newCode: "Your new recovery code",
    newCodeText: "Your data has a new key. All your other sessions are signed out.",
    currentPassword: "Current password",
    changePassword: "Change password",
    changePasswordText: "Encrypts your data with a new key, gives you a new recovery code, and signs out your other sessions.",
    recoveryCode: "Recovery code",
    recoveryCodeText: "Get a new code if you lost the old one. Your data gets a new key, and your other sessions are signed out.",
    newRecoveryCode: "Get a new recovery code",
    signOutEverywhere: "Sign out everywhere",
    signOutEverywhereText: "Ends every session on every device, including this one.",
    deleteAccount: "Delete account",
    deleteAccountText:
      "Permanently deletes your account, mailboxes, newsletters and history. To revoke access at Google or Microsoft too, remove Byeletter in your account there.",
    deleteButton: "Delete my account",
    confirmDelete: "Delete your account and all its data? This can't be undone.",
  },
};

export const ar: Shape<typeof en> = {
  meta: "الإعدادات · Byeletter",
  title: "الإعدادات",
  ai: {
    title: "تطبيقات الذكاء الاصطناعي",
    text: "اسمح لـ Claude أو لأي تطبيق ذكاء اصطناعي يدعم موصلات MCP بفحص صناديق بريدك وعرض النشرات البريدية وإلغاء الاشتراك نيابةً عنك. لن يرى أبدًا كلمات مرور بريدك ولا محتوى رسائلك.",
    loading: "جارٍ التحميل…",
    needsUrl: "لربط تطبيقات الذكاء الاصطناعي، يجب ضبط <code>APP_URL</code> على الخادم بعنوانه الذي يبدأ بـ https.",
    address: "عنوان الموصل",
    copyLabel: "نسخ عنوان الموصل",
    copied: "تم النسخ",
    copy: "نسخ",
    howTo:
      "في Claude، افتح {path} (الإعدادات ← الموصلات ← إضافة موصل مخصص)، والصق هذا العنوان، ثم انقر <b>Connect</b> (ربط) واسمح بالوصول هنا. وتعمل التطبيقات الأخرى التي تدعم خوادم MCP البعيدة بالطريقة نفسها.",
    arrow: " ← ",
    connected: "رُبط {when}",
    lastUsed: "آخر استخدام {when}",
    disconnect: "إلغاء الربط",
    confirmDisconnect: "هل تريد إلغاء ربط ⁨{client}⁩؟ لن يتمكن بعد ذلك من استخدام Byeletter.",
  },
  account: {
    newCode: "رمز الاسترداد الجديد",
    newCodeText: "أصبح لبياناتك مفتاح جديد، وسُجّل خروجك من جميع جلساتك الأخرى.",
    currentPassword: "كلمة المرور الحالية",
    changePassword: "تغيير كلمة المرور",
    changePasswordText: "يشفّر بياناتك بمفتاح جديد، ويمنحك رمز استرداد جديدًا، ويسجّل خروجك من جلساتك الأخرى.",
    recoveryCode: "رمز الاسترداد",
    recoveryCodeText: "احصل على رمز جديد إذا فقدت الرمز القديم. ستحصل بياناتك على مفتاح جديد، وسيُسجَّل خروجك من جلساتك الأخرى.",
    newRecoveryCode: "احصل على رمز استرداد جديد",
    signOutEverywhere: "تسجيل الخروج من كل مكان",
    signOutEverywhereText: "ينهي كل الجلسات على كل الأجهزة، بما فيها هذه الجلسة.",
    deleteAccount: "حذف الحساب",
    deleteAccountText:
      "يحذف حسابك وصناديق البريد والنشرات البريدية والسجل نهائيًا. ولإلغاء الوصول لدى Google أو Microsoft أيضًا، أزِل Byeletter من حسابك هناك.",
    deleteButton: "احذف حسابي",
    confirmDelete: "هل تريد حذف حسابك وكل بياناته؟ لا يمكن التراجع عن ذلك.",
  },
};
