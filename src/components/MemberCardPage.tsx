import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  Printer,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import {
  db,
  isUserAdmin,
  serverTimestamp,
  type User,
} from '../lib/firebase';
import type { MemberRecord, MemberStatus, UserProfile } from '../types/platform';
import { IdCardFrontEngine } from './IdCardFrontEngine';
import { IdCardBackEngine } from './IdCardBackEngine';
import { buildMemberVerifyUrl } from '../config/site.config';
import {
  downloadCustomIdCardBackPng,
  downloadCustomIdCardFrontAndBackPdf,
  downloadCustomIdCardFrontPng,
} from '../utils/membershipCardRenderer';
import { sanitizeMemberId } from '../utils/memberDirectory';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import { normalizeEarnedStickerKeys } from '../services/stickerAssetService';
import { AccountHeaderNav, type AccountNavItem } from './AccountHeaderNav';

interface MemberCardPageProps {
  memberId: string;
  user: User | null;
  onNavigate: (path: string) => void;
  onSignInPrompt: () => void;
}

const MEMBERSHIP_TITLE_AR: Record<string, string> = {
  'Safety Learner': 'متعلم سلامة',
  'Certified Professional': 'محترف معتمد',
  'Safety Expert': 'خبير سلامة',
};

const MEMBER_STATUS_AR: Record<string, string> = {
  active: 'نشط',
  inactive: 'غير نشط',
  suspended: 'معلّق',
  expired: 'منتهي الصلاحية',
  revoked: 'ملغى',
  pending: 'قيد المراجعة',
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

function translateMembershipTitle(title: string): string {
  return MEMBERSHIP_TITLE_AR[title] || title;
}

function translateMemberStatus(status?: string | null): string {
  if (!status) return '—';
  return MEMBER_STATUS_AR[status.trim().toLowerCase()] || status;
}

function translateDateLabel(value?: string | null): string {
  if (!value) return '—';
  let out = value;
  for (const [en, ar] of Object.entries(MONTH_AR)) {
    out = out.replace(new RegExp(`\\b${en}\\b`, 'gi'), ar);
  }
  return out;
}

export function MemberCardPage({
  memberId,
  user,
  onNavigate,
  onSignInPrompt,
}: MemberCardPageProps) {
  const cleanId = sanitizeMemberId(memberId);
  const [member, setMember] = useState<MemberRecord | null>(null);
  const [ownerPhotoUrl, setOwnerPhotoUrl] = useState<string | null>(null);
  const [stickerKeys, setStickerKeys] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [exporting, setExporting] = useState<'front_png' | 'back_png' | 'pdf' | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const admin = isUserAdmin(user);

  useEffect(() => {
    if (!user?.uid) {
      setOwnerPhotoUrl(null);
      return;
    }
    const unsubUser = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          const uData = snap.data() as Partial<UserProfile>;
          setOwnerPhotoUrl(uData.photoUrl ? String(uData.photoUrl) : null);
        } else {
          setOwnerPhotoUrl(null);
        }
      },
      () => {},
    );
    return () => unsubUser();
  }, [user?.uid]);

  useEffect(() => {
    if (!cleanId) {
      setMember(null);
      setStickerKeys(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const unsubMember = onSnapshot(
      doc(db, 'members', cleanId),
      (snap) => {
        if (snap.exists()) {
          setMember(snap.data() as MemberRecord);
        } else {
          setMember(null);
        }
        setLoading(false);
      },
      (err) => {
        setErrorMsg(err.message || 'تعذّر تحميل بطاقة العضوية من السجل.');
        setLoading(false);
      },
    );
    const unsubStickers = onSnapshot(
      doc(db, 'stickers', cleanId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { earned?: unknown };
          setStickerKeys(normalizeEarnedStickerKeys(data.earned));
        } else {
          setStickerKeys(null);
        }
      },
      () => {},
    );
    return () => {
      unsubMember();
      unsubStickers();
    };
  }, [cleanId]);

  const storedLocalPhoto = (() => {
    if (!user) return null;
    try {
      return localStorage.getItem('safe_era_user_photo');
    } catch {
      return null;
    }
  })();

  const isOwnerOfCard = Boolean(user && member && (!member.userId || member.userId === user.uid));
  const resolvedMemberPhoto =
    member?.profilePhoto ||
    member?.photoUrl ||
    (isOwnerOfCard ? ownerPhotoUrl || storedLocalPhoto || user?.photoURL || null : null);

  useEffect(() => {
    if (
      !cleanId ||
      !member ||
      !user ||
      member.userId !== user.uid ||
      member.profilePhoto ||
      !resolvedMemberPhoto ||
      resolvedMemberPhoto.length > 250000
    ) {
      return;
    }
    void updateDoc(doc(db, 'members', cleanId), {
      profilePhoto: resolvedMemberPhoto,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }, [cleanId, member, user, resolvedMemberPhoto]);

  const resolvedStickerKeys =
    stickerKeys ?? normalizeEarnedStickerKeys(member?.earnedStickerIds ?? []);
  const unifiedMembershipLevel = resolveMembershipLevelFromStickers(
    resolvedStickerKeys.length,
  ).title;

  async function handleDownload(kind: 'front_png' | 'back_png' | 'pdf') {
    if (!member) return;
    setExporting(kind);
    const frontInput = {
      member_name: member.memberName,
      member_id: member.memberId,
      member_since: member.memberSince,
      membership_level: unifiedMembershipLevel,
      status: member.status,
      photo_url: resolvedMemberPhoto,
    };
    const backInput = {
      member_id: member.memberId,
      membership_level: unifiedMembershipLevel,
      issue_date: member.issueDate,
      status: member.status,
    };

    try {
      if (kind === 'front_png') {
        await downloadCustomIdCardFrontPng(frontInput);
      } else if (kind === 'back_png') {
        await downloadCustomIdCardBackPng(backInput);
      } else {
        await downloadCustomIdCardFrontAndBackPdf(frontInput, backInput);
      }
    } finally {
      setExporting(null);
    }
  }

  function handlePrintCard() {
    document.body.setAttribute('data-print-target', 'idcard');
    const cleanup = () => {
      document.body.removeAttribute('data-print-target');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  }

  async function handleAdminStatusChange(nextStatus: MemberStatus) {
    if (!admin || !member) return;
    setUpdatingStatus(true);
    try {
      await updateDoc(doc(db, 'members', member.memberId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذّر تحديث الحالة.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  const cardNavItems: AccountNavItem[] = [
    {
      id: 'member-card',
      label: 'بطاقة العضوية',
      onClick: () => onNavigate(`/member-card/${encodeURIComponent(cleanId)}`),
      active: true,
      pin: true,
      className:
        'px-3 py-2 rounded-lg border border-[#0B5D4B]/40 bg-[#0B5D4B]/10 text-[#0B5D4B] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer',
    },
    {
      id: 'verify-page',
      label: 'صفحة التحقق العامة',
      onClick: () => onNavigate(`/member/${encodeURIComponent(cleanId)}`),
      icon: <ExternalLink className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-2 rounded-lg border border-[#0B5D4B] text-[#0B5D4B] text-xs font-semibold hover:bg-[#0B5D4B]/5 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer',
    },
    {
      id: 'home',
      label: 'العودة إلى المنصة',
      onClick: () => onNavigate('/'),
      pin: 'end',
      icon: <ArrowRight className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer',
    },
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F7F8] text-[#111827] flex flex-col">
      {/* Top Institutional Navigation Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-slate-900 font-bold text-right min-w-0 shrink md:shrink-0 cursor-pointer"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-8 h-8 rounded object-cover shrink-0"
            />
            <span className="truncate">أكاديمية Safe Era</span>
          </button>

          <AccountHeaderNav
            items={cardNavItems}
            dir="rtl"
            theme="light"
            ariaLabel="تنقل بطاقة العضوية"
          />
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 flex-1 space-y-6">
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
            <Loader2 className="w-7 h-7 animate-spin text-[#0B5D4B]" />
            <p className="text-sm font-medium text-center">
              جارٍ تحميل بطاقة عضوية Safe Era (
              <span dir="ltr" className="font-mono font-bold">
                {cleanId}
              </span>
              )...
            </p>
          </div>
        ) : !member ? (
          <div className="bg-white border border-red-200 rounded-xl p-8 sm:p-10 text-center space-y-4 max-w-2xl mx-auto">
            <XCircle className="w-10 h-10 text-red-600 mx-auto" />
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-slate-900">سجل العضوية غير موجود</h1>
              <p className="text-sm text-slate-600">
                لا توجد بطاقة عضوية مسجّلة في السجل لرقم العضوية{' '}
                <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                  {cleanId}
                </span>
                .
              </p>
              {errorMsg && <p className="text-xs text-red-600 pt-1">{errorMsg}</p>}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {!user ? (
                <button
                  type="button"
                  onClick={onSignInPrompt}
                  className="px-4 py-2.5 rounded-lg bg-[#0B5D4B] text-white text-xs font-bold hover:bg-[#094a3c] cursor-pointer"
                >
                  سجّل الدخول لمزامنة العضوية
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                العودة إلى الرئيسية
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Member Card Header & Export Toolbar */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 no-print">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0B5D4B]">
                  <ShieldCheck className="w-4 h-4 text-[#C89B3C] shrink-0" />
                  <span>بطاقة العضوية الرسمية من Safe Era · 9 سم × 6 سم</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  {member.memberName}
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    {member.memberId}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0B5D4B]">
                    {translateMembershipTitle(unifiedMembershipLevel)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-bold inline-flex items-center gap-1 ${
                      member.status === 'Active'
                        ? 'text-emerald-700'
                        : member.status === 'Suspended'
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {member.status === 'Active' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{translateMemberStatus(member.status)}</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => void handleDownload('front_png')}
                  className="px-3.5 py-2.5 rounded-lg border border-[#0B5D4B] text-[#0B5D4B] hover:bg-[#0B5D4B]/5 dark:border-[#C89B3C] dark:bg-[#C89B3C] dark:text-slate-950 dark:hover:bg-[#b5892f] text-xs font-bold disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>{exporting === 'front_png' ? 'جارٍ التصدير...' : 'تنزيل الوجه الأمامي PNG'}</span>
                </button>
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => void handleDownload('back_png')}
                  className="px-3.5 py-2.5 rounded-lg border border-[#0B5D4B] text-[#0B5D4B] hover:bg-[#0B5D4B]/5 dark:border-[#C89B3C] dark:bg-[#C89B3C] dark:text-slate-950 dark:hover:bg-[#b5892f] text-xs font-bold disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>{exporting === 'back_png' ? 'جارٍ التصدير...' : 'تنزيل الوجه الخلفي PNG'}</span>
                </button>
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={() => void handleDownload('pdf')}
                  className="px-4 py-2.5 rounded-lg bg-[#C89B3C] text-slate-950 text-xs font-bold hover:bg-[#b5892f] disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>{exporting === 'pdf' ? 'جارٍ إنشاء PDF...' : 'تنزيل ملف PDF (الوجهين)'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintCard}
                  className="px-3.5 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>طباعة بطاقة العضوية</span>
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-xs no-print">
                {errorMsg}
              </div>
            )}

            {/* Admin Real-Time Status Control */}
            {admin && (
              <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 no-print">
                <div className="text-xs font-semibold text-slate-700">
                  التحكم الفوري في حالة العضوية (يحدّث الوجه الأمامي والخلفي وصفحة التحقق العامة مباشرة):
                </div>
                <div className="flex items-center gap-2">
                  {(['Active', 'Inactive', 'Suspended'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={updatingStatus || member.status === st}
                      onClick={() => void handleAdminStatusChange(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        member.status === st
                          ? 'bg-[#0B5D4B] text-white border-[#0B5D4B]'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {translateMemberStatus(st)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Dual 9cm x 6cm Card Stage */}
            <div className="grid lg:grid-cols-2 gap-6 print-idcard-container">
              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs no-print">
                  <span className="font-bold text-slate-900">الوجه الأمامي · القالب المعتمد</span>
                  <span className="font-mono-num text-slate-500">9 سم × 6 سم</span>
                </div>
                <div className="bg-slate-950 rounded-xl p-4 sm:p-5 flex justify-center border border-slate-800 print-idcard-box min-w-0 overflow-hidden">
                  <div dir="ltr" className="w-full max-w-[540px]">
                    <IdCardFrontEngine
                      fitContainer
                      data={{
                        member_name: member.memberName,
                        member_id: member.memberId,
                        member_since: member.memberSince,
                        membership_level: unifiedMembershipLevel,
                        status: member.status,
                        photo_url: resolvedMemberPhoto,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs no-print">
                  <span className="font-bold text-slate-900 shrink-0">
                    الوجه الخلفي · رمز QR والتحقق المباشر
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono-num text-slate-500 truncate max-w-[160px] sm:max-w-[260px]"
                    title={buildMemberVerifyUrl(member.memberId)}
                  >
                    {buildMemberVerifyUrl(member.memberId)}
                  </span>
                </div>
                <div className="bg-slate-950 rounded-xl p-4 sm:p-5 flex justify-center border border-slate-800 print-idcard-box min-w-0 overflow-hidden">
                  <div dir="ltr" className="w-full max-w-[540px]">
                    <IdCardBackEngine
                      fitContainer
                      data={{
                        member_id: member.memberId,
                        membership_level: unifiedMembershipLevel,
                        issue_date: member.issueDate,
                        status: member.status,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Summary Metadata Strip */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs no-print">
              <div>
                <div className="text-slate-500 font-medium">عضو منذ</div>
                <div className="text-sm font-bold text-slate-900 font-mono-num mt-0.5">
                  {member.memberSince}
                </div>
              </div>
              <div>
                <div className="text-slate-500 font-medium">تاريخ الإصدار</div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {translateDateLabel(member.issueDate)}
                </div>
              </div>
              <div>
                <div className="text-slate-500 font-medium">الشهادات المكتسبة</div>
                <div className="text-sm font-bold text-[#0B5D4B] font-mono-num mt-0.5">
                  {member.certificateCount}
                </div>
              </div>
              <div>
                <div className="text-slate-500 font-medium">استيكرات المهارات المكتسبة</div>
                <div className="text-sm font-bold text-[#0B5D4B] font-mono-num mt-0.5">
                  <span dir="ltr">{resolvedStickerKeys.length} / 9</span>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
