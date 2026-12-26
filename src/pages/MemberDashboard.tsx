import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  FileCheck2,
  HardHat,
  Layers,
  Lock,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import {
  HELMET_STICKER_POSITIONS,
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
  type StickerMeta,
} from '../services/stickerAssetService';
import { IdCardFrontEngine } from '../components/IdCardFrontEngine';
import { IdCardBackEngine } from '../components/IdCardBackEngine';
import {
  computeEarnedSkillIdsFromCredentials,
  formatMemberIssueDate,
  resolveCanonicalCertificateId,
  resolveMemberIdFromFirestore,
  resolveUserMemberId,
  sanitizeMemberId,
} from '../utils/memberDirectory';
import { resolveMembershipCardData } from '../utils/membershipCardRenderer';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import type {
  IssuedCredential,
  MemberCertificateEntry,
  MemberLevelTitle,
  MemberRecord,
  QuizAttempt,
  UserProfile,
} from '../types/platform';

interface MemberDashboardProps {
  memberId?: string;
  user: User | null;
  userProfile: UserProfile | null;
  credentials: IssuedCredential[];
  attempts: QuizAttempt[];
  onNavigate: (path: string) => void;
}

interface FirestoreCertificateDoc {
  certificateId?: string;
  memberId?: string;
  studentName?: string;
  courseName?: string;
  trainingHours?: string;
  assessmentScore?: string;
  certificateLevel?: string;
  completionDate?: string;
  verificationStatus?: string;
  userId?: string;
}

interface UnifiedCertificateRow {
  id: string;
  courseName: string;
  issueDate: string;
  certificateNumber: string;
  verificationStatus: 'Verified' | 'Pending' | 'Expired' | 'Revoked';
  level?: string;
  score?: string;
  hours?: string;
  source: 'certificates' | 'credentials' | 'member';
}

const MEMBERSHIP_TITLE_AR: Record<string, string> = {
  'Safety Learner': 'متعلم سلامة',
  'Certified Professional': 'محترف معتمد',
  'Safety Expert': 'خبير سلامة',
};

const MEMBERSHIP_RANGE_AR: Record<string, string> = {
  '0–2 Stickers': '0–2 استيكر',
  '3–6 Stickers': '3–6 استيكرات',
  '7–9 Stickers': '7–9 استيكرات',
};

const MEMBER_STATUS_AR: Record<string, string> = {
  active: 'نشط',
  suspended: 'معلّق',
  inactive: 'غير نشط',
  expired: 'منتهي الصلاحية',
  revoked: 'ملغى',
  pending: 'قيد المراجعة',
};

const CERT_STATUS_AR: Record<UnifiedCertificateRow['verificationStatus'], string> = {
  Verified: 'معتمدة',
  Pending: 'قيد المراجعة',
  Expired: 'منتهية الصلاحية',
  Revoked: 'ملغاة',
};

const STICKER_ANCHOR_AR: Record<string, string> = {
  'Upper Center': 'المنتصف العلوي',
  'Top Center': 'أعلى المنتصف',
  'Lower Center': 'أسفل المنتصف',
  'Top Left': 'أعلى اليسار',
  'Top Right': 'أعلى اليمين',
  'Middle Left': 'المنتصف الأيسر',
  'Middle Right': 'المنتصف الأيمن',
  'Bottom Left': 'أسفل اليسار',
  'Bottom Right': 'أسفل اليمين',
  Center: 'المنتصف',
};

function translateMemberStatus(status: string | null): string {
  if (!status) return '—';
  return MEMBER_STATUS_AR[status.trim().toLowerCase()] || status;
}

function translateMembershipTitle(title: string): string {
  return MEMBERSHIP_TITLE_AR[title] || title;
}

function translateStickerRange(rangeLabel: string): string {
  return MEMBERSHIP_RANGE_AR[rangeLabel] || rangeLabel;
}

function translateHoursLabel(hours?: string): string | undefined {
  if (!hours) return undefined;
  return hours
    .replace(/\bHours\b/gi, 'ساعة')
    .replace(/\bHour\b/gi, 'ساعة');
}

function translateCertLevel(level?: string): string | undefined {
  if (!level) return undefined;
  const trimmed = level.trim().toLowerCase();
  if (trimmed === 'professional') return 'محترف';
  if (trimmed === 'expert') return 'خبير';
  if (trimmed === 'foundational' || trimmed === 'beginner') return 'تأسيسي';
  return level;
}

const STICKER_CATEGORY_AR: Record<string, string> = {
  'Core HSE': 'أساسيات السلامة والصحة المهنية',
  Emergency: 'الطوارئ والإخلاء',
  'High Risk': 'أعمال عالية الخطورة',
  'Heavy Operations': 'العمليات الثقيلة والرفع',
  Technical: 'السلامة الفنية والكهربائية',
  Management: 'الإدارة وتقييم المخاطر',
  'Hazardous Materials': 'المواد الخطرة والكيميائية',
  'Auditing & Standards': 'التدقيق والمعايير الدولية',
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

function translateDateLabel(value?: string | null): string {
  if (!value) return '—';
  let out = value;
  for (const [en, ar] of Object.entries(MONTH_AR)) {
    out = out.replace(new RegExp(`\\b${en}\\b`, 'gi'), ar);
  }
  return out;
}

export default function MemberDashboard({
  memberId: propMemberId,
  user,
  userProfile,
  credentials,
  attempts,
  onNavigate,
}: MemberDashboardProps) {
  const defaultResolvedCard = useMemo(
    () =>
      resolveMembershipCardData({
        user,
        userProfile,
        credentials,
        attempts,
        overrideMemberId: propMemberId,
      }),
    [user, userProfile, credentials, attempts, propMemberId],
  );

  const initialMemberId = useMemo(() => {
    if (propMemberId) return sanitizeMemberId(propMemberId);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = params.get('memberId') || params.get('id');
      if (fromQuery) return sanitizeMemberId(fromQuery);
    }
    if (user) {
      return sanitizeMemberId(
        defaultResolvedCard.memberId || resolveUserMemberId(user, userProfile, credentials),
      );
    }
    return '';
  }, [propMemberId, user, userProfile, credentials, defaultResolvedCard.memberId]);

  const [activeMemberId, setActiveMemberId] = useState<string>(initialMemberId);
  const [lookupInput, setLookupInput] = useState<string>(initialMemberId);
  const [memberRecord, setMemberRecord] = useState<MemberRecord | null>(null);
  const [memberLoaded, setMemberLoaded] = useState<boolean>(false);
  const [stickerDocData, setStickerDocData] = useState<{
    earned: string[];
    updatedAt?: unknown;
  } | null>(null);
  const [stickersLoaded, setStickersLoaded] = useState<boolean>(false);
  const [firestoreCerts, setFirestoreCerts] = useState<FirestoreCertificateDoc[]>([]);
  const [cardSide, setCardSide] = useState<'front' | 'back'>('front');
  const [selectedHelmetSticker, setSelectedHelmetSticker] = useState<StickerMeta | null>(null);
  const [copiedId, setCopiedId] = useState<boolean>(false);

  useEffect(() => {
    setActiveMemberId(initialMemberId);
    setLookupInput(initialMemberId);
  }, [initialMemberId]);

  // If authenticated and initialMemberId is empty, resolve from Firestore users/{uid} or members
  useEffect(() => {
    if (!user || initialMemberId) return;
    let active = true;
    resolveMemberIdFromFirestore(user, userProfile, credentials)
      .then((resolved) => {
        if (active && resolved) {
          setActiveMemberId((prev) => prev || resolved);
          setLookupInput((prev) => prev || resolved);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, userProfile, credentials, initialMemberId]);

  const cleanMemberId = sanitizeMemberId(activeMemberId);
  const isViewingOwnAccount =
    Boolean(user) &&
    Boolean(cleanMemberId) &&
    (sanitizeMemberId(defaultResolvedCard.memberId) === cleanMemberId ||
      memberRecord?.userId === user?.uid);

  // Real-time subscription: members/{memberId}
  useEffect(() => {
    if (!cleanMemberId) {
      setMemberRecord(null);
      setMemberLoaded(true);
      return;
    }
    setMemberLoaded(false);
    const unsub = onSnapshot(
      doc(db, 'members', cleanMemberId),
      (snap) => {
        if (snap.exists()) {
          setMemberRecord(snap.data() as MemberRecord);
        } else {
          setMemberRecord(null);
        }
        setMemberLoaded(true);
      },
      (err) => {
        console.warn('Dashboard members snapshot notice:', err);
        setMemberRecord(null);
        setMemberLoaded(true);
      },
    );
    return () => unsub();
  }, [cleanMemberId]);

  // Real-time subscription: stickers/{memberId}
  useEffect(() => {
    if (!cleanMemberId) {
      setStickerDocData(null);
      setStickersLoaded(true);
      return;
    }
    setStickersLoaded(false);
    const unsub = onSnapshot(
      doc(db, 'stickers', cleanMemberId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { earned?: unknown; updatedAt?: unknown };
          setStickerDocData({
            earned: normalizeEarnedStickerKeys(data.earned),
            updatedAt: data.updatedAt,
          });
        } else {
          setStickerDocData(null);
        }
        setStickersLoaded(true);
      },
      (err) => {
        console.warn('Dashboard stickers snapshot notice:', err);
        setStickerDocData(null);
        setStickersLoaded(true);
      },
    );
    return () => unsub();
  }, [cleanMemberId]);

  // Real-time subscription: verified user's certificates collection
  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setFirestoreCerts([]);
      return;
    }

    const q = query(
      collection(db, 'certificates'),
      where('userId', '==', user.uid),
      limit(20),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          certificateId: d.id,
          ...(d.data() as FirestoreCertificateDoc),
        }));
        setFirestoreCerts(docs);
      },
      (err) => {
        console.warn('Dashboard certificates query notice:', err);
        setFirestoreCerts([]);
      },
    );

    return () => unsub();
  }, [user?.uid, user?.emailVerified]);

  // Earned Stickers computation (strictly normalized to the 9 approved keys, never sequential)
  const earnedStickerKeys = useMemo(() => {
    if (stickerDocData && Array.isArray(stickerDocData.earned)) {
      return normalizeEarnedStickerKeys(stickerDocData.earned);
    }
    if (memberRecord?.earnedStickerIds && memberRecord.earnedStickerIds.length > 0) {
      return normalizeEarnedStickerKeys(memberRecord.earnedStickerIds);
    }
    if (isViewingOwnAccount && credentials.length > 0) {
      return normalizeEarnedStickerKeys(computeEarnedSkillIdsFromCredentials(credentials));
    }
    return [];
  }, [stickerDocData, memberRecord, isViewingOwnAccount, credentials]);

  const totalStickers = STICKER_CATALOG.length; // 9
  const earnedCount = earnedStickerKeys.length;
  const completionPct = Math.round((earnedCount / totalStickers) * 100);
  const recognitionInfo = resolveMembershipLevelFromStickers(earnedCount);

  // Unified Member Identity fields
  const memberName = useMemo(() => {
    if (memberRecord?.memberName) return memberRecord.memberName;
    if (isViewingOwnAccount && defaultResolvedCard.memberFullName) {
      return defaultResolvedCard.memberFullName;
    }
    return 'عضو Safe Era';
  }, [memberRecord, isViewingOwnAccount, defaultResolvedCard.memberFullName]);

  const hasMemberData = Boolean(memberRecord || isViewingOwnAccount);

  // Single unified rule: 0-2 Safety Learner, 3-6 Certified Professional, 7-9 Safety Expert
  const membershipLevel: MemberLevelTitle = recognitionInfo.title;
  const membershipLevelAr = translateMembershipTitle(membershipLevel);
  const recognitionRangeAr = translateStickerRange(recognitionInfo.rangeLabel);

  const memberStatus: string | null = memberRecord?.status ?? null;
  const memberSince: string | null =
    memberRecord?.memberSince ||
    (isViewingOwnAccount ? defaultResolvedCard.memberSinceYear : null);
  const issueDate: string | null =
    memberRecord?.issueDate ||
    (isViewingOwnAccount ? defaultResolvedCard.issueDateEnglish : null);
  const profilePhoto =
    memberRecord?.profilePhoto ||
    memberRecord?.photoUrl ||
    (isViewingOwnAccount ? defaultResolvedCard.photoUrl : null) ||
    userProfile?.photoUrl ||
    user?.photoURL ||
    null;

  // Unified Recent Certificates list
  const unifiedCertificates = useMemo<UnifiedCertificateRow[]>(() => {
    const byId = new Map<string, UnifiedCertificateRow>();
    if (!cleanMemberId) return [];

    // 1. Live certificates collection docs (filtered strictly for active cleanMemberId)
    for (const c of firestoreCerts) {
      const cid = String(c.certificateId || '').trim();
      if (!cid) continue;
      if (isViewingOwnAccount) {
        if (c.memberId && sanitizeMemberId(c.memberId) !== cleanMemberId) continue;
      } else {
        if (!c.memberId || sanitizeMemberId(c.memberId) !== cleanMemberId) continue;
      }
      const rawStatus = String(c.verificationStatus || 'Verified').trim();
      const verificationStatus: 'Verified' | 'Pending' | 'Expired' | 'Revoked' =
        rawStatus === 'Revoked'
          ? 'Revoked'
          : rawStatus === 'Pending' || rawStatus === 'Expired'
            ? rawStatus
            : 'Verified';
      byId.set(cid, {
        id: cid,
        courseName: c.courseName || 'اعتماد في السلامة والصحة المهنية',
        issueDate: c.completionDate || issueDate || '—',
        certificateNumber: cid,
        verificationStatus,
        level: translateCertLevel(c.certificateLevel),
        score: c.assessmentScore,
        hours: translateHoursLabel(c.trainingHours),
        source: 'certificates',
      });
    }

    // 2. Member record certificates array
    if (Array.isArray(memberRecord?.certificates)) {
      for (const entry of memberRecord.certificates as MemberCertificateEntry[]) {
        const cid = (entry.certificateId || entry.certificateNumber || '').trim();
        if (!cid || byId.has(cid)) continue;
        byId.set(cid, {
          id: cid,
          courseName: entry.courseName || 'شهادة دورة تدريبية من Safe Era',
          issueDate: entry.issueDate || issueDate || '—',
          certificateNumber: entry.certificateNumber || cid,
          verificationStatus: 'Verified',
          source: 'member',
        });
      }
    }

    // 3. Signed-in user's issuedCredentials
    if (isViewingOwnAccount) {
      for (const cred of credentials) {
        const cid = resolveCanonicalCertificateId(cred) || cred.id;
        if (!cid || byId.has(cid)) continue;
        byId.set(cid, {
          id: cid,
          courseName: cred.courseEnglishTitle || cred.itemTitle || 'شهادة معتمدة من Safe Era',
          issueDate: formatMemberIssueDate(cred.createdAt),
          certificateNumber: cred.serialNumber || cid,
          verificationStatus: 'Verified',
          level: translateCertLevel(cred.certificateLevel),
          score: cred.assessmentScore ? `${cred.assessmentScore}%` : undefined,
          hours: cred.trainingHours ? `${cred.trainingHours} ساعة` : undefined,
          source: 'credentials',
        });
      }
    }

    return Array.from(byId.values());
  }, [
    firestoreCerts,
    memberRecord,
    isViewingOwnAccount,
    credentials,
    cleanMemberId,
    issueDate,
  ]);

  const certificatesCount = Math.max(
    unifiedCertificates.length,
    memberRecord?.certificateCount ?? 0,
  );

  const isMemberVerified = Boolean(memberRecord && memberRecord.status === 'Active');
  const statusPillStyle = !memberStatus
    ? 'bg-slate-800/80 text-slate-300 border-slate-700'
    : memberStatus === 'Active'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
      : memberStatus === 'Suspended'
        ? 'bg-amber-500/15 text-amber-300 border-amber-400/40'
        : 'bg-rose-500/15 text-rose-300 border-rose-400/40';

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeMemberId(lookupInput);
    setActiveMemberId(cleaned);
    setSelectedHelmetSticker(null);
  };

  const handleCopyMemberUrl = async () => {
    const verifyUrl = `${window.location.origin}/member/${encodeURIComponent(cleanMemberId)}`;
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const initials =
    memberName === 'عضو Safe Era'
      ? 'SE'
      : memberName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() || '')
          .join('') || 'SE';

  return (
    <div dir="rtl" className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 text-right cursor-pointer shrink-0"
            >
              <img
                src="/assets/aistudio/logo_b3db4c48.png"
                alt="Safe Era"
                className="w-9 h-9 rounded-lg object-cover border border-amber-400/30 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white leading-tight whitespace-nowrap">
                  لوحة عضو Safe Era
                </div>
                <div className="text-[11px] text-slate-400 leading-tight hidden sm:block whitespace-nowrap">
                  العضوية الموحّدة والشهادات وجواز المهارات
                </div>
              </div>
            </button>
          </div>

          <nav
            aria-label="تنقل لوحة العضو"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar min-w-0"
          >
            <button
              type="button"
              onClick={() =>
                onNavigate(
                  cleanMemberId
                    ? `/my-stickers/${encodeURIComponent(cleanMemberId)}`
                    : '/my-stickers',
                )
              }
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              استيكرات الخوذة
            </button>
            <a
              href={
                cleanMemberId
                  ? `/skill-passport/${encodeURIComponent(cleanMemberId)}`
                  : '/skill-passport'
              }
              onClick={(e) => {
                e.preventDefault();
                onNavigate(
                  cleanMemberId
                    ? `/skill-passport/${encodeURIComponent(cleanMemberId)}`
                    : '/skill-passport',
                );
              }}
              className="px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              جواز خوذة السلامة
            </a>
            <a
              href="/dashboard/progress"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/dashboard/progress');
              }}
              className="px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              تقدم التعلم
            </a>
            <a
              href="/dashboard/certificates"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/dashboard/certificates');
              }}
              className="px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-semibold text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              خزنة الشهادات
            </a>
            <a
              href="/dashboard/cv-builder"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/dashboard/cv-builder');
              }}
              className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              منشئ السيرة الذاتية
            </a>
            <a
              href="/career-profile"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/career-profile');
              }}
              className="px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-semibold text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              الملف المهني
            </a>
            <a
              href="/careers"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/careers');
              }}
              className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              المركز المهني
            </a>
            <a
              href="/jobs"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/jobs');
              }}
              className="px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              وظائف السلامة
            </a>
            <a
              href="/talent"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/talent');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              دليل الكفاءات
            </a>
            <a
              href="/employer"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/employer');
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/70 hover:bg-slate-800 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              بوابة أصحاب الأعمال
            </a>
            {cleanMemberId && (
              <button
                type="button"
                onClick={() => onNavigate(`/profile/${encodeURIComponent(cleanMemberId)}`)}
                className="px-3 py-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 text-xs font-semibold text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                الملف العام
              </button>
            )}
            {cleanMemberId && (
              <button
                type="button"
                onClick={() => onNavigate(`/member-card/${encodeURIComponent(cleanMemberId)}`)}
                className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                بطاقة العضوية
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-3 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              <span>الصفحة الرئيسية</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 space-y-6 flex-1">
        {/* Top Member Identity Hero + Lookup Switcher */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0F2420] via-[#111C2E] to-[#0F172A] border border-slate-800 p-5 sm:p-7 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Profile Picture & Identity Details */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="relative shrink-0 self-start sm:self-auto">
                {profilePhoto ? (
                  <img
                    src={profilePhoto}
                    alt={memberName}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-[#C89B3C] shadow-lg bg-slate-900"
                  />
                ) : (
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-[#0B5D4B] to-[#083D31] border-2 border-[#C89B3C] flex items-center justify-center text-2xl font-extrabold text-amber-200 shadow-lg">
                    {initials}
                  </div>
                )}
                {isMemberVerified && (
                  <span
                    className="absolute -bottom-1.5 -left-1.5 w-7 h-7 rounded-full bg-[#0F172A] border border-[#C89B3C] flex items-center justify-center text-amber-300"
                    title="هوية عضو موثّقة"
                  >
                    <BadgeCheck className="w-4 h-4" />
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {hasMemberData && (
                    <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#C89B3C] to-[#D4AF37] text-[#0B1120] text-xs font-extrabold">
                      {membershipLevelAr}
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-1 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 ${statusPillStyle}`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    الحالة: {translateMemberStatus(memberStatus)}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs text-slate-200">
                    المعرّف:{' '}
                    <span dir="ltr" className="font-mono">
                      {cleanMemberId || 'يلزم تسجيل الدخول'}
                    </span>
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {memberName}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>رقم العضوية:</span>
                    <strong dir="ltr" className="text-white font-mono">
                      {cleanMemberId || 'سجّل الدخول أو ابحث'}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>مستوى العضوية:</span>
                    <strong className={hasMemberData ? 'text-amber-300' : 'text-slate-400'}>
                      {hasMemberData ? membershipLevelAr : '—'}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>عضو منذ:</span>
                    <strong className="text-white">{memberSince ?? '—'}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Member ID Quick Lookup */}
            <form
              onSubmit={handleLookupSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-slate-900/80 border border-slate-700/80 rounded-xl p-2.5 shrink-0"
            >
              <div className="flex items-center gap-2 px-2 flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  dir="auto"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="أدخل رقم العضوية (مثال: SE-XXXXXX)"
                  aria-label="البحث برقم العضوية"
                  className="bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none w-full sm:w-52 font-mono"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              >
                عرض الملف
              </button>
            </form>
          </div>
        </section>

        {/* 4 Statistics Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#111C2E] border border-slate-800 p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>الشهادات المكتسبة</span>
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
            </div>
            <div className={`text-3xl font-extrabold ${hasMemberData ? 'text-white' : 'text-slate-400'}`}>
              {hasMemberData ? certificatesCount : '—'}
            </div>
            <div className="text-xs text-slate-400">
              برامج تدريبية وتقييمات سلامة معتمدة
            </div>
          </div>

          <div className="rounded-xl bg-[#111C2E] border border-slate-800 p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>الاستيكرات المكتسبة</span>
              <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <div className={`text-3xl font-extrabold ${hasMemberData ? 'text-white' : 'text-slate-400'}`}>
              {hasMemberData ? (
                <span dir="ltr" className="inline-flex items-baseline gap-1">
                  <span>{earnedCount}</span>
                  <span className="text-base font-bold text-slate-400">/ {totalStickers}</span>
                </span>
              ) : (
                '—'
              )}
            </div>
            <div className={`text-xs font-semibold ${hasMemberData ? 'text-emerald-300' : 'text-slate-400'}`}>
              {hasMemberData
                ? `${membershipLevelAr} (${recognitionRangeAr})`
                : 'سجّل الدخول أو أدخل رقم العضوية'}
            </div>
          </div>

          <div className="rounded-xl bg-[#111C2E] border border-slate-800 p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>نسبة الإنجاز</span>
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
            </div>
            <div className={`text-3xl font-extrabold ${hasMemberData ? 'text-amber-300' : 'text-slate-400'}`}>
              {hasMemberData ? `${completionPct}%` : '—'}
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden flex">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#0B5D4B] to-[#C89B3C] transition-all duration-500"
                style={{ width: `${hasMemberData ? completionPct : 0}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#111C2E] border border-slate-800 p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
              <span>مستوى التقدير</span>
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
            </div>
            <div className={`text-2xl font-extrabold truncate ${hasMemberData ? 'text-white' : 'text-slate-400'}`}>
              {hasMemberData ? membershipLevelAr : '—'}
            </div>
            <div className="text-xs text-slate-400">
              {!hasMemberData
                ? '—'
                : memberSince && issueDate
                  ? `منذ ${memberSince} • تاريخ الإصدار: ${translateDateLabel(issueDate)}`
                  : memberSince
                    ? `منذ ${memberSince}`
                    : issueDate
                      ? `تاريخ الإصدار: ${translateDateLabel(issueDate)}`
                      : '—'}
            </div>
          </div>
        </section>

        {/* Main Content Grid: Helmet Passport Preview + Membership Card & Verification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Right 7 Columns in RTL: Helmet Passport Preview */}
          <section className="lg:col-span-7 rounded-2xl bg-[#111C2E] border border-slate-800 p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <HardHat className="w-5 h-5 text-amber-400 shrink-0" />
                  <span>معاينة جواز مهارات الخوذة</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {hasMemberData
                    ? `الخوذة الميدانية الرسمية وتعرض ${earnedCount} استيكر سلامة مكتسباً (بنسبة إنجاز ${completionPct}%).`
                    : 'سجّل الدخول أو أدخل رقم العضوية أعلاه لمعاينة استيكرات السلامة المكتسبة.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(`/skill-passport?memberId=${encodeURIComponent(cleanMemberId)}`)}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <span>فتح الجواز الكامل</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>

            {/* Responsive 2720/1536 Helmet Stage */}
            <div
              dir="ltr"
              className="relative w-full max-w-[600px] mx-auto aspect-[2720/1536] rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-lg"
            >
              <img
                src="/helmet-base.png"
                alt="خوذة Safe Era الرسمية"
                className="w-full h-full object-cover select-none pointer-events-none"
              />

              {STICKER_CATALOG.map((stk) => {
                if (!earnedStickerKeys.includes(stk.key)) return null;
                const pos = HELMET_STICKER_POSITIONS[stk.key] || {
                  left: '50%',
                  top: '50%',
                  label: 'Center',
                };
                const anchorAr = STICKER_ANCHOR_AR[pos.label] || pos.label;
                return (
                  <button
                    key={stk.key}
                    type="button"
                    onClick={() => setSelectedHelmetSticker(stk)}
                    style={{ left: pos.left, top: pos.top }}
                    title={`${stk.arabicName} (${anchorAr})`}
                    className="absolute w-[9%] aspect-square rounded-full overflow-hidden -translate-x-1/2 -translate-y-1/2 shadow-md ring-1 ring-white/30 hover:scale-125 hover:z-30 transition-transform cursor-pointer z-20"
                  >
                    <img
                      src={stk.assetPath}
                      alt={stk.arabicName}
                      className="w-full h-full object-cover block"
                    />
                  </button>
                );
              })}

              {earnedCount === 0 && (
                <div
                  dir="rtl"
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[90%] px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-700 text-center text-[11px] text-slate-300 font-medium"
                >
                  خوذة فارغة — أكمل البرامج التدريبية لاكتساب استيكرات السلامة وعرضها هنا.
                </div>
              )}
            </div>

            {selectedHelmetSticker && (
              <div className="rounded-xl bg-slate-900/90 border border-amber-400/50 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={selectedHelmetSticker.assetPath}
                    alt={selectedHelmetSticker.arabicName}
                    className="w-10 h-10 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">
                      {selectedHelmetSticker.arabicName}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {STICKER_CATEGORY_AR[selectedHelmetSticker.category] ||
                        selectedHelmetSticker.category}{' '}
                      • الموضع:{' '}
                      {STICKER_ANCHOR_AR[HELMET_STICKER_POSITIONS[selectedHelmetSticker.key]?.label || ''] ||
                        HELMET_STICKER_POSITIONS[selectedHelmetSticker.key]?.label}{' '}
                      • <span dir="ltr" className="font-mono">{selectedHelmetSticker.code}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedHelmetSticker(null)}
                  className="text-xs text-slate-400 hover:text-white px-2 py-1 cursor-pointer shrink-0"
                >
                  إغلاق
                </button>
              </div>
            )}

            {/* 9 Approved Stickers Quick Grid (Earned vs Locked) */}
            <div>
              <div className="flex items-center justify-between text-xs text-slate-300 font-bold mb-3">
                <span>
                  مصفوفة كفاءات استيكرات السلامة ({earnedCount}/{totalStickers})
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate(`/my-stickers?memberId=${encodeURIComponent(cleanMemberId)}`)}
                  className="text-emerald-400 hover:text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  عرض التفاصيل ←
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2.5">
                {STICKER_CATALOG.map((stk) => {
                  const isEarned = earnedStickerKeys.includes(stk.key);
                  return (
                    <button
                      key={stk.key}
                      type="button"
                      onClick={() =>
                        isEarned
                          ? setSelectedHelmetSticker(stk)
                          : onNavigate(`/my-stickers?memberId=${encodeURIComponent(cleanMemberId)}`)
                      }
                      title={
                        isEarned
                          ? `${stk.arabicName} — مكتسب`
                          : `${stk.arabicName} — مقفل`
                      }
                      className={`group relative rounded-xl p-2 border flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                        isEarned
                          ? 'bg-emerald-950/30 border-emerald-500/40 hover:border-amber-400'
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="relative w-11 h-11 rounded-full overflow-hidden">
                        <img
                          src={stk.assetPath}
                          alt={stk.arabicName}
                          className={`w-full h-full object-cover ${
                            isEarned ? '' : 'grayscale opacity-35'
                          }`}
                        />
                        {!isEarned && (
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-950/45 text-slate-300">
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] leading-tight text-center font-semibold text-slate-300 line-clamp-2">
                        {stk.arabicName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Left 5 Columns in RTL: Verification Status + Membership Card System */}
          <div className="lg:col-span-5 space-y-6">
            {/* Verification Status Panel */}
            <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>حالة التوثيق والتحقق</span>
                </h2>
                {cleanMemberId && (
                  <button
                    type="button"
                    onClick={handleCopyMemberUrl}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copiedId ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>نسخ رابط التحقق</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <div
                className={`rounded-xl p-4 border flex items-start gap-3 ${
                  !memberLoaded
                    ? 'bg-slate-900/60 border-slate-700'
                    : isMemberVerified
                      ? 'bg-emerald-950/35 border-emerald-500/40'
                      : 'bg-amber-950/30 border-amber-500/40'
                }`}
              >
                {!memberLoaded ? (
                  <RefreshCw className="w-5 h-5 text-slate-400 animate-spin shrink-0 mt-0.5" />
                ) : isMemberVerified ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div className="text-sm font-bold text-white">
                    {!cleanMemberId
                      ? 'سجّل الدخول أو أدخل رمز الحساب'
                      : !memberLoaded
                        ? 'جارٍ التحقق من السجل...'
                        : isMemberVerified
                          ? 'عضو نشط وموثّق في سجل Safe Era'
                          : memberRecord
                            ? `حالة السجل في المنصة: ${translateMemberStatus(memberRecord.status)}`
                            : 'بانتظار مزامنة السجل'}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {!cleanMemberId ? (
                      'سجّل الدخول بحسابك في Safe Era أو أدخل رقم عضوية صحيحاً في شريط البحث أعلاه لتحميل بيانات السجل المباشرة.'
                    ) : isMemberVerified ? (
                      <>
                        التحقق العام من الشهادات والعضوية مفعّل عبر الرابط{' '}
                        <span dir="ltr" className="font-mono text-emerald-300">
                          /member/{cleanMemberId}
                        </span>
                        . تشير رموز QR على الشهادات وبطاقة العضوية إلى هذا السجل مباشرة.
                      </>
                    ) : memberRecord ? (
                      'يوجد سجل لهذا العضو في قاعدة البيانات، وحالته الحالية غير نشطة.'
                    ) : (
                      'لا يوجد سجل عضو متزامن لهذا الرقم حتى الآن. سجّل الدخول أو أصدر اعتماداً لتسجيل هذا المعرّف.'
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-2 border-b border-slate-800/80 gap-2">
                  <span className="text-slate-400">سجل العضويات</span>
                  <span className="font-bold text-emerald-300">
                    {!cleanMemberId ? (
                      'لم يتم اختيار معرّف'
                    ) : memberRecord ? (
                      <>
                        {translateMemberStatus(memberRecord.status)}{' '}
                        <span dir="ltr" className="font-mono">
                          ({cleanMemberId})
                        </span>
                      </>
                    ) : (
                      'غير متزامن'
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-slate-800/80 gap-2">
                  <span className="text-slate-400">جواز استيكرات المهارات</span>
                  <span className="font-bold text-amber-300">
                    {!cleanMemberId
                      ? '—'
                      : stickersLoaded
                        ? `${earnedCount} / ${totalStickers} موثّق`
                        : 'جارٍ التحميل...'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 gap-2">
                  <span className="text-slate-400">الشهادات المرتبطة</span>
                  <span className="font-bold text-white">
                    {hasMemberData ? `${certificatesCount} سجل` : '—'}
                  </span>
                </div>
              </div>

              {cleanMemberId && (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/member/${encodeURIComponent(cleanMemberId)}`)}
                    className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>صفحة التحقق العامة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/member-card/${encodeURIComponent(cleanMemberId)}`)}
                    className="px-3 py-2.5 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 shrink-0" />
                    <span>عرض طباعة البطاقة</span>
                  </button>
                </div>
              )}
            </section>

            {/* Existing Membership Card Preview */}
            <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-amber-400 shrink-0" />
                  <span>بطاقة العضوية الرسمية</span>
                </h2>

                <div className="inline-flex rounded-lg bg-slate-900 border border-slate-700 p-0.5 text-[11px] font-bold shrink-0">
                  <button
                    type="button"
                    onClick={() => setCardSide('front')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                      cardSide === 'front'
                        ? 'bg-[#0B5D4B] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    الوجه الأمامي
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardSide('back')}
                    className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                      cardSide === 'back'
                        ? 'bg-[#0B5D4B] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    الوجه الخلفي (QR)
                  </button>
                </div>
              </div>

              <div className="w-full rounded-xl bg-slate-950/80 border border-slate-800 p-3 flex items-center justify-center overflow-hidden">
                {cardSide === 'front' ? (
                  <IdCardFrontEngine
                    fitContainer
                    data={{
                      member_name: memberName,
                      member_id: cleanMemberId,
                      member_since: memberSince ?? '—',
                      membership_level: hasMemberData ? membershipLevel : '—',
                      status: memberStatus ?? '—',
                      photo_url: profilePhoto,
                    }}
                  />
                ) : (
                  <IdCardBackEngine
                    fitContainer
                    data={{
                      member_id: cleanMemberId,
                      membership_level: hasMemberData ? membershipLevel : '—',
                      issue_date: issueDate ?? '—',
                      status: memberStatus ?? '—',
                    }}
                  />
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Recent Certificates Section */}
        <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-amber-400 shrink-0" />
                <span>أحدث الشهادات</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                الشهادات المعتمدة الرسمية المرتبطة بالحساب{' '}
                {cleanMemberId ? (
                  <span dir="ltr" className="font-mono text-slate-300">
                    {cleanMemberId}
                  </span>
                ) : (
                  '(يلزم تسجيل الدخول)'
                )}
                .
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200">
              {hasMemberData ? `${unifiedCertificates.length} معروضة (${certificatesCount} الإجمالي)` : '—'}
            </span>
          </div>

          {unifiedCertificates.length === 0 ? (
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-8 text-center space-y-2">
              <Award className="w-8 h-8 text-slate-500 mx-auto" />
              <div className="text-sm font-bold text-slate-200">
                لا توجد سجلات شهادات محمّلة بعد
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                أكمل تقييم أحد البرامج التدريبية لإصدار شهادتك المعتمدة، أو سجّل الدخول بحسابك الموثّق لمزامنة أرشيف شهاداتك الشخصي.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {unifiedCertificates.slice(0, 6).map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-xl bg-slate-900/70 border border-slate-800 hover:border-amber-500/40 p-4 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                        {CERT_STATUS_AR[cert.verificationStatus] || cert.verificationStatus}
                      </span>
                      <span dir="ltr" className="text-[11px] font-mono text-slate-400">
                        {cert.certificateNumber}
                      </span>
                    </div>

                    <h3 className="text-sm font-extrabold text-white leading-snug">
                      {cert.courseName}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>تاريخ الإصدار: {translateDateLabel(cert.issueDate)}</span>
                      {cert.hours && <span>• {cert.hours}</span>}
                      {cert.score && <span>• الدرجة: {cert.score}</span>}
                      {cert.level && <span>• {cert.level}</span>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/certificate/${encodeURIComponent(cert.id)}`)}
                      className="flex-1 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <BadgeCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>التحقق من الشهادة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(`/certificate-generator/${encodeURIComponent(cert.id)}`)
                      }
                      className="flex-1 px-3 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 shrink-0" />
                      <span>عرض / طباعة PDF</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
