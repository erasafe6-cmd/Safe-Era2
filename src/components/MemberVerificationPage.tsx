import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { SAFETY_SKILLS_REGISTRY } from '../data/safetySkillsRegistry';
import { normalizeEarnedStickerKeys } from '../services/stickerAssetService';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import type { MemberRecord } from '../types/platform';
import { SafetySkillStickerView } from './SafetySkillStickerView';
import {
  fetchMemberPublicRest,
  fetchStickersPublicRest,
  readCachedMemberVerify,
  removeCachedMemberVerify,
  sanitizeMemberIdFast,
  writeCachedMemberVerify,
} from '../utils/memberVerifyFast';

interface MemberVerificationPageProps {
  memberId: string;
  onNavigate: (path: string) => void;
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

export function MemberVerificationPage({
  memberId,
  onNavigate,
}: MemberVerificationPageProps) {
  const cleanId = sanitizeMemberIdFast(memberId);
  const initialCache = cleanId ? readCachedMemberVerify(cleanId) : null;
  const [member, setMember] = useState<MemberRecord | null>(initialCache?.member ?? null);
  const [stickerKeys, setStickerKeys] = useState<string[] | null>(
    initialCache?.stickerKeys ?? null,
  );
  const [loading, setLoading] = useState(Boolean(cleanId && !initialCache));
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);

  const memberPhotoSrc = member?.photoUrl || member?.profilePhoto || '';
  useEffect(() => {
    setPhotoError(false);
  }, [memberPhotoSrc]);

  useEffect(() => {
    const htmlEl = document.documentElement;
    const prevLang = htmlEl.lang;
    const prevDir = htmlEl.dir;
    try {
      htmlEl.lang = 'ar';
      htmlEl.dir = 'rtl';
      document.title = cleanId
        ? `التحقق من العضوية ${cleanId} | Safe Era`
        : 'التحقق من العضوية | Safe Era';
    } catch {
      // Ignore
    }
    return () => {
      try {
        if (prevLang) htmlEl.lang = prevLang;
        if (prevDir) htmlEl.dir = prevDir;
      } catch {
        // Ignore
      }
    };
  }, [cleanId]);

  useEffect(() => {
    if (!cleanId) {
      setMember(null);
      setStickerKeys(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    let latestMember: MemberRecord | null = null;
    let latestStickers: string[] | null = null;
    let unsubMember: (() => void) | null = null;
    let unsubStickers: (() => void) | null = null;
    let bgTimer: ReturnType<typeof setTimeout> | null = null;
    const abortController = new AbortController();

    const cached = readCachedMemberVerify(cleanId);
    if (cached) {
      latestMember = cached.member;
      latestStickers = cached.stickerKeys;
      setMember(cached.member);
      setStickerKeys(cached.stickerKeys);
      setLoading(false);
    } else {
      setMember(null);
      setStickerKeys(null);
      setLoading(true);
    }
    setErrorMsg(null);

    const startBackgroundRealtimeSync = () => {
      bgTimer = setTimeout(() => {
        if (cancelled) return;
        Promise.all([import('firebase/firestore'), import('../lib/firebase')])
          .then(([{ doc, onSnapshot }, { db }]) => {
            if (cancelled) return;
            unsubMember = onSnapshot(
              doc(db, 'members', cleanId),
              (snap) => {
                if (cancelled) return;
                if (snap.exists()) {
                  const data = snap.data() as MemberRecord;
                  latestMember = data;
                  setMember(data);
                  writeCachedMemberVerify(cleanId, data, latestStickers);
                } else {
                  latestMember = null;
                  setMember(null);
                  removeCachedMemberVerify(cleanId);
                }
                setLoading(false);
              },
              (err) => {
                if (cancelled) return;
                if (!latestMember) {
                  setErrorMsg(err.message || 'تعذّر التحقق من سجل العضوية.');
                  setLoading(false);
                }
              },
            );
            unsubStickers = onSnapshot(
              doc(db, 'stickers', cleanId),
              (snap) => {
                if (cancelled) return;
                if (snap.exists()) {
                  const data = snap.data() as { earned?: unknown };
                  const normalized = normalizeEarnedStickerKeys(data.earned);
                  latestStickers = normalized;
                  setStickerKeys(normalized);
                  if (latestMember) {
                    writeCachedMemberVerify(cleanId, latestMember, normalized);
                  }
                } else {
                  latestStickers = null;
                  setStickerKeys(null);
                }
              },
              () => {},
            );
          })
          .catch(() => {});
      }, 250);
    };

    // Fast path: fetch both documents via stateless Firestore REST GET in parallel.
    // Stickers never block displaying the verified member status.
    fetchStickersPublicRest(cleanId, abortController.signal)
      .then((res) => {
        if (cancelled) return;
        if (res.found && res.data) {
          const normalized = normalizeEarnedStickerKeys(res.data.earned);
          latestStickers = normalized;
          setStickerKeys(normalized);
          if (latestMember) {
            writeCachedMemberVerify(cleanId, latestMember, normalized);
          }
        } else {
          latestStickers = null;
          setStickerKeys(null);
        }
      })
      .catch(() => {});

    fetchMemberPublicRest(cleanId, abortController.signal)
      .then((res) => {
        if (cancelled) return;
        if (res.found && res.data) {
          latestMember = res.data;
          setMember(res.data);
          writeCachedMemberVerify(cleanId, res.data, latestStickers);
        } else {
          latestMember = null;
          setMember(null);
          removeCachedMemberVerify(cleanId);
        }
        setLoading(false);
        startBackgroundRealtimeSync();
      })
      .catch((restErr) => {
        if (cancelled || abortController.signal.aborted) return;
        // Fallback to Firebase SDK only when the fast REST GET fails.
        Promise.all([import('firebase/firestore'), import('../lib/firebase')])
          .then(async ([{ doc, getDoc }, { db }]) => {
            if (cancelled) return;
            try {
              const snap = await getDoc(doc(db, 'members', cleanId));
              if (cancelled) return;
              if (snap.exists()) {
                const data = snap.data() as MemberRecord;
                latestMember = data;
                setMember(data);
                writeCachedMemberVerify(cleanId, data, latestStickers);
              } else {
                latestMember = null;
                setMember(null);
                removeCachedMemberVerify(cleanId);
              }
              setLoading(false);
              startBackgroundRealtimeSync();
            } catch (sdkErr) {
              if (cancelled) return;
              if (!latestMember) {
                const message =
                  (sdkErr instanceof Error && sdkErr.message) ||
                  (restErr instanceof Error && restErr.message) ||
                  'تعذّر التحقق من سجل العضوية.';
                setErrorMsg(message);
              }
              setLoading(false);
            }
          })
          .catch(() => {
            if (cancelled) return;
            if (!latestMember) {
              setErrorMsg(
                restErr instanceof Error
                  ? restErr.message
                  : 'تعذّر التحقق من سجل العضوية.',
              );
            }
            setLoading(false);
          });
      });

    return () => {
      cancelled = true;
      abortController.abort();
      if (bgTimer) clearTimeout(bgTimer);
      if (unsubMember) unsubMember();
      if (unsubStickers) unsubStickers();
    };
  }, [cleanId]);

  const earnedStickerIds: string[] = (() => {
    if (stickerKeys !== null) return stickerKeys;
    if (member && Array.isArray(member.earnedStickerIds)) {
      return normalizeEarnedStickerKeys(member.earnedStickerIds);
    }
    return [];
  })();

  const earnedSkills = SAFETY_SKILLS_REGISTRY.filter((s) => earnedStickerIds.includes(s.id));
  const lockedSkills = SAFETY_SKILLS_REGISTRY.filter((s) => !earnedStickerIds.includes(s.id));
  const completionPct = Math.round(
    (earnedSkills.length / Math.max(1, SAFETY_SKILLS_REGISTRY.length)) * 100,
  );
  const unifiedMembershipLevel = resolveMembershipLevelFromStickers(earnedSkills.length).title;

  const isVerifiedActive = member?.status === 'Active';

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F7F8] text-[#111827] flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2 sm:gap-2.5 text-slate-900 font-bold text-right min-w-0 shrink cursor-pointer"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-8 h-8 rounded object-cover shrink-0"
            />
            <span className="truncate text-sm sm:text-base">
              <span className="sm:hidden">Safe Era</span>
              <span className="hidden sm:inline">سجل التحقق من Safe Era</span>
            </span>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {member && (
              <button
                type="button"
                onClick={() => onNavigate(`/member-card/${encodeURIComponent(cleanId)}`)}
                className="px-2.5 sm:px-3.5 py-2 rounded-lg border border-[#0B5D4B] text-[#0B5D4B] text-xs font-semibold hover:bg-[#0B5D4B]/5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="sm:hidden">بطاقة العضوية</span>
                <span className="hidden sm:inline">عرض بطاقة العضوية</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-2.5 sm:px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">الرئيسية</span>
              <span className="hidden sm:inline">الرئيسية — Safe Era</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 flex-1 space-y-6">
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center gap-3 text-slate-600">
            <Loader2 className="w-7 h-7 animate-spin text-[#0B5D4B]" />
            <p className="text-sm font-medium text-center">
              جارٍ التحقق من سجل العضوية (
              <span dir="ltr" className="font-mono-num font-bold">
                {cleanId}
              </span>
              )...
            </p>
          </div>
        ) : !member ? (
          <div className="bg-white border border-red-200 rounded-xl p-8 sm:p-10 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 font-bold text-sm">
              <XCircle className="w-5 h-5 shrink-0" />
              <span>عضوية غير صالحة</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              تعذّر التحقق من رقم العضوية{' '}
              <span dir="ltr" className="font-mono-num">
                {cleanId}
              </span>
            </h1>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">
              لا يطابق رقم العضوية هذا أي سجل صادر في دليل أكاديمية Safe Era للسلامة والصحة المهنية.
            </p>
            {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
            >
              العودة إلى Safe Era
            </button>
          </div>
        ) : (
          <>
            {/* Verification Status Banner */}
            <div
              className={`rounded-xl border p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 ${
                isVerifiedActive
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-center gap-3.5">
                {isVerifiedActive ? (
                  <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0" />
                ) : (
                  <AlertTriangle className="w-8 h-8 text-amber-700 shrink-0" />
                )}
                <div>
                  <div className="text-sm sm:text-base font-extrabold tracking-tight">
                    {isVerifiedActive ? '✅ عضو نشط وموثّق' : '⚠ عضوية غير نشطة'}
                  </div>
                  <div className="text-xs opacity-85 mt-0.5">
                    {isVerifiedActive
                      ? 'تم تأكيد العضوية رسمياً وبشكل فوري من أكاديمية Safe Era للسلامة والصحة المهنية.'
                      : `الحالة الحالية مسجّلة كـ «${translateMemberStatus(member.status)}». يرجى التواصل مع أكاديمية Safe Era للتجديد أو إعادة التفعيل.`}
                  </div>
                </div>
              </div>

              <span
                dir="ltr"
                className="font-mono-num text-sm font-bold px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 shrink-0"
              >
                {member.memberId}
              </span>
            </div>

            {/* Member Information Details */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-200">
                {memberPhotoSrc && !photoError ? (
                  <img
                    src={memberPhotoSrc}
                    alt={member.memberName}
                    onError={() => setPhotoError(true)}
                    className="w-16 h-20 rounded-lg object-cover border border-[#C89B3C] shrink-0"
                  />
                ) : (
                  <div className="w-16 h-20 rounded-lg bg-[#0B5D4B]/10 border border-[#C89B3C]/60 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-7 h-7 text-[#0B5D4B]" />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#0B5D4B]">
                    سجل عضو موثّق
                  </div>
                  <h1 className="text-2xl font-bold text-slate-900">{member.memberName}</h1>
                  <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0B5D4B]">
                      {translateMembershipTitle(unifiedMembershipLevel)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      عضو منذ{' '}
                      <span dir="ltr" className="font-mono-num">
                        {member.memberSince}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">اسم العضو</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">{member.memberName}</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">رقم العضوية</div>
                  <div className="text-sm font-bold text-slate-900 font-mono-num mt-1">
                    <span dir="ltr">{member.memberId}</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">مستوى العضوية</div>
                  <div className="text-sm font-bold text-[#0B5D4B] mt-1">
                    {translateMembershipTitle(unifiedMembershipLevel)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">الحالة</div>
                  <div
                    className={`text-sm font-bold mt-1 ${
                      member.status === 'Active'
                        ? 'text-emerald-700'
                        : member.status === 'Suspended'
                          ? 'text-amber-700'
                          : 'text-red-700'
                    }`}
                  >
                    {translateMemberStatus(member.status)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">عضو منذ</div>
                  <div className="text-sm font-bold text-slate-900 font-mono-num mt-1">
                    <span dir="ltr">{member.memberSince}</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">تاريخ الإصدار</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">
                    {translateDateLabel(member.issueDate)}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">الشهادات المكتسبة</div>
                  <div className="text-sm font-bold text-[#0B5D4B] font-mono-num mt-1">
                    {member.certificateCount}
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">استيكرات المهارات المكتسبة</div>
                  <div className="text-sm font-bold text-[#0B5D4B] font-mono-num mt-1">
                    <span dir="ltr">{earnedSkills.length} / 9</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                  <div className="text-slate-500 font-medium">حالة التحقق</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">
                    {isVerifiedActive
                      ? 'نشط / موثّق'
                      : `${translateMemberStatus(member.status)} / غير موثّق`}
                  </div>
                </div>
              </div>
            </section>

            {/* Certificates Section */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#C89B3C] shrink-0" />
                  <h2 className="text-lg font-bold text-slate-900">
                    الشهادات المكتسبة ({member.certificateCount})
                  </h2>
                </div>
                <span className="text-xs text-slate-500">
                  اعتمادات الأكاديمية الموثّقة
                </span>
              </div>

              {!member.certificates || member.certificates.length === 0 ? (
                <div className="text-sm text-slate-600 py-4">
                  لا توجد شهادات فردية منشورة ضمن ملف هذا العضو بعد.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {member.certificates.map((cert) => (
                    <div
                      key={`${cert.certificateNumber}-${cert.certificateId}`}
                      className="p-4 rounded-xl border border-slate-200 bg-[#F6F7F8] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="text-sm font-bold text-slate-900 leading-snug">
                          {cert.courseName}
                        </div>
                        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                          <span>تاريخ الإصدار: {translateDateLabel(cert.issueDate)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num font-semibold text-[#0B5D4B]">
                            رقم{' '}
                            <span dir="ltr">{cert.certificateNumber}</span>
                          </span>
                        </div>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(
                              `/?verify=${encodeURIComponent(cert.certificateId || cert.certificateNumber)}`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D4B] hover:underline cursor-pointer"
                        >
                          <span>التحقق من سجل الشهادة</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Skills Stickers Section */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-[#0B5D4B] shrink-0" />
                  <h2 className="text-lg font-bold text-slate-900">استيكرات مهارات السلامة</h2>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold">
                  <span className="text-[#0B5D4B]">
                    الاستيكرات المكتسبة: <strong className="font-mono-num">{earnedSkills.length}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-600">
                    الاستيكرات المقفلة: <strong className="font-mono-num">{lockedSkills.length}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700">
                    نسبة الإنجاز:{' '}
                    <strong dir="ltr" className="font-mono-num inline-block">
                      {completionPct}%
                    </strong>
                  </span>
                </div>
              </div>

              {/* Earned Stickers Grid */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-800">
                  الاستيكرات المكتسبة ({earnedSkills.length})
                </h3>
                {earnedSkills.length === 0 ? (
                  <p className="text-xs text-slate-500">لم يتم تسجيل استيكرات مكتسبة بعد.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {earnedSkills.map((sk) => (
                      <div
                        key={sk.id}
                        className="p-4 rounded-xl border border-slate-200 bg-[#F6F7F8] flex flex-col items-center text-center gap-2.5"
                      >
                        <SafetySkillStickerView skill={sk} size="sm" statusLabel="COMPLETED" />
                        <div className="space-y-0.5 w-full">
                          <div className="text-xs font-bold text-slate-900 leading-snug">
                            {sk.courseTitleArabic || sk.skillName}
                          </div>
                          <div
                            dir="ltr"
                            className="text-[11px] font-mono-num text-[#0B5D4B] font-semibold"
                          >
                            {sk.code}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Locked Stickers Grid */}
              {lockedSkills.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <h3 className="text-sm font-bold text-slate-700">
                    الاستيكرات المقفلة ({lockedSkills.length})
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {lockedSkills.map((sk) => (
                      <div
                        key={sk.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-100/80 flex flex-col items-center text-center gap-2 opacity-80 relative"
                      >
                        <span className="absolute top-2.5 left-2.5 text-slate-600 z-10">
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                        <SafetySkillStickerView skill={sk} size="sm" statusLabel="TRAINED" locked />
                        <div className="text-[11px] font-semibold text-slate-700 leading-snug w-full">
                          {sk.courseTitleArabic || sk.skillName}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
