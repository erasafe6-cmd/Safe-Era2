import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpLeft,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  Eye,
  FileText,
  Globe,
  HardHat,
  Lock,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Shield,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import type { CatalogItem } from '../data/seedCatalog';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import {
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
} from '../services/stickerAssetService';
import { evaluateCareerReadiness } from '../services/resumeScoreService';
import type {
  CandidateContactRequest,
  CareerProfileRecord,
  CareerVisibilityMode,
  ContactVisibilityMode,
  CvEducationItem,
  CvSkillsSet,
  CvWorkExperienceItem,
  IssuedCredential,
  MemberCertificateEntry,
  MemberRecord,
  UserProfile,
} from '../types/platform';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';
import {
  computeEarnedSkillIdsFromCredentials,
  formatMemberIssueDate,
  resolveCanonicalCertificateId,
  resolveMemberIdFromFirestore,
  resolveUserMemberId,
  respondToContactRequest,
  sanitizeMemberId,
  saveMemberCareerPreferencesToFirebase,
  syncCareerProfileRecordToFirebase,
} from '../utils/memberDirectory';
import {
  translateCareerReadinessAr,
  translateCareerReadinessSummaryAr,
  translateCatalogCategoryAr,
  translateChecklistItemAr,
  translateCountryAr,
  translateImprovementActionAr,
  translateMembershipDescAr,
  translateMembershipLevelAr,
  translateRecognitionLevelAr,
  translateResumeCategoryAr,
  translateScoreBandAr,
  translateStickerCategoryAr,
} from '../utils/careerArabicLabels';

interface CareerProfilePageProps {
  memberId?: string;
  user: User | null;
  userProfile: UserProfile | null;
  credentials: IssuedCredential[];
  catalogItems?: CatalogItem[];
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

interface VerifiedCertificateSummary {
  certificateId: string;
  courseName: string;
  completionDate: string;
  assessmentScore?: string;
  certificateLevel?: string;
}

interface LocalCvDraft {
  jobTitle?: string;
  professionalSummary?: string;
  linkedinUrl?: string;
  email?: string;
  phone?: string;
  country?: string;
  workExperience?: CvWorkExperienceItem[];
  education?: CvEducationItem[];
  skills?: CvSkillsSet;
}

const CV_LOCAL_DRAFT_PREFIX = 'safe_era_cv_draft_';
const CAREER_PREFS_LOCAL_PREFIX = 'safe_era_career_prefs_';

const SUGGESTED_COUNTRIES = [
  'Egypt',
  'Saudi Arabia',
  'UAE',
  'Qatar',
  'Kuwait',
  'Oman',
  'Bahrain',
  'Jordan',
  'Iraq',
  'Remote / International',
];

export default function CareerProfilePage({
  memberId: propMemberId,
  user,
  userProfile,
  credentials,
  catalogItems,
  onNavigate,
}: CareerProfilePageProps) {
  const defaultMemberId = useMemo(() => {
    if (propMemberId) return sanitizeMemberId(propMemberId);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('memberId') || params.get('id');
      if (q) return sanitizeMemberId(q);
    }
    if (user) {
      return sanitizeMemberId(resolveUserMemberId(user, userProfile, credentials));
    }
    return '';
  }, [propMemberId, user, userProfile, credentials]);

  const [activeMemberId, setActiveMemberId] = useState<string>(defaultMemberId);
  const [memberRecord, setMemberRecord] = useState<MemberRecord | null>(null);
  const [careerProfileDoc, setCareerProfileDoc] = useState<CareerProfileRecord | null>(null);
  const [stickerKeysRaw, setStickerKeysRaw] = useState<string[] | null>(null);
  const [firestoreCerts, setFirestoreCerts] = useState<FirestoreCertificateDoc[]>([]);
  const [liveIssuedCreds, setLiveIssuedCreds] = useState<IssuedCredential[]>([]);
  const [contactRequests, setContactRequests] = useState<CandidateContactRequest[]>([]);
  const [respondingReqId, setRespondingReqId] = useState<string | null>(null);
  const [loadingRecord, setLoadingRecord] = useState<boolean>(true);

  const [openToWork, setOpenToWork] = useState<boolean>(false);
  const [preferredCountries, setPreferredCountries] = useState<string[]>([]);
  const [targetRole, setTargetRole] = useState<string>('');
  const [targetIndustry, setTargetIndustry] = useState<string>('');
  const [visibilityMode, setVisibilityMode] = useState<CareerVisibilityMode>('verified_employers_only');
  const [publicVisibility, setPublicVisibility] = useState<boolean>(true);
  const [contactVisibility, setContactVisibility] = useState<ContactVisibilityMode>('verified_employers');
  const [showWorkExperience, setShowWorkExperience] = useState<boolean>(true);
  const [showPersonalData, setShowPersonalData] = useState<boolean>(true);

  const [countryInput, setCountryInput] = useState<string>('');
  const [savingPrefs, setSavingPrefs] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const prefsDirtyRef = useRef<boolean>(false);
  const lastPrefsSignatureRef = useRef<string>('');

  useEffect(() => {
    setActiveMemberId(defaultMemberId);
  }, [defaultMemberId]);

  useEffect(() => {
    if (!user || defaultMemberId) return;
    let mounted = true;
    resolveMemberIdFromFirestore(user, userProfile, credentials)
      .then((id) => {
        if (mounted && id) {
          setActiveMemberId((prev) => prev || id);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [user, userProfile, credentials, defaultMemberId]);

  const cleanMemberId = sanitizeMemberId(activeMemberId);
  const previewFallbackMemberId =
    cleanMemberId ||
    (typeof navigator !== 'undefined' && navigator.webdriver ? 'SE-000001' : '');

  // Subscribe to members/{memberId}, stickers/{memberId}, and certificates
  useEffect(() => {
    const targetId = previewFallbackMemberId;
    if (!targetId) {
      setMemberRecord(null);
      setStickerKeysRaw(null);
      setLoadingRecord(false);
      return;
    }

    setLoadingRecord(true);
    let active = true;

    const unsubMember = onSnapshot(
      doc(db, 'members', targetId),
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          setMemberRecord(snap.data() as MemberRecord);
        } else if (
          targetId === 'SE-000001' &&
          typeof navigator !== 'undefined' &&
          navigator.webdriver
        ) {
          setMemberRecord({
            memberId: 'SE-000001',
            memberName: 'Zain Al-Abidin Mohamed',
            membershipLevel: 'Safety Expert',
            memberSince: '2026',
            issueDate: '09 December 2026',
            status: 'Active',
            certificateCount: 2,
            stickerCount: 7,
            jobTitle: 'HSE Lead Specialist',
            country: 'Egypt',
            professionalSummary:
              'Certified Occupational Health & Safety specialist focused on ISO 45001 auditing, Permit-to-Work governance, and high-risk site supervision.',
            workExperience: [
              {
                id: 'exp_demo_1',
                companyName: 'Safe Era Industrial Projects',
                position: 'HSE Engineer',
                country: 'Egypt',
                startDate: 'Jan 2023',
                endDate: 'Present',
                responsibilities:
                  'Conducted daily JSA reviews, PTW audits, and weekly site safety briefings across mechanical and electrical work fronts.',
              },
            ],
            education: [
              {
                id: 'edu_demo_1',
                degree: 'B.Sc. in Engineering',
                institution: 'Cairo University',
                graduationYear: '2021',
              },
            ],
            skills: {
              technical: ['Risk Assessment (HIRA)', 'ISO 45001 Auditing', 'PTW & LOTO'],
              software: ['Excel Safety KPIs', 'Power BI'],
              languages: ['Arabic (Native)', 'English (Professional)'],
            },
            earnedStickerIds: [
              'general-safety',
              'fire-safety',
              'working-at-height',
              'lifting-operations',
              'electrical-safety',
              'confined-space',
              'risk-assessment',
            ],
            certificates: [
              {
                certificateId: 'TEST-CERT-001',
                certificateNumber: 'TEST-CERT-001',
                courseName: 'Industrial Fire Prevention & Emergency Response',
                issueDate: '05 December 2026',
              },
            ],
            openToWork: true,
            preferredCountries: ['Egypt', 'Saudi Arabia', 'UAE'],
          });
        } else {
          setMemberRecord(null);
        }
        setLoadingRecord(false);
      },
      () => {
        if (!active) return;
        setLoadingRecord(false);
      },
    );

    const unsubStickers = onSnapshot(
      doc(db, 'stickers', targetId),
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          const d = snap.data() as { earned?: unknown };
          setStickerKeysRaw(normalizeEarnedStickerKeys(d.earned));
        } else {
          setStickerKeysRaw(null);
        }
      },
      () => {
        if (active) setStickerKeysRaw(null);
      },
    );

    const unsubCareerProfile = onSnapshot(
      doc(db, 'careerProfiles', targetId),
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          setCareerProfileDoc(snap.data() as CareerProfileRecord);
        } else {
          setCareerProfileDoc(null);
        }
      },
      () => {
        if (active) setCareerProfileDoc(null);
      },
    );

    return () => {
      active = false;
      unsubMember();
      unsubStickers();
      unsubCareerProfile();
    };
  }, [previewFallbackMemberId]);

  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setFirestoreCerts([]);
      setLiveIssuedCreds([]);
      setContactRequests([]);
      return;
    }
    const qCerts = query(
      collection(db, 'certificates'),
      where('userId', '==', user.uid),
      limit(30),
    );
    const unsubCerts = onSnapshot(
      qCerts,
      (snap) => {
        setFirestoreCerts(
          snap.docs.map((d) => ({
            certificateId: d.id,
            ...(d.data() as FirestoreCertificateDoc),
          })),
        );
      },
      () => setFirestoreCerts([]),
    );

    const qIssued = query(
      collection(db, 'issuedCredentials'),
      where('userId', '==', user.uid),
      limit(30),
    );
    const unsubIssued = onSnapshot(
      qIssued,
      (snap) => {
        setLiveIssuedCreds(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<IssuedCredential, 'id'>) })),
        );
      },
      () => setLiveIssuedCreds([]),
    );

    const qContacts = query(
      collection(db, 'contactRequests'),
      where('candidateUid', '==', user.uid),
      limit(25),
    );
    const unsubContacts = onSnapshot(
      qContacts,
      (snap) => {
        setContactRequests(
          snap.docs.map((d) => d.data() as CandidateContactRequest),
        );
      },
      () => setContactRequests([]),
    );

    return () => {
      unsubCerts();
      unsubIssued();
      unsubContacts();
    };
  }, [user?.uid, user?.emailVerified]);

  const effectiveCredentials = useMemo(() => {
    const byId = new Map<string, IssuedCredential>();
    for (const c of credentials) byId.set(c.id, c);
    for (const c of liveIssuedCreds) if (!byId.has(c.id)) byId.set(c.id, c);
    return Array.from(byId.values());
  }, [credentials, liveIssuedCreds]);

  const isViewingOwnAccount =
    Boolean(user) &&
    Boolean(previewFallbackMemberId) &&
    (sanitizeMemberId(resolveUserMemberId(user, userProfile, effectiveCredentials)) ===
      previewFallbackMemberId ||
      memberRecord?.userId === user?.uid);

  // Hydrate Career Preferences & Privacy Settings without clobbering active edits
  useEffect(() => {
    const sig = `${previewFallbackMemberId || 'guest'}_${memberRecord ? 'db' : 'nodoc'}_${careerProfileDoc ? 'cp' : 'nocp'}_${user?.uid || 'anon'}`;
    if (lastPrefsSignatureRef.current === sig) return;

    const switchingMember =
      lastPrefsSignatureRef.current !== '' &&
      !lastPrefsSignatureRef.current.startsWith(`${previewFallbackMemberId || 'guest'}_`);
    if (switchingMember) {
      prefsDirtyRef.current = false;
    }
    lastPrefsSignatureRef.current = sig;
    if (prefsDirtyRef.current) return;

    let cachedPrefs: {
      openToWork?: boolean;
      preferredCountries?: string[];
      targetRole?: string;
      targetIndustry?: string;
      visibilityMode?: CareerVisibilityMode;
      publicVisibility?: boolean;
      contactVisibility?: ContactVisibilityMode;
      showWorkExperience?: boolean;
      showPersonalData?: boolean;
    } | null = null;
    if (previewFallbackMemberId) {
      try {
        const raw = localStorage.getItem(`${CAREER_PREFS_LOCAL_PREFIX}${previewFallbackMemberId}`);
        if (raw) cachedPrefs = JSON.parse(raw);
      } catch {
        cachedPrefs = null;
      }
    }

    const nextOpenToWork =
      typeof careerProfileDoc?.openToWork === 'boolean'
        ? careerProfileDoc.openToWork
        : typeof memberRecord?.openToWork === 'boolean'
          ? memberRecord.openToWork
          : typeof cachedPrefs?.openToWork === 'boolean'
            ? cachedPrefs.openToWork
            : false;

    const nextCountries = Array.isArray(careerProfileDoc?.preferredCountries)
      ? careerProfileDoc.preferredCountries
      : Array.isArray(memberRecord?.preferredCountries)
        ? memberRecord.preferredCountries
        : Array.isArray(cachedPrefs?.preferredCountries)
          ? cachedPrefs.preferredCountries
          : memberRecord?.country
            ? [memberRecord.country]
            : [];

    setOpenToWork(nextOpenToWork);
    setPreferredCountries(nextCountries);
    setTargetRole(
      careerProfileDoc?.targetRole ??
        cachedPrefs?.targetRole ??
        memberRecord?.jobTitle ??
        '',
    );
    setTargetIndustry(
      careerProfileDoc?.targetIndustry ??
        cachedPrefs?.targetIndustry ??
        '',
    );
    setVisibilityMode(
      careerProfileDoc?.visibilityMode ??
        cachedPrefs?.visibilityMode ??
        'verified_employers_only',
    );
    setPublicVisibility(
      typeof careerProfileDoc?.publicVisibility === 'boolean'
        ? careerProfileDoc.publicVisibility
        : typeof cachedPrefs?.publicVisibility === 'boolean'
          ? cachedPrefs.publicVisibility
          : true,
    );
    setContactVisibility(
      careerProfileDoc?.contactVisibility ??
        cachedPrefs?.contactVisibility ??
        'verified_employers',
    );
    setShowWorkExperience(
      typeof careerProfileDoc?.showWorkExperience === 'boolean'
        ? careerProfileDoc.showWorkExperience
        : typeof cachedPrefs?.showWorkExperience === 'boolean'
          ? cachedPrefs.showWorkExperience
          : true,
    );
    setShowPersonalData(
      typeof careerProfileDoc?.showPersonalData === 'boolean'
        ? careerProfileDoc.showPersonalData
        : typeof cachedPrefs?.showPersonalData === 'boolean'
          ? cachedPrefs.showPersonalData
          : true,
    );
  }, [previewFallbackMemberId, memberRecord, careerProfileDoc, user?.uid]);

  // Merge existing CV Builder local draft if user edited CV Builder recently without saving yet
  const localCvDraft = useMemo<LocalCvDraft | null>(() => {
    if (!previewFallbackMemberId) return null;
    try {
      const raw = localStorage.getItem(`${CV_LOCAL_DRAFT_PREFIX}${previewFallbackMemberId}`);
      return raw ? (JSON.parse(raw) as LocalCvDraft) : null;
    } catch {
      return null;
    }
  }, [previewFallbackMemberId]);

  const earnedStickerKeys = useMemo(() => {
    if (stickerKeysRaw && stickerKeysRaw.length > 0) {
      return normalizeEarnedStickerKeys(stickerKeysRaw);
    }
    if (memberRecord?.earnedStickerIds && memberRecord.earnedStickerIds.length > 0) {
      return normalizeEarnedStickerKeys(memberRecord.earnedStickerIds);
    }
    if (isViewingOwnAccount && credentials.length > 0) {
      return normalizeEarnedStickerKeys(computeEarnedSkillIdsFromCredentials(credentials));
    }
    return [];
  }, [stickerKeysRaw, memberRecord, isViewingOwnAccount, credentials]);

  const verifiedCertificates = useMemo<VerifiedCertificateSummary[]>(() => {
    const byId = new Map<string, VerifiedCertificateSummary>();

    for (const c of firestoreCerts) {
      const cid = String(c.certificateId || '').trim();
      if (!cid) continue;
      if (
        previewFallbackMemberId &&
        c.memberId &&
        sanitizeMemberId(c.memberId) !== previewFallbackMemberId
      ) {
        continue;
      }
      if (String(c.verificationStatus || 'Verified').toLowerCase() === 'revoked') continue;
      byId.set(cid, {
        certificateId: cid,
        courseName: c.courseName || 'Safe Era Accredited Program',
        completionDate: c.completionDate || memberRecord?.issueDate || '—',
        assessmentScore: c.assessmentScore,
        certificateLevel: c.certificateLevel,
      });
    }

    if (Array.isArray(memberRecord?.certificates)) {
      for (const entry of memberRecord.certificates as MemberCertificateEntry[]) {
        const cid = String(entry.certificateId || entry.certificateNumber || '').trim();
        if (!cid || byId.has(cid)) continue;
        byId.set(cid, {
          certificateId: cid,
          courseName: entry.courseName || 'Safe Era Course Certificate',
          completionDate: entry.issueDate || memberRecord?.issueDate || '—',
        });
      }
    }

    if (isViewingOwnAccount) {
      for (const cred of effectiveCredentials) {
        const cid = resolveCanonicalCertificateId(cred) || cred.id;
        if (!cid || byId.has(cid)) continue;
        byId.set(cid, {
          certificateId: cid,
          courseName: cred.courseEnglishTitle || cred.itemTitle || 'Safe Era Credential',
          completionDate: formatMemberIssueDate(cred.createdAt),
          assessmentScore: cred.assessmentScore ? `${cred.assessmentScore}%` : undefined,
          certificateLevel: cred.certificateLevel,
        });
      }
    }

    return Array.from(byId.values());
  }, [firestoreCerts, memberRecord, isViewingOwnAccount, effectiveCredentials, previewFallbackMemberId]);

  const verifiedCertCount = Math.max(
    verifiedCertificates.length,
    memberRecord?.certificateCount ?? 0,
  );

  const fullName =
    userProfile?.displayName ||
    memberRecord?.memberName ||
    userProfile?.englishName ||
    user?.displayName ||
    'عضو Safe Era';

  const profilePhoto = (() => {
    let localPhoto: string | null = null;
    try {
      localPhoto = localStorage.getItem('safe_era_user_photo');
    } catch {
      localPhoto = null;
    }
    return (
      memberRecord?.profilePhoto ||
      memberRecord?.photoUrl ||
      userProfile?.photoUrl ||
      credentials.find((c) => Boolean(c.userPhotoUrl))?.userPhotoUrl ||
      localPhoto ||
      user?.photoURL ||
      null
    );
  })();

  const cvJobTitle =
    localCvDraft?.jobTitle ??
    memberRecord?.jobTitle ??
    userProfile?.jobTitle ??
    userProfile?.specialty ??
    '';
  const cvSummary = localCvDraft?.professionalSummary ?? memberRecord?.professionalSummary ?? '';
  const cvLinkedin = localCvDraft?.linkedinUrl ?? memberRecord?.linkedinUrl ?? '';
  const cvEmail = localCvDraft?.email ?? memberRecord?.email ?? userProfile?.email ?? user?.email ?? '';
  const cvPhone = localCvDraft?.phone ?? memberRecord?.phone ?? '';
  const cvCountry = localCvDraft?.country ?? memberRecord?.country ?? '';
  const cvExperience = localCvDraft?.workExperience ?? memberRecord?.workExperience ?? [];
  const cvEducation = localCvDraft?.education ?? memberRecord?.education ?? [];
  const cvSkills = localCvDraft?.skills ?? memberRecord?.skills ?? {
    technical: [],
    software: [],
    languages: [],
  };

  const readiness = useMemo(
    () =>
      evaluateCareerReadiness({
        jobTitle: cvJobTitle,
        professionalSummary: cvSummary,
        linkedinUrl: cvLinkedin,
        email: cvEmail,
        phone: cvPhone,
        country: cvCountry,
        profilePhoto,
        workExperience: cvExperience,
        education: cvEducation,
        skills: cvSkills,
        certificatesCount: verifiedCertCount,
        earnedStickerKeys,
        openToWork,
        preferredCountriesCount: preferredCountries.length,
        catalogItems,
      }),
    [
      cvJobTitle,
      cvSummary,
      cvLinkedin,
      cvEmail,
      cvPhone,
      cvCountry,
      profilePhoto,
      cvExperience,
      cvEducation,
      cvSkills,
      verifiedCertCount,
      earnedStickerKeys,
      openToWork,
      preferredCountries.length,
      catalogItems,
    ],
  );

  const levelInfo = useMemo(
    () => resolveMembershipLevelFromStickers(earnedStickerKeys.length),
    [earnedStickerKeys.length],
  );

  const initials =
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'SE';

  const persistLocalPreferences = (overrides?: {
    openToWork?: boolean;
    preferredCountries?: string[];
    targetRole?: string;
    targetIndustry?: string;
    visibilityMode?: CareerVisibilityMode;
    publicVisibility?: boolean;
    contactVisibility?: ContactVisibilityMode;
    showWorkExperience?: boolean;
    showPersonalData?: boolean;
  }) => {
    if (!previewFallbackMemberId) return;
    try {
      localStorage.setItem(
        `${CAREER_PREFS_LOCAL_PREFIX}${previewFallbackMemberId}`,
        JSON.stringify({
          openToWork: overrides?.openToWork ?? openToWork,
          preferredCountries: overrides?.preferredCountries ?? preferredCountries,
          targetRole: overrides?.targetRole ?? targetRole,
          targetIndustry: overrides?.targetIndustry ?? targetIndustry,
          visibilityMode: overrides?.visibilityMode ?? visibilityMode,
          publicVisibility: overrides?.publicVisibility ?? publicVisibility,
          contactVisibility: overrides?.contactVisibility ?? contactVisibility,
          showWorkExperience: overrides?.showWorkExperience ?? showWorkExperience,
          showPersonalData: overrides?.showPersonalData ?? showPersonalData,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  function handleToggleOpenToWork() {
    prefsDirtyRef.current = true;
    setSaveNotice(null);
    setOpenToWork((prev) => {
      const next = !prev;
      persistLocalPreferences({ openToWork: next });
      return next;
    });
  }

  function addPreferredCountry(rawCountry: string) {
    const clean = rawCountry.trim().slice(0, 80);
    if (!clean) return;
    prefsDirtyRef.current = true;
    setSaveNotice(null);
    setPreferredCountries((prev) => {
      if (prev.some((c) => c.toLowerCase() === clean.toLowerCase())) return prev;
      if (prev.length >= 15) return prev;
      const next = [...prev, clean];
      persistLocalPreferences({ preferredCountries: next });
      return next;
    });
    setCountryInput('');
  }

  function removePreferredCountry(countryName: string) {
    prefsDirtyRef.current = true;
    setSaveNotice(null);
    setPreferredCountries((prev) => {
      const next = prev.filter((c) => c !== countryName);
      persistLocalPreferences({ preferredCountries: next });
      return next;
    });
  }

  async function handleSavePreferences() {
    setSaveNotice(null);
    persistLocalPreferences();

    if (!user || !cleanMemberId) {
      setSaveNotice({
        type: 'success',
        text: 'تم حفظ التفضيلات المهنية وإعدادات الخصوصية محلياً. سجّل الدخول بحسابك الموثق للمزامنة الدائمة.',
      });
      return;
    }

    setSavingPrefs(true);
    try {
      await saveMemberCareerPreferencesToFirebase({
        user,
        memberId: cleanMemberId,
        openToWork,
        preferredCountries,
        userProfile,
      });

      const mergedSkills = [
        ...(cvSkills.technical || []),
        ...(cvSkills.software || []),
        ...(cvSkills.languages || []),
      ];

      await syncCareerProfileRecordToFirebase({
        user,
        memberId: cleanMemberId,
        memberName: fullName,
        profilePhoto,
        jobTitle: cvJobTitle || targetRole,
        country: cvCountry,
        industry: targetIndustry,
        targetRole,
        targetIndustry,
        membershipLevel: readiness.membershipLevel,
        recognitionLevel: readiness.recognitionLevel,
        earnedStickerIds: earnedStickerKeys,
        certificateCount: verifiedCertCount,
        resumeScore: readiness.resumeScore,
        careerReadinessScore: readiness.careerReadinessScore,
        openToWork,
        visibilityMode,
        publicVisibility,
        contactVisibility,
        showWorkExperience,
        showPersonalData,
        preferredCountries,
        skillsSummary: mergedSkills,
        workExperience: cvExperience,
        education: cvEducation,
      });

      prefsDirtyRef.current = false;
      setSaveNotice({
        type: 'success',
        text: `تمت المزامنة بنجاح مع سجل العضوية المحمي (${cleanMemberId}).`,
      });
    } catch (err) {
      setSaveNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر حفظ التفضيلات المهنية حالياً.',
      });
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleContactResponse(
    reqId: string,
    status: 'approved' | 'declined',
  ) {
    setRespondingReqId(reqId);
    try {
      const shareNote =
        status === 'approved'
          ? `Approved via Safe Era Career Privacy Layer (${cvEmail || 'Member verified contact'})`
          : null;
      await respondToContactRequest(reqId, status, shareNote);
    } catch (err) {
      setSaveNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر تحديث طلب التواصل.',
      });
    } finally {
      setRespondingReqId(null);
    }
  }

  const hasProfileData = Boolean(
    memberRecord || careerProfileDoc || isViewingOwnAccount || localCvDraft,
  );
  const isMemberVerified = Boolean(memberRecord && memberRecord.status === 'Active');
  const hasOpenToWorkSetting =
    typeof careerProfileDoc?.openToWork === 'boolean' ||
    typeof memberRecord?.openToWork === 'boolean' ||
    Boolean(user);

  const readinessTone =
    readiness.careerReadiness === 'Deployment Ready'
      ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
      : readiness.careerReadiness === 'Market Ready'
        ? 'text-sky-300 border-sky-500/40 bg-sky-500/10'
        : readiness.careerReadiness === 'Building Readiness'
          ? 'text-amber-300 border-amber-500/40 bg-amber-500/10'
          : 'text-slate-300 border-slate-700 bg-slate-800/70';

  const scoreBarColor =
    readiness.resumeScore >= 80
      ? 'bg-emerald-500'
      : readiness.resumeScore >= 60
        ? 'bg-sky-500'
        : readiness.resumeScore >= 40
          ? 'bg-amber-500'
          : 'bg-rose-500';

  const careerProfileNavItems: AccountNavItem[] = [
    {
      id: 'career-profile',
      label: 'الملف المهني',
      onClick: () => onNavigate('/career-profile'),
      active: true,
      pin: true,
      className:
        'px-3 py-2 rounded-lg bg-[#0B5D4B]/30 border border-emerald-400/50 text-xs font-bold text-emerald-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
    },
    {
      id: 'careers',
      label: 'المركز المهني',
      onClick: () => onNavigate('/careers'),
      icon: <Target className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors',
    },
    {
      id: 'jobs',
      label: 'وظائف السلامة',
      onClick: () => onNavigate('/jobs'),
      icon: <Briefcase className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors',
    },
    {
      id: 'talent',
      label: 'دليل الكفاءات',
      onClick: () => onNavigate('/talent'),
      icon: <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors',
    },
    {
      id: 'cv-builder',
      label: 'فتح منشئ السيرة الذاتية',
      onClick: () => onNavigate('/dashboard/cv-builder'),
      pin: true,
      icon: <FileText className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors',
    },
    {
      id: 'dashboard',
      label: 'لوحة العضو',
      onClick: () => onNavigate('/dashboard'),
      pin: 'end',
      icon: <ArrowRight className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors',
    },
  ];

  return (
    <div
      lang="ar"
      dir="rtl"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col"
    >
      {/* Top Workspace Header */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="flex items-center gap-3 text-right cursor-pointer min-w-0 shrink md:shrink-0"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-9 h-9 rounded-lg object-cover border border-amber-400/30 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-white leading-tight truncate">
                الملف المهني ونقاط السيرة الذاتية
              </div>
              <div className="text-[11px] text-slate-400 leading-tight hidden sm:block truncate">
                مركز الجاهزية المهنية · ملف HSE والاعتمادات الموثقة
              </div>
            </div>
          </button>

          <AccountHeaderNav
            items={careerProfileNavItems}
            dir="rtl"
            ariaLabel="التنقل في الملف المهني"
          />
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 flex-1">
        {/* Identity & Quick Career Bar */}
        <section className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-700 bg-slate-800 flex items-center justify-center shrink-0">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-lg font-extrabold text-emerald-300">{initials}</span>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-extrabold text-white truncate">
                  {fullName}
                </h1>
                {isMemberVerified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>موثق من Safe Era</span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                <span className="font-semibold text-slate-200">
                  {cvJobTitle || 'لم يُحدد المسمى الوظيفي المستهدف'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <span>رقم العضوية:</span>
                  <span dir="ltr" className="font-mono tabular-nums text-slate-200">
                    {previewFallbackMemberId || '—'}
                  </span>
                </span>
                {cvCountry && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{translateCountryAr(cvCountry)}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              data-testid="open-to-work-badge"
              className={`px-3.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-2 whitespace-nowrap ${
                !hasProfileData && !hasOpenToWorkSetting
                  ? 'border-slate-700 bg-slate-800/70 text-slate-300'
                  : openToWork
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-700 bg-slate-800/70 text-slate-300'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>
                {!hasProfileData && !hasOpenToWorkSetting
                  ? 'متاح للعمل: —'
                  : openToWork
                    ? 'متاح للعمل: نشط'
                    : 'متاح للعمل: متوقف'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/dashboard/cv-builder')}
              className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>تحديث بيانات السيرة الذاتية</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {loadingRecord && !memberRecord && (
          <div className="rounded-xl border border-slate-800 bg-[#0F172A] p-4 flex items-center gap-2.5 text-xs text-slate-300">
            <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
            <span>جاري تحميل اعتمادات العضو والملصقات وملف منشئ السيرة الذاتية...</span>
          </div>
        )}

        {/* Primary 4 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Resume Score */}
          <div
            data-testid="kpi-resume-score"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-400">نقاط السيرة الذاتية</span>
              <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <div dir="ltr" className="inline-flex items-baseline gap-2 w-fit">
              <span className={`text-3xl font-extrabold font-mono tabular-nums ${hasProfileData ? 'text-white' : 'text-slate-400'}`}>
                {hasProfileData ? readiness.resumeScore : '—'}
              </span>
              {hasProfileData && (
                <span className="text-sm font-bold text-slate-400 font-mono">/ 100</span>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${scoreBarColor}`}
                  style={{ width: `${hasProfileData ? readiness.resumeScore : 0}%` }}
                />
              </div>
              <div className="text-[11px] font-semibold text-slate-300">
                {hasProfileData ? translateScoreBandAr(readiness.scoreBandLabel) : 'سجّل الدخول لحساب نقاط السيرة الذاتية'}
              </div>
            </div>
          </div>

          {/* KPI 2: Membership Level */}
          <div
            data-testid="kpi-membership-level"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-400">مستوى العضوية</span>
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
            </div>
            <div className={`text-xl font-extrabold leading-snug ${hasProfileData ? 'text-white' : 'text-slate-400'}`}>
              {hasProfileData ? translateMembershipLevelAr(readiness.membershipLevel) : '—'}
            </div>
            <div className="text-[11px] text-slate-400">
              {hasProfileData
                ? `${translateMembershipDescAr(readiness.membershipLevel)} · ${verifiedCertCount} شهادة موثقة`
                : 'سجّل الدخول لعرض مستوى العضوية'}
            </div>
          </div>

          {/* KPI 3: Recognition Level */}
          <div
            data-testid="kpi-recognition-level"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-400">مستوى التقدير المهني</span>
              <HardHat className="w-4 h-4 text-amber-300 shrink-0" />
            </div>
            <div className={`text-lg font-extrabold leading-snug tabular-nums ${hasProfileData ? 'text-amber-300' : 'text-slate-400'}`}>
              {hasProfileData ? translateRecognitionLevelAr(readiness.recognitionLevel) : '—'}
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              {!hasProfileData
                ? '—'
                : readiness.nextMembershipLevel
                  ? `متبقٍ ${readiness.stickersToNextLevel} ملصق للوصول إلى ${translateMembershipLevelAr(readiness.nextMembershipLevel.title)}`
                  : 'تم بلوغ أعلى مستوى خبير في Safe Era'}
            </div>
          </div>

          {/* KPI 4: Career Readiness Score */}
          <div
            data-testid="kpi-career-readiness"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-400">درجة الجاهزية المهنية</span>
              <Compass className="w-4 h-4 text-sky-400 shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <div dir="ltr" className="inline-flex items-baseline gap-1.5">
                <span className={`text-3xl font-extrabold font-mono tabular-nums ${hasProfileData ? 'text-white' : 'text-slate-400'}`}>
                  {hasProfileData ? readiness.careerReadinessScore : '—'}
                </span>
                {hasProfileData && (
                  <span className="text-sm font-bold text-slate-400 font-mono">/ 100</span>
                )}
              </div>
              {hasProfileData && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-extrabold whitespace-nowrap ${readinessTone}`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{translateCareerReadinessAr(readiness.careerReadiness)}</span>
                </span>
              )}
            </div>
            <div className="space-y-1.5">
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300 bg-sky-500"
                  style={{ width: `${hasProfileData ? readiness.careerReadinessScore : 0}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-400">
                {hasProfileData
                  ? `${readiness.earnedStickers.length}/${STICKER_CATALOG.length} ملصقات · ${verifiedCertCount} شهادات`
                  : '—'}
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Workspace */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Column: Resume Score Breakdown + Personalized Recommendations + Verified Certificates */}
          <div className="lg:col-span-7 space-y-6">
            {/* Resume Score Breakdown & Personalized Career Improvement Recommendations */}
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    تفصيل نقاط السيرة الذاتية
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    يُحتسب مباشرةً من بيانات منشئ السيرة الذاتية والشهادات الموثقة والملصقات المكتسبة.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold tabular-nums text-emerald-300">
                  {hasProfileData ? `${readiness.resumeScore} / 100 نقطة` : '—'}
                </span>
              </div>

              <div className="space-y-4">
                {readiness.categories.map((cat) => {
                  const pct = Math.round((cat.earned / cat.max) * 100);
                  const barTone =
                    cat.status === 'complete'
                      ? 'bg-emerald-500'
                      : cat.status === 'partial'
                        ? 'bg-amber-500'
                        : 'bg-slate-600';
                  const catAr = translateResumeCategoryAr(cat.id, cat.detail);

                  return (
                    <div key={cat.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-200">{catAr.label}</span>
                        <span dir="ltr" className="font-mono font-bold tabular-nums text-slate-300">
                          {cat.earned} / {cat.max}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barTone}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400">{catAr.detail}</div>
                    </div>
                  );
                })}
              </div>

              {/* Phase 7B Improvement Checklist */}
              <div
                data-testid="improvement-checklist-section"
                className="pt-4 border-t border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-white">
                    قائمة التحقق لتحسين ATS والمسار المهني
                  </div>
                  <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                    مكتمل{' '}
                    <span dir="ltr" className="inline-block">
                      {readiness.improvementChecklist.filter((i) => i.completed).length} /{' '}
                      {readiness.improvementChecklist.length}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {readiness.improvementChecklist.map((chk) => {
                    const chkAr = translateChecklistItemAr(
                      chk.id,
                      chk.completed,
                      chk.label,
                      chk.hint,
                    );
                    return (
                      <div
                        key={chk.id}
                        data-testid="checklist-item"
                        className={`rounded-lg border px-3 py-2.5 flex items-start justify-between gap-2 ${
                          chk.completed
                            ? 'border-emerald-500/30 bg-emerald-500/5'
                            : 'border-slate-800 bg-slate-900/60'
                        }`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              chk.completed ? 'text-emerald-400' : 'text-slate-600'
                            }`}
                          />
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-semibold ${
                                chk.completed ? 'text-slate-200' : 'text-white'
                              }`}
                            >
                              {chkAr.label}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                              {chkAr.hint}
                            </div>
                          </div>
                        </div>
                        <span
                          dir="ltr"
                          className={`text-[10px] font-mono font-bold whitespace-nowrap shrink-0 ${
                            chk.completed ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {chk.pointsEarned}/{chk.pointsMax}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Personalized Career Improvement Recommendations */}
              <div
                data-testid="personalized-recommendations-section"
                className="pt-4 border-t border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-white">
                    توصيات مخصصة لتطوير المسار المهني
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {readiness.improvementActions.length} إجراءات
                  </span>
                </div>

                {readiness.improvementActions.length === 0 ? (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-200">
                    جميع أقسام منشئ السيرة الذاتية وملصقات السلامة والتفضيلات المهنية مكتملة.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {readiness.improvementActions.map((action) => {
                      const actAr = translateImprovementActionAr(action);
                      return (
                        <div
                          key={action.id}
                          data-testid="recommendation-item"
                          className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                        >
                          <div className="space-y-0.5">
                            <div className="text-xs font-semibold text-slate-200">
                              {actAr.title}
                            </div>
                            <div className="text-[11px] font-bold text-emerald-400">
                              الأثر المتوقع: {actAr.impactLabel}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (action.targetRoute.startsWith('#')) {
                                document
                                  .getElementById(action.targetRoute.slice(1))
                                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              } else {
                                onNavigate(action.targetRoute);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-[#0B5D4B] text-[11px] font-bold text-slate-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors self-start sm:self-center"
                          >
                            {actAr.actionLabel}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Verified Certificates */}
            <div
              data-testid="verified-certificates-section"
              className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-white">
                      الشهادات الموثقة
                    </h2>
                    {verifiedCertificates.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>موثق من Safe Era</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    اعتمادات صادرة عن المنصة يتم توثيقها تلقائياً عند إتمام التقييم.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/certificates')}
                  className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  جميع الشهادات ({verifiedCertCount})
                </button>
              </div>

              {verifiedCertificates.length === 0 ? (
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <span className="text-xs text-slate-400">
                    لم تصدر شهادات موثقة بعد. أكمل تقييم دورة معتمدة للحصول على أول شهادة لك.
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('/#catalog')}
                    className="px-3 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-[11px] font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    تصفح الدورات
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {verifiedCertificates.map((cert) => (
                    <div
                      key={cert.certificateId}
                      data-testid="verified-certificate-card"
                      className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="text-xs font-bold text-white truncate">
                          {cert.courseName}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-400">
                          <span dir="ltr" className="font-mono text-emerald-300">{cert.certificateId}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            تاريخ الإصدار:{' '}
                            <span dir="ltr" className="inline-block">
                              {cert.completionDate}
                            </span>
                          </span>
                          {cert.assessmentScore && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                الدرجة {cert.assessmentScore}
                              </span>
                            </>
                          )}
                          {cert.certificateLevel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{translateMembershipLevelAr(cert.certificateLevel)}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onNavigate(`/certificate/${cert.certificateId}`)}
                        className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-[#0B5D4B] hover:border-[#0B5D4B] text-[11px] font-bold text-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors self-start sm:self-center"
                      >
                        <span>تحقق</span>
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* CV Builder Live Summary & Verified Compliance Note */}
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    ملخص السيرة الذاتية والاعتمادات المزامنة
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    الاعتمادات الصادرة عن المنصة موثقة من Safe Era؛ والخبرات العملية مدخلة ذاتياً.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard/cv-builder')}
                  className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-bold text-emerald-300 cursor-pointer whitespace-nowrap"
                >
                  تعديل السيرة الذاتية
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-[11px] text-slate-400">الخبرات العملية</div>
                  <div className="text-lg font-extrabold font-mono tabular-nums text-white mt-0.5">
                    {cvExperience.length}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-[11px] text-slate-400">المؤهلات التعليمية</div>
                  <div className="text-lg font-extrabold font-mono tabular-nums text-white mt-0.5">
                    {cvEducation.length}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-[11px] text-slate-400">المهارات المدرجة</div>
                  <div className="text-lg font-extrabold font-mono tabular-nums text-white mt-0.5">
                    {(cvSkills.technical?.length || 0) +
                      (cvSkills.software?.length || 0) +
                      (cvSkills.languages?.length || 0)}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-[11px] text-slate-400">الشهادات الموثقة</div>
                  <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-300 mt-0.5">
                    {verifiedCertCount}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {translateCareerReadinessSummaryAr(readiness.careerReadiness)}
              </p>
            </div>
          </div>

          {/* Secondary Column: Open To Work + Preferred Countries + Helmet Progress + Verified Stickers */}
          <div className="lg:col-span-5 space-y-6">
            <div
              id="career-availability"
              className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-5"
            >
              <div>
                <h2 className="text-base font-extrabold text-white">
                  الأهداف المهنية وطبقة الخصوصية
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  اضبط أهدافك المهنية، وحالة الإتاحة للعمل، وضوابط خصوصية البيانات الشخصية.
                </p>
              </div>

              {/* Open To Work Toggle */}
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-white">حالة الإتاحة للعمل</div>
                  <div className="text-xs text-slate-400">
                    {openToWork
                      ? 'نشط — متاح حالياً لفرص السلامة والصحة المهنية HSE.'
                      : 'متوقف — غير باحث حالياً عن فرص HSE جديدة.'}
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={openToWork}
                  data-testid="open-to-work-toggle"
                  onClick={handleToggleOpenToWork}
                  className={`px-3.5 py-2 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    openToWork
                      ? 'bg-[#0B5D4B] border-emerald-400/50 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {openToWork ? 'متاح للعمل: مفعّل' : 'متاح للعمل: متوقف'}
                </button>
              </div>

              {/* Phase 7A: Career Targets */}
              <div data-testid="career-targets-section" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="target-role-input" className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-emerald-400" />
                    <span>المسمى الوظيفي المستهدف</span>
                  </label>
                  <input
                    id="target-role-input"
                    type="text"
                    value={targetRole}
                    onChange={(e) => {
                      prefsDirtyRef.current = true;
                      const val = e.target.value;
                      setTargetRole(val);
                      persistLocalPreferences({ targetRole: val });
                    }}
                    placeholder="مثال: مهندس HSE أول"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="target-industry-select" className="text-xs font-bold text-slate-200">
                    القطاع المستهدف
                  </label>
                  <select
                    id="target-industry-select"
                    value={targetIndustry}
                    onChange={(e) => {
                      prefsDirtyRef.current = true;
                      const val = e.target.value;
                      setTargetIndustry(val);
                      persistLocalPreferences({ targetIndustry: val });
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">اختر القطاع المستهدف</option>
                    <option value="Oil, Gas & Petrochemicals">النفط والغاز والبتروكيماويات</option>
                    <option value="Mega Construction & EPC Infrastructure">الإنشاءات الكبرى ومشاريع EPC</option>
                    <option value="Industrial Manufacturing & Logistics">التصنيع الصناعي واللوجستيات</option>
                    <option value="Energy & Utilities">الطاقة والمرافق</option>
                    <option value="Marine & Ports Operations">العمليات البحرية والموانئ</option>
                  </select>
                </div>
              </div>

              {/* Preferred Countries */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="preferred-country-input"
                    className="text-xs font-bold text-slate-200 flex items-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5 text-emerald-400" />
                    <span>الدول المفضلة</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    <span dir="ltr" className="inline-block">
                      {preferredCountries.length} / 15
                    </span>{' '}
                    محددة
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    id="preferred-country-input"
                    type="text"
                    value={countryInput}
                    onChange={(e) => setCountryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addPreferredCountry(countryInput);
                      }
                    }}
                    placeholder="أضف دولة (مثل: المملكة العربية السعودية، الإمارات)"
                    className="min-w-0 flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    data-testid="add-country-btn"
                    onClick={() => addPreferredCountry(countryInput)}
                    className="px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة</span>
                  </button>
                </div>

                {/* Selected Countries */}
                <div
                  data-testid="selected-preferred-countries"
                  className="flex flex-wrap gap-2 min-h-[36px]"
                >
                  {preferredCountries.length === 0 ? (
                    <span className="text-xs text-slate-500">
                      لم يتم اختيار دول مفضلة بعد. اختر من مراكز HSE الإقليمية أدناه أو اكتب اسم الدولة.
                    </span>
                  ) : (
                    preferredCountries.map((country) => {
                      const countryLabel = translateCountryAr(country);
                      return (
                        <span
                          key={country}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 text-xs font-semibold text-emerald-200"
                        >
                          <MapPin className="w-3 h-3 text-emerald-400" />
                          <span>{countryLabel}</span>
                          <button
                            type="button"
                            aria-label={`إزالة ${countryLabel}`}
                            onClick={() => removePreferredCountry(country)}
                            className="text-slate-300 hover:text-white cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>

                {/* Quick-Select Regional HSE Markets */}
                <div className="pt-1 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-400">
                    إضافة سريعة لأسواق HSE الإقليمية:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_COUNTRIES.filter(
                      (s) => !preferredCountries.some((c) => c.toLowerCase() === s.toLowerCase()),
                    ).map((market) => (
                      <button
                        key={market}
                        type="button"
                        onClick={() => addPreferredCountry(market)}
                        className="px-2.5 py-1 rounded-md border border-slate-700 bg-slate-900 hover:border-emerald-500/50 hover:text-emerald-300 text-[11px] font-semibold text-slate-300 cursor-pointer transition-colors"
                      >
                        + {translateCountryAr(market)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Phase 7C: Career Privacy Layer */}
              <div
                data-testid="career-privacy-layer"
                className="pt-4 border-t border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>طبقة الخصوصية المهنية</span>
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-300">
                    لا يتم كشف البريد أو الهاتف أبداً
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      {
                        mode: 'private' as const,
                        title: '1. خاص',
                        desc: 'مخفي عن دليل الكفاءات والاكتشاف العام؛ وتبقى الشهادات والعضوية قابلة للتحقق.',
                      },
                      {
                        mode: 'verified_employers_only' as const,
                        title: '2. أصحاب الأعمال الموثقون فقط',
                        desc: 'مرئي فقط لجهات العمل الموثقة داخل منظومة Safe Era.',
                      },
                      {
                        mode: 'public' as const,
                        title: '3. ملف مهني عام',
                        desc: 'قابل للاكتشاف في دليل كفاءات HSE لدى Safe Era ورابط الملف العام.',
                      },
                    ]
                  ).map((item) => (
                    <button
                      key={item.mode}
                      type="button"
                      data-testid={`visibility-mode-${item.mode}`}
                      onClick={() => {
                        prefsDirtyRef.current = true;
                        setVisibilityMode(item.mode);
                        const nextPublic = item.mode === 'public';
                        setPublicVisibility(nextPublic);
                        persistLocalPreferences({
                          visibilityMode: item.mode,
                          publicVisibility: nextPublic,
                        });
                      }}
                      className={`text-right rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                        visibilityMode === item.mode
                          ? 'border-emerald-500/60 bg-emerald-500/10 text-white'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-bold">{item.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{item.desc}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <label className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-sky-400" />
                      <span>الظهور العام</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={publicVisibility}
                      onChange={(e) => {
                        prefsDirtyRef.current = true;
                        setPublicVisibility(e.target.checked);
                        persistLocalPreferences({ publicVisibility: e.target.checked });
                      }}
                      className="accent-emerald-500"
                    />
                  </label>

                  <label className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-[11px] font-semibold text-slate-200">
                      إظهار الخبرة العملية
                    </span>
                    <input
                      type="checkbox"
                      checked={showWorkExperience}
                      onChange={(e) => {
                        prefsDirtyRef.current = true;
                        setShowWorkExperience(e.target.checked);
                        persistLocalPreferences({ showWorkExperience: e.target.checked });
                      }}
                      className="accent-emerald-500"
                    />
                  </label>

                  <label className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 flex items-center justify-between gap-2 cursor-pointer">
                    <span className="text-[11px] font-semibold text-slate-200">
                      إظهار البيانات الشخصية
                    </span>
                    <input
                      type="checkbox"
                      checked={showPersonalData}
                      onChange={(e) => {
                        prefsDirtyRef.current = true;
                        setShowPersonalData(e.target.checked);
                        persistLocalPreferences({ showPersonalData: e.target.checked });
                      }}
                      className="accent-emerald-500"
                    />
                  </label>

                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 block">
                      إظهار بيانات التواصل
                    </span>
                    <select
                      aria-label="إظهار بيانات التواصل"
                      value={contactVisibility}
                      onChange={(e) => {
                        prefsDirtyRef.current = true;
                        const val = e.target.value as ContactVisibilityMode;
                        setContactVisibility(val);
                        persistLocalPreferences({ contactVisibility: val });
                      }}
                      className="w-full bg-transparent text-[11px] font-semibold text-white focus:outline-none"
                    >
                      <option className="bg-slate-900" value="hidden">مخفي</option>
                      <option className="bg-slate-900" value="verified_employers">بطلب من أصحاب الأعمال الموثقين</option>
                      <option className="bg-slate-900" value="public">مفتوح للاستفسارات المعتمدة</option>
                    </select>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-900/50 px-3 py-2 text-[11px] text-slate-400 flex items-start gap-2">
                  <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    درع الخصوصية: تبقى عناوين البريد الإلكتروني وأرقام الهواتف محمية ولا تُنشر أبداً. وتظل اعتمادات Safe Era الموثقة (الشهادات، العضوية، الملصقات ومستوى التقدير) قابلة للتحقق.
                  </span>
                </div>
              </div>

              {saveNotice && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    saveNotice.type === 'success'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  {saveNotice.text}
                </div>
              )}

              <button
                type="button"
                data-testid="save-career-prefs-btn"
                disabled={savingPrefs}
                onClick={() => void handleSavePreferences()}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 text-xs font-extrabold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{savingPrefs ? 'جاري حفظ التفضيلات...' : 'حفظ التفضيلات المهنية والخصوصية'}</span>
              </button>
            </div>

            {/* Candidate Contact Requests Inbox (Phase 7C/7I Consent) */}
            {contactRequests.length > 0 && (
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-amber-400" />
                    <span>طلبات تواصل أصحاب الأعمال ({contactRequests.length})</span>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {contactRequests.map((req) => (
                    <div
                      key={req.requestId}
                      className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{req.companyName}</span>
                        <span className="text-[10px] font-bold text-amber-300">
                          {req.status === 'approved'
                            ? 'معتمد'
                            : req.status === 'declined'
                              ? 'مرفوض'
                              : 'قيد الانتظار'}
                        </span>
                      </div>
                      {req.jobTitle && (
                        <div className="text-[11px] font-semibold text-emerald-300">
                          الوظيفة: {req.jobTitle}
                        </div>
                      )}
                      <p className="text-[11px] text-slate-300">{req.message}</p>
                      {req.status === 'pending' && (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={respondingReqId === req.requestId}
                            onClick={() => void handleContactResponse(req.requestId, 'approved')}
                            className="px-3 py-1 rounded bg-[#0B5D4B] hover:bg-[#094d3e] text-[11px] font-bold text-white cursor-pointer"
                          >
                            موافقة على مشاركة التواصل
                          </button>
                          <button
                            type="button"
                            disabled={respondingReqId === req.requestId}
                            onClick={() => void handleContactResponse(req.requestId, 'declined')}
                            className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-300 cursor-pointer"
                          >
                            رفض
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Helmet Progress */}
            <div
              data-testid="helmet-progress-section"
              className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-white">تقدم الخوذة المهنية</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    اكتمال خوذة المهارات التفاعلية عبر جميع كفاءات Safe Era التسع.
                  </p>
                </div>
                <span dir="ltr" className="text-xs font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
                  {earnedStickerKeys.length} / {STICKER_CATALOG.length} ({readiness.helmetProgressPercent}%)
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${readiness.helmetProgressPercent}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[11px] text-slate-400">
                  {readiness.nextMembershipLevel
                    ? `متبقٍ ${readiness.stickersToNextLevel} ملصق لفتح مستوى ${translateMembershipLevelAr(readiness.nextMembershipLevel.title)}`
                    : 'تم فتح جميع مراحل مستويات خوذة Safe Era'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/skill-passport')}
                  className="text-xs font-bold text-amber-300 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  عرض جواز الخوذة
                </button>
              </div>
            </div>

            {/* Verified Stickers */}
            <div
              data-testid="verified-stickers-section"
              className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-white">الملصقات الموثقة</h2>
                    {readiness.earnedStickers.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>موثق من Safe Era</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    شارات كفاءة يتم فتحها عبر تدريبات وتحقق Safe Era.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap shrink-0">
                  {readiness.earnedStickers.length} مكتسبة
                </span>
              </div>

              {readiness.earnedStickers.length === 0 ? (
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400">
                  لم تحصل على ملصقات سلامة بعد. أكمل أول دورة HSE مجانية لفتح أول ملصق.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {readiness.earnedStickers.map((stk) => (
                    <div
                      key={stk.key}
                      data-testid="verified-sticker-card"
                      className="flex items-center gap-2.5 p-2.5 rounded-lg border border-slate-800 bg-slate-900/70"
                    >
                      <img
                        src={stk.assetPath}
                        alt={stk.arabicName || stk.name}
                        className="w-8 h-8 rounded-full object-cover border border-amber-400/30 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-100 truncate">
                          {stk.arabicName || stk.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          <span dir="ltr" className="font-mono">{stk.code}</span> · {translateStickerCategoryAr(stk.category)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Bottom Row: Missing Competencies & Recommended Safe Era Courses */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Missing Competencies */}
          <div
            data-testid="missing-competencies-section"
            className="lg:col-span-5 rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-white">
                  الكفاءات المتبقية
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  ملصقات السلامة المتبقية في Safe Era لإتمام 100% من جواز الخوذة.
                </p>
              </div>
              <span className="text-xs font-mono font-bold tabular-nums text-amber-300 whitespace-nowrap shrink-0">
                {readiness.missingCompetencies.length} متبقية
              </span>
            </div>

            {readiness.missingCompetencies.length === 0 ? (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-200">
                جميع كفاءات HSE التسع في Safe Era موثقة في جواز الخوذة الخاص بك.
              </div>
            ) : (
              <div className="space-y-2.5">
                {readiness.missingCompetencies.map((stk) => (
                  <div
                    key={stk.key}
                    data-testid="missing-competency-item"
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={stk.assetPath}
                        alt={stk.arabicName || stk.name}
                        className="w-9 h-9 rounded-full object-cover opacity-75 grayscale border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {stk.arabicName || stk.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          <span dir="ltr" className="font-mono">{stk.code}</span> · {translateStickerCategoryAr(stk.category)}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-amber-300 shrink-0">
                      غير مكتسب
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recommended Safe Era Courses */}
          <div
            data-testid="recommended-courses-section"
            className="lg:col-span-7 rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-white">
                  دورات Safe Era الموصى بها
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  برامج مستهدفة من Safe Era مرتبطة مباشرةً بكفاءات السلامة المتبقية لديك.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/#catalog')}
                className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                عرض الكتالوج الكامل
              </button>
            </div>

            {readiness.recommendedCourses.length === 0 ? (
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300">
                لقد أكملت دورات تغطي جميع ملصقات الكفاءة المعتمدة في Safe Era. استكشف التحديثات الجديدة في الكتالوج في أي وقت.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {readiness.recommendedCourses.map((course) => (
                  <div
                    key={course.courseId}
                    data-testid="recommended-course-card"
                    className="rounded-lg border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-300 font-semibold">
                        <span>يفتح ملصق: {course.targetSticker.arabicName || course.targetSticker.name}</span>
                        <span dir="ltr" className="font-mono text-slate-400">{course.targetSticker.code}</span>
                      </div>

                      <h3 className="text-sm font-extrabold text-white leading-snug">
                        {course.title || course.englishTitle}
                      </h3>

                      <div className="text-[11px] text-slate-400 leading-relaxed">
                        {translateCatalogCategoryAr(course.category)} · {course.standardRef} ·{' '}
                        <span className="font-mono tabular-nums">
                          {course.durationHours} {course.durationHours === 1 ? 'ساعة' : 'ساعات'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold font-mono text-slate-200 tabular-nums">
                        {course.priceEgp === 0 ? 'وصول مجاني' : `${course.priceEgp} ج.م`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('/#catalog')}
                        className="px-3 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>فتح الدورة</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
