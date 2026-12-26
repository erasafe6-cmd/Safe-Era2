import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  Printer,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { sanitizeMemberId, sanitizeCertificateId } from '../utils/memberDirectory';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';

interface EmployerVerificationPortalProps {
  onNavigate: (path: string) => void;
}

const MEMBERSHIP_TITLE_AR: Record<string, string> = {
  'Safety Learner': 'متعلم سلامة',
  'Certified Professional': 'محترف معتمد',
  'Safety Expert': 'خبير سلامة',
};

const STATUS_AR: Record<string, string> = {
  active: 'نشط',
  inactive: 'غير نشط',
  suspended: 'معلّق',
  expired: 'منتهي الصلاحية',
  revoked: 'ملغى',
  pending: 'قيد المراجعة',
  verified: 'موثّقة',
};

const LEVEL_AR: Record<string, string> = {
  professional: 'احترافي',
  expert: 'خبير',
  foundational: 'تأسيسي',
  beginner: 'تأسيسي',
};

const MONTH_AR: Record<string, string> = {
  january: 'يناير',
  february: 'فبراير',
  march: 'مارس',
  april: 'أبريل',
  may: 'مايو',
  june: 'يونيو',
  july: 'يوليو',
  august: 'أغسطس',
  september: 'سبتمبر',
  october: 'أكتوبر',
  november: 'نوفمبر',
  december: 'ديسمبر',
};

function translateValue(map: Record<string, string>, val?: string, fallback = '—'): string {
  if (!val) return fallback;
  return map[val] || map[val.trim().toLowerCase()] || val;
}

function translateDateLabel(value?: string): string {
  if (!value) return '—';
  let out = value;
  for (const [en, ar] of Object.entries(MONTH_AR)) {
    out = out.replace(new RegExp(`\\b${en}\\b`, 'gi'), ar);
  }
  return out;
}

function translateHoursLabel(hours?: string): string {
  if (!hours) return '—';
  return hours.replace(/\bHours\b/gi, 'ساعة').replace(/\bHour\b/gi, 'ساعة');
}

export default function EmployerVerificationPortal({ onNavigate }: EmployerVerificationPortalProps) {
  const [searchType, setSearchType] = useState<'member' | 'certificate'>('member');
  const [queryInput, setQueryInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [searchPerformed, setSearchPerformed] = useState<boolean>(false);

  const [foundMember, setFoundMember] = useState<any>(null);
  const [foundCertificate, setFoundCertificate] = useState<any>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = queryInput.trim();
    if (!raw) return;

    setLoading(true);
    setSearchPerformed(true);
    setFoundMember(null);
    setFoundCertificate(null);

    try {
      if (searchType === 'member') {
        const cleanMemberId = sanitizeMemberId(raw);
        if (cleanMemberId) {
          const memberSnap = await getDoc(doc(db, 'members', cleanMemberId));
          if (memberSnap.exists()) {
            setFoundMember({ id: memberSnap.id, ...memberSnap.data() });
          }
        }
      } else {
        const cleanCertId = sanitizeCertificateId(raw);
        if (cleanCertId) {
          const certSnap = await getDoc(doc(db, 'certificates', cleanCertId));
          if (certSnap.exists()) {
            setFoundCertificate({ id: certSnap.id, ...certSnap.data() });
          }
        }
      }
    } catch (err) {
      console.warn('Employer verification lookup error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800 w-full">
        <div className="max-w-7xl w-full mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2 sm:gap-2.5 text-right cursor-pointer min-w-0 shrink"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border border-amber-400/30 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-white leading-tight truncate">
                <span className="sm:hidden">تحقق Safe Era</span>
                <span className="hidden sm:inline">بوابة تحقق أصحاب الأعمال — Safe Era</span>
              </div>
              <div className="hidden sm:block text-[11px] text-slate-400 leading-tight truncate">
                السجل الرسمي لتدقيق الشهادات والأعضاء
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/employer')}
              className="px-2.5 sm:px-3 py-1.5 min-h-[40px] sm:min-h-0 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-[11px] sm:text-xs font-bold text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="sm:hidden">الأعمال</span>
              <span className="hidden sm:inline">بوابة أصحاب الأعمال</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/talent')}
              className="hidden sm:inline-flex px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              دليل الكفاءات
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-2.5 sm:px-3.5 py-1.5 min-h-[40px] sm:min-h-0 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-[11px] sm:text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">الرئيسية</span>
              <span className="hidden sm:inline">الصفحة الرئيسية</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8 flex-1">
        {/* Banner Hero */}
        <div className="rounded-2xl bg-gradient-to-l from-[#0F2420] via-[#111C2E] to-[#0F172A] border border-slate-800 p-6 sm:p-8 shadow-2xl text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            <span>بوابة التحقق الرسمية لأصحاب الأعمال والمدققين</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            التحقق الفوري من الشهادات والعضويات
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl mx-auto leading-relaxed">
            تحقق فورياً من الأعضاء الرسميين في أكاديمية Safe Era وحاملي الشهادات المعتمدة. أدخل رقم العضوية أو رقم الشهادة أدناه.
          </p>
        </div>

        {/* Search Form Card */}
        <div className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex items-center justify-center gap-2 bg-slate-900 border border-slate-800 p-1.5 rounded-xl max-w-xs mx-auto">
            <button
              type="button"
              onClick={() => {
                setSearchType('member');
                setSearchPerformed(false);
                setQueryInput('');
              }}
              className={`flex-1 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                searchType === 'member'
                  ? 'bg-[#0B5D4B] text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              التحقق من عضو
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchType('certificate');
                setSearchPerformed(false);
                setQueryInput('');
              }}
              className={`flex-1 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                searchType === 'certificate'
                  ? 'bg-[#0B5D4B] text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              التحقق من شهادة
            </button>
          </div>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative w-full">
              <Search className="w-5 h-5 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                dir="auto"
                required
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder={
                  searchType === 'member'
                    ? 'أدخل رقم العضوية (مثال: SE-123456)'
                    : 'أدخل رقم الشهادة أو الرقم التسلسلي'
                }
                className={`w-full bg-slate-900 border border-slate-700 rounded-xl pr-12 pl-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#0B5D4B] placeholder:font-sans placeholder:text-xs sm:placeholder:text-sm ${
                  queryInput ? 'font-mono' : 'font-sans'
                }`}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-sm font-bold text-white shrink-0 cursor-pointer shadow-md disabled:opacity-50 transition-colors"
            >
              {loading ? 'جارٍ التحقق...' : 'تحقق من السجل'}
            </button>
          </form>
        </div>

        {/* Search Result Display */}
        {searchPerformed && !loading && (
          <div className="space-y-6">
            {searchType === 'member' ? (
              foundMember ? (
                /* MEMBER FOUND */
                <div className="rounded-2xl bg-[#111C2E] border-2 border-emerald-500/50 p-6 sm:p-8 shadow-2xl space-y-6">
                  <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
                    <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                      <CheckCircle2 className="w-6 h-6" />
                    </span>
                    <div>
                      <div className="text-xs font-bold text-emerald-400">
                        تم العثور على سجل عضو موثّق
                      </div>
                      <div className="text-sm font-medium text-slate-300">
                        السجل الرسمي لأكاديمية Safe Era
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                    <img
                      src={foundMember.profilePhoto || foundMember.photoUrl || '/assets/aistudio/logo_b3db4c48.png'}
                      alt={foundMember.memberName}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/assets/aistudio/logo_b3db4c48.png';
                      }}
                      className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-400 shadow-lg bg-slate-900"
                    />
                    <div className="space-y-2 text-center sm:text-right flex-1">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold">
                          {translateValue(MEMBERSHIP_TITLE_AR, foundMember.membershipLevel, 'محترف معتمد')}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                          الحالة: {translateValue(STATUS_AR, foundMember.status, 'نشط')}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-200 text-xs">
                          المعرّف:{' '}
                          <span dir="ltr" className="font-mono">
                            {foundMember.memberId}
                          </span>
                        </span>
                      </div>
                      <h2 className="text-2xl font-extrabold text-white">{foundMember.memberName}</h2>
                      <div className="text-xs text-slate-300 flex flex-wrap items-center justify-center sm:justify-start gap-4">
                        <span>عضو منذ: <strong>{foundMember.memberSince || '2026'}</strong></span>
                        <span>الشهادات: <strong>{foundMember.certificateCount || 0}</strong></span>
                        <span>الاستيكرات المكتسبة: <strong>{foundMember.stickerCount || 0} / 9</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/profile/${encodeURIComponent(foundMember.memberId)}`)}
                      className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-emerald-400" />
                      <span>فتح الملف الشخصي العام</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/member/${encodeURIComponent(foundMember.memberId)}`)}
                      className="px-4 py-2.5 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>فتح صفحة التحقق</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* INVALID MEMBER */
                <div className="rounded-2xl bg-[#111C2E] border-2 border-rose-500/40 p-8 text-center space-y-3 shadow-xl">
                  <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
                  <div className="text-lg font-bold text-white">عضوية غير صالحة</div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    لم يتم العثور على عضو نشط أو مسجل مطابق للمعرّف <strong className="text-rose-400 font-mono" dir="ltr">{queryInput}</strong> في قاعدة بيانات Safe Era.
                  </p>
                </div>
              )
            ) : foundCertificate ? (
              /* CERTIFICATE FOUND */
              <div className="rounded-2xl bg-[#111C2E] border-2 border-emerald-500/50 p-6 sm:p-8 shadow-2xl space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
                  <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <CheckCircle2 className="w-6 h-6" />
                  </span>
                  <div>
                    <div className="text-xs font-bold text-emerald-400">
                      تم العثور على سجل شهادة موثّقة
                    </div>
                    <div className="text-sm font-medium text-slate-300">
                      الاعتماد الرسمي لأكاديمية Safe Era
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                      {translateValue(STATUS_AR, foundCertificate.verificationStatus, 'موثّقة')}
                    </span>
                    <span className="text-xs font-mono text-slate-400" dir="ltr">{foundCertificate.certificateId}</span>
                  </div>
                  <h2 className="text-2xl font-extrabold text-white">{foundCertificate.courseName}</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                    <div className="bg-slate-900 p-3 rounded-xl">
                      <span className="text-slate-500 block text-[10px]">تاريخ الإتمام</span>
                      <strong className="text-white">{translateDateLabel(foundCertificate.completionDate)}</strong>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-xl">
                      <span className="text-slate-500 block text-[10px]">ساعات التدريب</span>
                      <strong className="text-emerald-300">{translateHoursLabel(foundCertificate.trainingHours)}</strong>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-xl">
                      <span className="text-slate-500 block text-[10px]">درجة التقييم</span>
                      <strong className="text-amber-300">
                        {foundCertificate.assessmentScore ? `⭐ ${foundCertificate.assessmentScore}` : '—'}
                      </strong>
                    </div>
                    <div className="bg-slate-900 p-3 rounded-xl">
                      <span className="text-slate-500 block text-[10px]">المستوى</span>
                      <strong className="text-white">{translateValue(LEVEL_AR, foundCertificate.certificateLevel, 'احترافي')}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/certificate/${encodeURIComponent(foundCertificate.certificateId || foundCertificate.id)}`)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <BadgeCheck className="w-4 h-4 text-emerald-400" />
                    <span>فتح صفحة التحقق من الشهادة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/certificate-generator/${encodeURIComponent(foundCertificate.certificateId || foundCertificate.id)}`)}
                    className="px-4 py-2.5 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>فتح الشهادة PDF</span>
                  </button>
                </div>
              </div>
            ) : (
              /* INVALID CERTIFICATE */
              <div className="rounded-2xl bg-[#111C2E] border-2 border-rose-500/40 p-8 text-center space-y-3 shadow-xl">
                <XCircle className="w-12 h-12 text-rose-500 mx-auto" />
                <div className="text-lg font-bold text-white">شهادة غير صالحة</div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  لم يتم العثور على شهادة رسمية مطابقة للمعرّف <strong className="text-rose-400 font-mono" dir="ltr">{queryInput}</strong> في قاعدة بيانات Safe Era.
                </p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
