/**
 * English messages the server writes, and their Arabic. {name} stands for any text: an address,
 * a number, or the mail server's own words. See runtime.ts.
 *
 * Order matters: the first pattern that matches the whole message wins, so a specific pattern goes
 * before a general one that would also match it (e.g. "… to sign in with {provider}." before "…{origin}.").
 * Addresses, hosts and the mail server's own words are wrapped in \u2068 … \u2069 (first-strong
 * isolate), so Latin text inside an Arabic sentence keeps its own direction.
 *
 * Not here on purpose: MCP tool texts and OAuth/MCP error codes for AI apps (those stay English),
 * console logs and startup checks.
 */
export const RUNTIME_AR: readonly (readonly [string, string])[] = [
  // Session, sign-in and account
  ["Signed out. Sign in and try again.", "تم تسجيل خروجك. سجّل الدخول وحاول مرة أخرى."],
  ["Signed out", "تم تسجيل خروجك"],
  ["Locked", "التطبيق مقفل"],
  ["Invalid API key", "مفتاح API غير صالح"],
  ["Not found", "غير موجود"],
  ["Invalid request", "طلب غير صالح"],
  ["Unknown action", "إجراء غير معروف"],
  ["Open Byeletter at {origin} to sign in with {provider}.", "افتح Byeletter على \u2068{origin}\u2069 لتسجيل الدخول عبر {provider}."],
  ["Open Byeletter at {origin}.", "افتح Byeletter على \u2068{origin}\u2069."],
  ["You have been signed out. Sign in and try again.", "تم تسجيل خروجك. سجّل الدخول وحاول مرة أخرى."],
  ["You have been signed out. Sign in to Byeletter and try again.", "تم تسجيل خروجك. سجّل الدخول إلى Byeletter وحاول مرة أخرى."],
  ["Wrong email or password.", "البريد الإلكتروني أو كلمة المرور غير صحيحة."],
  ["Wrong password.", "كلمة المرور غير صحيحة."],
  ["Too many attempts. Try again in a few minutes.", "محاولات كثيرة جدًا. حاول مرة أخرى بعد بضع دقائق."],
  ["Too many emails sent. Try again in an hour.", "أُرسلت رسائل كثيرة جدًا. حاول مرة أخرى بعد ساعة."],
  ["Too many tries. Wait an hour and try again.", "محاولات كثيرة جدًا. انتظر ساعة ثم حاول مرة أخرى."],
  ["Too many at once. Try again in an hour.", "طلبات كثيرة دفعة واحدة. حاول مرة أخرى بعد ساعة."],
  ["Enter a valid email address.", "أدخل عنوان بريد إلكتروني صالحًا."],
  ["This link has expired. Sign up again to get a new one.", "انتهت صلاحية هذا الرابط. أنشئ حسابًا من جديد لتحصل على رابط جديد."],
  [
    "This link has expired or was already used. Ask for a new one.",
    "انتهت صلاحية هذا الرابط أو سبق استخدامه. اطلب رابطًا جديدًا.",
  ],
  ["Agree to the Terms of Service and Privacy Policy to continue.", "وافق على شروط الخدمة وسياسة الخصوصية للمتابعة."],
  ["This email already has an account. Sign in instead.", "يوجد حساب بهذا البريد الإلكتروني. سجّل الدخول بدلًا من ذلك."],
  ["That recovery code isn't right.", "رمز الاسترداد هذا غير صحيح."],
  ["Use a password of at least {count} characters.", "استخدم كلمة مرور لا يقل طولها عن {count} حرفًا."],
  ["That password is too long.", "كلمة المرور هذه طويلة جدًا."],
  ["Your password was reset and your saved data was erased.", "أُعيد تعيين كلمة المرور ومُحيت بياناتك المحفوظة."],
  [
    "Your password was reset with your recovery code, which has been replaced.",
    "أُعيد تعيين كلمة المرور باستخدام رمز الاسترداد، واستُبدل به رمز جديد.",
  ],
  [
    "Your password was changed and your recovery code replaced. All other sessions were signed out.",
    "تغيّرت كلمة المرور واستُبدل رمز الاسترداد. وسُجّل الخروج من كل الجلسات الأخرى.",
  ],
  [
    "Your recovery code was replaced. All other sessions were signed out.",
    "استُبدل رمز الاسترداد. وسُجّل الخروج من كل الجلسات الأخرى.",
  ],
  ["The server is busy. Try again in a moment.", "الخادم مشغول. حاول مرة أخرى بعد قليل."],
  ["The email could not be sent. Try again in a moment.", "تعذّر إرسال الرسالة. حاول مرة أخرى بعد قليل."],
  ["The email could not be sent. Try again later.", "تعذّر إرسال الرسالة. حاول مرة أخرى لاحقًا."],
  [
    "ADMIN_PASSWORD is not set on the server. Set it and restart the app.",
    "لم يُضبط ADMIN_PASSWORD على الخادم. اضبطه ثم أعد تشغيل التطبيق.",
  ],

  // Adding and keeping mailboxes
  ["Email and password are required.", "البريد الإلكتروني وكلمة المرور مطلوبان."],
  ["Enter a valid email address and password.", "أدخل عنوان بريد إلكتروني صالحًا وكلمة مرور صالحة."],
  ['Unknown provider "{id}". See GET /api/providers.', "مزوّد بريد غير معروف «\u2068{id}\u2069». راجع \u2068GET /api/providers\u2069."],
  ["Unknown provider", "مزوّد بريد غير معروف"],
  ["{provider} does not support {protocol}.", "لا يدعم {provider} بروتوكول {protocol}."],
  ["Enter a valid incoming server host and port.", "أدخل اسم خادم البريد الوارد ومنفذه بشكل صحيح."],
  [
    "No preset for this email domain. Set providerId (see GET /api/providers) or incoming server settings.",
    "لا توجد إعدادات جاهزة لنطاق هذا البريد. حدّد providerId (راجع \u2068GET /api/providers\u2069) أو أدخل إعدادات خادم البريد الوارد.",
  ],
  ["Use one of the usual {protocol} ports: {ports}.", "استخدم أحد منافذ {protocol} المعتادة: \u2068{ports}\u2069."],
  ["POP3 needs SSL/TLS.", "يتطلب POP3 اتصالًا مشفّرًا عبر SSL/TLS."],
  [
    "Server not found on the public internet. Check the host name.",
    "لم يُعثر على الخادم على الإنترنت العام. تحقّق من اسم الخادم.",
  ],
  ["{email} is already added.", "أُضيف \u2068{email}\u2069 من قبل."],
  ["You can add up to {count} mailboxes.", "الحد الأقصى لصناديق البريد التي يمكنك إضافتها هو {count}."],
  ["Label is required", "الاسم مطلوب"],
  ["Mailbox not found", "لم يُعثر على صندوق البريد"],
  ["Newsletter not found", "لم يُعثر على النشرة البريدية"],
  ["No mailboxes to scan", "لا توجد صناديق بريد لفحصها"],
  ["Unreadable mailbox", "صندوق بريد تتعذّر قراءته"],
  [
    "Saved credentials can't be decrypted (the secret changed). Remove and re-add this mailbox.",
    "يتعذّر فكّ تشفير بيانات الدخول المحفوظة (تغيّر المفتاح السري). احذف صندوق البريد هذا ثم أضفه من جديد.",
  ],
  ["All mail", "كل البريد"],
  ["Inbox", "البريد الوارد"],

  // Mail server errors (adding a mailbox, scans)
  [
    "Authentication failed. Check your username and password (many providers need an app password).",
    "فشل التحقق من الهوية. تحقّق من اسم المستخدم وكلمة المرور (يطلب كثير من مزوّدي البريد كلمة مرور للتطبيقات).",
  ],
  ["Server not found. Check the host name.", "لم يُعثر على الخادم. تحقّق من اسم الخادم."],
  ["Connection refused. Check the host and port.", "رُفض الاتصال. تحقّق من اسم الخادم والمنفذ."],
  ["Connection timed out.", "انتهت مهلة الاتصال."],
  ["The server uses a self-signed certificate.", "يستخدم الخادم شهادة موقّعة ذاتيًا."],
  ["Connection failed", "فشل الاتصال"],
  ["Unknown error", "خطأ غير معروف"],
  ["The server closed the connection.", "أغلق الخادم الاتصال."],
  ["The server sent too much data.", "أرسل الخادم بيانات أكثر من اللازم."],
  ["The server sent more messages than requested.", "أرسل الخادم رسائل أكثر مما طُلب."],
  ["The server took too long.", "استغرق الخادم وقتًا أطول من اللازم."],

  // Microsoft (Graph)
  ["This mailbox has no Microsoft sign-in.", "صندوق البريد هذا غير مرتبط بتسجيل دخول Microsoft."],
  [
    "Microsoft refused access to this mailbox. Reconnect it with Microsoft.",
    "رفضت Microsoft الوصول إلى صندوق البريد هذا. أعد ربطه عبر Microsoft.",
  ],
  [
    "This Microsoft account has no Outlook mailbox. If you sign in to Microsoft with another address, such as Gmail, add that address with its own provider instead.",
    "لا يحتوي حساب Microsoft هذا على صندوق بريد Outlook. إن كنت تسجّل الدخول إلى Microsoft بعنوان آخر، مثل Gmail، فأضف ذلك العنوان عبر مزوّده الخاص بدلًا من ذلك.",
  ],
  [
    "Microsoft didn't let Byeletter read this mailbox. For work or school accounts, your admin may need to approve Byeletter. Then reconnect this mailbox with Microsoft.",
    "لم تسمح Microsoft لـ Byeletter بقراءة صندوق البريد هذا. في حسابات العمل أو المؤسسات التعليمية، قد يلزم أن يوافق المسؤول على Byeletter. ثم أعد ربط صندوق البريد هذا عبر Microsoft.",
  ],
  [
    "Microsoft could not open this mailbox ({code}). Try again later.",
    "تعذّر على Microsoft فتح صندوق البريد هذا (\u2068{code}\u2069). حاول مرة أخرى لاحقًا.",
  ],
  ["Microsoft didn't send the email ({reason}).", "لم ترسل Microsoft الرسالة (\u2068{reason}\u2069)."],
  // Last in a list of failed tries, the full stop is dropped.
  ["Microsoft didn't send the email ({reason})", "لم ترسل Microsoft الرسالة (\u2068{reason}\u2069)"],

  // Signing in to a mail provider (Google, Microsoft)
  ["Could not reach {provider}. Try again in a moment.", "تعذّر الوصول إلى {provider}. حاول مرة أخرى بعد قليل."],
  ["{provider} sign-in is not set up on the server.", "تسجيل الدخول عبر {provider} غير مُعدّ على الخادم."],
  ["{provider} sign-in is not set up correctly on the server.", "تسجيل الدخول عبر {provider} غير مُعدّ بشكل صحيح على الخادم."],
  [
    "{provider} sign-in has expired or was revoked. Reconnect this mailbox with {provider}.",
    "انتهت صلاحية تسجيل الدخول عبر {provider} أو أُلغي. أعد ربط صندوق البريد هذا عبر {provider}.",
  ],
  ["{provider} sign-in failed ({code}).", "فشل تسجيل الدخول عبر {provider} (\u2068{code}\u2069)."],
  ["{provider} sign-in failed. Start again from Byeletter.", "فشل تسجيل الدخول عبر {provider}. ابدأ من جديد من Byeletter."],
  ["{provider} sign-in was cancelled.", "أُلغي تسجيل الدخول عبر {provider}."],
  ["{provider} did not return a valid sign-in.", "لم تُرجع {provider} تسجيل دخول صالحًا."],
  ["{provider} did not return a valid email address.", "لم تُرجع {provider} عنوان بريد إلكتروني صالحًا."],
  ["{provider} did not return a refresh token. Sign in again.", "لم تُرجع {provider} رمز تحديث. سجّل الدخول مرة أخرى."],
  ["{provider} did not return an access token.", "لم تُرجع {provider} رمز وصول."],
  ["This sign-in has expired. Start again from Byeletter.", "انتهت صلاحية عملية تسجيل الدخول هذه. ابدأ من جديد من Byeletter."],
  [
    "This sign-in has expired or was started in another browser. Start again from Byeletter.",
    "انتهت صلاحية عملية تسجيل الدخول هذه أو بدأت في متصفح آخر. ابدأ من جديد من Byeletter.",
  ],
  [
    "Byeletter was not given access to your mail. Sign in with {provider} again and allow it.",
    "لم يُمنح Byeletter إذن الوصول إلى بريدك. سجّل الدخول عبر {provider} مرة أخرى واسمح له بذلك.",
  ],
  [
    "Gmail refused the Google sign-in. Reconnect this mailbox with Google, and for Workspace accounts check that your admin allows IMAP.",
    "رفض Gmail تسجيل الدخول عبر Google. أعد ربط صندوق البريد هذا عبر Google، وفي حسابات Workspace تأكّد من أن المسؤول يسمح باستخدام IMAP.",
  ],
  [
    "Outlook refused the Microsoft sign-in. For outlook.com and hotmail.com, turn on IMAP in Outlook.com under Settings, Mail, Forwarding and IMAP. For work accounts, check that your admin allows IMAP. Then reconnect this mailbox with Microsoft.",
    "رفض Outlook تسجيل الدخول عبر Microsoft. لحسابات outlook.com وhotmail.com، فعّل IMAP في Outlook.com من الإعدادات ثم البريد ثم «إعادة التوجيه وIMAP». لحسابات العمل، تأكّد من أن المسؤول يسمح باستخدام IMAP. ثم أعد ربط صندوق البريد هذا عبر Microsoft.",
  ],
  ["This mailbox can't be reconnected with {provider}.", "لا يمكن إعادة ربط صندوق البريد هذا عبر {provider}."],
  ["That mailbox has been removed.", "حُذف صندوق البريد هذا."],
  [
    "You signed in as {email}, but this mailbox is {mailbox}.",
    "سجّلت الدخول باسم \u2068{email}\u2069، لكن صندوق البريد هذا هو \u2068{mailbox}\u2069.",
  ],
  ["Mailbox reconnected.", "أُعيد ربط صندوق البريد."],
  ["Mailbox added.", "أُضيف صندوق البريد."],
  ["Back to Byeletter", "العودة إلى Byeletter"],
  ["Continue", "متابعة"],

  // Connecting an AI app (consent page and connections list)
  [
    "This app isn't registered with Byeletter. Try connecting again from the app.",
    "هذا التطبيق غير مسجّل لدى Byeletter. حاول الربط مرة أخرى من التطبيق.",
  ],
  [
    "The app asked to send you somewhere it didn't register. Try connecting again from the app.",
    "طلب التطبيق توجيهك إلى عنوان لم يسجّله. حاول الربط مرة أخرى من التطبيق.",
  ],
  ["An AI app", "تطبيق ذكاء اصطناعي"],

  // Unsubscribe results
  ["Marked as unsubscribed.", "عُلّم على أنه أُلغي الاشتراك."],
  ["Sender accepted the request (HTTP {status}).", "قبِل المرسِل الطلب (HTTP {status})."],
  ["Sender responded with HTTP {status}", "ردّ المرسِل برمز HTTP {status}"],
  ["Unsubscribe email sent to {to}.", "أُرسلت رسالة إلغاء الاشتراك إلى \u2068{to}\u2069."],
  ["Invalid mailto address", "عنوان mailto غير صالح"],
  ["No SMTP server configured", "لم يُضبط خادم SMTP"],
  ["No usable unsubscribe method.", "لا توجد طريقة صالحة لإلغاء الاشتراك."],
  ["Finish unsubscribing by sending the email.", "أكمل إلغاء الاشتراك بإرسال الرسالة."],
  ["Finish unsubscribing on the sender's website.", "أكمل إلغاء الاشتراك من موقع المرسِل."],
  ["{errors}. Finish unsubscribing by sending the email.", "{errors}. أكمل إلغاء الاشتراك بإرسال الرسالة."],
  ["{errors}. Finish unsubscribing on the sender's website.", "{errors}. أكمل إلغاء الاشتراك من موقع المرسِل."],
  // Several tries joined with " · " (one-click, then each email address). Before "One-click: {error}"
  // and "Email: {error}", so each part gets its own pattern without running out of nesting depth.
  ["{first} · {rest}", "{first} · {rest}"],
  ["One-click: {error}", "بنقرة واحدة: {error}"],
  ["Email: {error}", "برسالة: {error}"],
  ["Refusing to connect to non-public address for {host}", "رُفض الاتصال لأن \u2068{host}\u2069 يشير إلى عنوان غير عام"],
  ["Refusing to connect to a private address", "رُفض الاتصال بعنوان خاص"],
  ["Only http(s) URLs are allowed", "يُسمح بروابط http(s) فقط"],
  ["Only the usual web ports are allowed", "يُسمح بمنافذ الويب المعتادة فقط"],
  ["Request timed out", "انتهت مهلة الطلب"],

  // Unsubscribe emails waiting to go out
  [
    "Byeletter sends at most one unsubscribe email a minute from a mailbox, {perHour} an hour and {perDay} a day, so the mail provider doesn't take it for spam.",
    "يرسل Byeletter من كل صندوق بريد رسالة إلغاء اشتراك واحدة في الدقيقة على الأكثر، وبحد أقصى {perHour} في الساعة و{perDay} في اليوم، كي لا يعدّها مزوّد البريد رسائل مزعجة.",
  ],
  ["Waiting to send the unsubscribe email. {note}", "في انتظار إرسال رسالة إلغاء الاشتراك. {note}"],
  [
    "Paused: your mail provider stopped this mailbox from sending ({message}). Sign in to your mail in a browser and follow any steps it shows to unblock sending, then press Resume. Otherwise Byeletter tries again in a day.",
    "متوقف مؤقتًا: منع مزوّد بريدك صندوق البريد هذا من الإرسال (\u2068{message}\u2069). سجّل الدخول إلى بريدك من المتصفح واتبع أي خطوات تظهر لك لرفع الحظر عن الإرسال، ثم اضغط «استئناف». وإلا فسيحاول Byeletter مرة أخرى بعد يوم.",
  ],
  // The same, after a last failed try, when the link is offered instead ("Otherwise…" cut off).
  [
    "Paused: your mail provider stopped this mailbox from sending ({message}). Sign in to your mail in a browser and follow any steps it shows to unblock sending, then press Resume. Otherwise",
    "متوقف مؤقتًا: منع مزوّد بريدك صندوق البريد هذا من الإرسال (\u2068{message}\u2069). سجّل الدخول إلى بريدك من المتصفح واتبع أي خطوات تظهر لك لرفع الحظر عن الإرسال، ثم اضغط «استئناف»",
  ],
  [
    "Paused: Byeletter couldn't sign in to send ({message}). Reconnect the mailbox, then press Resume.",
    "متوقف مؤقتًا: تعذّر على Byeletter تسجيل الدخول للإرسال (\u2068{message}\u2069). أعد ربط صندوق البريد، ثم اضغط «استئناف».",
  ],
  [
    "Paused: Byeletter couldn't sign in to send ({message}). Reconnect the mailbox, then press Resume",
    "متوقف مؤقتًا: تعذّر على Byeletter تسجيل الدخول للإرسال (\u2068{message}\u2069). أعد ربط صندوق البريد، ثم اضغط «استئناف»",
  ],
  [
    "Waiting: the mail server couldn't send right now ({message}). Byeletter tries again in 15 minutes.",
    "في الانتظار: تعذّر على خادم البريد الإرسال الآن (\u2068{message}\u2069). سيحاول Byeletter مرة أخرى بعد 15 دقيقة.",
  ],
  [
    "Waiting: the mail server couldn't send right now ({message}).",
    "في الانتظار: تعذّر على خادم البريد الإرسال الآن (\u2068{message}\u2069).",
  ],
  [
    "Waiting: the mail server couldn't send right now ({message})",
    "في الانتظار: تعذّر على خادم البريد الإرسال الآن (\u2068{message}\u2069)",
  ],
  ["it refused the last one", "رفض الرسالة السابقة"],
  ["the last try failed", "فشلت المحاولة السابقة"],
  [
    "The newsletter or mailbox is gone, so nothing was sent.",
    "لم تعد النشرة البريدية أو صندوق البريد موجودين، لذا لم يُرسَل شيء.",
  ],

  // Provider presets (names and notes in the add-mailbox form)
  ["Other (custom server)", "غير ذلك (خادم مخصص)"],
  [
    "Requires 2-Step Verification and an App Password. Enable IMAP/POP in Gmail settings.",
    "يتطلب التحقق بخطوتين وكلمة مرور للتطبيقات. فعّل IMAP/POP في إعدادات Gmail.",
  ],
  [
    "Microsoft is phasing out password (basic) auth; it only works where your account or tenant still allows it.",
    "تُوقف Microsoft تدريجيًا تسجيل الدخول بكلمة المرور (المصادقة الأساسية)؛ فهو لا يعمل إلا حيث لا يزال حسابك أو مؤسستك يسمح به.",
  ],
  ["Generate an app password in Yahoo Account Security.", "أنشئ كلمة مرور للتطبيقات من إعدادات أمان حساب Yahoo."],
  [
    "IMAP only. Use an app-specific password; the username is your iCloud address without @icloud.com.",
    "IMAP فقط. استخدم كلمة مرور خاصة بالتطبيق، واسم المستخدم هو عنوان iCloud الخاص بك من دون \u2068@icloud.com\u2069.",
  ],
  ["Generate an app password in AOL Account Security.", "أنشئ كلمة مرور للتطبيقات من إعدادات أمان حساب AOL."],
  [
    "Enable IMAP/POP access in Zoho Mail settings. EU accounts use imap.zoho.eu / pop.zoho.eu.",
    "فعّل الوصول عبر IMAP/POP في إعدادات Zoho Mail. تستخدم حسابات الاتحاد الأوروبي \u2068imap.zoho.eu / pop.zoho.eu\u2069.",
  ],
  ["Enable mail clients access and use an app password.", "فعّل الوصول من برامج البريد، واستخدم كلمة مرور للتطبيقات."],
  ["Enable POP3/IMAP access in GMX settings.", "فعّل الوصول عبر POP3/IMAP في إعدادات GMX."],
  ["Create an app password under Settings → Privacy & Security.", "أنشئ كلمة مرور للتطبيقات من الإعدادات ← الخصوصية والأمان."],
  [
    "Requires Proton Mail Bridge running on the same machine as this app. Use the Bridge-generated password.",
    "يتطلب تشغيل Proton Mail Bridge على الجهاز نفسه الذي يعمل عليه هذا التطبيق. استخدم كلمة المرور التي يولّدها Bridge.",
  ],

  // Single sentences, for messages that arrive cut or joined with others. They end in a
  // placeholder or are short, so they come after the whole messages above.
  ["Try again in a moment.", "حاول مرة أخرى بعد قليل."],
  ["Try again in a moment", "حاول مرة أخرى بعد قليل"],
  ["Try again later.", "حاول مرة أخرى لاحقًا."],
  ["Try again later", "حاول مرة أخرى لاحقًا"],
  ["Sign in again.", "سجّل الدخول مرة أخرى."],
  ["Start again from Byeletter.", "ابدأ من جديد من Byeletter."],
  ["Check the host name.", "تحقّق من اسم الخادم."],
  ["Reconnect this mailbox with {provider}.", "أعد ربط صندوق البريد هذا عبر {provider}."],
  ["Could not reach {provider}.", "تعذّر الوصول إلى {provider}."],
  ["All other sessions were signed out.", "وسُجّل الخروج من كل الجلسات الأخرى."],
];
