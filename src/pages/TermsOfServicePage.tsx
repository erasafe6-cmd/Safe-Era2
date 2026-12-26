import { ArrowRight, ArrowLeft, Globe, ShieldCheck } from 'lucide-react';
import type { AppLang } from '../i18n/types';

interface TermsOfServicePageProps {
  onNavigate: (path: string) => void;
  lang?: AppLang;
  onLangChange?: (lang: AppLang) => void;
}

export default function TermsOfServicePage({
  onNavigate,
  lang = 'ar',
  onLangChange,
}: TermsOfServicePageProps) {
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
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {isAr ? 'سياسة الخصوصية' : isFr ? 'Politique de confidentialité' : 'Privacy Policy'}
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="text-[#064E3B] underline underline-offset-4 whitespace-nowrap shrink-0"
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
          data-testid="terms-of-service-page"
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
                  ? 'الشروط العامة للاستخدام'
                  : isFr
                    ? 'Conditions générales'
                    : 'Public Terms Disclosure'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              {isAr
                ? 'الشروط والأحكام'
                : isFr
                  ? "Conditions d'utilisation"
                  : 'Terms of Service'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              {isAr
                ? 'باستخدام منصة Safe Era أو أي من أدواتها التعليمية أو البودكاست أو بوابة التحقق من الشهادات أو خدمات النشر المتصلة، فإنك توافق على هذه الشروط والأحكام.'
                : isFr
                  ? "En utilisant la plateforme Safe Era, ses outils éducatifs, son registre de vérification ou ses workflows de publication, vous acceptez les présentes conditions d'utilisation."
                  : 'By accessing or using the Safe Era Occupational Health and Safety platform, educational tools, verification registry, podcasts, or connected publishing workflows, you agree to these Terms of Service.'}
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
                ? 'لا تتضمن هذه النسخة سياسات استرداد أموال أو اختصاصاً قضائياً أو اسماً لكيان قانوني غير معتمد من المالك. يُرجى من مالك المنصة مراجعة واعتماد البنود التجارية والقانونية التفصيلية قبل النشر التجاري النهائي.'
                : isFr
                  ? "Cette version n'inclut pas de politique de remboursement, de juridiction ni d'entité juridique non approuvées. Le propriétaire doit valider les conditions commerciales et juridiques avant publication finale."
                  : 'This draft intentionally omits unapproved refund policies, governing jurisdiction, and legal entity details. The platform owner should review and approve final commercial and legal provisions before publication.'}
            </p>
          </div>

          {isAr ? (
            <div className="space-y-8 text-[15px] text-slate-700 leading-relaxed">
              <section className="space-y-3">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  01. استخدام المنصة ونطاق الخدمات
                </h2>
                <p>
                  توفر منصة Safe Era دورات تدريبية، حلقات بودكاست، ملخصات معرفية، أدوات مساعدة لتحليل المخاطر والتخطيط للسلامة، اختبارات تقييم، شهادات رقمية قابلة للتحقق، وأدوات مسار مهني للعاملين وأصحاب الأعمال في مجال السلامة والصحة المهنية (HSE).
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  02. الحسابات والأهلية والمسؤولية
                </h2>
                <ul className="list-disc pr-5 space-y-1.5 text-slate-700">
                  <li>يلتزم المستخدم بإدخال بيانات صحيحة في حسابه والحفاظ على سرية جلسة الدخول الخاصة به.</li>
                  <li>يخضع الوصول إلى لوحات الإدارة وإعدادات الناشر لصلاحيات تحقق مشددة خاصة بمالك المنصة والمشرفين المعتمدين.</li>
                </ul>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  03. المحتوى التعليمي والوصول إلى الدورات
                </h2>
                <p>
                  جميع الدورات والمواد التوعوية ومسودات خطط السلامة وتحليل المخاطر (بما في ذلك الإشارات إلى OSHA وISO 45001 وNFPA) تُقدّم لأغراض تعليمية وإرشادية فقط، ولا تُغني عن التقييم الهندسي الميداني أو تصاريح العمل القانونية أو التزامات الامتثال النظامي لجهة العمل.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  04. الشهادات وسجل التحقق
                </h2>
                <ul className="list-disc pr-5 space-y-1.5 text-slate-700">
                  <li>تصدر الشهادات وكارنيهات العضوية واستيكرات الخوذة بناءً على إتمام المتطلبات والاختبارات داخل المنصة، ويمكن التحقق من صحتها عبر بوابة التحقق.</li>
                  <li>يُحظر تزوير أو تعديل أو إساءة استخدام أي شهادة أو سجل تحقق صادر عن المنصة.</li>
                </ul>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  05. الخدمات المدفوعة (إن توفرت)
                </h2>
                <p>
                  في حال وجود مسارات أو خدمات مدفوعة داخل المنصة، يتم عرض تفاصيل السعر وطريقة السداد عند تقديم الطلب. لم تُعتمد سياسة استرداد مالية رسمية ضمن هذه الصفحة بعد، ويمكن الاستفسار عن أي طلب دفع عبر قنوات التواصل الموضحة أدناه.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  06. الاستخدام المقبول والملكية الفكرية
                </h2>
                <p>
                  تظل العلامة التجارية Safe Era والمحتوى التعليمي والحلقات الصوتية والمرئية والتصميمات والبرمجيات مملوكة للمنصة أو مرخصة لها. يُحظر نسخ المحتوى أو استخراجه آلياً دون إذن، أو محاولة الوصول غير المصرح به إلى واجهات الإدارة أو تعطيل خدمات المنصة.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  07. التواصل والدعم
                </h2>
                <p>
                  للاستفسارات المتعلقة بهذه الشروط أو بـ{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/privacy');
                    }}
                    className="text-[#064E3B] font-semibold hover:underline"
                  >
                    سياسة الخصوصية
                  </a>
                  ، يرجى التواصل عبر البريد الإلكتروني:{' '}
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
                  01. Platform Usage &amp; Scope of Services
                </h2>
                <p>
                  Safe Era provides online Occupational Health and Safety (HSE) courses, podcasts, knowledge briefs, interactive risk analysis drafts, quizzes, verifiable completion certificates, and career readiness tools.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  02. User Accounts &amp; Responsibilities
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>You are responsible for maintaining accurate account details and safeguarding your sign-in session.</li>
                  <li>Administrative and publishing routes remain restricted to verified platform owners and authorized administrators.</li>
                </ul>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  03. Educational Content &amp; Course Access
                </h2>
                <p>
                  Training modules, AI-assisted drafts, checklists, and standard references (including OSHA, ISO 45001, and NFPA) are provided strictly for educational support and do not replace site-specific engineering evaluations, permits-to-work, or employer statutory obligations.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  04. Certificates &amp; Verification Integrity
                </h2>
                <p>
                  Certificates, membership IDs, and helmet stickers are linked to verified completion records and may be checked on the verification portal. Forging, altering, or misrepresenting credentials is prohibited.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  05. Paid Services (Where Applicable)
                </h2>
                <p>
                  Where paid programs or services are offered, pricing and submission instructions are displayed at request time. No formal refund policy is published in this draft; contact support for payment inquiries.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  06. Acceptable Use &amp; Intellectual Property
                </h2>
                <p>
                  Safe Era branding, curricula, media broadcasts, and software workflows remain protected intellectual property. Scraping, disrupting services, or attempting unauthorized access to administrative APIs is prohibited.
                </p>
              </section>

              <section className="space-y-3 border-t border-slate-100 pt-8">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  07. Contact &amp; Support
                </h2>
                <p>
                  Questions about these Terms or our{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/privacy');
                    }}
                    className="text-[#064E3B] font-semibold hover:underline"
                  >
                    Privacy Policy
                  </a>{' '}
                  may be sent to{' '}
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
              className="text-slate-700 font-semibold hover:text-[#064E3B] hover:underline"
            >
              {isAr ? 'سياسة الخصوصية' : isFr ? 'Politique de confidentialité' : 'Privacy Policy'}
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/terms');
              }}
              className="text-[#064E3B] font-semibold hover:underline"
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
