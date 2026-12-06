import { useEffect, useState } from 'react';
import {
  Award,
  BadgeCheck,
  BookOpenCheck,
  Camera,
  Eye,
  FileText,
  Layers,
  RefreshCw,
  ShieldCheck,
  UserCog,
  X,
} from 'lucide-react';
import type { CatalogItem } from '../data/seedCatalog';
import type { IssuedCredential, QuizAttempt, SafetyDocument, UserProfile } from '../types/platform';
import type { User } from '../lib/firebase';
import { CourseStudyPackPanel } from './CourseStudyPackPanel';
import {
  renderCertificatePng,
  renderHelmetStickerPng,
} from '../utils/credentialRenderer';
import {
  MEMBERSHIP_TIER_META,
  renderMembershipCardBackPng,
  renderMembershipCardFrontPng,
  resolveMembershipCardData,
} from '../utils/membershipCardRenderer';
import { MembershipCardVisual } from './MembershipCardVisual';

interface CredentialsWalletProps {
  user: User | null;
  userName: string;
  userProfile?: UserProfile | null;
  founderSignatureUrl?: string | null;
  items: CatalogItem[];
  credentials: IssuedCredential[];
  attempts: QuizAttempt[];
  safetyDocs: SafetyDocument[];
  onSignInPrompt: () => void;
  onOpenProfile?: () => void;
  onOpenMembershipCard?: () => void;
  onOpenCredential: (cred: IssuedCredential) => void;
  onResumeQuiz: (item: CatalogItem) => void;
}

const SAMPLE_CREDENTIAL: IssuedCredential = {
  id: 'sample-showcase-ws-821',
  userId: 'sample',
  userName: 'م. أحمد خالد المنصوري',
  certEnglishName: 'Ahmed Khaled Elmansoury',
  studentCode: '821',
  compositeCode: 'WS-821',
  itemId: 'fp-3',
  itemTitle: 'لماذا السلامة؟ — العمل الآمن في المرتفعات',
  courseEnglishTitle: 'Working at Heights & Scaffolding Safety Inspection',
  trainingHours: 12,
  assessmentScore: 95,
  certificateLevel: 'Professional Level',
  category: 'advanced_course',
  credentialCode: 'WS',
  specialtyTitle: 'العمل الآمن في المرتفعات والحماية من السقوط (OSHA 1926)',
  serialNumber: 'SE-2026-000158',
};

export function CredentialsWallet({
  user,
  userName,
  userProfile,
  founderSignatureUrl,
  items,
  credentials,
  attempts,
  safetyDocs,
  onSignInPrompt,
  onOpenProfile,
  onOpenMembershipCard,
  onOpenCredential,
  onResumeQuiz,
}: CredentialsWalletProps) {
  const [studyTarget, setStudyTarget] = useState<{
    item: CatalogItem;
    cred: IssuedCredential;
  } | null>(null);
  const [showcaseTab, setShowcaseTab] = useState<
    'certificate' | 'membership_front' | 'membership_back' | 'helmet_sticker'
  >('certificate');
  const [showcasePreviews, setShowcasePreviews] = useState<{
    certificate?: string;
    membership_front?: string;
    membership_back?: string;
    helmet_sticker?: string;
  }>({});

  useEffect(() => {
    let active = true;
    const samplePhotoSvg =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280"><rect width="240" height="280" fill="#1E293B"/><circle cx="120" cy="96" r="44" fill="#94A3B8"/><path d="M40 265 C40 198 200 198 200 265" fill="#64748B"/><path d="M72 78 C72 44 168 44 168 78 L176 84 L64 84 Z" fill="#EAB308"/><rect x="108" y="42" width="24" height="32" rx="4" fill="#CA8A04"/></svg>`,
      );

    const sampleMembershipData = resolveMembershipCardData({
      credentials: [SAMPLE_CREDENTIAL],
      overrideEnglishName: 'Ahmed Khaled Elmansoury',
      overridePhotoUrl: samplePhotoSvg,
      overrideTier: 'certified_professional',
      overrideMemberId: 'SE-000821',
    });

    Promise.all([
      renderCertificatePng(SAMPLE_CREDENTIAL, { founderSignatureUrl }),
      renderMembershipCardFrontPng(sampleMembershipData),
      renderMembershipCardBackPng(sampleMembershipData),
      renderHelmetStickerPng(SAMPLE_CREDENTIAL),
    ])
      .then(([cert, memFront, memBack, sticker]) => {
        if (!active) return;
        setShowcasePreviews({
          certificate: cert,
          membership_front: memFront,
          membership_back: memBack,
          helmet_sticker: sticker,
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [founderSignatureUrl]);

  const userMembershipData = user
    ? resolveMembershipCardData({
        user,
        userProfile,
        credentials,
        attempts,
      })
    : null;

  const userTierMeta = userMembershipData
    ? MEMBERSHIP_TIER_META[userMembershipData.tierId]
    : null;

  const pendingMistakeAttempts = attempts.filter(
    (a) => !a.passed && a.wrongQuestionIds.length > 0,
  );

  return (
    <section id="wallet" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            محفظة الاعتمادات والشهادات والعضوية
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            تُحفظ هنا بطاقة عضويتك المهنية الموحدة في Safe Era، وجميع الشهادات الدولية واستيكرات
            الخوذة الصادرة لك، بالإضافة إلى الاختبارات ووثائق السلامة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user && onOpenMembershipCard && (
            <button
              type="button"
              onClick={onOpenMembershipCard}
              className="px-4 py-2.5 rounded-xl bg-[#0B5D4B] text-white border border-[#C89B3C]/60 text-xs font-bold hover:bg-[#094a3c] transition-colors flex items-center gap-2"
            >
              <BadgeCheck className="w-4 h-4 text-[#F3DF99]" />
              <span>بطاقة العضوية المهنية</span>
            </button>
          )}
          {user && onOpenProfile && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="px-4 py-2.5 rounded-xl bg-[#0F172A] text-[#E5C158] border border-[#C59B38]/40 text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-2"
            >
              <UserCog className="w-4 h-4" />
              <span>إدارة الملف الشخصي</span>
            </button>
          )}
        </div>
      </div>

      {user && onOpenProfile && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-14 rounded-lg border border-[#C59B38] bg-[#F6F7F8] overflow-hidden flex items-center justify-center shrink-0">
              {userProfile?.photoUrl ? (
                <img
                  src={userProfile.photoUrl}
                  alt={userProfile.displayName || userName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Camera className="w-5 h-5 text-slate-400" />
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs text-[#064E3B] font-bold">
                بيانات الهوية المهنية المربوطة بحسابك
              </div>
              <div className="text-sm font-bold text-slate-900 truncate">
                {userProfile?.displayName || userName}
                {userProfile?.englishName && (
                  <span className="text-xs font-semibold text-slate-500 uppercase mr-2 ltr-inline">
                    ({userProfile.englishName})
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {userProfile?.jobTitle ? `${userProfile.jobTitle} · ` : ''}
                {userProfile?.specialty || 'السلامة والصحة المهنية'}
                {!userProfile?.photoUrl || !userProfile?.englishName
                  ? ' · يُنصح باستكمال الاسم الإنجليزي والصورة الشخصية لبطاقة العضوية'
                  : ' · مكتمل وجاهز للتحديث التلقائي على بطاقة العضوية وكل الشهادات'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenProfile}
            className="px-3.5 py-2 rounded-lg border border-[#064E3B] text-[#064E3B] text-xs font-semibold hover:bg-[#064E3B]/5 transition-colors shrink-0"
          >
            تعديل البيانات والصورة
          </button>
        </div>
      )}

      {/* Signed-in User Unified Membership Card Spotlight (One Official Membership Card per Member) */}
      {user && userMembershipData && userTierMeta && (
        <div className="bg-[#EEF1F4] border border-[#C89B3C]/45 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0B5D4B] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#C89B3C]" />
                <span>بطاقة العضوية المهنية الرسمية (بطاقة موحدة لكل عضو)</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {userTierMeta.arabicTitle} ·{' '}
                <span className="font-mono-num text-[#0B5D4B] ltr-inline">
                  {userMembershipData.memberId}
                </span>
              </h3>
              <p className="text-xs text-slate-600">
                {userMembershipData.tierId === 'safety_learner'
                  ? `لترقية عضويتك إلى Certified Professional: أكمل مساراً واحداً واحصل على أول شهادة معتمدة (${userMembershipData.certificatesCount}/1).`
                  : userMembershipData.tierId === 'certified_professional'
                    ? `لترقية عضويتك إلى Safety Expert: أتمم ٣ مسارات تعليمية واحصل على ٥ شهادات معتمدة (${userMembershipData.certificatesCount}/5 شهادات · ${userMembershipData.pathwaysCount}/3 مسارات).`
                    : 'أنت في أعلى فئة عضوية مهنية (Safety Expert) مع كافة امتيازات الخبراء.'}
              </p>
            </div>

            {onOpenMembershipCard && (
              <button
                type="button"
                onClick={onOpenMembershipCard}
                className="px-4 py-2.5 rounded-xl bg-[#0B5D4B] text-white text-xs font-bold hover:bg-[#094a3c] transition-colors flex items-center gap-2 shrink-0"
              >
                <BadgeCheck className="w-4 h-4 text-[#F3DF99]" />
                <span>فتح وتحميل البطاقة (أمام / خلف · PDF)</span>
              </button>
            )}
          </div>

          <MembershipCardVisual data={userMembershipData} showFlipToggle compact />
        </div>
      )}

      {/* Live Interactive Credential Showcase */}
      <div className="bg-[#0B1120] border border-[#C59B38]/35 rounded-2xl p-5 sm:p-6 text-white space-y-5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#E5C158] flex items-center gap-1.5">
              <Eye className="w-4 h-4" />
              <span>النموذج الاستعراضي الحي لوثائق اعتماد وعضوية Safe Era</span>
            </div>
            <h3 className="text-lg font-bold text-white mt-0.5">
              استعرض الشهادة الدولية وبطاقة العضوية (أمامي وخلفي) واستيكر الخوذة
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-slate-900/90 p-1 rounded-xl border border-slate-700/70 text-xs">
            <button
              type="button"
              onClick={() => setShowcaseTab('certificate')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                showcaseTab === 'certificate'
                  ? 'bg-[#C59B38] text-[#0B1120]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              الشهادة الدولية
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('membership_front')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                showcaseTab === 'membership_front'
                  ? 'bg-[#C59B38] text-[#0B1120]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              بطاقة العضوية (أمام)
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('membership_back')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                showcaseTab === 'membership_back'
                  ? 'bg-[#C59B38] text-[#0B1120]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              بطاقة العضوية (خلف)
            </button>
            <button
              type="button"
              onClick={() => setShowcaseTab('helmet_sticker')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                showcaseTab === 'helmet_sticker'
                  ? 'bg-[#C59B38] text-[#0B1120]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              استيكر الخوذة الدائري
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-8 bg-[#0F172A] border border-slate-800 rounded-xl p-4 flex items-center justify-center min-h-[260px]">
            {showcasePreviews[showcaseTab] ? (
              <img
                src={showcasePreviews[showcaseTab]}
                alt="نموذج استعراضي حي لوثيقة Safe Era"
                className={
                  showcaseTab === 'helmet_sticker'
                    ? 'max-h-[250px] w-auto object-contain rounded-full shadow-xl'
                    : 'max-h-[280px] w-auto object-contain rounded-lg shadow-xl'
                }
              />
            ) : (
              <div className="text-xs text-slate-400">جارٍ تجهيز المعاينة الحية...</div>
            )}
          </div>

          <div className="md:col-span-4 space-y-3 text-xs text-slate-300 leading-relaxed">
            <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
              <div className="font-bold text-[#E5C158]">منظومة الهوية والشهادات الموحدة</div>
              <p>
                • <strong>شهادة أكاديمية دولية</strong> باللغة الإنجليزية (A4 300 DPI) لكل برنامج
                تجتازه بنجاح.
              </p>
              <p>
                • <strong>بطاقة عضوية مهنية واحدة</strong> مرتبطة بملفك ومستواك (Safety Learner ·
                Certified Professional · Safety Expert) بتصميم متناسق أمامي وخلفي.
              </p>
              <p>
                • <strong>استيكر خوذة دائري</strong> للطباعة الميدانية يظهر اسمك وكودك المختصر.
              </p>
              <p className="text-emerald-300 font-semibold pt-1">
                تتحدث فئة عضويتك تلقائياً على نفس البطاقة فور حصولك على شهادات جديدة.
              </p>
            </div>
          </div>
        </div>
      </div>

      {!user ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <p className="text-sm text-slate-600">
            سجّل الدخول بحسابك لعرض بطاقة عضويتك المهنية، شهاداتك المعتمدة، واستيكرات الخوذة ووثائق السلامة المحفوظة.
          </p>
          <button
            type="button"
            onClick={onSignInPrompt}
            className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
          >
            تسجيل الدخول بحساب Google
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Issued Credentials Bundle */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              الشهادات الدولية المعتمدة واستيكرات الخوذة الصادرة (
              <span className="font-mono-num">{credentials.length}</span>)
            </h3>

            {credentials.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                لم تصدر شهادات بعد. استمع لأي بودكاست واجتز اختباره ثم فعّل الاعتماد عبر كاش أو
                إنستا باي لتوليد الشهادة الدولية واستيكر الخوذة وترقية بطاقة عضويتك تلقائياً.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {credentials.map((cred) => (
                  <div
                    key={cred.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-mono-num ltr-inline font-semibold text-[#064E3B]">
                          {cred.serialNumber}
                        </span>
                        <span className="font-mono-num ltr-inline">{cred.credentialCode}</span>
                      </div>
                      <h4 className="text-base font-bold text-slate-900">{cred.itemTitle}</h4>
                      <div className="text-xs text-slate-600">{cred.specialtyTitle}</div>
                      <div className="text-xs text-slate-500 pt-1">
                        تشمل الحزمة: شهادة دولية معتمدة · بطاقة العضوية الموحدة · استيكر خوذة
                      </div>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => onOpenCredential(cred)}
                        className="w-full px-4 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] flex items-center justify-center gap-2"
                      >
                        <Award className="w-4 h-4" />
                        <BadgeCheck className="w-4 h-4" />
                        <ShieldCheck className="w-4 h-4" />
                        <span>فتح وتحميل الحزمة الثلاثية</span>
                      </button>

                      {(() => {
                        const matched = items.find((it) => it.id === cred.itemId);
                        if (!matched) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => setStudyTarget({ item: matched, cred })}
                            className="w-full px-4 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] border border-[#C59B38]/50 text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1.5"
                          >
                            <BookOpenCheck className="w-4 h-4" />
                            <span>المادة العلمية (PDF) والبطاقات المصورة</span>
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pending Mistake Corrections */}
          {pendingMistakeAttempts.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">
                اختبارات بانتظار تصحيح الأخطاء (
                <span className="font-mono-num">{pendingMistakeAttempts.length}</span>)
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                {pendingMistakeAttempts.map((att) => {
                  const item = items.find((i) => i.id === att.itemId);
                  if (!item) return null;
                  return (
                    <div
                      key={att.id}
                      className="bg-white border border-amber-200 rounded-xl p-5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900">{item.title}</div>
                        <div className="text-xs text-amber-800 mt-1">
                          عدد النقاط التي تحتاج تصحيح:{' '}
                          <span className="font-mono-num font-bold">
                            {att.wrongQuestionIds.length}
                          </span>{' '}
                          · النتيجة الحالية: <span className="font-mono-num">{att.score}%</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onResumeQuiz(item)}
                        className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] shrink-0 flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>تصحيح الآن</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Saved Safety Documents */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              تحليلات المخاطر وخطط السلامة والطوارئ المحفوظة (
              <span className="font-mono-num">{safetyDocs.length}</span>)
            </h3>
            {safetyDocs.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                لم تحفظ أي تحليلات مخاطر أو خطط طوارئ بعد. استخدم المولدات الذكية أو غرفة
                الاجتماع لحفظ وثائقك هنا.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {safetyDocs.map((docItem) => (
                  <div
                    key={docItem.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
                  >
                    <div className="flex items-center gap-2 text-xs text-[#064E3B] font-semibold">
                      <FileText className="w-4 h-4" />
                      <span>
                        {docItem.docType === 'emergency_plan'
                          ? 'خطة طوارئ وإخلاء'
                          : docItem.docType === 'safety_plan'
                            ? 'خطة سلامة وصحة مهنية'
                            : docItem.docType === 'ppe'
                              ? 'مصفوفة مهمات وقاية'
                              : docItem.docType === 'incident'
                                ? 'تقرير تحليل حادث'
                                : 'تحليل مخاطر JSA / HIRA'}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{docItem.title}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {studyTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-200 bg-[#F6F7F8] flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#064E3B]">
                  الحزمة العلمية المفتوحة بالشهادة المعتمدة ({studyTarget.cred.serialNumber})
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  {studyTarget.item.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStudyTarget(null)}
                aria-label="إغلاق"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 sm:p-6 overflow-y-auto">
              <CourseStudyPackPanel
                item={studyTarget.item}
                user={user}
                userName={userName}
                credential={studyTarget.cred}
                onSignInPrompt={onSignInPrompt}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
