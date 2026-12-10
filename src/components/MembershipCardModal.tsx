import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Layers,
  ShieldCheck,
  UserCog,
  X,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import type {
  IssuedCredential,
  MemberRecord,
  MembershipTierId,
  QuizAttempt,
  UserProfile,
} from '../types/platform';
import {
  downloadMembershipBackPng,
  downloadMembershipCardPdf,
  downloadMembershipFrontPng,
  MEMBERSHIP_TIER_META,
  resolveMembershipCardData,
} from '../utils/membershipCardRenderer';
import { MembershipCardVisual } from './MembershipCardVisual';
import { normalizeEarnedStickerKeys } from '../services/stickerAssetService';
import { resolveUserMemberId } from '../utils/memberDirectory';

interface MembershipCardModalProps {
  open: boolean;
  user: User | null;
  userProfile?: UserProfile | null;
  credentials: IssuedCredential[];
  attempts: QuizAttempt[];
  onClose: () => void;
  onOpenProfile?: () => void;
  onNavigate?: (path: string) => void;
}

const TIER_ORDER: MembershipTierId[] = [
  'safety_learner',
  'certified_professional',
  'safety_expert',
];

export function MembershipCardModal({
  open,
  user,
  userProfile,
  credentials,
  attempts,
  onClose,
  onOpenProfile,
  onNavigate,
}: MembershipCardModalProps) {
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [downloading, setDownloading] = useState<string | null>(null);
  const [stickerKeys, setStickerKeys] = useState<string[] | null>(null);
  const [memberRecord, setMemberRecord] = useState<MemberRecord | null>(null);

  const resolvedMemberId = resolveUserMemberId(user, userProfile, credentials);

  useEffect(() => {
    if (!open || !resolvedMemberId) {
      setStickerKeys(null);
      setMemberRecord(null);
      return;
    }
    const unsubStickers = onSnapshot(
      doc(db, 'stickers', resolvedMemberId),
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
    const unsubMember = onSnapshot(
      doc(db, 'members', resolvedMemberId),
      (snap) => {
        if (snap.exists()) {
          setMemberRecord(snap.data() as MemberRecord);
        } else {
          setMemberRecord(null);
        }
      },
      () => {},
    );
    return () => {
      unsubStickers();
      unsubMember();
    };
  }, [open, resolvedMemberId]);

  if (!open) return null;

  const membershipData = resolveMembershipCardData({
    user,
    userProfile,
    memberRecord,
    credentials,
    attempts,
    overrideMemberId: resolvedMemberId || undefined,
    overrideEarnedStickerCount: stickerKeys !== null ? stickerKeys.length : undefined,
  });

  const activeTierMeta = MEMBERSHIP_TIER_META[membershipData.tierId];

  async function handleExport(kind: 'front_png' | 'back_png' | 'dual_pdf') {
    setDownloading(kind);
    try {
      if (kind === 'front_png') {
        await downloadMembershipFrontPng(membershipData);
      } else if (kind === 'back_png') {
        await downloadMembershipBackPng(membershipData);
      } else {
        await downloadMembershipCardPdf(membershipData);
      }
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full p-5 sm:p-6 my-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs font-bold text-[#0B5D4B] flex items-center gap-1.5">
              <BadgeCheck className="w-4 h-4 text-[#C89B3C]" />
              <span>الهوية الرسمية الموحدة لأكاديمية Safe Era للسلامة والصحة المهنية</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mt-1">
              بطاقة العضوية المهنية (Safe Era Membership Card)
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              بطاقة عضوية موحدة مرتبطة بملفك المهني (بطاقة واحدة لكل عضو) · الرقم التعريفي:{' '}
              <span className="font-mono-num font-bold text-[#0B5D4B] ltr-inline">
                {membershipData.memberId}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة بطاقة العضوية"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Profile Notice + Edit CTA */}
        <div className="bg-[#EEF1F4] border border-slate-200 rounded-xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-700 space-y-0.5">
            <div className="font-bold text-slate-900">
              الاسم الإنجليزي والصورة الشخصية يُحدّثان تلقائياً من ملفك الشخصي
            </div>
            <div className="text-slate-600">
              {membershipData.photoUrl
                ? 'تم ربط صورتك الشخصية واسمك الإنجليزي ببطاقة العضوية بنجاح.'
                : 'يمكنك رفع صورتك الشخصية وتحديث اسمك الإنجليزي من إدارة الملف الشخصي لتظهر داخل الإطار الذهبي.'}
            </div>
          </div>
          {onOpenProfile && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile();
              }}
              className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-1.5 shrink-0"
            >
              <UserCog className="w-4 h-4" />
              <span>تعديل الاسم أو الصورة</span>
            </button>
          )}
        </div>

        {/* Live Front & Back Interactive Card Stage */}
        <div className="bg-[#EEF1F4] border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col items-center gap-4">
          <MembershipCardVisual
            data={membershipData}
            side={side}
            onSideChange={setSide}
            showFlipToggle
          />
        </div>

        {/* Export Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleExport('dual_pdf')}
              className="px-4 py-2.5 rounded-lg bg-[#0B5D4B] text-white text-xs font-bold hover:bg-[#094a3c] disabled:opacity-50 transition-colors flex items-center gap-2"
            >
              <FileText className="w-4 h-4 text-[#E7C873]" />
              <span>
                {downloading === 'dual_pdf'
                  ? 'جارٍ التجهيز...'
                  : 'تصدير PDF للطباعة (الوجه الأمامي والخلفي معاً)'}
              </span>
            </button>

            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleExport('front_png')}
              className="px-3.5 py-2.5 rounded-lg border border-[#C89B3C] bg-[#FCFBF7] text-[#0B5D4B] text-xs font-bold hover:bg-amber-50/70 disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>{downloading === 'front_png' ? 'جارٍ التحميل...' : 'تحميل الوجه الأمامي PNG'}</span>
            </button>

            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleExport('back_png')}
              className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-800 text-xs font-bold hover:bg-slate-50 disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>{downloading === 'back_png' ? 'جارٍ التحميل...' : 'تحميل الوجه الخلفي PNG'}</span>
            </button>

            {onNavigate && membershipData.memberId && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate(`/member-card/${encodeURIComponent(membershipData.memberId)}`);
                  }}
                  className="px-3.5 py-2.5 rounded-lg bg-[#0F172A] text-[#E5C158] text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>صفحة البطاقة المستقلة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate(`/member/${encodeURIComponent(membershipData.memberId)}`);
                  }}
                  className="px-3.5 py-2.5 rounded-lg border border-[#0B5D4B] text-[#0B5D4B] text-xs font-bold hover:bg-[#0B5D4B]/5 transition-colors flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>صفحة التحقق العامة</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Membership Tiers & Privileges Overview (Strictly outside card) */}
        <div className="border-t border-slate-200 pt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Layers className="w-4 h-4 text-[#0B5D4B]" />
              <span>فئات ومستويات العضوية المعتمدة في Safe Era (٣ مستويات فقط)</span>
            </div>
            <div className="text-xs text-slate-600">
              رصيدك الحالي:{' '}
              <span className="font-mono-num font-bold text-[#0B5D4B]">
                {membershipData.certificatesCount}
              </span>{' '}
              شهادة معتمدة ·{' '}
              <span className="font-mono-num font-bold text-[#0B5D4B]">
                {activeTierMeta.label}
              </span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-3.5">
            {TIER_ORDER.map((tid) => {
              const meta = MEMBERSHIP_TIER_META[tid];
              const isCurrent = membershipData.tierId === tid;
              const badgeColor =
                tid === 'safety_learner'
                  ? 'bg-[#0B5D4B] text-white border-[#C89B3C]'
                  : tid === 'certified_professional'
                    ? 'bg-[#C89B3C] text-[#111827] border-[#0B5D4B]'
                    : 'bg-[#111827] text-[#F3DF99] border-[#C89B3C]';

              return (
                <div
                  key={tid}
                  className={`rounded-xl p-4 border space-y-2.5 transition-colors ${
                    isCurrent
                      ? 'bg-[#FCFBF7] border-[#0B5D4B] ring-1 ring-[#0B5D4B]/30'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-md border text-[10px] font-extrabold tracking-wider uppercase ltr-inline ${badgeColor}`}
                    >
                      {meta.badgeText}
                    </span>
                    {isCurrent && (
                      <span className="text-[11px] font-bold text-[#0B5D4B] flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>مستواك الحالي</span>
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-bold text-slate-900">{meta.arabicTitle}</div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{meta.arabicRules}</p>
                  <ul className="space-y-1 pt-1 border-t border-slate-200/80">
                    {meta.privileges.map((priv) => (
                      <li
                        key={priv}
                        className="text-[11px] text-slate-700 flex items-start gap-1.5"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0B5D4B] shrink-0 mt-0.5" />
                        <span>{priv}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <div className="text-[11px] text-slate-500">
            * الترقية بين المستويات موحدة وتعتمد على عدد استيكرات المهارات المعتمدة (0–2 Safety Learner · 3–6 Certified Professional · 7–9 Safety Expert)، وتبقى بطاقة عضويتك محدثة بنفس الرقم التعريفي{' '}
            <span className="font-mono-num font-bold ltr-inline">{membershipData.memberId}</span>{' '}
            ({activeTierMeta.label}).
          </div>
        </div>
      </div>
    </div>
  );
}
