import { useEffect, useState } from 'react';
import {
  Award,
  BadgeCheck,
  BookOpenCheck,
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  Printer,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  UserCog,
  X,
} from 'lucide-react';
import type { CatalogItem } from '../data/seedCatalog';
import { doc, onSnapshot } from 'firebase/firestore';
import type {
  IssuedCredential,
  MemberLevelTitle,
  MemberRecord,
  MemberStatus,
  QuizAttempt,
  SafetyDocument,
  UserProfile,
} from '../types/platform';
import { db, isUserAdmin, type User } from '../lib/firebase';
import { CourseStudyPackPanel } from './CourseStudyPackPanel';
import {
  downloadCustomCertificatePdf,
  downloadCustomCertificatePng,
} from '../utils/credentialRenderer';
import {
  downloadCustomIdCardBackPng,
  downloadCustomIdCardFrontAndBackPdf,
  downloadCustomIdCardFrontPng,
  MEMBERSHIP_TIER_META,
  renderMembershipCardBackPng,
  renderMembershipCardFrontPng,
  resolveMembershipCardData,
} from '../utils/membershipCardRenderer';
import {
  resolveUserMemberId,
  saveCustomMemberRecordToFirebase,
  sanitizeMemberId,
} from '../utils/memberDirectory';
import { mapCredentialsToEarnedStickerKeys } from '../services/courseStickerMapping';
import { MembershipCardVisual } from './MembershipCardVisual';
import { CertificateEngine, type CertificateData } from './CertificateEngine';
import { IdCardFrontEngine, type IdCardFrontData } from './IdCardFrontEngine';
import { IdCardBackEngine } from './IdCardBackEngine';
import type { AppLang } from '../i18n/types';
import { UI_STRINGS } from '../i18n/ui';
import { HELMET_STICKER_POSITIONS, STICKER_CATALOG } from '../services/stickerAssetService';

interface CredentialsWalletProps {
  user: User | null;
  userName: string;
  userProfile?: UserProfile | null;
  founderSignatureUrl?: string | null;
  lang?: AppLang;
  items: CatalogItem[];
  credentials: IssuedCredential[];
  attempts: QuizAttempt[];
  safetyDocs: SafetyDocument[];
  onSignInPrompt: () => void;
  onOpenProfile?: () => void;
  onOpenMembershipCard?: () => void;
  onOpenCredential: (cred: IssuedCredential) => void;
  onResumeQuiz: (item: CatalogItem) => void;
  onNavigate?: (path: string) => void;
}

const SAMPLE_CREDENTIAL: IssuedCredential = {
  id: 'sample-showcase-se-100',
  userId: 'sample',
  userName: 'محمد علي زين العابدين',
  certEnglishName: 'MOHAMED ALI ZAIN ALABEDIN',
  studentCode: 'SAMPLE',
  compositeCode: 'SE-2026-OSH-WS-S3H',
  itemId: 'fp-1',
  itemTitle: 'مقدمة شاملة في السلامة والصحة المهنية (أساسيات HSE)',
  courseEnglishTitle: 'Comprehensive Introduction to Occupational Safety & Health (HSE Fundamentals)',
  trainingHours: 1,
  assessmentScore: 100,
  certificateLevel: 'Foundational Level',
  category: 'free_podcast',
  credentialCode: 'OSH',
  specialtyTitle: 'أساسيات السلامة والصحة المهنية',
  serialNumber: 'SE-2026-FPWH-KQL9',
};

function formatTodayEnglish(): string {
  const d = new Date();
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function CredentialsWallet({
  user,
  userName,
  userProfile,
  founderSignatureUrl,
  lang = 'ar',
  items,
  credentials,
  attempts,
  safetyDocs,
  onSignInPrompt,
  onOpenProfile,
  onOpenMembershipCard,
  onOpenCredential,
  onResumeQuiz,
  onNavigate,
}: CredentialsWalletProps) {
  const t = UI_STRINGS[lang]?.wallet || UI_STRINGS.ar.wallet;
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
  }>({
    certificate: '/certificate-wallet-showcase.png',
    helmet_sticker: '/helmet-base.png',
  });

  const [engineStudentName, setEngineStudentName] = useState('MOHAMED ALI ZAIN ALABEDIN');
  const [engineCourseName, setEngineCourseName] = useState(
    'Comprehensive Introduction to Occupational Safety & Health (HSE Fundamentals)',
  );
  const [engineTrainingHours, setEngineTrainingHours] = useState('1 HOUR');
  const [engineAssessmentScore, setEngineAssessmentScore] = useState('100%');
  const [engineCertificateLevel, setEngineCertificateLevel] = useState('Foundational Level');
  const [engineExporting, setEngineExporting] = useState<'png' | 'pdf' | null>(null);
  const [engineData, setEngineData] = useState<CertificateData>(() => ({
    student_name: 'MOHAMED ALI ZAIN ALABEDIN',
    course_name: 'Comprehensive Introduction to Occupational Safety & Health (HSE Fundamentals)',
    training_hours: '1 HOUR',
    assessment_score: '100%',
    certificate_level: 'Foundational Level',
    certificate_id: 'SE-2026-OSH-WS-S3H',
    serial_number: 'SE-2026-FPWH-KQL9',
    issue_date: '06 December 2026',
  }));

  function handleGenerateEngineCertificate() {
    const rand4 = Math.floor(1000 + Math.random() * 9000);
    const rand3 = Math.floor(100 + Math.random() * 900);
    setEngineData({
      student_name: engineStudentName.trim() || 'MOHAMED ALI ZAIN ALABEDIN',
      course_name:
        engineCourseName.trim() ||
        'Comprehensive Introduction to Occupational Safety & Health (HSE Fundamentals)',
      training_hours: engineTrainingHours.trim() || '1 HOUR',
      assessment_score: engineAssessmentScore.trim() || '100%',
      certificate_level: engineCertificateLevel.trim() || 'Foundational Level',
      certificate_id: `SE-2026-OSH-${rand4}`,
      serial_number: `SE-2026-000${rand3}`,
      issue_date: formatTodayEnglish(),
    });
  }

  async function handleEngineDownload(kind: 'png' | 'pdf') {
    setEngineExporting(kind);
    try {
      if (kind === 'png') {
        await downloadCustomCertificatePng(engineData);
      } else {
        await downloadCustomCertificatePdf(engineData);
      }
    } finally {
      setEngineExporting(null);
    }
  }

  const resolvedMemberId = resolveUserMemberId(user, userProfile, credentials);
  const [liveMemberRecord, setLiveMemberRecord] = useState<MemberRecord | null>(null);

  useEffect(() => {
    if (!user || !resolvedMemberId) {
      setLiveMemberRecord(null);
      return;
    }
    const unsubMember = onSnapshot(
      doc(db, 'members', resolvedMemberId),
      (snap) => {
        if (snap.exists()) {
          setLiveMemberRecord(snap.data() as MemberRecord);
        } else {
          setLiveMemberRecord(null);
        }
      },
      () => {},
    );
    return () => unsubMember();
  }, [user, resolvedMemberId]);

  const resolvedUserPhoto = (() => {
    let storedPhoto: string | null = null;
    try {
      storedPhoto = localStorage.getItem('safe_era_user_photo');
    } catch {
      storedPhoto = null;
    }
    return (
      liveMemberRecord?.profilePhoto ||
      liveMemberRecord?.photoUrl ||
      userProfile?.photoUrl ||
      credentials.find((c) => Boolean(c.userPhotoUrl))?.userPhotoUrl ||
      storedPhoto ||
      user?.photoURL ||
      null
    );
  })();

  const [idMemberName, setIdMemberName] = useState(
    userProfile?.englishName || userProfile?.displayName || 'Mohamed Ali Zain Alabedin',
  );
  const [idMemberId, setIdMemberId] = useState(resolvedMemberId || 'SE-SAMPLE');
  const [idMemberSince, setIdMemberSince] = useState('2026');
  const [idIssueDate, setIdIssueDate] = useState('07 December 2026');
  const [idMembershipLevel, setIdMembershipLevel] = useState<MemberLevelTitle>(
    'Certified Professional',
  );
  const [idStatus, setIdStatus] = useState<MemberStatus>('Active');
  const [idPhotoUrl, setIdPhotoUrl] = useState<string | null>(resolvedUserPhoto);
  const [idExporting, setIdExporting] = useState<'front_png' | 'back_png' | 'pdf' | null>(null);
  const [idSidePreview, setIdSidePreview] = useState<'both' | 'front' | 'back'>('both');
  const [idSavingFirebase, setIdSavingFirebase] = useState(false);
  const [idFirebaseNotice, setIdFirebaseNotice] = useState<string | null>(null);
  const [idCardData, setIdCardData] = useState<IdCardFrontData & { issue_date: string }>({
    member_name: userProfile?.englishName || userProfile?.displayName || 'Mohamed Ali Zain Alabedin',
    member_id: resolvedMemberId || 'SE-SAMPLE',
    member_since: '2026',
    membership_level: 'Certified Professional',
    status: 'Active',
    photo_url: resolvedUserPhoto,
    issue_date: '07 December 2026',
  });

  useEffect(() => {
    if (!resolvedMemberId) return;
    setIdMemberId((prev) => (!prev || prev === 'SE-SAMPLE' ? resolvedMemberId : prev));
    setIdCardData((prev) =>
      !prev.member_id || prev.member_id === 'SE-SAMPLE'
        ? { ...prev, member_id: resolvedMemberId }
        : prev,
    );
  }, [resolvedMemberId]);

  useEffect(() => {
    if (!user) return;
    const syncedName =
      userProfile?.englishName || liveMemberRecord?.memberName || userProfile?.displayName;
    if (syncedName) {
      setIdMemberName(syncedName);
    }
    if (liveMemberRecord?.status) {
      setIdStatus(liveMemberRecord.status);
    }
    if (resolvedUserPhoto) {
      setIdPhotoUrl(resolvedUserPhoto);
    }
    setIdCardData((prev) => ({
      ...prev,
      member_name: syncedName || prev.member_name,
      member_id: resolvedMemberId || prev.member_id,
      status: liveMemberRecord?.status || prev.status,
      photo_url: resolvedUserPhoto || prev.photo_url,
    }));
  }, [
    user,
    userProfile?.englishName,
    userProfile?.displayName,
    liveMemberRecord?.memberName,
    liveMemberRecord?.status,
    resolvedMemberId,
    resolvedUserPhoto,
  ]);

  function handleGenerateIdCardFront() {
    setIdCardData({
      member_name: idMemberName.trim() || 'Mohamed Ali Zain Alabedin',
      member_id: sanitizeMemberId(idMemberId || resolvedMemberId),
      member_since: idMemberSince.trim() || '2026',
      membership_level: idMembershipLevel || 'Certified Professional',
      status: idStatus.trim() || 'Active',
      photo_url: idPhotoUrl,
      issue_date: idIssueDate.trim() || '07 December 2026',
    });
  }

  function handlePrintTarget(target: 'certificate' | 'idcard') {
    document.body.setAttribute('data-print-target', target);
    const cleanup = () => {
      document.body.removeAttribute('data-print-target');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  }

  function handleIdPhotoChange(file?: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIdPhotoUrl(reader.result);
        setIdCardData((prev) => ({ ...prev, photo_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleIdCardDownload(kind: 'front_png' | 'back_png' | 'pdf') {
    setIdExporting(kind);
    const backInput = {
      member_id: idCardData.member_id,
      membership_level: idCardData.membership_level,
      issue_date: idCardData.issue_date,
      status: idCardData.status,
    };
    try {
      if (kind === 'front_png') {
        await downloadCustomIdCardFrontPng(idCardData);
      } else if (kind === 'back_png') {
        await downloadCustomIdCardBackPng(backInput);
      } else {
        await downloadCustomIdCardFrontAndBackPdf(idCardData, backInput);
      }
    } finally {
      setIdExporting(null);
    }
  }

  async function handleSaveIdCardToFirebase() {
    if (!user) {
      onSignInPrompt();
      return;
    }
    setIdSavingFirebase(true);
    setIdFirebaseNotice(null);
    const sanitizedTargetId = sanitizeMemberId(idMemberId || resolvedMemberId);
    if (!sanitizedTargetId) {
      setIdSavingFirebase(false);
      setIdFirebaseNotice('يرجى إدخال رقم عضوية صالح (3 أحرف على الأقل مثل SE-...) قبل الحفظ.');
      return;
    }
    const nextData = {
      member_name: idMemberName.trim() || 'Mohamed Ali Zain Alabedin',
      member_id: sanitizedTargetId,
      member_since: idMemberSince.trim() || '2026',
      membership_level: idMembershipLevel || 'Certified Professional',
      status: idStatus,
      photo_url: idPhotoUrl,
      issue_date: idIssueDate.trim() || '07 December 2026',
    };
    setIdCardData(nextData);

    try {
      const mappedStickers = mapCredentialsToEarnedStickerKeys(credentials);
      await saveCustomMemberRecordToFirebase({
        user,
        memberId: nextData.member_id,
        memberName: nextData.member_name,
        membershipLevel: nextData.membership_level,
        memberSince: nextData.member_since,
        issueDate: nextData.issue_date,
        status: nextData.status,
        profilePhoto: nextData.photo_url,
        certificateCount: credentials.length,
        stickerCount: mappedStickers.length,
        earnedStickerIds: mappedStickers,
      });
      setIdFirebaseNotice(`تم حفظ بطاقة العضوية (${nextData.member_id}) في Firebase بنجاح.`);
    } catch (err) {
      setIdFirebaseNotice(
        err instanceof Error ? err.message : 'تعذر الحفظ في Firebase (تأكد من صلاحية التعديل).',
      );
    } finally {
      setIdSavingFirebase(false);
    }
  }

  useEffect(() => {
    let active = true;
    const samplePhotoSvg =
      'data:image/svg+xml;utf8,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="280" viewBox="0 0 240 280"><rect width="240" height="280" fill="#1E293B"/><circle cx="120" cy="96" r="44" fill="#94A3B8"/><path d="M40 265 C40 198 200 198 200 265" fill="#64748B"/><path d="M72 78 C72 44 168 44 168 78 L176 84 L64 84 Z" fill="#EAB308"/><rect x="108" y="42" width="24" height="32" rx="4" fill="#CA8A04"/></svg>`,
      );

    const sampleMembershipData = {
      ...resolveMembershipCardData({
        credentials: [SAMPLE_CREDENTIAL],
        overrideEnglishName: 'Mohamed Ali Zain Alabedin',
        overridePhotoUrl: samplePhotoSvg,
        overrideTier: 'certified_professional',
        overrideMemberId: 'SE-SAMPLE',
      }),
      memberSinceYear: '2026',
      issueDateEnglish: '07 December 2026',
    };

    Promise.all([
      renderMembershipCardFrontPng(sampleMembershipData),
      renderMembershipCardBackPng(sampleMembershipData),
    ])
      .then(([memFront, memBack]) => {
        if (!active) return;
        setShowcasePreviews({
          certificate: '/certificate-wallet-showcase.png',
          membership_front: memFront,
          membership_back: memBack,
          helmet_sticker: '/helmet-base.png',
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
        memberRecord: liveMemberRecord,
        credentials,
        attempts,
        overrideMemberId: resolvedMemberId || undefined,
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
          <div className="text-xs font-bold text-[#064E3B]">{t.kicker}</div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.title}
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">
            {t.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="px-4 py-2.5 rounded-xl border border-[#0B5D4B] text-[#0B5D4B] bg-white text-xs font-bold hover:bg-[#0B5D4B]/5 transition-colors flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{t.openDashboardBtn}</span>
            </button>
          )}
          {user && onOpenMembershipCard && (
            <button
              type="button"
              onClick={onOpenMembershipCard}
              className="px-4 py-2.5 rounded-xl bg-[#0B5D4B] text-white border border-[#C89B3C]/60 text-xs font-bold hover:bg-[#094a3c] transition-colors flex items-center gap-2"
            >
              <BadgeCheck className="w-4 h-4 text-[#F3DF99]" />
              <span>{t.openMembershipBtn}</span>
            </button>
          )}
          {user && onOpenProfile && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="px-4 py-2.5 rounded-xl bg-[#0F172A] text-[#E5C158] border border-[#C59B38]/40 text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-2"
            >
              <UserCog className="w-4 h-4" />
              <span>{t.editProfileBtn}</span>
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
                  ? `لترقية عضويتك إلى Certified Professional: اجمع ٣ استيكرات سلامة معتمدة (${userMembershipData.earnedStickersCount}/3 استيكرات).`
                  : userMembershipData.tierId === 'certified_professional'
                    ? `لترقية عضويتك إلى Safety Expert: اجمع ٧ استيكرات سلامة معتمدة (${userMembershipData.earnedStickersCount}/7 استيكرات).`
                    : `أنت في أعلى فئة عضوية مهنية (Safety Expert · ${userMembershipData.earnedStickersCount}/9 استيكرات) مع كافة امتيازات الخبراء.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onNavigate && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(`/member-card/${encodeURIComponent(userMembershipData.memberId)}`)
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-[#0B5D4B] text-[#0B5D4B] bg-white text-xs font-bold hover:bg-[#0B5D4B]/5 transition-colors flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>رابط البطاقة الدائم</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(`/member/${encodeURIComponent(userMembershipData.memberId)}`)
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0B5D4B]" />
                    <span>صفحة التحقق</span>
                  </button>
                </>
              )}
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
            {showcaseTab === 'membership_front' ? (
              <div className="w-full max-w-[460px]">
                <IdCardFrontEngine
                  fitContainer
                  data={{
                    member_name: 'Mohamed Ali Zain Alabedin',
                    member_id: 'SE-SAMPLE',
                    member_since: '2026',
                    membership_level: 'Certified Professional',
                    status: 'Active',
                    photo_url: null,
                  }}
                />
              </div>
            ) : showcaseTab === 'membership_back' ? (
              <div className="w-full max-w-[460px]">
                <IdCardBackEngine
                  fitContainer
                  data={{
                    member_id: 'SE-SAMPLE',
                    membership_level: 'Certified Professional',
                    issue_date: '07 December 2026',
                    status: 'Active',
                  }}
                />
              </div>
            ) : showcaseTab === 'helmet_sticker' ? (
              <div className="w-full space-y-4">
                <div className="relative w-full max-w-[440px] mx-auto aspect-[2720/1536] rounded-xl overflow-hidden shadow-xl">
                  <img
                    src="/helmet-base.png"
                    alt="Safe Era Field Safety Helmet"
                    className="w-full h-full object-cover block"
                  />
                  {STICKER_CATALOG.map((stk) => {
                    const pos = HELMET_STICKER_POSITIONS[stk.key];
                    if (!pos) return null;
                    return (
                      <div
                        key={stk.id}
                        style={{ left: pos.left, top: pos.top }}
                        title={stk.name}
                        className="absolute w-[9%] aspect-square rounded-full overflow-hidden -translate-x-1/2 -translate-y-1/2 shadow-md border border-white/30"
                      >
                        <img
                          src={stk.assetPath}
                          alt={stk.name}
                          className="w-full h-full object-cover object-center scale-[1.06] block"
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {STICKER_CATALOG.map((stk) => (
                    <div
                      key={stk.id}
                      className="w-9 h-9 rounded-full overflow-hidden border border-slate-700"
                      title={stk.name}
                    >
                      <img
                        src={stk.assetPath}
                        alt={stk.name}
                        className="w-full h-full object-cover object-center scale-[1.06] block"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : showcasePreviews[showcaseTab] ? (
              <img
                src={showcasePreviews[showcaseTab]}
                alt="نموذج استعراضي حي لوثيقة Safe Era"
                className="max-h-[280px] w-auto object-contain rounded-lg shadow-xl"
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

      {/* Interactive Certificate Engine Generator */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E3B] mb-1">
              <Sparkles className="w-4 h-4 text-[#B9975B]" />
              <span>محرك إصدار الشهادات الرسمي — Safe Era Certificate Engine</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              معاينة وتوليد الشهادة بالخلفية المعتمدة (297mm × 210mm A4 Landscape)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleGenerateEngineCertificate}
              className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-bold hover:bg-[#047857] transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E8C46A]" />
              <span>توليد الشهادة</span>
            </button>
            <button
              type="button"
              disabled={engineExporting !== null}
              onClick={() => void handleEngineDownload('png')}
              className="px-3.5 py-2 rounded-lg border border-[#064E3B] text-[#064E3B] text-xs font-bold hover:bg-[#064E3B]/5 disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{engineExporting === 'png' ? 'جارٍ التحميل...' : 'تحميل PNG'}</span>
            </button>
            <button
              type="button"
              disabled={engineExporting !== null}
              onClick={() => void handleEngineDownload('pdf')}
              className="px-3.5 py-2 rounded-lg bg-[#B9975B] text-slate-950 text-xs font-bold hover:bg-[#a6854c] disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{engineExporting === 'pdf' ? 'جارٍ التصدير...' : 'طباعة / PDF A4'}</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrintTarget('certificate')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 no-print">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              الاسم بالإنجليزية (Student Name)
            </label>
            <input
              type="text"
              dir="ltr"
              value={engineStudentName}
              onChange={(e) => setEngineStudentName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div className="lg:col-span-3">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              اسم الكورس (Course Name)
            </label>
            <input
              type="text"
              dir="ltr"
              value={engineCourseName}
              onChange={(e) => setEngineCourseName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              ساعات التدريب (Training Hours)
            </label>
            <input
              type="text"
              dir="ltr"
              value={engineTrainingHours}
              onChange={(e) => setEngineTrainingHours(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              النتيجة (Assessment Score)
            </label>
            <input
              type="text"
              dir="ltr"
              value={engineAssessmentScore}
              onChange={(e) => setEngineAssessmentScore(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              المستوى (Certificate Level)
            </label>
            <input
              type="text"
              dir="ltr"
              value={engineCertificateLevel}
              onChange={(e) => setEngineCertificateLevel(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div className="flex items-end">
            <div className="text-[11px] text-slate-500 font-mono-num ltr-inline pb-2">
              {engineData.certificate_id} · {engineData.serial_number}
            </div>
          </div>
        </div>

        <div className="bg-slate-950 rounded-2xl p-3 sm:p-5 flex justify-center border border-slate-800 print-container">
          <div className="w-full max-w-[960px]">
            <CertificateEngine fitContainer data={engineData} />
          </div>
        </div>
      </div>

      {/* Interactive ID Card Front & Back Engine (9cm x 6cm) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs print-idcard-section">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 no-print">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E3B] mb-1">
              <BadgeCheck className="w-4 h-4 text-[#B9975B]" />
              <span>محرك بطاقة العضوية المعتمدة (الأمامي والخلفي) — Safe Era Membership Card Engine</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              معاينة وتوليد Membership Card بالقالب المعتمد (9cm × 6cm Landscape)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleGenerateIdCardFront}
              className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-bold hover:bg-[#047857] transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E8C46A]" />
              <span>توليد البطاقة</span>
            </button>
            {(isUserAdmin(user) || !user) && (
              <button
                type="button"
                disabled={idSavingFirebase}
                onClick={() => void handleSaveIdCardToFirebase()}
                className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] text-xs font-bold hover:bg-slate-800 disabled:opacity-50 transition-colors flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{idSavingFirebase ? 'جارٍ الحفظ...' : 'حفظ في Firebase'}</span>
              </button>
            )}
            <button
              type="button"
              disabled={idExporting !== null}
              onClick={() => void handleIdCardDownload('front_png')}
              className="px-3 py-2 rounded-lg border border-[#064E3B] text-[#064E3B] text-xs font-bold hover:bg-[#064E3B]/5 disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{idExporting === 'front_png' ? 'جارٍ التحميل...' : 'أمام PNG'}</span>
            </button>
            <button
              type="button"
              disabled={idExporting !== null}
              onClick={() => void handleIdCardDownload('back_png')}
              className="px-3 py-2 rounded-lg border border-[#064E3B] text-[#064E3B] text-xs font-bold hover:bg-[#064E3B]/5 disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{idExporting === 'back_png' ? 'جارٍ التحميل...' : 'خلف PNG'}</span>
            </button>
            <button
              type="button"
              disabled={idExporting !== null}
              onClick={() => void handleIdCardDownload('pdf')}
              className="px-3.5 py-2 rounded-lg bg-[#B9975B] text-slate-950 text-xs font-bold hover:bg-[#a6854c] disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{idExporting === 'pdf' ? 'جارٍ التصدير...' : 'PDF (وجهين 9×6cm)'}</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrintTarget('idcard')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-3 no-print">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              اسم العضو (Member Name)
            </label>
            <input
              type="text"
              dir="ltr"
              value={idMemberName}
              onChange={(e) => setIdMemberName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              رقم العضوية (Member ID)
            </label>
            <input
              type="text"
              dir="ltr"
              value={idMemberId}
              onChange={(e) => setIdMemberId(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              عضو منذ (Member Since)
            </label>
            <input
              type="text"
              dir="ltr"
              value={idMemberSince}
              onChange={(e) => setIdMemberSince(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              تاريخ الإصدار (Issue Date)
            </label>
            <input
              type="text"
              dir="ltr"
              value={idIssueDate}
              onChange={(e) => setIdIssueDate(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              مستوى العضوية (Membership Level)
            </label>
            <select
              dir="ltr"
              value={idMembershipLevel}
              onChange={(e) => setIdMembershipLevel(e.target.value as MemberLevelTitle)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
            >
              <option value="Safety Learner">Safety Learner</option>
              <option value="Certified Professional">Certified Professional</option>
              <option value="Safety Expert">Safety Expert</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              الحالة (Status) + الصورة
            </label>
            <div className="flex items-center gap-2">
              <select
                dir="ltr"
                value={idStatus}
                onChange={(e) => setIdStatus(e.target.value as MemberStatus)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white font-semibold"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Suspended">Suspended</option>
              </select>
              <label className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0 flex items-center gap-1">
                <Camera className="w-3.5 h-3.5 text-[#064E3B]" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleIdPhotoChange(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>
        </div>

        {/* View Toggle & Route Links */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setIdSidePreview('both')}
              className={`px-3 py-1 rounded font-bold transition-colors ${
                idSidePreview === 'both' ? 'bg-[#0B5D4B] text-white' : 'text-slate-600'
              }`}
            >
              الوجهين معاً
            </button>
            <button
              type="button"
              onClick={() => setIdSidePreview('front')}
              className={`px-3 py-1 rounded font-bold transition-colors ${
                idSidePreview === 'front' ? 'bg-[#0B5D4B] text-white' : 'text-slate-600'
              }`}
            >
              الأمامي فقط
            </button>
            <button
              type="button"
              onClick={() => setIdSidePreview('back')}
              className={`px-3 py-1 rounded font-bold transition-colors ${
                idSidePreview === 'back' ? 'bg-[#0B5D4B] text-white' : 'text-slate-600'
              }`}
            >
              الخلفي فقط
            </button>
          </div>

          {onNavigate && idCardData.member_id && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  onNavigate(`/member-card/${encodeURIComponent(idCardData.member_id)}`)
                }
                className="px-3 py-1.5 rounded-lg border border-[#0B5D4B] text-[#0B5D4B] font-bold hover:bg-[#0B5D4B]/5 flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="ltr-inline">/member-card/{idCardData.member_id}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate(`/member/${encodeURIComponent(idCardData.member_id)}`)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#0B5D4B]" />
                <span className="ltr-inline">/member/{idCardData.member_id}</span>
              </button>
            </div>
          )}
        </div>

        {idFirebaseNotice && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 no-print">
            <CheckCircle2 className="w-4 h-4 text-[#0B5D4B] shrink-0" />
            <span>{idFirebaseNotice}</span>
          </div>
        )}

        <div className="bg-slate-950 rounded-2xl p-4 sm:p-6 border border-slate-800 print-idcard-container overflow-hidden min-w-0 w-full">
          <div
            className={`grid gap-6 items-center justify-items-center min-w-0 ${
              idSidePreview === 'both' ? 'lg:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {(idSidePreview === 'both' || idSidePreview === 'front') && (
              <div className="w-full max-w-[540px] min-w-0 print-idcard-box">
                <IdCardFrontEngine fitContainer data={idCardData} />
              </div>
            )}
            {(idSidePreview === 'both' || idSidePreview === 'back') && (
              <div className="w-full max-w-[540px] min-w-0 print-idcard-box">
                <IdCardBackEngine
                  fitContainer
                  data={{
                    member_id: idCardData.member_id,
                    membership_level: idCardData.membership_level,
                    issue_date: idCardData.issue_date,
                    status: idCardData.status,
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {!user ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <p className="text-sm text-slate-600">
            {t.signInPromptBtn}
          </p>
          <button
            type="button"
            onClick={onSignInPrompt}
            className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
          >
            {UI_STRINGS[lang]?.nav.signIn || 'Google Sign In'}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Issued Credentials Bundle */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              {t.certsTab} (
              <span className="font-mono-num">{credentials.length}</span>)
            </h3>

            {credentials.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                {t.noCertsYet}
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
                        <span>{t.viewBtn}</span>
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
                            <span>{UI_STRINGS[lang]?.catalog.viewStudyPack || 'Study Pack'}</span>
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
                {t.incompleteTab} (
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
                        <div className="text-xs text-amber-800 mt-1 font-mono-num">
                          {att.score}% · {att.wrongQuestionIds.length}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onResumeQuiz(item)}
                        className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] shrink-0 flex items-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{t.resumeQuizBtn}</span>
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
              {t.docsTab} (
              <span className="font-mono-num">{safetyDocs.length}</span>)
            </h3>
            {safetyDocs.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                {t.noDocsYet}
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
                          ? 'ERP'
                          : docItem.docType === 'safety_plan'
                            ? 'HSE Plan'
                            : docItem.docType === 'ppe'
                              ? 'PPE Matrix'
                              : docItem.docType === 'incident'
                                ? 'Incident RCA'
                                : 'JSA / HIRA'}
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
