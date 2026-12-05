import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { isRunningInIframe, type ParsedAuthError } from '../lib/firebase';

export interface ProfileRegistrationDraft {
  fullName: string;
  specialty: string;
}

interface AuthModalProps {
  open: boolean;
  signingIn: boolean;
  errorInfo: ParsedAuthError | null;
  onClose: () => void;
  onGooglePopupSignIn: (draft: ProfileRegistrationDraft) => Promise<void>;
  onGoogleRedirectSignIn: (draft: ProfileRegistrationDraft) => Promise<void>;
}

const SPECIALTY_OPTIONS = [
  'السلامة والصحة المهنية (HSE)',
  'مهندس سلامة مواقع وإنشاءات',
  'أخصائي سلامة مصانع ومنشآت صناعية',
  'مسؤول طوارئ وإطفاء',
  'مشرف موقع / مدير مشروع',
  'متدرب / باحث عن التأهيل المهني',
];

export function AuthModal({
  open,
  signingIn,
  errorInfo,
  onClose,
  onGooglePopupSignIn,
  onGoogleRedirectSignIn,
}: AuthModalProps) {
  const [fullName, setFullName] = useState('');
  const [specialty, setSpecialty] = useState(SPECIALTY_OPTIONS[0]);
  const inIframe = isRunningInIframe();
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (signingIn) return;
    await onGooglePopupSignIn({
      fullName: fullName.trim(),
      specialty: specialty.trim() || SPECIALTY_OPTIONS[0],
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl my-8">
        {/* Header */}
        <div className="bg-[#0F172A] text-white px-6 py-5 flex items-start justify-between gap-4 border-b border-[#C59B38]/40">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E5C158]">
              <ShieldCheck className="w-4 h-4" />
              <span>بوابة الأعضاء والتسجيل المعتمد</span>
            </div>
            <h2 id="auth-modal-title" className="text-lg font-bold text-white">
              تسجيل الدخول أو إنشاء حساب في Safe Era
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={signingIn}
            aria-label="إغلاق نافذة التسجيل"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            سجّل بحساب Google لتفعيل حسابك فوراً وحفظ اختباراتك، شهاداتك المعتمدة، كارنيه
            الاعتماد، والمواد العلمية القابلة للتحميل.
          </p>

          <div className="space-y-3 bg-[#F6F7F8] border border-slate-200 rounded-xl p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <UserPlus className="w-3.5 h-3.5 text-[#064E3B]" />
              <span>بيانات الملف المهني (اختياري عند التسجيل الجديد)</span>
            </div>

            <div>
              <label
                htmlFor="auth-full-name"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                الاسم الكامل كما سيظهر في الشهادة والكارنيه
              </label>
              <input
                id="auth-full-name"
                type="text"
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: م. محمد أحمد علي (أو يُؤخذ من Google)"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#064E3B]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-specialty"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                التخصص المهني
              </label>
              <select
                id="auth-specialty"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#064E3B]"
              >
                {SPECIALTY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {errorInfo && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3">
              <div className="flex items-start gap-2 text-xs text-red-800 leading-relaxed">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">تعذر إتمام التسجيل بالنافذة المنبثقة</div>
                  <p className="mt-0.5">{errorInfo.message}</p>
                </div>
              </div>

              {errorInfo.needsNewTabOrRedirect && (
                <div className="flex flex-col gap-2 pt-1">
                  {inIframe ? (
                    <a
                      href={currentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full px-4 py-2.5 rounded-lg bg-[#0F172A] text-[#E5C158] border border-[#C59B38] text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>فتح المنصة في تبويب مستقل لإتمام التسجيل</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={() =>
                        void onGoogleRedirectSignIn({
                          fullName: fullName.trim(),
                          specialty: specialty.trim() || SPECIALTY_OPTIONS[0],
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-lg bg-[#0F172A] text-[#E5C158] border border-[#C59B38] text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>التسجيل عبر إعادة التوجيه الآمن (Redirect)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={signingIn}
            className="w-full px-5 py-3 rounded-xl bg-[#064E3B] text-white text-sm font-bold hover:bg-[#047857] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5"
          >
            {signingIn ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جارٍ فتح نافذة Google واختيار الحساب...</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>المتابعة والتسجيل بحساب Google</span>
              </>
            )}
          </button>

          {inIframe && !errorInfo && (
            <div className="text-center pt-1">
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-[#064E3B]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>هل يحجب المتصفح النافذة المنبثقة؟ افتح المنصة في تبويب مستقل</span>
              </a>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
