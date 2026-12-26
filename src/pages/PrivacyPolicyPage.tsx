import { ArrowRight, ArrowLeft, ExternalLink, Globe, ShieldCheck } from 'lucide-react';
import type { AppLang } from '../i18n/types';

interface PrivacyPolicyPageProps {
  onNavigate: (path: string) => void;
  lang?: AppLang;
  onLangChange?: (lang: AppLang) => void;
}

export default function PrivacyPolicyPage({
  onNavigate,
  lang = 'ar',
  onLangChange,
}: PrivacyPolicyPageProps) {
  const isRtl = lang === 'ar';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const isAr = lang === 'ar';
  const isFr = lang === 'fr';

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={lang}
      className={`min-h-screen bg-[#F6F7F8] text-[#111827] flex flex-col ${
        isAr ? "font-['IBM_Plex_Sans_Arabic','Plus_Jakarta_Sans',sans-serif]" : "font-['Plus_Jakarta_Sans',sans-serif]"
      }`}
    >
      {/* Clean Responsive Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 w-full">
        <div className="max-w-5xl w-full mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-6 min-w-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#064E3B] min-h-[40px]"
          >
            <BackIcon className="w-4 h-4 text-[#064E3B] shrink-0" />
            <span className="ltr-inline">Safe Era</span>
          </a>

          <nav
            aria-label={isAr ? 'روابط قانونية' : 'Legal navigation'}
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600"
          >
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy');
              }}
              className="text-[#064E3B] underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {isAr ? 'سياسة الخصوصية' : isFr ? 'Politique de confidentialité' : 'Privacy Policy'}
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {isAr ? 'الشروط والأحكام' : isFr ? "Conditions d'utilisation" : 'Terms of Service'}
            </a>
            <a
              href="/verify"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/verify');
              }}
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {isAr ? 'بوابة التحقق' : isFr ? 'Vérification' : 'Credential Verification'}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onLangChange && (
              <button
                type="button"
                onClick={() => onLangChange(isAr ? 'en' : isFr ? 'ar' : 'fr')}
                aria-label={isAr ? 'تغيير اللغة' : 'Switch language'}
                className="inline-flex items-center gap-1 px-2.5 py-2 min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Globe className="w-3.5 h-3.5 text-[#064E3B]" />
                <span>{lang.toUpperCase()}</span>
              </button>
            )}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="px-3 sm:px-4 py-2 min-h-[40px] inline-flex items-center rounded-lg bg-[#064E3B] hover:bg-[#047857] text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {isAr ? 'الرئيسية' : isFr ? 'Accueil' : 'Return to Home'}
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl w-full mx-auto px-3 sm:px-6 py-8 sm:py-12 flex-1 min-w-0">
        <article
          data-testid="privacy-policy-page"
          className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-10 space-y-8 sm:space-y-10 shadow-xs min-w-0 break-words"
        >
          {/* Editorial Title Block */}
          <header className="space-y-4 border-b border-slate-200 pb-6 sm:pb-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="text-[#064E3B] font-semibold">
                {isAr
                  ? 'منصة Safe Era للسلامة والصحة المهنية'
                  : 'Safe Era Occupational Safety Platform'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isAr
                  ? 'إفصاح قانوني عام'
                  : isFr
                    ? 'Notice légale publique'
                    : 'Public Legal Disclosure'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              {isAr
                ? 'سياسة الخصوصية'
                : isFr
                  ? 'Politique de confidentialité'
                  : 'Privacy Policy'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              {isAr
                ? 'توضح هذه السياسة كيف تتعامل منصة Safe Era مع بيانات حسابات المستخدمين، وسجلات التدريب والشهادات، والملفات المرفوعة، وصلاحيات الربط المصرح بها مع منصات النشر الخارجية ضمن خدمات السلامة والصحة المهنية (HSE).'
                : isFr
                  ? 'Cette politique explique comment Safe Era traite les informations de compte, les dossiers de formation, les fichiers importés et les intégrations sociales autorisées.'
                  : 'This Privacy Policy describes how Safe Era handles user account information, training and certification records, uploaded files, and authorized third-party publishing integrations across our Occupational Health and Safety (HSE) platform.'}
            </p>
          </header>

          {/* Owner Legal Review Notice (No Fabricated Claims) */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs sm:text-sm text-amber-950 leading-relaxed space-y-1">
            <div className="font-bold">
              {isAr
                ? 'ملاحظة للمراجعة قبل النشر النهائي'
                : isFr
                  ? 'Note de révision juridique'
                  : 'Notice for Owner Legal Review'}
            </div>
            <p>
              {isAr
                ? 'تصف هذه الصفحة الممارسات التقنية الفعلية للمنصة فقط دون إضافة التزامات غير معتمدة. يُرجى من مالك المنصة مراجعة وإضافة البيانات القانونية الرسمية إن وجدت (اسم الكيان القانوني، الاختصاص القضائي، مدد الاحتفاظ المحددة بالسجلات، وتاريخ السريان المعتمد).'
                : isFr
                  ? "Cette page décrit uniquement les pratiques techniques réelles de la plateforme. Le propriétaire doit compléter l'entité juridique, la juridiction, les durées de conservation et la date d'effet approuvée."
                  : 'This page reflects the platform’s actual technical practices without unverified regulatory certifications or fabricated timelines. The platform owner should review and add any formal legal entity details, governing jurisdiction, specific retention schedules, and approved effective date.'}
            </p>
          </div>

          {isAr ? (
            <div className="space-y-8 text-[15px] text-slate-700 leading-relaxed">
              <section className="space-y-3">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  01. الحسابات وبيانات الملف الشخصي
                </h2>
                <p>
                  عند تسجيل الدخول عبر Google (باستخدام Firebase Authentication)، تجمع المنصة البيانات الأساسية اللازمة لتشغيل حسابك وإصدار شهاداتك:
                </p>
                <ul className="list-disc pr-5 space-y-1.5 text-slate-700">
                  <li>
                    <strong>بيانات الهوية:</strong> الاسم الظاهر، البريد الإلكتروني الموثق، رابط الصورة الشخصية، ومعرّف المستخدم في Firebase (<span className="font-mono text-xs" dir="ltr">uid</span>).
                  </li>
                  <li>
                    <strong>بيانات الملف المهني والوظيفي (اختياري):</strong> الخبرة المهنية، السيرة الذاتية، وإعدادات إظهار الملف الشخصي التي يختار المستخدم إدخالها في مركز المسار المهني.
                  </li>
                </ul>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  02. تقدم التعلّم والشهادات والملفات المرفوعة
                </h2>
                <ul className="list-disc pr-5 space-y-1.5 text-slate-700">
                  <li>
                    <strong>سجلات التدريب:</strong> الدورات المسجل بها، سجلات الاستماع، نتائج الاختبارات، وإنجازات استيكرات خوذة السلامة.
                  </li>
                  <li>
                    <strong>الشهادات والتحقق:</strong> الشهادات الصادرة وأكواد التحقق المرتبطة بها لإتاحة فحص صحتها عبر بوابة التحقق لأصحاب الأعمال.
                  </li>
                  <li>
                    <strong>الملفات المرفوعة:</strong> الصور أو المستندات أو الملفات الصوتية التي يقوم المستخدم أو مدير المنصة برفعها طوعاً لاستخدامها داخل حسابه أو داخل استوديو المحتوى.
                  </li>
                </ul>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  03. التحليلات وبيانات الاستخدام
                </h2>
                <p>
                  تستخدم المنصة سجلات تشغيلية أساسية داخل قاعدة البيانات (مثل إحصائيات المنصة العامة، سجل إكمال الدورات، وسجلات الأخطاء التقنية) بهدف تشغيل الخدمات وتحسين استقرارها. لا تبيع المنصة بيانات المستخدمين الشخصية لأي طرف ثالث ولا تستخدمها لأغراض الإعلان الخارجي.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  04. التكامل مع المنصات الخارجية والنشر المصرح به
                </h2>
                <p>
                  يوفر مركز إعدادات الناشر إمكانية ربط قنوات نشر خارجية بموافقة صريحة من مالك المنصة فقط:
                </p>
                <ul className="list-disc pr-5 space-y-1.5 text-slate-700">
                  <li>
                    <strong>YouTube (YouTube Data API v3 / Google OAuth):</strong> لنشر فيديوهات التوعية وحلقات البودكاست التعليمية الخاصة بالسلامة المهنية على القناة المصرح بها فقط.
                  </li>
                  <li>
                    <strong>Facebook (Meta Graph API):</strong> لنشر الملخصات التوعوية وروابط المقالات والبودكاست على الصفحة المصرح بها فقط.
                  </li>
                  <li>
                    <strong>TikTok (Content Posting API v2):</strong> لرفع ونشر المقاطع التعليمية القصيرة وفق إعدادات الخصوصية التي يختارها المالك.
                  </li>
                  <li>
                    <strong>تغذية RSS للبودكاست:</strong> توفر تغذية عامة (<span className="font-mono text-xs" dir="ltr">/podcast/rss.xml</span>) لمزامنة الحلقات مع تطبيقات البودكاست.
                  </li>
                </ul>
                <p>
                  يخضع استخدام بيانات Google APIs لـ{' '}
                  <a
                    href="https://developers.google.com/terms/api-services-user-data-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#064E3B] font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    <span>سياسة بيانات مستخدمي خدمات Google API</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  ، ويتم تشفير رموز الوصول (<span className="font-mono text-xs" dir="ltr">OAuth tokens</span>) على الخادم باستخدام <span className="font-mono text-xs" dir="ltr">AES-256-GCM</span> وعدم إظهارها كنص واضح في واجهة المتصفح.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  05. الاحتفاظ بالبيانات وإلغاء الربط والتواصل
                </h2>
                <p>
                  تُحتفظ بسجلات الحساب والشهادات طالما استمر الحساب نشطاً أو كانت الحاجة قائمة لدعم التحقق من الشهادات الصادرة، ولم تُحدَّد مدة رقمية ثابتة للحذف التلقائي بانتظار اعتماد المالك لسياسة الاحتفاظ الرسمية. يمكن فصل القنوات الخارجية وإلغاء صلاحياتها في أي وقت من إعدادات الناشر أو من إعدادات الأمان في حسابك لدى Google أو Meta أو TikTok.
                </p>
                <p>
                  لطلب الاستفسار عن بياناتك أو تعديلها أو حذفها، يمكنك التواصل مع إدارة المنصة عبر البريد الإلكتروني:{' '}
                  <a
                    href="mailto:erasafe6@gmail.com"
                    className="text-[#064E3B] font-semibold hover:underline ltr-inline break-all"
                  >
                    erasafe6@gmail.com
                  </a>
                  .
                </p>
              </section>
            </div>
          ) : (
            <div className="space-y-8 text-[15px] text-slate-700 leading-relaxed">
              <section className="space-y-3">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  01. Accounts &amp; Profile Information
                </h2>
                <p>
                  When you sign in using Google Authentication (via Firebase Authentication), Safe Era collects basic account profile fields needed to operate your account and issue credentials:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>
                    <strong>Identity Details:</strong> Display name, verified email address, profile photo URL, and Firebase unique identifier (<span className="font-mono text-xs">uid</span>).
                  </li>
                  <li>
                    <strong>Career &amp; Resume Details (Optional):</strong> Work experience, resume content, and visibility preferences submitted voluntarily inside the Career Center.
                  </li>
                </ul>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  02. Learning Progress, Certificates &amp; Uploaded Files
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>
                    <strong>Training Records:</strong> Course enrollments, listening logs, quiz scores, and helmet safety sticker achievements.
                  </li>
                  <li>
                    <strong>Certificates &amp; Verification:</strong> Issued certificates and verification identifiers so employers can validate credentials on the verification portal.
                  </li>
                  <li>
                    <strong>Uploaded Files:</strong> Images, documents, or media uploaded voluntarily by users or administrators for profiles or studio publishing workflows.
                  </li>
                </ul>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  03. Analytics &amp; Platform Usage Data
                </h2>
                <p>
                  Safe Era stores essential operational metrics (such as aggregate platform counters, course completion logs, and technical diagnostics) to operate and stabilize the service. We do not sell personal user data to third parties or broker social API credentials.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  04. Third-Party Integrations &amp; Connected Social Channels
                </h2>
                <p>
                  Authorized administrators may connect external publishing channels with explicit OAuth consent: YouTube (Data API v3), Facebook (Meta Graph API), TikTok (Content Posting API v2), and the public Podcast RSS feed (<span className="font-mono text-xs">/podcast/rss.xml</span>). Safe Era&apos;s use of information received from Google APIs adheres to the{' '}
                  <a
                    href="https://developers.google.com/terms/api-services-user-data-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#064E3B] font-semibold hover:underline inline-flex items-center gap-1"
                  >
                    <span>Google API Services User Data Policy</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  . Stored OAuth tokens are encrypted at rest on the server using <span className="font-mono text-xs">AES-256-GCM</span> and are never exposed in plaintext to client browser code.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  05. Data Retention, Revocation &amp; Contact
                </h2>
                <p>
                  Account and credential records are maintained while accounts remain active or verification records are needed; a formal owner-approved retention schedule has not yet been published. You can disconnect social channels inside Publisher Settings or revoke permissions in your Google, Meta, or TikTok account settings. For inquiries or deletion requests, contact{' '}
                  <a
                    href="mailto:erasafe6@gmail.com"
                    className="text-[#064E3B] font-semibold hover:underline break-all"
                  >
                    erasafe6@gmail.com
                  </a>
                  .
                </p>
              </section>
            </div>
          )}
        </article>
      </main>

      {/* Clean Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 px-4 sm:px-6 w-full">
        <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-[#064E3B] shrink-0" />
            <span>
              {isAr
                ? 'منصة Safe Era — السلامة والصحة المهنية وسجل التحقق'
                : 'Safe Era — Occupational Safety & Health Academy & Registry'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/privacy');
              }}
              className="text-[#064E3B] font-semibold hover:underline"
            >
              {isAr ? 'سياسة الخصوصية' : isFr ? 'Politique de confidentialité' : 'Privacy Policy'}
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="text-slate-700 font-semibold hover:text-[#064E3B] hover:underline"
            >
              {isAr ? 'الشروط والأحكام' : isFr ? "Conditions d'utilisation" : 'Terms of Service'}
            </a>
            <a
              href="/verify"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/verify');
              }}
              className="text-slate-700 font-semibold hover:text-[#064E3B] hover:underline"
            >
              {isAr ? 'بوابة التحقق' : isFr ? 'Vérification' : 'Verification Portal'}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
