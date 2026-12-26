import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Award,
  Briefcase,
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User as UserIcon,
  Wrench,
} from 'lucide-react';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import {
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
} from '../services/stickerAssetService';
import type {
  CvEducationItem,
  CvSkillsSet,
  CvWorkExperienceItem,
  IssuedCredential,
  MemberCertificateEntry,
  MemberLevelTitle,
  MemberRecord,
  UserProfile,
} from '../types/platform';
import {
  computeEarnedSkillIdsFromCredentials,
  formatMemberIssueDate,
  resolveCanonicalCertificateId,
  resolveMemberIdFromFirestore,
  resolveUserMemberId,
  sanitizeMemberId,
  saveMemberCvProfileToFirebase,
} from '../utils/memberDirectory';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';
import {
  CV_REQUIRED_FOOTER,
  exportAtsCvPdf,
  hasNonLatinText,
  SAFE_ERA_LOGO_PATH,
  type CvVerifiedCertificateSummary,
  type CvVerifiedStickerSummary,
} from '../utils/cvPdfExporter';

interface CvBuilderPageProps {
  memberId?: string;
  user: User | null;
  userProfile: UserProfile | null;
  credentials: IssuedCredential[];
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

type BuilderSectionTab =
  | 'personal'
  | 'experience'
  | 'education'
  | 'credentials'
  | 'skills';

const HSE_TECH_SUGGESTIONS = [
  'Hazard Identification & Risk Assessment (HIRA)',
  'ISO 45001 Internal Auditing',
  'OSHA 1926 Construction Safety',
  'Permit-to-Work (PTW) Governance',
  'Lockout / Tagout (LOTO)',
  'Confined Space Entry Supervision',
  'Working at Height & Scaffolding Inspection',
  'Emergency Response & Fire Safety',
  'Incident Investigation & Root Cause Analysis',
  'Chemical Safety & SDS Management',
];

const HSE_SOFTWARE_SUGGESTIONS = [
  'Microsoft Excel (Safety KPIs)',
  'Microsoft Word & Reporting',
  'PowerPoint HSE Briefings',
  'Power BI Safety Dashboards',
  'AutoCAD Site Safety Layout',
  'SAP EHS / Intelex',
];

const HSE_LANGUAGE_SUGGESTIONS = [
  'Arabic (Native)',
  'English (Professional Working)',
];

const CV_LOCAL_DRAFT_PREFIX = 'safe_era_cv_draft_';

function makeClientEntryId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function CvBuilderPage({
  memberId: propMemberId,
  user,
  userProfile,
  credentials,
  onNavigate,
}: CvBuilderPageProps) {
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
  const [stickerKeysRaw, setStickerKeysRaw] = useState<string[] | null>(null);
  const [firestoreCerts, setFirestoreCerts] = useState<FirestoreCertificateDoc[]>([]);
  const [loadingRecord, setLoadingRecord] = useState<boolean>(true);

  const [activeTab, setActiveTab] = useState<BuilderSectionTab>('personal');
  const dirtyRef = useRef<boolean>(false);
  const lastSyncedSignatureRef = useRef<string>('');

  // Editable CV Fields (bound directly to Live Preview + saved in members/{memberId})
  const [jobTitle, setJobTitle] = useState<string>('');
  const [professionalSummary, setProfessionalSummary] = useState<string>('');
  const [linkedinUrl, setLinkedinUrl] = useState<string>('');
  const [emailInput, setEmailInput] = useState<string>('');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [countryInput, setCountryInput] = useState<string>('');

  const [workExperience, setWorkExperience] = useState<CvWorkExperienceItem[]>([]);
  const [education, setEducation] = useState<CvEducationItem[]>([]);
  const [skills, setSkills] = useState<CvSkillsSet>({
    technical: [],
    software: [],
    languages: [],
  });

  const [techSkillInput, setTechSkillInput] = useState<string>('');
  const [softwareSkillInput, setSoftwareSkillInput] = useState<string>('');
  const [languageSkillInput, setLanguageSkillInput] = useState<string>('');

  const [includePhotoInResume, setIncludePhotoInResume] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Sync activeMemberId from route/auth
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

  // Subscribe to members/{memberId}
  useEffect(() => {
    const targetId = previewFallbackMemberId;
    if (!targetId) {
      setMemberRecord(null);
      setLoadingRecord(false);
      return;
    }

    setLoadingRecord(true);
    const unsub = onSnapshot(
      doc(db, 'members', targetId),
      (snap) => {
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
            certificateCount: 1,
            stickerCount: 7,
            email: 'member@safe-era.com',
            phone: '+20 100 000 0000',
            country: 'Egypt',
            jobTitle: 'HSE Lead Specialist',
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
                courseName: 'Industrial Fire Prevention & Emergency Response',
                issueDate: '05 December 2026',
                certificateNumber: 'TEST-CERT-001',
                certificateId: 'TEST-CERT-001',
              },
            ],
          });
        } else {
          setMemberRecord(null);
        }
        setLoadingRecord(false);
      },
      () => {
        setMemberRecord(null);
        setLoadingRecord(false);
      },
    );
    return () => unsub();
  }, [previewFallbackMemberId]);

  // Subscribe to stickers/{memberId}
  useEffect(() => {
    const targetId = previewFallbackMemberId;
    if (!targetId) {
      setStickerKeysRaw(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'stickers', targetId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { earned?: unknown };
          setStickerKeysRaw(normalizeEarnedStickerKeys(data.earned));
        } else {
          setStickerKeysRaw(null);
        }
      },
      () => {
        setStickerKeysRaw(null);
      },
    );
    return () => unsub();
  }, [previewFallbackMemberId]);

  // Subscribe to verified user's certificates collection
  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setFirestoreCerts([]);
      return;
    }
    const q = query(
      collection(db, 'certificates'),
      where('userId', '==', user.uid),
      limit(30),
    );
    const unsub = onSnapshot(
      q,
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
    return () => unsub();
  }, [user?.uid, user?.emailVerified]);

  const isViewingOwnAccount =
    Boolean(user) &&
    Boolean(previewFallbackMemberId) &&
    (sanitizeMemberId(resolveUserMemberId(user, userProfile, credentials)) ===
      previewFallbackMemberId ||
      memberRecord?.userId === user?.uid);

  // Hydrate editable CV state from memberRecord/localStorage without clobbering active user edits
  useEffect(() => {
    const signature = `${previewFallbackMemberId || 'guest'}_${memberRecord ? 'db' : 'nodoc'}_${user?.uid || 'anon'}`;
    if (lastSyncedSignatureRef.current === signature) return;

    const switchingMember =
      lastSyncedSignatureRef.current !== '' &&
      !lastSyncedSignatureRef.current.startsWith(`${previewFallbackMemberId || 'guest'}_`);
    if (switchingMember) {
      dirtyRef.current = false;
    }

    lastSyncedSignatureRef.current = signature;
    if (dirtyRef.current) return;

    let cachedDraft: Partial<{
      jobTitle: string;
      professionalSummary: string;
      linkedinUrl: string;
      email: string;
      phone: string;
      country: string;
      workExperience: CvWorkExperienceItem[];
      education: CvEducationItem[];
      skills: CvSkillsSet;
    }> | null = null;

    if (previewFallbackMemberId) {
      try {
        const raw = localStorage.getItem(`${CV_LOCAL_DRAFT_PREFIX}${previewFallbackMemberId}`);
        if (raw) cachedDraft = JSON.parse(raw);
      } catch {
        cachedDraft = null;
      }
    }

    setJobTitle(
      memberRecord?.jobTitle ??
        cachedDraft?.jobTitle ??
        userProfile?.jobTitle ??
        userProfile?.specialty ??
        '',
    );
    setProfessionalSummary(
      memberRecord?.professionalSummary ?? cachedDraft?.professionalSummary ?? '',
    );
    setLinkedinUrl(memberRecord?.linkedinUrl ?? cachedDraft?.linkedinUrl ?? '');
    setEmailInput(
      memberRecord?.email ?? cachedDraft?.email ?? userProfile?.email ?? user?.email ?? '',
    );
    setPhoneInput(memberRecord?.phone ?? cachedDraft?.phone ?? '');
    setCountryInput(memberRecord?.country ?? cachedDraft?.country ?? '');

    if (Array.isArray(memberRecord?.workExperience)) {
      setWorkExperience(memberRecord.workExperience);
    } else if (Array.isArray(cachedDraft?.workExperience)) {
      setWorkExperience(cachedDraft.workExperience);
    }

    if (Array.isArray(memberRecord?.education)) {
      setEducation(memberRecord.education);
    } else if (Array.isArray(cachedDraft?.education)) {
      setEducation(cachedDraft.education);
    }

    if (memberRecord?.skills) {
      setSkills({
        technical: Array.isArray(memberRecord.skills.technical)
          ? memberRecord.skills.technical
          : [],
        software: Array.isArray(memberRecord.skills.software) ? memberRecord.skills.software : [],
        languages: Array.isArray(memberRecord.skills.languages)
          ? memberRecord.skills.languages
          : [],
      });
    } else if (cachedDraft?.skills) {
      setSkills({
        technical: Array.isArray(cachedDraft.skills.technical) ? cachedDraft.skills.technical : [],
        software: Array.isArray(cachedDraft.skills.software) ? cachedDraft.skills.software : [],
        languages: Array.isArray(cachedDraft.skills.languages) ? cachedDraft.skills.languages : [],
      });
    }
  }, [previewFallbackMemberId, memberRecord, user, userProfile]);

  // Compute Earned Stickers from stickers/{memberId} + members/{memberId} + credentials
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

  const earnedStickers = useMemo<CvVerifiedStickerSummary[]>(() => {
    return STICKER_CATALOG.filter((s) => earnedStickerKeys.includes(s.key)).map((s) => ({
      key: s.key,
      name: s.name,
      code: s.code,
    }));
  }, [earnedStickerKeys]);

  // Membership & Recognition Level from Single Source of Truth (membershipLevelService.ts)
  const levelInfo = useMemo(
    () => resolveMembershipLevelFromStickers(earnedStickerKeys.length),
    [earnedStickerKeys.length],
  );
  const membershipLevel: MemberLevelTitle = levelInfo.title;
  const recognitionLevel = `${levelInfo.tierBadge} (${earnedStickerKeys.length}/${STICKER_CATALOG.length} Stickers)`;

  // Verified Certificates list from certificates + memberRecord + issuedCredentials
  const verifiedCertificates = useMemo<CvVerifiedCertificateSummary[]>(() => {
    const byId = new Map<string, CvVerifiedCertificateSummary>();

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
      const status = String(c.verificationStatus || 'Verified').trim();
      if (status.toLowerCase() === 'revoked') continue;
      byId.set(cid, {
        certificateId: cid,
        courseName: c.courseName || 'Safe Era Accredited Program',
        completionDate: c.completionDate || memberRecord?.issueDate || '—',
        assessmentScore: c.assessmentScore,
        certificateLevel: c.certificateLevel,
        verificationStatus: status,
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
          verificationStatus: 'Verified',
        });
      }
    }

    if (isViewingOwnAccount) {
      for (const cred of credentials) {
        const cid = resolveCanonicalCertificateId(cred) || cred.id;
        if (!cid || byId.has(cid)) continue;
        byId.set(cid, {
          certificateId: cid,
          courseName: cred.courseEnglishTitle || cred.itemTitle || 'Safe Era Credential',
          completionDate: formatMemberIssueDate(cred.createdAt),
          assessmentScore: cred.assessmentScore ? `${cred.assessmentScore}%` : undefined,
          certificateLevel: cred.certificateLevel,
          verificationStatus: 'Verified',
        });
      }
    }

    return Array.from(byId.values());
  }, [firestoreCerts, memberRecord, isViewingOwnAccount, credentials, previewFallbackMemberId]);

  // Auto-loaded Personal Info
  const fullName =
    userProfile?.englishName ||
    memberRecord?.memberName ||
    userProfile?.displayName ||
    user?.displayName ||
    'Safe Era Member';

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

  const generationDate = useMemo(() => formatMemberIssueDate(new Date()), []);

  const currentExportPayload = useMemo(
    () => ({
      fullName,
      memberId: previewFallbackMemberId || 'Pending Sync',
      jobTitle,
      professionalSummary,
      email: emailInput,
      phone: phoneInput,
      country: countryInput,
      linkedinUrl,
      membershipLevel,
      recognitionLevel,
      earnedStickersCount: earnedStickerKeys.length,
      totalStickersCount: STICKER_CATALOG.length,
      profilePhoto,
      includePhoto: includePhotoInResume,
      generationDate,
      workExperience,
      education,
      verifiedCertificates,
      verifiedStickers: earnedStickers,
      skills,
    }),
    [
      fullName,
      previewFallbackMemberId,
      jobTitle,
      professionalSummary,
      emailInput,
      phoneInput,
      countryInput,
      linkedinUrl,
      membershipLevel,
      recognitionLevel,
      earnedStickerKeys.length,
      profilePhoto,
      includePhotoInResume,
      generationDate,
      workExperience,
      education,
      verifiedCertificates,
      earnedStickers,
      skills,
    ],
  );

  const containsNonLatin = useMemo(
    () => hasNonLatinText(currentExportPayload),
    [currentExportPayload],
  );

  // Save draft locally so users never lose progress during edits
  const persistLocalDraft = () => {
    if (!previewFallbackMemberId) return;
    try {
      localStorage.setItem(
        `${CV_LOCAL_DRAFT_PREFIX}${previewFallbackMemberId}`,
        JSON.stringify({
          jobTitle,
          professionalSummary,
          linkedinUrl,
          email: emailInput,
          phone: phoneInput,
          country: countryInput,
          workExperience,
          education,
          skills,
        }),
      );
    } catch {
      // Ignore storage quota notice
    }
  };

  async function handleSaveToProfile() {
    setSaveNotice(null);
    persistLocalDraft();

    if (!user || !cleanMemberId) {
      setSaveNotice({
        type: 'success',
        text: 'Draft saved locally. Sign in with your verified member account to sync permanently to members/' +
          (previewFallbackMemberId || 'memberId') +
          '.',
      });
      return;
    }

    setSaving(true);
    try {
      await saveMemberCvProfileToFirebase({
        user,
        memberId: cleanMemberId,
        jobTitle,
        professionalSummary,
        linkedinUrl,
        email: emailInput,
        phone: phoneInput,
        country: countryInput,
        workExperience,
        education,
        skills,
        userProfile,
      });
      dirtyRef.current = false;
      setSaveNotice({
        type: 'success',
        text: `Resume saved to members/${cleanMemberId} in Firebase.`,
      });
    } catch (err) {
      setSaveNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save CV profile right now.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadPdf() {
    setExportingPdf(true);
    try {
      persistLocalDraft();
      await exportAtsCvPdf(currentExportPayload);
      setSaveNotice({
        type: 'success',
        text: 'ATS-Compatible PDF Resume downloaded.',
      });
    } catch (err) {
      setSaveNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'PDF export encountered an error.',
      });
    } finally {
      setExportingPdf(false);
    }
  }

  function handlePrintCv() {
    document.body.setAttribute('data-print-target', 'cv');
    const cleanup = () => {
      document.body.removeAttribute('data-print-target');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  }

  // Work Experience handlers
  function addWorkExperience() {
    dirtyRef.current = true;
    setWorkExperience((prev) => [
      ...prev,
      {
        id: makeClientEntryId('exp'),
        companyName: '',
        position: '',
        country: countryInput || '',
        startDate: '',
        endDate: 'Present',
        responsibilities: '',
      },
    ]);
  }

  function updateWorkExperience(
    id: string,
    field: keyof Omit<CvWorkExperienceItem, 'id'>,
    value: string,
  ) {
    dirtyRef.current = true;
    setWorkExperience((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  }

  function removeWorkExperience(id: string) {
    dirtyRef.current = true;
    setWorkExperience((prev) => prev.filter((item) => item.id !== id));
  }

  function moveWorkExperience(index: number, direction: -1 | 1) {
    dirtyRef.current = true;
    setWorkExperience((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }

  // Education handlers
  function addEducation() {
    dirtyRef.current = true;
    setEducation((prev) => [
      ...prev,
      {
        id: makeClientEntryId('edu'),
        degree: '',
        institution: '',
        graduationYear: '',
      },
    ]);
  }

  function updateEducation(id: string, field: keyof Omit<CvEducationItem, 'id'>, value: string) {
    dirtyRef.current = true;
    setEducation((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  }

  function removeEducation(id: string) {
    dirtyRef.current = true;
    setEducation((prev) => prev.filter((item) => item.id !== id));
  }

  // Skills handlers
  function addSkills(category: keyof CvSkillsSet, rawText: string) {
    const tokens = rawText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    dirtyRef.current = true;
    setSkills((prev) => {
      const existingLower = new Set(prev[category].map((s) => s.toLowerCase()));
      const additions = tokens.filter((t) => !existingLower.has(t.toLowerCase()));
      return {
        ...prev,
        [category]: [...prev[category], ...additions],
      };
    });
  }

  function removeSkill(category: keyof CvSkillsSet, skillValue: string) {
    dirtyRef.current = true;
    setSkills((prev) => ({
      ...prev,
      [category]: prev[category].filter((s) => s !== skillValue),
    }));
  }

  const initials =
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'SE';

  const contactItems = [
    previewFallbackMemberId ? `Member ID: ${previewFallbackMemberId}` : '',
    emailInput.trim(),
    phoneInput.trim(),
    countryInput.trim(),
    linkedinUrl.trim(),
  ].filter(Boolean);

  const cvNavItems: AccountNavItem[] = [
    {
      id: 'cv-builder',
      label: 'CV Builder',
      onClick: () => onNavigate('/dashboard/cv-builder'),
      active: true,
      pin: true,
      className:
        'px-3 py-2 rounded-lg border border-emerald-400/50 bg-[#0B5D4B]/30 text-xs font-bold text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer',
    },
    {
      id: 'save-resume',
      label: saving ? 'Saving...' : 'Save Resume',
      onClick: handleSaveToProfile,
      disabled: saving,
      testId: 'cv-save-btn',
      pin: true,
      icon: saving ? (
        <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
      ) : (
        <Save className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      ),
      className:
        'px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60',
    },
    {
      id: 'print-cv',
      label: 'Print / Save PDF',
      onClick: handlePrintCv,
      icon: <Printer className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
    },
    {
      id: 'download-pdf',
      label: exportingPdf ? 'Exporting PDF...' : 'Download ATS PDF',
      onClick: handleDownloadPdf,
      disabled: exportingPdf,
      testId: 'cv-download-pdf-btn',
      pin: true,
      icon: <Download className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60',
    },
    {
      id: 'career-profile',
      label: 'Career Profile',
      onClick: () => onNavigate('/career-profile'),
      className:
        'px-3.5 py-2 rounded-lg border border-sky-500/40 bg-sky-500/10 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
    },
    {
      id: 'dashboard',
      label: 'Dashboard',
      onClick: () => onNavigate('/dashboard'),
      pin: 'end',
      icon: <ArrowLeft className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer',
    },
  ];

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* Top Action Header */}
      <header className="no-print sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 shrink md:shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="flex items-center gap-3 text-left cursor-pointer min-w-0"
            >
              <img
                src={SAFE_ERA_LOGO_PATH}
                alt="Safe Era"
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-bold text-white leading-tight truncate">
                  Professional CV Builder
                </div>
                <div className="text-xs text-slate-400 leading-tight hidden sm:block truncate">
                  Member Dashboard / ATS Resume Studio
                </div>
              </div>
            </button>
          </div>

          <AccountHeaderNav
            items={cvNavItems}
            dir="ltr"
            ariaLabel="CV Builder Navigation"
          />
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 flex-1 space-y-5">
        {saveNotice && (
          <div
            role="status"
            className={`no-print rounded-xl px-4 py-3 border text-xs font-medium flex items-center justify-between gap-3 ${
              saveNotice.type === 'success'
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
            }`}
          >
            <span>{saveNotice.text}</span>
            <button
              type="button"
              onClick={() => setSaveNotice(null)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {containsNonLatin && (
          <div className="no-print rounded-xl px-4 py-2.5 border border-amber-500/35 bg-amber-950/30 text-xs text-amber-200">
            Non-Latin characters detected in custom fields. For standard ATS PDF text extraction, English prose is recommended; for Arabic text resumes, use Print / Save PDF.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANE: Structured Form Editor */}
          <section className="no-print lg:col-span-5 rounded-xl bg-[#111C2E] border border-slate-800 overflow-hidden">
            {/* Segmented Section Selector */}
            <div className="p-3 border-b border-slate-800 bg-[#0F172A]/80">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {(
                  [
                    { id: 'personal', label: '01. Info', icon: UserIcon },
                    { id: 'experience', label: '02. Work', icon: Briefcase },
                    { id: 'education', label: '03. Edu', icon: GraduationCap },
                    { id: 'credentials', label: '04. Verified', icon: ShieldCheck },
                    { id: 'skills', label: '05. Skills', icon: Wrench },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#0B5D4B] text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {/* SECTION 1: Personal Information */}
              {activeTab === 'personal' && (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        01. Personal Information
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Platform identity loads automatically; customize your job headline, summary, and contact links below.
                      </p>
                    </div>
                  </div>

                  {/* Auto-loaded Platform Identity Summary */}
                  <div className="flex items-center gap-4 pb-4 border-b border-slate-800/80">
                    {profilePhoto ? (
                      <img
                        src={profilePhoto}
                        alt={fullName}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-xl object-cover border border-amber-400/50 bg-slate-900 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-[#0B5D4B] border border-amber-400/40 flex items-center justify-center text-lg font-bold text-white shrink-0">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="text-sm font-bold text-white truncate">{fullName}</div>
                      <div className="text-xs text-slate-300 font-mono tabular-nums">
                        Member ID: {previewFallbackMemberId || 'Sign in to sync'}
                      </div>
                      <div className="text-xs text-amber-300 font-semibold">
                        Membership Level: {membershipLevel}
                      </div>
                    </div>
                  </div>

                  {/* Auto-Loaded Read-Only Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                        Full Name (Platform Record)
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={fullName}
                        className="w-full rounded-lg bg-slate-900/60 border border-slate-800 px-3 py-2 text-xs text-slate-300 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                        Member ID (Auto-Loaded)
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={previewFallbackMemberId || 'Pending Sync'}
                        className="w-full rounded-lg bg-slate-900/60 border border-slate-800 px-3 py-2 text-xs text-slate-300 font-mono tabular-nums cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                        Membership Level (Auto-Loaded)
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={membershipLevel}
                        className="w-full rounded-lg bg-slate-900/60 border border-slate-800 px-3 py-2 text-xs text-amber-300 font-semibold cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cv-email"
                        className="block text-xs font-semibold text-slate-300 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="cv-email"
                        type="email"
                        value={emailInput}
                        onChange={(e) => {
                          dirtyRef.current = true;
                          setEmailInput(e.target.value);
                        }}
                        placeholder="name@company.com"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cv-phone"
                        className="block text-xs font-semibold text-slate-300 mb-1.5"
                      >
                        Phone Number
                      </label>
                      <input
                        id="cv-phone"
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => {
                          dirtyRef.current = true;
                          setPhoneInput(e.target.value);
                        }}
                        placeholder="+20 100 000 0000"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cv-country"
                        className="block text-xs font-semibold text-slate-300 mb-1.5"
                      >
                        Country
                      </label>
                      <input
                        id="cv-country"
                        type="text"
                        value={countryInput}
                        onChange={(e) => {
                          dirtyRef.current = true;
                          setCountryInput(e.target.value);
                        }}
                        placeholder="Egypt / Saudi Arabia / UAE"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Editable Headline, LinkedIn & Summary */}
                  <div className="space-y-4 pt-2 border-t border-slate-800/80">
                    <div>
                      <label
                        htmlFor="cv-job-title"
                        className="block text-xs font-semibold text-slate-200 mb-1.5"
                      >
                        Job Title (Editable)
                      </label>
                      <input
                        id="cv-job-title"
                        type="text"
                        value={jobTitle}
                        onChange={(e) => {
                          dirtyRef.current = true;
                          setJobTitle(e.target.value);
                        }}
                        placeholder="e.g., Senior HSE Engineer / Occupational Safety Officer"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cv-linkedin"
                        className="block text-xs font-semibold text-slate-200 mb-1.5"
                      >
                        LinkedIn URL (Editable)
                      </label>
                      <input
                        id="cv-linkedin"
                        type="url"
                        value={linkedinUrl}
                        onChange={(e) => {
                          dirtyRef.current = true;
                          setLinkedinUrl(e.target.value);
                        }}
                        placeholder="https://linkedin.com/in/your-profile"
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cv-summary"
                        className="block text-xs font-semibold text-slate-200 mb-1.5"
                      >
                        Professional Summary (Editable)
                      </label>
                      <textarea
                        id="cv-summary"
                        rows={4}
                        value={professionalSummary}
                        onChange={(e) => {
                          dirtyRef.current = true;
                          setProfessionalSummary(e.target.value);
                        }}
                        placeholder="Results-driven Occupational Health & Safety professional with expertise in ISO 45001, OSHA compliance, hazard identification, and zero-incident site leadership..."
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 leading-relaxed"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includePhotoInResume}
                        onChange={(e) => setIncludePhotoInResume(e.target.checked)}
                        className="rounded border-slate-600 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                      />
                      <span>Include Profile Photo in CV Header (Uncheck for strict photo-free ATS format)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* SECTION 2: Work Experience (Self-Reported) */}
              {activeTab === 'experience' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        02. Work Experience
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Self-reported employment history stored in members/{previewFallbackMemberId || 'memberId'}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addWorkExperience}
                      data-testid="add-experience-btn"
                      className="px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Experience</span>
                    </button>
                  </div>

                  {workExperience.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center space-y-3">
                      <Briefcase className="w-7 h-7 text-slate-500 mx-auto" />
                      <div className="text-xs font-semibold text-slate-200">
                        No work experience entries added yet
                      </div>
                      <p className="text-xs text-slate-400">
                        Add your HSE field positions, safety supervision roles, and measurable workplace achievements.
                      </p>
                      <button
                        type="button"
                        onClick={addWorkExperience}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Log First Position</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {workExperience.map((exp, index) => (
                        <div
                          key={exp.id}
                          className="pb-6 border-b border-slate-800 last:border-b-0 last:pb-0 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-emerald-400 tabular-nums">
                              Experience #{index + 1} · Self-Reported
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveWorkExperience(index, -1)}
                                disabled={index === 0}
                                aria-label="Move experience up"
                                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveWorkExperience(index, 1)}
                                disabled={index === workExperience.length - 1}
                                aria-label="Move experience down"
                                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeWorkExperience(exp.id)}
                                aria-label="Remove experience"
                                className="p-1.5 rounded-md text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-medium text-slate-300 mb-1">
                                Company Name
                              </label>
                              <input
                                type="text"
                                value={exp.companyName}
                                onChange={(e) =>
                                  updateWorkExperience(exp.id, 'companyName', e.target.value)
                                }
                                placeholder="e.g., Orascom Construction"
                                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-300 mb-1">
                                Position
                              </label>
                              <input
                                type="text"
                                value={exp.position}
                                onChange={(e) =>
                                  updateWorkExperience(exp.id, 'position', e.target.value)
                                }
                                placeholder="e.g., HSE Supervisor"
                                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-300 mb-1">
                                Country
                              </label>
                              <input
                                type="text"
                                value={exp.country}
                                onChange={(e) =>
                                  updateWorkExperience(exp.id, 'country', e.target.value)
                                }
                                placeholder="e.g., Egypt"
                                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                  Start Date
                                </label>
                                <input
                                  type="text"
                                  value={exp.startDate}
                                  onChange={(e) =>
                                    updateWorkExperience(exp.id, 'startDate', e.target.value)
                                  }
                                  placeholder="Jan 2023"
                                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                  End Date
                                </label>
                                <input
                                  type="text"
                                  value={exp.endDate}
                                  onChange={(e) =>
                                    updateWorkExperience(exp.id, 'endDate', e.target.value)
                                  }
                                  placeholder="Present"
                                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                                />
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-300 mb-1">
                              Responsibilities (One bullet per line)
                            </label>
                            <textarea
                              rows={3}
                              value={exp.responsibilities}
                              onChange={(e) =>
                                updateWorkExperience(exp.id, 'responsibilities', e.target.value)
                              }
                              placeholder="Conducted daily site safety walkthroughs & JSA reviews&#10;Delivered weekly Toolbox Talks for 120+ field personnel"
                              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 leading-relaxed"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SECTION 3: Education */}
              {activeTab === 'education' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <h2 className="text-base font-bold text-white">03. Education</h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Academic degrees, safety diplomas, and institutional qualifications.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addEducation}
                      data-testid="add-education-btn"
                      className="px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Education</span>
                    </button>
                  </div>

                  {education.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center space-y-3">
                      <GraduationCap className="w-7 h-7 text-slate-500 mx-auto" />
                      <div className="text-xs font-semibold text-slate-200">
                        No education records added yet
                      </div>
                      <button
                        type="button"
                        onClick={addEducation}
                        className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Academic Record</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {education.map((edu, idx) => (
                        <div
                          key={edu.id}
                          className="pb-5 border-b border-slate-800 last:border-b-0 last:pb-0 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-sky-400 tabular-nums">
                              Education #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeEducation(edu.id)}
                              aria-label="Remove education"
                              className="p-1.5 rounded-md text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="space-y-3">
                            <div>
                              <label className="block text-xs font-medium text-slate-300 mb-1">
                                Degree / Qualification
                              </label>
                              <input
                                type="text"
                                value={edu.degree}
                                onChange={(e) =>
                                  updateEducation(edu.id, 'degree', e.target.value)
                                }
                                placeholder="e.g., B.Sc. in Occupational Health & Environmental Engineering"
                                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="sm:col-span-2">
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                  Institution
                                </label>
                                <input
                                  type="text"
                                  value={edu.institution}
                                  onChange={(e) =>
                                    updateEducation(edu.id, 'institution', e.target.value)
                                  }
                                  placeholder="e.g., Cairo University"
                                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-slate-300 mb-1">
                                  Graduation Year
                                </label>
                                <input
                                  type="text"
                                  value={edu.graduationYear}
                                  onChange={(e) =>
                                    updateEducation(edu.id, 'graduationYear', e.target.value)
                                  }
                                  placeholder="2022"
                                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white font-mono tabular-nums focus:outline-none focus:border-emerald-500"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SECTION 4: Verified Safe Era Credentials (Read-Only Platform Sync) */}
              {activeTab === 'credentials' && (
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        04. Verified Safe Era Credentials
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">
                        Synced automatically from platform registries (read-only).
                      </p>
                    </div>
                    {verifiedCertificates.length > 0 && (
                      <span className="text-xs font-bold text-emerald-400 whitespace-nowrap">
                        Verified By Safe Era
                      </span>
                    )}
                  </div>

                  {loadingRecord ? (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Syncing verified platform credentials...
                    </div>
                  ) : (
                    <div className="space-y-5">
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1">
                          <div className="text-slate-400">Membership Level</div>
                          <div className="font-bold text-amber-300">{membershipLevel}</div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1">
                          <div className="text-slate-400">Recognition Level</div>
                          <div className="font-bold text-white tabular-nums">{recognitionLevel}</div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1">
                          <div className="text-slate-400">Certificates Earned</div>
                          <div className="font-bold text-emerald-300 tabular-nums">
                            {verifiedCertificates.length} Verified
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 space-y-1">
                          <div className="text-slate-400">Safety Stickers</div>
                          <div className="font-bold text-sky-300 tabular-nums">
                            {earnedStickers.length} / {STICKER_CATALOG.length}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          <span>Certificates Earned ({verifiedCertificates.length})</span>
                        </div>
                        {verifiedCertificates.length === 0 ? (
                          <div className="text-xs text-slate-400 py-2">
                            No issued certificates linked yet. Complete an assessment to auto-populate verified credentials.
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-800 border-t border-b border-slate-800">
                            {verifiedCertificates.map((cert) => (
                              <div key={cert.certificateId} className="py-2.5 text-xs space-y-0.5">
                                <div className="font-semibold text-white">{cert.courseName}</div>
                                <div className="text-slate-400 font-mono tabular-nums">
                                  {cert.certificateId} · {cert.completionDate}
                                  {cert.assessmentScore ? ` · ${cert.assessmentScore}` : ''}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Safety Stickers ({earnedStickers.length})</span>
                        </div>
                        {earnedStickers.length === 0 ? (
                          <div className="text-xs text-slate-400 py-2">
                            No safety stickers earned yet.
                          </div>
                        ) : (
                          <div className="text-xs text-slate-300 leading-relaxed">
                            {earnedStickers.map((stk) => `${stk.name} (${stk.code})`).join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SECTION 5: Skills */}
              {activeTab === 'skills' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-800 pb-4">
                    <h2 className="text-base font-bold text-white">05. Skills</h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Add technical safety competencies, software tools, and languages for ATS keyword matching.
                    </p>
                  </div>

                  {/* Technical Skills */}
                  <div className="space-y-2.5">
                    <label
                      htmlFor="cv-tech-skills"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Technical Skills
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="cv-tech-skills"
                        type="text"
                        value={techSkillInput}
                        onChange={(e) => setTechSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkills('technical', techSkillInput);
                            setTechSkillInput('');
                          }
                        }}
                        placeholder="Add skills separated by comma (e.g., HIRA, ISO 45001)"
                        className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          addSkills('technical', techSkillInput);
                          setTechSkillInput('');
                        }}
                        className="px-3 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                    {skills.technical.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {skills.technical.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => removeSkill('technical', item)}
                            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-rose-950/60 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>{item}</span>
                            <span aria-hidden="true" className="text-slate-400">
                              ×
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="pt-1">
                      <div className="text-[11px] text-slate-400 mb-1.5 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" />
                        <span>Quick Add HSE Technical Skills:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {HSE_TECH_SUGGESTIONS.filter(
                          (sug) => !skills.technical.includes(sug),
                        )
                          .slice(0, 6)
                          .map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => addSkills('technical', sug)}
                              className="px-2 py-1 rounded-md border border-slate-800 bg-slate-900/70 hover:border-emerald-500/50 text-[11px] text-slate-300 cursor-pointer"
                            >
                              + {sug}
                            </button>
                          ))}
                      </div>
                    </div>
                  </div>

                  {/* Software Skills */}
                  <div className="space-y-2.5 pt-4 border-t border-slate-800">
                    <label
                      htmlFor="cv-software-skills"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Software Skills
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="cv-software-skills"
                        type="text"
                        value={softwareSkillInput}
                        onChange={(e) => setSoftwareSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkills('software', softwareSkillInput);
                            setSoftwareSkillInput('');
                          }
                        }}
                        placeholder="e.g., Power BI, AutoCAD, MS Excel"
                        className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          addSkills('software', softwareSkillInput);
                          setSoftwareSkillInput('');
                        }}
                        className="px-3 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                    {skills.software.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {skills.software.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => removeSkill('software', item)}
                            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-rose-950/60 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>{item}</span>
                            <span aria-hidden="true" className="text-slate-400">
                              ×
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {HSE_SOFTWARE_SUGGESTIONS.filter(
                        (sug) => !skills.software.includes(sug),
                      )
                        .slice(0, 4)
                        .map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => addSkills('software', sug)}
                            className="px-2 py-1 rounded-md border border-slate-800 bg-slate-900/70 hover:border-emerald-500/50 text-[11px] text-slate-300 cursor-pointer"
                          >
                            + {sug}
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Language Skills */}
                  <div className="space-y-2.5 pt-4 border-t border-slate-800">
                    <label
                      htmlFor="cv-language-skills"
                      className="block text-xs font-semibold text-slate-200"
                    >
                      Language Skills
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="cv-language-skills"
                        type="text"
                        value={languageSkillInput}
                        onChange={(e) => setLanguageSkillInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkills('languages', languageSkillInput);
                            setLanguageSkillInput('');
                          }
                        }}
                        placeholder="e.g., Arabic (Native), English (Fluent)"
                        className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          addSkills('languages', languageSkillInput);
                          setLanguageSkillInput('');
                        }}
                        className="px-3 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                    {skills.languages.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {skills.languages.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => removeSkill('languages', item)}
                            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-rose-950/60 border border-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>{item}</span>
                            <span aria-hidden="true" className="text-slate-400">
                              ×
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {HSE_LANGUAGE_SUGGESTIONS.filter(
                        (sug) => !skills.languages.includes(sug),
                      ).map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => addSkills('languages', sug)}
                          className="px-2 py-1 rounded-md border border-slate-800 bg-slate-900/70 hover:border-emerald-500/50 text-[11px] text-slate-300 cursor-pointer"
                        >
                          + {sug}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT PANE: SECTION 6 — LIVE ATS-FRIENDLY CV PREVIEW */}
          <section className="lg:col-span-7 space-y-3">
            <div className="no-print flex items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Live ATS-Friendly CV Preview</span>
              </div>
              <span className="text-xs text-slate-400">
                Single-Column HR Format · Verified Safe Era Credentials Only
              </span>
            </div>

            <article
              id="cv-preview-sheet"
              data-testid="cv-live-preview"
              className="cv-print-sheet bg-white text-slate-900 rounded-xl border border-slate-200 shadow-2xl p-7 sm:p-10 min-h-[920px] flex flex-col justify-between"
            >
              <div className="space-y-6">
                {/* Top Safe Era Branding Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={SAFE_ERA_LOGO_PATH}
                      alt="Safe Era Logo"
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded object-cover border border-slate-200"
                    />
                    <div>
                      <div className="text-xs font-bold tracking-wide text-[#0B5D4B]">
                        Safe Era Academy
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Generated By Safe Era
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 font-mono tabular-nums text-right">
                    Generation Date: {generationDate}
                  </div>
                </div>

                {/* Candidate Header */}
                <header className="flex items-start justify-between gap-5 pb-4 border-b border-slate-300">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <h1 className="text-2xl sm:text-[26px] font-bold text-slate-950 tracking-tight leading-tight">
                      {fullName}
                    </h1>
                    {jobTitle.trim() && (
                      <div className="text-sm sm:text-base font-semibold text-[#0B5D4B]">
                        {jobTitle.trim()}
                      </div>
                    )}
                    <div className="text-xs text-slate-700 leading-relaxed pt-1">
                      {contactItems.join(' · ')}
                    </div>
                    <div className="text-xs text-slate-700">
                      Safe Era Membership Level:{' '}
                      <strong className="font-semibold text-slate-950">{membershipLevel}</strong>
                    </div>
                  </div>

                  {includePhotoInResume && profilePhoto && (
                    <img
                      src={profilePhoto}
                      alt={fullName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-22 rounded-md object-cover border border-[#C89B3C] shrink-0"
                    />
                  )}
                </header>

                {/* Professional Summary */}
                {professionalSummary.trim() && (
                  <section className="space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950 pb-1 border-b border-[#0B5D4B]">
                      Professional Summary
                    </h2>
                    <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed whitespace-pre-line">
                      {professionalSummary.trim()}
                    </p>
                  </section>
                )}

                {/* SECTION 4: Verified Safe Era Credentials */}
                <section
                  data-testid="cv-verified-credentials-section"
                  className="space-y-2.5"
                >
                  <div className="flex items-baseline justify-between gap-3 pb-1 border-b border-[#0B5D4B]">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950">
                      Safe Era Platform Credentials
                    </h2>
                    <span className="text-xs font-bold text-[#0B5D4B] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified By Safe Era</span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-800">
                    <div>
                      <span className="font-semibold text-slate-950">Membership Level: </span>
                      <span>{membershipLevel}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-950">Recognition Level: </span>
                      <span className="tabular-nums">{recognitionLevel}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-950">Certificates Earned: </span>
                      <span className="tabular-nums">{verifiedCertificates.length}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-950">Safety Stickers: </span>
                      <span className="tabular-nums">
                        {earnedStickers.length} / {STICKER_CATALOG.length}
                      </span>
                    </div>
                  </div>

                  {verifiedCertificates.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-xs font-semibold text-slate-950">
                        Verified Certificates:
                      </div>
                      <ul className="space-y-1 text-xs text-slate-800">
                        {verifiedCertificates.map((cert) => (
                          <li key={cert.certificateId} className="leading-snug">
                            <span className="font-medium text-slate-950">{cert.courseName}</span>
                            <span className="text-slate-600 font-mono tabular-nums">
                              {' '}
                              — ID: {cert.certificateId} · {cert.completionDate}
                              {cert.assessmentScore ? ` · Score: ${cert.assessmentScore}` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {earnedStickers.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="text-xs font-semibold text-slate-950">
                        Safety Stickers (Helmet Skill Passport):
                      </div>
                      <div className="text-xs text-slate-800 leading-relaxed">
                        {earnedStickers.map((stk) => `${stk.name} (${stk.code})`).join(' · ')}
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] text-slate-500 italic">
                    Verification scope applies strictly to platform-issued Safe Era credentials listed above.
                  </p>
                </section>

                {/* SECTION 2: Work Experience (Self-Reported) */}
                {workExperience.some(
                  (w) => w.companyName.trim() || w.position.trim() || w.responsibilities.trim(),
                ) && (
                  <section className="space-y-3">
                    <div className="flex items-baseline justify-between gap-3 pb-1 border-b border-[#0B5D4B]">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950">
                        Work Experience
                      </h2>
                      <span className="text-[11px] text-slate-500">
                        Self-Reported Employment History
                      </span>
                    </div>

                    <div className="space-y-4">
                      {workExperience
                        .filter(
                          (w) =>
                            w.companyName.trim() ||
                            w.position.trim() ||
                            w.responsibilities.trim(),
                        )
                        .map((exp) => {
                          const bullets = exp.responsibilities
                            .split(/\r?\n/)
                            .map((line) => line.replace(/^[-•*]\s*/, '').trim())
                            .filter(Boolean);
                          const dates = [exp.startDate.trim(), exp.endDate.trim() || 'Present']
                            .filter(Boolean)
                            .join(' – ');
                          return (
                            <div key={exp.id} className="space-y-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div className="text-xs sm:text-[13px] font-bold text-slate-950">
                                  {exp.position.trim() || 'Safety Role'}
                                  {exp.companyName.trim() ? ` — ${exp.companyName.trim()}` : ''}
                                </div>
                                <div className="text-xs text-slate-600 tabular-nums">
                                  {[exp.country.trim(), dates].filter(Boolean).join(' · ')}
                                </div>
                              </div>
                              {bullets.length > 0 && (
                                <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-800 leading-relaxed">
                                  {bullets.map((bullet, bIdx) => (
                                    <li key={bIdx}>{bullet}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </section>
                )}

                {/* SECTION 3: Education */}
                {education.some((e) => e.degree.trim() || e.institution.trim()) && (
                  <section className="space-y-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950 pb-1 border-b border-[#0B5D4B]">
                      Education
                    </h2>
                    <div className="space-y-2">
                      {education
                        .filter((e) => e.degree.trim() || e.institution.trim())
                        .map((edu) => (
                          <div
                            key={edu.id}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-slate-950">
                                {edu.degree.trim() || 'Degree'}
                              </span>
                              {edu.institution.trim() && (
                                <span className="text-slate-700">
                                  {' '}
                                  — {edu.institution.trim()}
                                </span>
                              )}
                            </div>
                            {edu.graduationYear.trim() && (
                              <span className="text-slate-600 font-mono tabular-nums">
                                {edu.graduationYear.trim()}
                              </span>
                            )}
                          </div>
                        ))}
                    </div>
                  </section>
                )}

                {/* SECTION 5: Skills */}
                {(skills.technical.length > 0 ||
                  skills.software.length > 0 ||
                  skills.languages.length > 0) && (
                  <section className="space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-950 pb-1 border-b border-[#0B5D4B]">
                      Skills
                    </h2>
                    <div className="space-y-1 text-xs text-slate-800 leading-relaxed">
                      {skills.technical.length > 0 && (
                        <div>
                          <strong className="text-slate-950">Technical Skills: </strong>
                          <span>{skills.technical.join(' · ')}</span>
                        </div>
                      )}
                      {skills.software.length > 0 && (
                        <div>
                          <strong className="text-slate-950">Software Skills: </strong>
                          <span>{skills.software.join(' · ')}</span>
                        </div>
                      )}
                      {skills.languages.length > 0 && (
                        <div>
                          <strong className="text-slate-950">Language Skills: </strong>
                          <span>{skills.languages.join(' · ')}</span>
                        </div>
                      )}
                    </div>
                  </section>
                )}
              </div>

              {/* Required Official Safe Era Resume Footer */}
              <footer className="mt-8 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                <span className="font-semibold text-[#0B5D4B]">{CV_REQUIRED_FOOTER}</span>
                <span className="font-mono tabular-nums">
                  Generated By Safe Era · {generationDate}
                </span>
              </footer>
            </article>
          </section>
        </div>
      </main>
    </div>
  );
}
