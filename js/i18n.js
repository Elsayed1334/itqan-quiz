/* إتقان Quiz — طبقة اللغة: تبديل عربي/إنجليزي للواجهة (RTL/LTR) مع قاموس ترجمة للنصوص الثابتة */
(function () {
  const KEY = 'eq-lang';
  let lang = 'ar';
  try { lang = localStorage.getItem(KEY) || 'ar'; } catch (e) { }

  // قاموس: النص العربي كما يظهر → الإنجليزية
  const D = {
    'الرئيسية': 'Home', 'تدريب': 'Practice', 'تحدّي': 'Challenge', 'الترتيب': 'Ranking', 'حسابي': 'Account',
    'إتقان Quiz': 'Itqan Quiz', 'جاهز تختبر مستواك؟': 'Ready to test yourself?',
    'بنك أسئلة تدريبية بأسلوب امتحانات IFRS و SOCPA، امتحانات شاملة، وتحدّي مباشر مع زملائك.':
      'A bank of practice questions in the style of IFRS and SOCPA exams, full mocks, and head-to-head challenges.',
    'ابدأ التدريب': 'Start practice', 'تحدّي صاحبك': 'Challenge a friend',
    'سؤال مؤلَّف': 'authored questions', 'سؤال حلّيته': 'solved', 'نقطة': 'points', 'يوم متواصل': 'day streak',
    'الدورات التدريبية والملفات': 'Practice sessions & files',
    'دورات تدريبية بنمط الامتحان، مع مسائل طويلة وملفات Word و Excel للتحميل.':
      'exam-style sessions with long cases and Word/Excel downloads.',
    'امتحانات شاملة': 'Full mock exams',
    'امتحانات جاهزة بنفس أسلوب الامتحان: ٢٥ سؤال و٤٥ دقيقة، ونتيجة بتفصيل كل معيار.':
      'Ready mocks in exam style: 25 questions, 45 minutes, with a per-topic breakdown.',
    'كل الامتحانات': 'All mocks', 'امتحان سريع IFRS': 'Quick IFRS mock',
    'تطبيق أندرويد': 'Android app',
    'نفس المحتوى داخل تطبيق مستقل، ويشتغل حتى بدون إنترنت بعد أول فتح.':
      'The same content in a standalone app that also works offline after the first open.',
    'تحميل التطبيق (APK)': 'Download the app (APK)',
    'آيفون: افتح الموقع من Safari ثم زر المشاركة ← إضافة إلى الشاشة الرئيسية.':
      'iPhone: open the site in Safari, tap Share, then Add to Home Screen.',
    'عن الأسئلة:': 'About the questions:',
    'التدريب حسب المعيار': 'Practice by topic',
    'اختار المسار، بعدين المعيار، وابدأ ١٠ أسئلة أو المعيار كله.': 'Pick a track, then a topic, and start 10 questions or the whole topic.',
    'الدورات التدريبية': 'Practice sessions',
    'لوحة ترتيب ودّية': 'Friendly leaderboard', 'اليوم': 'Today', 'هذا الأسبوع': 'This week', 'أفضلي': 'My best',
    'ابدأ تحدّي اليوم': 'Start today’s challenge', 'ابدأ تحدّي الأسبوع': 'Start this week’s challenge',
    'تحدّي بين الزوار': 'Challenge other visitors', 'اعمل تحدّي جديد': 'Create a challenge', 'المسار': 'Track',
    'مختلط (IFRS + SOCPA)': 'Mixed (IFRS + SOCPA)', 'إنشاء كود تحدّي': 'Create a challenge code',
    'عندك كود؟': 'Have a code?', 'كود التحدّي': 'Challenge code', 'دخول التحدّي': 'Join the challenge',
    'تم إنشاء التحدّي': 'Challenge created', 'ابعت الكود أو الرابط لصاحبك': 'Send the code or link to your friend',
    'مشاركة الرابط': 'Share link', 'نسخ الرابط': 'Copy link', 'ابدأ أنت الأول (١٠ أسئلة)': 'You go first (10 questions)',
    'خروج': 'Exit', '← خروج': '← Exit', '→ الدورات': '→ Sessions',
    'أسئلة تدريبية بأسلوب الامتحان — من تأليف إتقان Quiz.': 'Practice questions in exam style — authored by Itqan Quiz.',
    'ملف Excel فيه خلايا إدخال وصيغ تتحقق من الحل تلقائياً.': 'The Excel file has input cells and formulas that check your answers automatically.', 'التالي': 'Next', 'تخطي': 'Skip', 'إنهاء وعرض النتيجة': 'Finish and see result',
    'الرئيسية': 'Home', 'إعادة': 'Retry', 'مراجعة الأسئلة': 'Review answers',
    'نتيجتك': 'Your score', 'الوقت': 'Time', 'ممتاز، نتيجة قوية': 'Excellent result',
    'جيد جدًا': 'Very good', 'مقبول، كمّل تدريب': 'Fair, keep practising', 'محتاج مراجعة': 'Needs review',
    'الاسم (يظهر للمنافسين)': 'Name (visible to others)', 'حفظ الاسم': 'Save name',
    'حساب بالإيميل (اختياري)': 'Email account (optional)', 'دخول': 'Sign in', 'حساب جديد': 'Sign up',
    'الإيميل': 'Email', 'كلمة المرور': 'Password', 'تسجيل الدخول': 'Sign in', 'إنشاء الحساب': 'Create account',
    'نسيت كلمة المرور': 'Forgot password', 'مزامنة تقدّمي': 'Sync my progress', 'تسجيل خروج': 'Sign out',
    'إرسال رابط تأكيد الإيميل': 'Send verification email',
    'حساب شبكة إتقان': 'Itqan network account', 'حساب شبكة إتقان (اختياري)': 'Itqan network account (optional)',
    'حساب واحد لكل شبكة إتقان': 'One account for the whole Itqan network',
    'اختياري — تقدر تفضل ضيف. الضيف بيحفظ تقدّمه على الجهاز.': 'Optional — you can stay a guest; a guest keeps progress on this device.',
    'الدخول بحساب Google': 'Continue with Google',
    'الدخول بحساب إتقان IFRS': 'Sign in with your Itqan IFRS account',
    'المتابعة كضيف — من غير تسجيل': 'Continue as guest — no sign-up',
    'تمام، أنت داخل كضيف — تقدّمك محفوظ على الجهاز ده': 'You are in as a guest — progress is saved on this device',
    'نفس حسابك على إتقان IFRS — من غير ما تكتبه تاني.': 'Your Itqan IFRS account, without typing it again.',
    'أسرع طريقة لو حسابك على إتقان IFRS معمول بـ Google.': 'Fastest if your Itqan IFRS account uses Google.',
    'حساب واحد، تقدّمك يتزامن مع كل أجهزتك، ونفس الحساب يفتح': 'One account syncs your progress across devices and opens',
    'الدورات': 'Sessions', 'تدريب على الأسئلة': 'Practise questions', 'المسائل والحلول': 'Cases & solutions',
    'تحميل Word': 'Download Word', 'تحميل Excel': 'Download Excel', 'المطلوب:': 'Required:', 'إظهار الحل': 'Show solution',
    'الحل:': 'Solution:', 'المعطيات:': 'Given:', 'النتيجة': 'Result', 'محسوب': 'calculated', 'معطى (عدّله)': 'input (editable)',
    'الترتيب': 'Ranking', 'الاسم': 'Name', 'النتيجة': 'Score',
    'امتحانات السنين': 'Past papers', 'امتحان كامل': 'Full timed exam', 'شوف الحل': 'Show the answer',
    'سؤال بسؤال + شوف الحل': 'Question by question', 'المسائل': 'Cases',
    'كل دورة بتفتح كامتحان كامل بعدّاد، وبعد التسليم بتشوف الإجابة الصح وشرحها لكل سؤال. وتقدر تمشي سؤال بسؤال مع زرار «شوف الحل».':
      'Every session opens as a full timed exam; after you submit you see the correct answer and its explanation for each question. You can also go question by question with a Show the answer button.',
    'الأسئلة مؤلَّفة على نمط الدورات — ليست الأوراق الرسمية ولا منقولة من ACCA أو SOCPA.':
      'Questions are authored in the style of past sessions — not official papers and not copied from ACCA or SOCPA.',
    'دورات IFRS و SOCPA من ٢٠٢١ لـ ٢٠٢٥ كامتحان كامل بعدّاد، وبعد التسليم حل كل سؤال بشرحه.':
      'IFRS and SOCPA sessions from 2021 to 2025 as full timed exams, with every answer explained after you submit.',
    'افتح امتحانات السنين': 'Open past papers'
  };

  function translateText(txt) {
    const s = txt.trim();
    if (!s) return null;
    if (D[s]) return D[s];
    // أنماط شائعة
    let m = s.match(/^(\d+)\s*سؤال$/); if (m) return m[1] + ' questions';
    m = s.match(/^(\d+)\s*موضوع$/); if (m) return m[1] + ' topics';
    m = s.match(/^(\d+)\s*مسألة طويلة$/); if (m) return m[1] + ' long cases';
    m = s.match(/^(\d+)\s*سؤال اختيار$/); if (m) return m[1] + ' MCQs';
    m = s.match(/^(\d+)\s*دورة تدريبية/); if (m) return m[1] + ' practice sessions';
    return null;
  }

  function apply(root) {
    if (lang !== 'en') return;
    const walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(n => {
      const tr = translateText(n.nodeValue);
      if (tr) n.nodeValue = tr;
    });
  }

  function setLang(l) {
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { }
    document.documentElement.lang = l === 'en' ? 'en' : 'ar';
    document.documentElement.dir = l === 'en' ? 'ltr' : 'rtl';
    const btn = document.getElementById('lang-btn');
    if (btn) btn.textContent = l === 'en' ? 'العربية' : 'English';
    if (l === 'en') apply(document.body);
    if (window.EQ_ONLANG) window.EQ_ONLANG(l);
  }

  function boot() {
    const btn = document.getElementById('lang-btn');
    if (btn) {
      btn.textContent = lang === 'en' ? 'العربية' : 'English';
      btn.addEventListener('click', () => setLang(lang === 'en' ? 'ar' : 'en'));
    }
    document.documentElement.lang = lang === 'en' ? 'en' : 'ar';
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    if (lang === 'en') setTimeout(() => apply(document.body), 60);
    // ترجمة تلقائية بعد كل إعادة رسم
    const obs = new MutationObserver(() => { if (lang === 'en') apply(document.getElementById('view') || document.body); });
    obs.observe(document.getElementById('view') || document.body, { childList: true, subtree: true });
  }

  window.EQ_I18N = { get lang() { return lang; }, setLang, apply, t: translateText, D };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
