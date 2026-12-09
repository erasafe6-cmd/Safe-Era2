import { useEffect, useState } from 'react';
import {
  Award,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  Flame,
  Layers,
  Lock,
  QrCode,
  Shield,
  Sparkles,
  TrendingUp,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import type { IssuedCredential, QuizAttempt, UserProfile } from '../types/platform';
import { SAFETY_SKILLS_REGISTRY, SafetySkillDefinition } from '../data/safetySkillsRegistry';
import { normalizeEarnedStickerKeys } from '../services/stickerAssetService';
import { mapCredentialsToEarnedStickerKeys } from '../services/courseStickerMapping';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import { SafetySkillStickerView } from './SafetySkillStickerView';
import { HelmetMockupSection } from './HelmetMockupSection';
import { MEMBERSHIP_TIER_META, resolveMembershipCardData } from '../utils/membershipCardRenderer';
import { resolveUserMemberId, sanitizeMemberId } from '../utils/memberDirectory';

interface MySafetyStickersPageProps {
  user: User | null;
  userName: string;
  userProfile?: UserProfile | null;
  credentials: IssuedCredential[];
  attempts: QuizAttempt[];
  onClose: () => void;
  onSignInPrompt: () => void;
  onOpenMembershipCard?: () => void;
}

export function MySafetyStickersPage({
  user,
  userName,
  userProfile,
  credentials,
  attempts,
  onClose,
  onSignInPrompt,
  onOpenMembershipCard,
}: MySafetyStickersPageProps) {
  const [selectedSkill, setSelectedSkill] = useState<SafetySkillDefinition | null>(null);
  const [firestoreStickerKeys, setFirestoreStickerKeys] = useState<string[]>([]);

  const baseMembership = resolveMembershipCardData({
    user,
    userProfile,
    credentials,
    attempts,
  });
  const memberId = sanitizeMemberId(
    baseMembership.memberId || resolveUserMemberId(user, userProfile, credentials),
  );

  useEffect(() => {
    if (!memberId) {
      setFirestoreStickerKeys([]);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'stickers', memberId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { earned?: unknown };
          setFirestoreStickerKeys(normalizeEarnedStickerKeys(data.earned));
        } else {
          setFirestoreStickerKeys([]);
        }
      },
      () => {},
    );
    return () => unsub();
  }, [memberId]);

  // Direct category mapping merged with verified Firestore stickers (never sequential)
  const mappedCredKeys = mapCredentialsToEarnedStickerKeys(credentials);
  const earnedSkillIds = normalizeEarnedStickerKeys([
    ...firestoreStickerKeys,
    ...mappedCredKeys,
  ]);

  const earnedSkills = SAFETY_SKILLS_REGISTRY.filter((s) => earnedSkillIds.includes(s.id));
  const lockedSkills = SAFETY_SKILLS_REGISTRY.filter((s) => !earnedSkillIds.includes(s.id));
  const completionPercentage = Math.round((earnedSkills.length / SAFETY_SKILLS_REGISTRY.length) * 100);
  const unifiedLevel = resolveMembershipLevelFromStickers(earnedSkills.length);
  const membershipData = {
    ...baseMembership,
    tierId: unifiedLevel.tierId,
    tierLabel: unifiedLevel.title,
    tierBadgeText: unifiedLevel.badgeText,
  };
  const tierMeta = MEMBERSHIP_TIER_META[membershipData.tierId];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl my-4">
        {/* Top Header */}
        <div className="bg-[#0F172A] border-b-2 border-[#C89B3C] px-6 py-4 text-white flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0B5D4B] border border-[#C89B3C] flex items-center justify-center text-[#F3DF99]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#E5C158] tracking-wider uppercase">
                SAFE ERA SKILLS RECOGNITION
              </div>
              <h2 className="text-xl font-bold">MY SAFETY STICKERS · استيكرات السلامة المهنية</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-8 space-y-12 bg-[#F6F7F8]">
          {/* HERO SECTION */}
          <div className="bg-gradient-to-r from-[#0B5D4B] to-[#094a3c] rounded-2xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-[#C89B3C]/15 blur-2xl pointer-events-none" />

            <div className="max-w-3xl space-y-4 relative z-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/25 border border-[#C89B3C]/50 text-xs font-bold text-[#F3DF99]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Train Today. Work Safer Tomorrow.</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">MY SAFETY STICKERS</h1>
              <p className="text-base font-semibold text-emerald-100">
                Build your professional safety profile one skill at a time.
              </p>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                Earn verified Safety Skills Stickers by completing training programs, passing
                assessments, and demonstrating competence in occupational safety and health. Every
                sticker represents a recognized competency that can be verified instantly through Safe Era.
              </p>
            </div>
          </div>

          {/* PROGRESS DASHBOARD */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1">
              <div className="text-xs text-slate-500 font-semibold">Stickers Earned</div>
              <div className="text-2xl font-bold text-[#0B5D4B] font-mono-num">
                {earnedSkills.length} <span className="text-xs text-slate-400">/ {SAFETY_SKILLS_REGISTRY.length}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1">
              <div className="text-xs text-slate-500 font-semibold">Locked Skills</div>
              <div className="text-2xl font-bold text-slate-700 font-mono-num">
                {lockedSkills.length}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1">
              <div className="text-xs text-slate-500 font-semibold">Completion Rate</div>
              <div className="text-2xl font-bold text-emerald-600 font-mono-num">
                {completionPercentage}%
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1">
              <div className="text-xs text-slate-500 font-semibold">Certificates Earned</div>
              <div className="text-2xl font-bold text-[#0B5D4B] font-mono-num">
                {membershipData.certificatesCount}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1">
              <div className="text-xs text-slate-500 font-semibold">Pathways Completed</div>
              <div className="text-2xl font-bold text-[#0B5D4B] font-mono-num">
                {membershipData.pathwaysCount}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1">
              <div className="text-xs text-slate-500 font-semibold">Membership Level</div>
              <div className="text-sm font-bold text-[#0B5D4B] truncate mt-1">
                {tierMeta.label}
              </div>
            </div>
          </div>

          {/* EARNED STICKERS SECTION */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Your Verified Skills (استيكراتك المعتمدة)</h3>
                <p className="text-xs text-slate-600">
                  انقر على أي استيكر لعرض تفاصيل التحقق الفوري ورمز الـ QR الميداني.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                {earnedSkills.length} متاح للاستخدام الميداني
              </span>
            </div>

            {earnedSkills.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-600">
                لم تكتسب أي استيكرات بعد. أكمل الاختبارات لاكتساب استيكرات السلامة الميدانية.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {earnedSkills.map((sk) => (
                  <div
                    key={sk.id}
                    onClick={() => setSelectedSkill(sk)}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col items-center text-center gap-3.5 shadow-xs hover:border-[#0B5D4B] transition-all cursor-pointer group"
                  >
                    <div className="transform group-hover:scale-105 transition-transform">
                      <SafetySkillStickerView skill={sk} size="md" statusLabel="COMPLETED" />
                    </div>
                    <div className="space-y-1 w-full">
                      <div className="text-sm font-bold text-slate-900 truncate">{sk.skillName}</div>
                      <div className="text-xs text-[#0B5D4B] font-semibold">{sk.courseTitleArabic}</div>
                      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
                        <span className="font-mono font-bold text-[#C89B3C]">{sk.code}</span>
                        <span>·</span>
                        <span>Verified Active</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* LOCKED STICKERS SECTION */}
          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Skills Available To Unlock (استيكرات متاحة للاكتساب)</h3>
              <p className="text-xs text-slate-600">أكمل الدورات والمسارات التالية لفتح هذه الاستيكرات.</p>
            </div>

            <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {lockedSkills.map((sk) => (
                <div
                  key={sk.id}
                  className="bg-slate-100 border border-slate-300 rounded-xl p-4 flex flex-col items-center text-center gap-3 relative overflow-hidden opacity-85 hover:opacity-100 transition-opacity"
                >
                  <div className="absolute top-3 left-3 bg-slate-900 text-white p-1 rounded-md text-[10px] font-bold flex items-center gap-1 z-10">
                    <Lock className="w-3 h-3 text-[#C89B3C]" />
                    <span>مغلق</span>
                  </div>
                  <SafetySkillStickerView skill={sk} size="sm" statusLabel="TRAINED" locked />
                  <div className="space-y-1 w-full">
                    <div className="text-xs font-bold text-slate-800 truncate">{sk.skillName}</div>
                    <div className="text-[11px] text-slate-600">{sk.courseTitleArabic}</div>
                    <div className="text-[10px] text-[#0B5D4B] font-semibold pt-0.5">
                      متطلب: اجتياز اختبار الدورة
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* HELMET PREVIEW SECTION */}
          <HelmetMockupSection earnedSkillIds={earnedSkillIds} onSelectSkill={(sk) => setSelectedSkill(sk)} />

          {/* ACHIEVEMENT LEVELS / PROGRESSION LADDER */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900">سُلم الترقي والاعتماد المهني في Safe Era</h3>
              <p className="text-xs text-slate-600">تتقدم في مستويات العضوية تلقائياً مع استيفاء متطلبات الكفاءة.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {/* Level 1 */}
              <div
                className={`rounded-xl p-5 border space-y-3 ${
                  membershipData.tierId === 'safety_learner'
                    ? 'bg-emerald-50/60 border-[#0B5D4B] ring-2 ring-[#0B5D4B]/20'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded bg-[#0B5D4B] text-white text-xs font-bold">
                    LEVEL 1
                  </span>
                  {membershipData.tierId === 'safety_learner' && (
                    <span className="text-xs font-bold text-[#0B5D4B] flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>مستواك الحالي</span>
                    </span>
                  )}
                </div>
                <h4 className="text-base font-bold text-slate-900">Safety Learner</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Member of Safe Era Learning Community. الوصول للكورسات والبودكاست ومولدات السلامة.
                </p>
              </div>

              {/* Level 2 */}
              <div
                className={`rounded-xl p-5 border space-y-3 ${
                  membershipData.tierId === 'certified_professional'
                    ? 'bg-amber-50/80 border-[#C89B3C] ring-2 ring-[#C89B3C]/30'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded bg-[#C89B3C] text-slate-900 text-xs font-bold">
                    LEVEL 2
                  </span>
                  {membershipData.tierId === 'certified_professional' && (
                    <span className="text-xs font-bold text-[#0B5D4B] flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>مستواك الحالي</span>
                    </span>
                  )}
                </div>
                <h4 className="text-base font-bold text-slate-900">Certified Professional</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  يتطلب: إتمام مسار تعليمي واحد، واجتياز تقييم والحصول على أول شهادة معتمدة.
                </p>
              </div>

              {/* Level 3 */}
              <div
                className={`rounded-xl p-5 border space-y-3 ${
                  membershipData.tierId === 'safety_expert'
                    ? 'bg-slate-900 text-white border-[#C89B3C] ring-2 ring-[#C89B3C]/30'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded bg-slate-800 text-[#F3DF99] border border-[#C89B3C] text-xs font-bold">
                    LEVEL 3
                  </span>
                  {membershipData.tierId === 'safety_expert' && (
                    <span className="text-xs font-bold text-[#F3DF99] flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>مستواك الحالي</span>
                    </span>
                  )}
                </div>
                <h4 className={`text-base font-bold ${membershipData.tierId === 'safety_expert' ? 'text-white' : 'text-slate-900'}`}>
                  Safety Expert
                </h4>
                <p className={`text-xs ${membershipData.tierId === 'safety_expert' ? 'text-slate-300' : 'text-slate-600'} leading-relaxed`}>
                  يتطلب: إتمام ٣ مسارات تعليمية على الأقل والحصول على ٥ شهادات معتمدة مع التقييمات المتقدمة.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          <div className="text-xs text-slate-600">
            بطاقة العضوية الموحدة ورقم التحقق:{' '}
            <span className="font-mono-num font-bold text-[#0B5D4B] ltr-inline">
              {membershipData.memberId || '—'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenMembershipCard && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMembershipCard();
                }}
                className="px-4 py-2 rounded-lg bg-[#0B5D4B] text-white text-xs font-bold hover:bg-[#094a3c] transition-colors flex items-center gap-1.5"
              >
                <BadgeCheck className="w-4 h-4 text-[#F3DF99]" />
                <span>عرض بطاقة العضوية المهنية</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>

      {/* Selected Skill QR Verification Modal */}
      {selectedSkill && (
        <div className="fixed inset-0 z-60 bg-slate-950/85 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl border border-slate-200 text-slate-900">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <div className="text-xs font-bold text-[#0B5D4B]">التحقق الفوري من الكفاءة الميدانية</div>
                <h3 className="text-lg font-bold text-slate-900">{selectedSkill.skillName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-4 py-2">
              <SafetySkillStickerView skill={selectedSkill} size="lg" statusLabel="COMPLETED" />
              <div className="text-center space-y-1">
                <div className="text-sm font-bold text-[#0B5D4B]">{selectedSkill.courseTitleArabic}</div>
                <div className="text-xs text-slate-600">{selectedSkill.courseTitleEnglish}</div>
                <div className="font-mono text-xs text-slate-500 pt-1">
                  Standard: {selectedSkill.prefix} · Code: {selectedSkill.code}
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-1.5">
              <div className="font-bold text-slate-900">بيانات السجل المعتمد (Verification Data):</div>
              <div className="grid grid-cols-2 gap-2 text-slate-700 pt-1">
                <div>Student: <strong>{userProfile?.displayName || userName}</strong></div>
                <div>Status: <strong className="text-emerald-700">Verified Active</strong></div>
                <div>Category: <strong>{selectedSkill.categoryNameEnglish}</strong></div>
                <div>Issue Date: <strong>December 2026</strong></div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedSkill(null)}
              className="w-full py-2.5 rounded-lg bg-[#0B5D4B] text-white text-xs font-bold hover:bg-[#094a3c]"
            >
              تمت المعاينة والتحقق
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
