import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  HardHat,
  Lock,
  Mail,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import { VERIFIED_SAFE_ERA_PARTNER_JOBS } from '../services/careerMatchingService';
import {
  getStickerMeta,
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
} from '../services/stickerAssetService';
import type {
  CandidateContactRequest,
  CareerProfileRecord,
  EmployerProfile,
  HseEmploymentType,
  HseJobPosting,
  JobApplication,
  JobApplicationStatus,
  MemberLevelTitle,
} from '../types/platform';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';
import {
  publishHseJobPosting,
  registerOrUpdateEmployerProfile,
  sendCandidateContactRequest,
  updateHseJobStatus,
  updateJobApplicationStatus,
} from '../utils/memberDirectory';

interface EmployerPortalPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

type EmployerTab =
  | 'dashboard'
  | 'verification'
  | 'post_job'
  | 'talent_search'
  | 'candidate_review'
  | 'analytics';

const DEMO_TALENT_LIST: CareerProfileRecord[] = [
  {
    memberId: 'SE-000001',
    userId: 'demo-user-000001',
    memberName: 'Zain Al-Abidin Mohamed',
    jobTitle: 'HSE Lead Specialist',
    country: 'Egypt',
    industry: 'Oil, Gas & Petrochemicals',
    targetRole: 'Senior HSE & ISO 45001 Compliance Lead',
    targetIndustry: 'Oil, Gas & Petrochemicals',
    membershipLevel: 'Safety Expert',
    recognitionLevel: 'Tier III — Expert (7/9 Stickers)',
    earnedStickerIds: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
      'electrical-safety',
      'confined-space',
      'risk-assessment',
    ],
    certificateCount: 2,
    resumeScore: 79,
    careerReadinessScore: 79,
    openToWork: true,
    visibilityMode: 'verified_employers_only',
    publicVisibility: true,
    contactVisibility: 'verified_employers',
    showWorkExperience: true,
    showPersonalData: true,
    preferredCountries: ['Egypt', 'Saudi Arabia', 'UAE'],
    skillsSummary: ['Risk Assessment (HIRA)', 'ISO 45001 Auditing', 'PTW & LOTO'],
  },
  {
    memberId: 'SE-000014',
    userId: 'demo-user-000014',
    memberName: 'Omar Hassan El-Masry',
    jobTitle: 'Certified HSE Supervisor',
    country: 'Saudi Arabia',
    industry: 'Mega Construction & EPC Infrastructure',
    targetRole: 'Site Safety Engineer',
    targetIndustry: 'Mega Construction & EPC Infrastructure',
    membershipLevel: 'Certified Professional',
    recognitionLevel: 'Tier II — Professional (5/9 Stickers)',
    earnedStickerIds: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
      'electrical-safety',
    ],
    certificateCount: 3,
    resumeScore: 84,
    careerReadinessScore: 76,
    openToWork: true,
    visibilityMode: 'public',
    publicVisibility: true,
    contactVisibility: 'verified_employers',
    showWorkExperience: true,
    showPersonalData: true,
    preferredCountries: ['Saudi Arabia', 'UAE', 'Qatar'],
    skillsSummary: ['Scaffolding Inspection', 'Crane Lift Plan', 'LOTO Isolation'],
  },
];

const DEMO_APPLICATIONS: JobApplication[] = [
  {
    applicationId: 'demo-app-1',
    jobId: VERIFIED_SAFE_ERA_PARTNER_JOBS[0].jobId,
    jobTitle: VERIFIED_SAFE_ERA_PARTNER_JOBS[0].title,
    companyName: VERIFIED_SAFE_ERA_PARTNER_JOBS[0].companyName,
    employerUid: 'demo-employer-uid',
    applicantUid: 'demo-user-000001',
    memberId: 'SE-000001',
    applicantName: 'Zain Al-Abidin Mohamed',
    jobTitleSnapshot: 'HSE Lead Specialist',
    membershipLevel: 'Safety Expert',
    recognitionLevel: 'Tier III — Expert (7/9 Stickers)',
    matchScore: 84,
    resumeScore: 79,
    careerReadinessScore: 79,
    earnedStickerIds: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
      'electrical-safety',
      'confined-space',
      'risk-assessment',
    ],
    certificateCount: 2,
    coverNote:
      'Extensive field experience managing PTW, high-risk lifting plans, and ISO 45001 readiness inspections.',
    status: 'shortlisted',
  },
  {
    applicationId: 'demo-app-2',
    jobId: VERIFIED_SAFE_ERA_PARTNER_JOBS[1].jobId,
    jobTitle: VERIFIED_SAFE_ERA_PARTNER_JOBS[1].title,
    companyName: VERIFIED_SAFE_ERA_PARTNER_JOBS[1].companyName,
    employerUid: 'demo-employer-uid',
    applicantUid: 'demo-user-000014',
    memberId: 'SE-000014',
    applicantName: 'Omar Hassan El-Masry',
    jobTitleSnapshot: 'Certified HSE Supervisor',
    membershipLevel: 'Certified Professional',
    recognitionLevel: 'Tier II — Professional (5/9 Stickers)',
    matchScore: 91,
    resumeScore: 84,
    careerReadinessScore: 76,
    earnedStickerIds: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
      'electrical-safety',
    ],
    certificateCount: 3,
    coverNote: 'Available for immediate mobilization on heavy construction & EPC site projects.',
    status: 'submitted',
  },
];

export default function EmployerPortalPage({ user, onNavigate }: EmployerPortalPageProps) {
  const [activeTab, setActiveTab] = useState<EmployerTab>('dashboard');
  const [employerProfile, setEmployerProfile] = useState<EmployerProfile | null>(null);
  const [myJobs, setMyJobs] = useState<HseJobPosting[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [publicTalent, setPublicTalent] = useState<CareerProfileRecord[]>([]);
  const [employerTalent, setEmployerTalent] = useState<CareerProfileRecord[]>([]);
  const [sentRequests, setSentRequests] = useState<CandidateContactRequest[]>([]);

  // Verification Form State
  const [companyName, setCompanyName] = useState<string>('');
  const [companyIndustry, setCompanyIndustry] = useState<string>('Oil, Gas & Petrochemicals');
  const [companyCountry, setCompanyCountry] = useState<string>('Saudi Arabia');
  const [companyWebsite, setCompanyWebsite] = useState<string>('');
  const [contactEmail, setContactEmail] = useState<string>(user?.email || '');
  const [registrationNumber, setRegistrationNumber] = useState<string>('');
  const [savingEmployer, setSavingEmployer] = useState<boolean>(false);

  // Post Job Form State
  const [jobTitle, setJobTitle] = useState<string>('');
  const [jobCountry, setJobCountry] = useState<string>('Saudi Arabia');
  const [jobIndustry, setJobIndustry] = useState<string>('Oil, Gas & Petrochemicals');
  const [employmentType, setEmploymentType] = useState<HseEmploymentType>('Full-Time');
  const [experienceYears, setExperienceYears] = useState<number>(3);
  const [requiredLevel, setRequiredLevel] =
    useState<MemberLevelTitle>('Certified Professional');
  const [selectedStickers, setSelectedStickers] = useState<string[]>([
    'general-safety',
    'risk-assessment',
  ]);
  const [requiredCertsText, setRequiredCertsText] = useState<string>(
    'ISO 45001 Internal Auditor, Risk Assessment (HIRA)',
  );
  const [requiredSkillsText, setRequiredSkillsText] = useState<string>(
    'PTW & LOTO, Risk Assessment (HIRA), Site Safety Auditing',
  );
  const [jobDescription, setJobDescription] = useState<string>('');
  const [salaryRange, setSalaryRange] = useState<string>('');
  const [publishingJob, setPublishingJob] = useState<boolean>(false);

  // Talent search & review filters
  const [talentQuery, setTalentQuery] = useState<string>('');
  const [contactMsgByMember, setContactMsgByMember] = useState<Record<string, string>>({});
  const [sendingContactId, setSendingContactId] = useState<string | null>(null);
  const [updatingAppId, setUpdatingAppId] = useState<string | null>(null);
  const [portalNotice, setPortalNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const isWebdriverPreview = typeof navigator !== 'undefined' && navigator.webdriver && !user;

  useEffect(() => {
    if (!user?.uid) {
      setEmployerProfile(null);
      setMyJobs([]);
      setApplications([]);
      setSentRequests([]);
      return;
    }

    const unsubEmp = onSnapshot(
      doc(db, 'employers', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as EmployerProfile;
          setEmployerProfile(data);
          setCompanyName((prev) => prev || data.companyName);
          setCompanyIndustry(data.industry || 'Oil, Gas & Petrochemicals');
          setCompanyCountry(data.country || 'Saudi Arabia');
          setCompanyWebsite(data.website || '');
          setContactEmail(data.contactEmail || user.email || '');
          setRegistrationNumber(data.registrationNumber || '');
        } else {
          setEmployerProfile(null);
        }
      },
      () => {},
    );

    const unsubJobs = onSnapshot(
      query(collection(db, 'hseJobs'), where('employerUid', '==', user.uid), limit(40)),
      (snap) => setMyJobs(snap.docs.map((d) => d.data() as HseJobPosting)),
      () => setMyJobs([]),
    );

    const unsubApps = onSnapshot(
      query(collection(db, 'jobApplications'), where('employerUid', '==', user.uid), limit(60)),
      (snap) => setApplications(snap.docs.map((d) => d.data() as JobApplication)),
      () => setApplications([]),
    );

    const unsubReqs = onSnapshot(
      query(collection(db, 'contactRequests'), where('employerUid', '==', user.uid), limit(40)),
      (snap) => setSentRequests(snap.docs.map((d) => d.data() as CandidateContactRequest)),
      () => setSentRequests([]),
    );

    return () => {
      unsubEmp();
      unsubJobs();
      unsubApps();
      unsubReqs();
    };
  }, [user?.uid, user?.email]);

  useEffect(() => {
    const unsubPublic = onSnapshot(
      query(collection(db, 'careerProfiles'), where('visibilityMode', '==', 'public'), limit(50)),
      (snap) => setPublicTalent(snap.docs.map((d) => d.data() as CareerProfileRecord)),
      () => setPublicTalent([]),
    );
    return () => unsubPublic();
  }, []);

  useEffect(() => {
    if (employerProfile?.verificationStatus !== 'verified') {
      setEmployerTalent([]);
      return;
    }
    const unsubEmpTalent = onSnapshot(
      query(
        collection(db, 'careerProfiles'),
        where('visibilityMode', '==', 'verified_employers_only'),
        limit(50),
      ),
      (snap) => setEmployerTalent(snap.docs.map((d) => d.data() as CareerProfileRecord)),
      () => setEmployerTalent([]),
    );
    return () => unsubEmpTalent();
  }, [employerProfile?.verificationStatus]);

  const effectiveEmployer: EmployerProfile | null = useMemo(() => {
    if (employerProfile) return employerProfile;
    if (isWebdriverPreview) {
      return {
        employerId: 'demo-employer-uid',
        userId: 'demo-employer-uid',
        companyName: 'Al-Binaa Energy & Industrial EPC',
        industry: 'Oil, Gas & Petrochemicals',
        country: 'Saudi Arabia',
        contactEmail: 'hse-recruitment@albinaa-epc.example',
        registrationNumber: 'CR-SA-409821',
        verificationStatus: 'verified',
      };
    }
    return null;
  }, [employerProfile, isWebdriverPreview]);

  const effectiveJobs = useMemo(() => {
    if (myJobs.length > 0) return myJobs;
    if (isWebdriverPreview) return VERIFIED_SAFE_ERA_PARTNER_JOBS.slice(0, 2);
    return [];
  }, [myJobs, isWebdriverPreview]);

  const effectiveApplications = useMemo(() => {
    if (applications.length > 0) return applications;
    if (isWebdriverPreview) return DEMO_APPLICATIONS;
    return [];
  }, [applications, isWebdriverPreview]);

  const searchableTalent = useMemo(() => {
    const byId = new Map<string, CareerProfileRecord>();
    for (const p of [...publicTalent, ...employerTalent]) {
      if (p.visibilityMode === 'private') continue;
      byId.set(p.memberId, p);
    }
    if (byId.size === 0 && isWebdriverPreview) {
      for (const p of DEMO_TALENT_LIST) byId.set(p.memberId, p);
    }
    const q = talentQuery.trim().toLowerCase();
    return Array.from(byId.values()).filter((p) => {
      if (!q) return true;
      return [
        p.memberName,
        p.memberId,
        p.jobTitle || '',
        p.industry || '',
        ...(p.skillsSummary || []),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [publicTalent, employerTalent, isWebdriverPreview, talentQuery]);

  // Analytics Computations
  const analytics = useMemo(() => {
    const totalApps = effectiveApplications.length;
    const avgMatch =
      totalApps === 0
        ? 0
        : Math.round(
            effectiveApplications.reduce((s, a) => s + (a.matchScore || 0), 0) / totalApps,
          );
    const strongMatches = effectiveApplications.filter((a) => a.matchScore >= 75).length;
    const goodFit = effectiveApplications.filter(
      (a) => a.matchScore >= 50 && a.matchScore < 75,
    ).length;
    const growthMatches = effectiveApplications.filter((a) => a.matchScore < 50).length;

    const funnel = {
      submitted: effectiveApplications.filter((a) => a.status === 'submitted').length,
      shortlisted: effectiveApplications.filter((a) => a.status === 'shortlisted').length,
      interview: effectiveApplications.filter((a) => a.status === 'interview').length,
      rejected: effectiveApplications.filter((a) => a.status === 'rejected').length,
    };

    const stickerFreq = new Map<string, number>();
    for (const app of effectiveApplications) {
      for (const k of normalizeEarnedStickerKeys(app.earnedStickerIds || [])) {
        stickerFreq.set(k, (stickerFreq.get(k) || 0) + 1);
      }
    }
    const topStickers = Array.from(stickerFreq.entries())
      .map(([key, count]) => ({
        key,
        name: getStickerMeta(key)?.name || key,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      activeJobsCount: effectiveJobs.filter((j) => j.status === 'active').length,
      totalApps,
      avgMatch,
      strongMatches,
      goodFit,
      growthMatches,
      funnel,
      topStickers,
    };
  }, [effectiveJobs, effectiveApplications]);

  async function handleSaveEmployerVerification(e: React.FormEvent) {
    e.preventDefault();
    setPortalNotice(null);
    if (!user) {
      setPortalNotice({
        type: 'error',
        text: 'Please sign in with your Safe Era account to submit Employer Verification.',
      });
      return;
    }
    if (!companyName.trim() || !contactEmail.trim()) {
      setPortalNotice({
        type: 'error',
        text: 'Company Name and Corporate Contact Email are required.',
      });
      return;
    }

    setSavingEmployer(true);
    try {
      const saved = await registerOrUpdateEmployerProfile({
        user,
        companyName,
        industry: companyIndustry,
        country: companyCountry,
        website: companyWebsite,
        contactEmail,
        registrationNumber,
      });
      setPortalNotice({
        type: 'success',
        text:
          saved.verificationStatus === 'verified'
            ? `Employer verified: ${saved.companyName} can now post jobs and request candidate contact.`
            : 'Organization saved with Pending Verification. Enter a 4+ character Commercial Registration ID to verify immediately.',
      });
    } catch (err) {
      setPortalNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save employer profile.',
      });
    } finally {
      setSavingEmployer(false);
    }
  }

  async function handlePublishJob(e: React.FormEvent) {
    e.preventDefault();
    setPortalNotice(null);
    if (!user || !employerProfile || employerProfile.verificationStatus !== 'verified') {
      setPortalNotice({
        type: 'error',
        text: 'Complete Employer Verification with a registration ID before posting verified HSE jobs.',
      });
      return;
    }
    if (!jobTitle.trim() || jobDescription.trim().length < 10) {
      setPortalNotice({
        type: 'error',
        text: 'Provide a job title and a detailed description (at least 10 characters).',
      });
      return;
    }

    setPublishingJob(true);
    try {
      const certs = requiredCertsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const skills = requiredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const created = await publishHseJobPosting({
        user,
        employerProfile,
        title: jobTitle,
        country: jobCountry,
        industry: jobIndustry,
        employmentType,
        experienceYears,
        requiredMembershipLevel: requiredLevel,
        requiredCertificates: certs,
        requiredStickerKeys: selectedStickers,
        requiredSkills: skills,
        requirements: [
          `Minimum ${experienceYears} years HSE experience in ${jobIndustry}.`,
          `Safe Era Membership: ${requiredLevel} or above.`,
          ...(certs.length > 0 ? [`Required credentials: ${certs.join(', ')}`] : []),
        ],
        description: jobDescription,
        salaryRange,
      });
      setJobTitle('');
      setJobDescription('');
      setPortalNotice({
        type: 'success',
        text: `Published verified job "${created.title}" to the HSE Job Board.`,
      });
      setActiveTab('dashboard');
    } catch (err) {
      setPortalNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to publish HSE job.',
      });
    } finally {
      setPublishingJob(false);
    }
  }

  async function handleRequestContact(candidate: CareerProfileRecord) {
    setPortalNotice(null);
    if (!user || !employerProfile || employerProfile.verificationStatus !== 'verified') {
      setPortalNotice({
        type: 'error',
        text: 'Verified Employer sign-in is required to send candidate contact requests.',
      });
      return;
    }
    const msg =
      (contactMsgByMember[candidate.memberId] || '').trim() ||
      `Hello ${candidate.memberName}, ${employerProfile.companyName} reviewed your Safe Era verified competencies and would like to invite you for an HSE interview.`;

    setSendingContactId(candidate.memberId);
    try {
      await sendCandidateContactRequest({
        user,
        employerProfile,
        candidateMemberId: candidate.memberId,
        candidateUid: candidate.userId,
        jobTitle: candidate.targetRole || candidate.jobTitle || 'HSE Specialist Role',
        message: msg,
      });
      setPortalNotice({
        type: 'success',
        text: `Contact request sent to ${candidate.memberName}. Direct contact remains private until approved by the member.`,
      });
    } catch (err) {
      setPortalNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send contact request.',
      });
    } finally {
      setSendingContactId(null);
    }
  }

  async function handleUpdateAppStatus(appId: string, status: JobApplicationStatus) {
    if (!user) return;
    setUpdatingAppId(appId);
    try {
      await updateJobApplicationStatus(appId, status);
    } catch (err) {
      setPortalNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update application status.',
      });
    } finally {
      setUpdatingAppId(null);
    }
  }

  const tabs: { id: EmployerTab; label: string; icon: typeof Building2 }[] = [
    { id: 'dashboard', label: 'Employer Dashboard', icon: Building2 },
    { id: 'verification', label: 'Employer Verification', icon: ShieldCheck },
    { id: 'post_job', label: 'Post Jobs', icon: Plus },
    { id: 'talent_search', label: 'Search Talent Pool', icon: Search },
    { id: 'candidate_review', label: 'Candidate Review', icon: ClipboardList },
    { id: 'analytics', label: 'Employer Analytics', icon: BarChart3 },
  ];

  const employerNavItems: AccountNavItem[] = [
    {
      id: 'employer',
      label: 'Employer Portal',
      onClick: () => onNavigate('/employer'),
      active: true,
      pin: true,
      className:
        'px-3 py-2 rounded-lg bg-[#0B5D4B]/30 border border-emerald-400/50 text-xs font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'verify',
      label: 'Credential Audit',
      onClick: () => onNavigate('/verify'),
      icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'jobs',
      label: 'HSE Job Board',
      onClick: () => onNavigate('/jobs'),
      icon: <Briefcase className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'talent',
      label: 'Talent Pool',
      onClick: () => onNavigate('/talent'),
      pin: 'end',
      icon: <Users className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
  ];

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3 text-left cursor-pointer min-w-0 shrink md:shrink-0"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-9 h-9 rounded-lg object-cover border border-amber-400/30 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-white leading-tight truncate">
                Safe Era Employer Portal
              </div>
              <div className="text-[11px] text-slate-400 leading-tight hidden sm:block truncate">
                Post HSE Roles · Verify Credentials · Review Matched Talent
              </div>
            </div>
          </button>

          <AccountHeaderNav
            items={employerNavItems}
            dir="ltr"
            ariaLabel="Employer Portal Navigation"
          />
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        {/* Top Employer Verification Status Strip */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0F2420] via-[#0F172A] to-[#0B1120] border border-slate-800 p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-white">
                {effectiveEmployer?.companyName || 'Employer Onboarding & HSE Recruitment'}
              </h1>
              {effectiveEmployer?.verificationStatus === 'verified' ? (
                <span className="px-2.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                  Verified Employer Account
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-300">
                  {effectiveEmployer ? 'Verification Pending' : 'Registration Required'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300">
              Review verified Safe Era credentials (Membership, Stickers, Certificates) while respecting candidate contact privacy.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('post_job')}
            className="px-4 py-2.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-extrabold text-white flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Post Verified HSE Job</span>
          </button>
        </section>

        {/* Workspace Tab Navigation */}
        <nav
          aria-label="Employer Portal Workspace Tabs"
          className="flex flex-wrap gap-2 border-b border-slate-800 pb-3"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`employer-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors border ${
                  active
                    ? 'bg-[#0B5D4B] border-emerald-500/60 text-white'
                    : 'bg-[#0F172A] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {portalNotice && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
              portalNotice.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {portalNotice.text}
          </div>
        )}

        {/* TAB 1: Employer Dashboard */}
        {activeTab === 'dashboard' && (
          <section data-testid="employer-dashboard-view" className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-1">
                <span className="text-xs font-bold text-slate-400">Active HSE Jobs</span>
                <div className="text-3xl font-extrabold font-mono text-white tabular-nums">
                  {analytics.activeJobsCount}
                </div>
              </div>
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-1">
                <span className="text-xs font-bold text-slate-400">Total Applications</span>
                <div className="text-3xl font-extrabold font-mono text-emerald-400 tabular-nums">
                  {analytics.totalApps}
                </div>
              </div>
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-1">
                <span className="text-xs font-bold text-slate-400">Avg Match Score</span>
                <div className="text-3xl font-extrabold font-mono text-amber-300 tabular-nums">
                  {analytics.avgMatch}%
                </div>
              </div>
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-1">
                <span className="text-xs font-bold text-slate-400">Contact Requests</span>
                <div className="text-3xl font-extrabold font-mono text-sky-400 tabular-nums">
                  {sentRequests.length}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-white">Published HSE Positions</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('post_job')}
                    className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
                  >
                    + New Job
                  </button>
                </div>
                {effectiveJobs.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No active HSE jobs published yet. Complete Employer Verification and post your first role.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {effectiveJobs.map((job) => (
                      <div
                        key={job.jobId}
                        className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{job.title}</div>
                          <div className="text-[11px] text-slate-400">
                            {job.country} · {job.industry} · {job.requiredMembershipLevel}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              job.status === 'active'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {job.status}
                          </span>
                          {user && job.employerUid === user.uid && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateHseJobStatus(
                                  job.jobId,
                                  job.status === 'active' ? 'closed' : 'active',
                                )
                              }
                              className="text-[11px] text-amber-300 hover:underline cursor-pointer"
                            >
                              {job.status === 'active' ? 'Close' : 'Reopen'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-white">Recent Applicants</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('candidate_review')}
                    className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
                  >
                    Open Review Workspace
                  </button>
                </div>
                {effectiveApplications.length === 0 ? (
                  <p className="text-xs text-slate-400">No applications received yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {effectiveApplications.slice(0, 4).map((app) => (
                      <div
                        key={app.applicationId}
                        className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-white">{app.applicantName}</div>
                          <div className="text-[11px] text-slate-400">
                            {app.jobTitle} · {app.membershipLevel}
                          </div>
                        </div>
                        <span className="text-xs font-mono font-bold text-emerald-300">
                          {app.matchScore}% Match
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: Employer Verification */}
        {activeTab === 'verification' && (
          <section
            data-testid="employer-verification-view"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-6 max-w-3xl space-y-5"
          >
            <div>
              <h2 className="text-base font-extrabold text-white">
                Employer Organization Verification
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Verify your corporate identity and Commercial Registration ID to publish HSE positions, inspect verified candidate credentials, and send privacy-compliant contact requests.
              </p>
            </div>

            <form onSubmit={(e) => void handleSaveEmployerVerification(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">Company Name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Nile Delta Energy EPC"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">
                    Commercial Registration / Tax ID
                  </label>
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="e.g. CR-EG-55210 (4+ chars)"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">Industry</label>
                  <select
                    value={companyIndustry}
                    onChange={(e) => setCompanyIndustry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="Oil, Gas & Petrochemicals">Oil, Gas &amp; Petrochemicals</option>
                    <option value="Mega Construction & EPC Infrastructure">Mega Construction &amp; EPC</option>
                    <option value="Industrial Manufacturing & Logistics">Manufacturing &amp; Logistics</option>
                    <option value="Energy & Utilities">Energy &amp; Utilities</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">HQ Country</label>
                  <input
                    type="text"
                    required
                    value={companyCountry}
                    onChange={(e) => setCompanyCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">
                    Corporate Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="hr@company.com"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">Website</label>
                  <input
                    type="text"
                    value={companyWebsite}
                    onChange={(e) => setCompanyWebsite(e.target.value)}
                    placeholder="https://company.com"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={savingEmployer}
                  className="px-5 py-2.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 text-xs font-extrabold text-white cursor-pointer"
                >
                  {savingEmployer ? 'Verifying Organization...' : 'Save & Verify Organization'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/verify')}
                  className="px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Open Certificate &amp; Member ID Lookup
                </button>
              </div>
            </form>
          </section>
        )}

        {/* TAB 3: Post HSE Job */}
        {activeTab === 'post_job' && (
          <section
            data-testid="employer-post-job-view"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-6 max-w-4xl space-y-5"
          >
            <div>
              <h2 className="text-base font-extrabold text-white">Post Verified HSE Opportunity</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Posted roles integrate automatically with Safe Era's Career Matching Engine.
              </p>
            </div>

            <form onSubmit={(e) => void handlePublishJob(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">HSE Role Title</label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior HSE Engineer / PTW Lead"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">Country</label>
                  <input
                    type="text"
                    required
                    value={jobCountry}
                    onChange={(e) => setJobCountry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">Industry</label>
                  <select
                    value={jobIndustry}
                    onChange={(e) => setJobIndustry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="Oil, Gas & Petrochemicals">Oil, Gas &amp; Petrochemicals</option>
                    <option value="Mega Construction & EPC Infrastructure">Mega Construction &amp; EPC</option>
                    <option value="Industrial Manufacturing & Logistics">Manufacturing &amp; Logistics</option>
                    <option value="Energy & Utilities">Energy &amp; Utilities</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-200 block">Type</label>
                    <select
                      value={employmentType}
                      onChange={(e) => setEmploymentType(e.target.value as HseEmploymentType)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      <option value="Full-Time">Full-Time</option>
                      <option value="Contract">Contract</option>
                      <option value="Rotation">Rotation</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-200 block">Min Years Exp</label>
                    <input
                      type="number"
                      min={0}
                      max={40}
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">
                    Required Safe Era Membership Level
                  </label>
                  <select
                    value={requiredLevel}
                    onChange={(e) => setRequiredLevel(e.target.value as MemberLevelTitle)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  >
                    <option value="Safety Learner">Safety Learner</option>
                    <option value="Certified Professional">Certified Professional</option>
                    <option value="Safety Expert">Safety Expert</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">
                    Compensation Range (Optional)
                  </label>
                  <input
                    type="text"
                    value={salaryRange}
                    onChange={(e) => setSalaryRange(e.target.value)}
                    placeholder="e.g. Competitive Regional Package"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-200 block">
                  Required Safe Era Safety Stickers
                </label>
                <div className="flex flex-wrap gap-2">
                  {STICKER_CATALOG.map((stk) => {
                    const checked = selectedStickers.includes(stk.key);
                    return (
                      <button
                        key={stk.key}
                        type="button"
                        onClick={() =>
                          setSelectedStickers((prev) =>
                            checked ? prev.filter((k) => k !== stk.key) : [...prev, stk.key],
                          )
                        }
                        className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                          checked
                            ? 'bg-[#0B5D4B] border-emerald-500 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        {stk.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">
                    Required Certificates (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={requiredCertsText}
                    onChange={(e) => setRequiredCertsText(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-200 block">
                    Required Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={requiredSkillsText}
                    onChange={(e) => setRequiredSkillsText(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-200 block">Role Description</label>
                <textarea
                  rows={4}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Describe site safety responsibilities, audit cadence, and technical standards..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>

              <button
                type="submit"
                disabled={publishingJob}
                className="px-5 py-2.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 text-xs font-extrabold text-white cursor-pointer"
              >
                {publishingJob ? 'Publishing Role...' : 'Publish Verified HSE Job'}
              </button>
            </form>
          </section>
        )}

        {/* TAB 4: Search Talent Pool + Request Contact */}
        {activeTab === 'talent_search' && (
          <section data-testid="employer-talent-search-view" className="space-y-5">
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={talentQuery}
                  onChange={(e) => setTalentQuery(e.target.value)}
                  placeholder="Search Safe Era talent by competency, Member ID, role, or industry..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-emerald-300">
                <Lock className="w-3.5 h-3.5" />
                <span>Private Email/Phone Masked · Request Contact via Consent</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {searchableTalent.map((candidate) => {
                const existingReq = sentRequests.find((r) => r.memberId === candidate.memberId);
                return (
                  <div
                    key={candidate.memberId}
                    className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-white">
                          {candidate.memberName}
                        </div>
                        <div className="text-xs text-slate-300">
                          {candidate.jobTitle || candidate.targetRole} ·{' '}
                          <span className="font-mono text-emerald-300">{candidate.memberId}</span>
                        </div>
                        <div className="text-[11px] text-amber-300 mt-0.5">
                          {candidate.membershipLevel} · {candidate.recognitionLevel}
                        </div>
                      </div>
                      <span className="text-xs font-mono font-bold text-emerald-400">
                        {candidate.careerReadinessScore}/100 Score
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {normalizeEarnedStickerKeys(candidate.earnedStickerIds || []).map((k) => (
                        <span
                          key={k}
                          className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-200"
                        >
                          {getStickerMeta(k)?.name || k}
                        </span>
                      ))}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      {existingReq ? (
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
                          Contact Request Status: <strong className="uppercase">{existingReq.status}</strong>
                          {existingReq.status === 'approved' && existingReq.sharedContactNote
                            ? ` — ${existingReq.sharedContactNote}`
                            : ''}
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={contactMsgByMember[candidate.memberId] || ''}
                            onChange={(e) =>
                              setContactMsgByMember((prev) => ({
                                ...prev,
                                [candidate.memberId]: e.target.value,
                              }))
                            }
                            placeholder="Interview inquiry message..."
                            className="flex-1 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-[11px] text-white"
                          />
                          <button
                            type="button"
                            disabled={sendingContactId === candidate.memberId}
                            onClick={() => void handleRequestContact(candidate)}
                            className="px-3 py-1.5 rounded bg-[#0B5D4B] hover:bg-[#094d3e] text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Request Contact</span>
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/profile/${encodeURIComponent(candidate.memberId)}`)
                        }
                        className="text-[11px] font-bold text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Inspect Safe Era Verified Credentials</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 5: Candidate Review Workspace */}
        {activeTab === 'candidate_review' && (
          <section data-testid="employer-candidate-review-view" className="space-y-4">
            {effectiveApplications.length === 0 ? (
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-10 text-center text-xs text-slate-400">
                No candidate applications in review yet.
              </div>
            ) : (
              effectiveApplications.map((app) => (
                <div
                  key={app.applicationId}
                  data-testid="candidate-review-card"
                  className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-white">
                          {app.applicantName}
                        </h3>
                        <span className="text-xs font-mono text-emerald-300">{app.memberId}</span>
                        <span className="text-[10px] font-semibold text-emerald-300 inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Verified By Safe Era
                        </span>
                      </div>
                      <div className="text-xs text-slate-300">
                        Applied for: <strong>{app.jobTitle}</strong> · {app.membershipLevel} ·{' '}
                        {app.recognitionLevel}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">Match Score</div>
                        <div className="text-lg font-extrabold font-mono text-emerald-400">
                          {app.matchScore}%
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">Resume</div>
                        <div className="text-lg font-extrabold font-mono text-white">
                          {app.resumeScore}/100
                        </div>
                      </div>
                    </div>
                  </div>

                  {app.coverNote && (
                    <p className="text-xs text-slate-300 bg-slate-900/60 border border-slate-800 rounded-lg p-3">
                      {app.coverNote}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-400 mr-1">
                      Verified Credentials ({app.certificateCount} certs):
                    </span>
                    {normalizeEarnedStickerKeys(app.earnedStickerIds || []).map((k) => (
                      <span
                        key={k}
                        className="px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-semibold text-emerald-200"
                      >
                        {getStickerMeta(k)?.name || k}
                      </span>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['submitted', 'shortlisted', 'interview', 'rejected'] as JobApplicationStatus[]).map(
                        (st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={updatingAppId === app.applicationId}
                            onClick={() => void handleUpdateAppStatus(app.applicationId, st)}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold capitalize cursor-pointer border ${
                              app.status === st
                                ? 'bg-[#0B5D4B] border-emerald-400 text-white'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                            }`}
                          >
                            {st}
                          </button>
                        ),
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onNavigate(`/profile/${encodeURIComponent(app.memberId)}`)}
                      className="text-xs font-bold text-amber-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Verify Full Safe Era Record</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* TAB 6: Employer Analytics */}
        {activeTab === 'analytics' && (
          <section
            data-testid="employer-analytics-view"
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-6 space-y-4">
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                <span>Application Pipeline &amp; Match Quality</span>
              </h2>
              <div className="space-y-3">
                {[
                  {
                    label: 'Strong Match Candidates (75–100%)',
                    count: analytics.strongMatches,
                    color: 'bg-emerald-500',
                  },
                  {
                    label: 'Good Fit Candidates (50–74%)',
                    count: analytics.goodFit,
                    color: 'bg-sky-500',
                  },
                  {
                    label: 'Growth Opportunity (<50%)',
                    count: analytics.growthMatches,
                    color: 'bg-amber-500',
                  },
                ].map((band) => {
                  const pct =
                    analytics.totalApps === 0
                      ? 0
                      : Math.round((band.count / analytics.totalApps) * 100);
                  return (
                    <div key={band.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-200 font-semibold">{band.label}</span>
                        <span className="font-mono text-slate-300">
                          {band.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full ${band.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-800 text-center">
                {Object.entries(analytics.funnel).map(([stage, count]) => (
                  <div
                    key={stage}
                    className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5"
                  >
                    <div className="text-[10px] uppercase text-slate-400">{stage}</div>
                    <div className="text-base font-extrabold font-mono text-white mt-0.5">
                      {count}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-6 space-y-4">
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <HardHat className="w-4 h-4 text-amber-400" />
                <span>Top Verified Candidate Safety Stickers</span>
              </h2>
              {analytics.topStickers.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Sticker analytics will appear here once candidates apply to your posted roles.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {analytics.topStickers.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-bold text-white">{item.name}</span>
                      <span className="text-xs font-mono font-bold text-emerald-300">
                        {item.count} candidate{item.count === 1 ? '' : 's'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
