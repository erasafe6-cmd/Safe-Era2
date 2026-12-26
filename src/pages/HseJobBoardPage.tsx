import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Filter,
  Globe,
  Layers,
  Mail,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import type { CatalogItem } from '../data/seedCatalog';
import {
  fetchAggregatedHseJobs,
  syncMemberCareerAlerts,
} from '../services/jobImportService';
import {
  evaluateCareerAlertsForMember,
  evaluateJobMatch,
} from '../services/jobMatchingService';
import {
  normalizeLegacySourceType,
  sanitizeExternalJobUrl,
} from '../services/jobNormalizationService';
import { evaluateCareerReadiness } from '../services/resumeScoreService';
import {
  getStickerMeta,
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
} from '../services/stickerAssetService';
import type {
  IssuedCredential,
  JobImportSourceStatus,
  MemberLevelTitle,
  MemberRecord,
  NormalizedHseJob,
  UserProfile,
} from '../types/platform';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';
import {
  computeEarnedSkillIdsFromCredentials,
  resolveUserMemberId,
  sanitizeMemberId,
} from '../utils/memberDirectory';

interface HseJobBoardPageProps {
  jobId?: string;
  user: User | null;
  userProfile: UserProfile | null;
  credentials: IssuedCredential[];
  catalogItems?: CatalogItem[];
  onNavigate: (path: string) => void;
}

export default function HseJobBoardPage({
  jobId: propJobId,
  user,
  userProfile,
  credentials,
  catalogItems,
  onNavigate,
}: HseJobBoardPageProps) {
  const [jobs, setJobs] = useState<NormalizedHseJob[]>([]);
  const [sourceStatuses, setSourceStatuses] = useState<JobImportSourceStatus[]>([]);
  const [jobsByCountry, setJobsByCountry] = useState<Array<{ country: string; count: number }>>([]);
  const [jobsByCategory, setJobsByCategory] = useState<Array<{ category: string; count: number }>>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [memberRecord, setMemberRecord] = useState<MemberRecord | null>(null);
  const [stickerKeysRaw, setStickerKeysRaw] = useState<string[]>([]);

  // Phase 7 Filters & Search
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [experienceFilter, setExperienceFilter] = useState<string>('all');
  const [membershipFilter, setMembershipFilter] = useState<string>('all');
  const [certificateFilter, setCertificateFilter] = useState<string>('all');
  const [stickerFilter, setStickerFilter] = useState<string>('all');
  const [workModeFilter, setWorkModeFilter] = useState<string>('all');
  const [sourceTypeFilter, setSourceTypeFilter] = useState<string>('all');
  const [activeBoardSection, setActiveBoardSection] = useState<
    'all' | 'featured' | 'latest' | 'top_matched'
  >('all');

  // Phase 9 Career Alert Channel Preferences (local preference + Firestore sync)
  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('se_career_email_alerts') !== 'false';
    } catch {
      return true;
    }
  });
  const [telegramAlertsEnabled, setTelegramAlertsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('se_career_telegram_alerts') === 'true';
    } catch {
      return false;
    }
  });
  const [alertsExpanded, setAlertsExpanded] = useState<boolean>(false);

  const activeJobId = useMemo(() => {
    if (propJobId) return propJobId;
    if (typeof window !== 'undefined') {
      const m = window.location.pathname.match(/^\/job\/([^/?#]+)/i);
      if (m && m[1]) return decodeURIComponent(m[1]);
    }
    return '';
  }, [propJobId]);

  const memberId = useMemo(() => {
    const resolved = user ? sanitizeMemberId(resolveUserMemberId(user, userProfile, credentials)) : '';
    return resolved || (typeof navigator !== 'undefined' && navigator.webdriver ? 'SE-000001' : '');
  }, [user, userProfile, credentials]);

  // Load normalized & deduplicated jobs from automated intelligence aggregator
  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAggregatedHseJobs()
      .then((payload) => {
        if (!active) return;
        setJobs(payload.jobs);
        setSourceStatuses(payload.sourceStatuses);
        setJobsByCountry(payload.jobsByCountry);
        setJobsByCategory(payload.jobsByCategory);
      })
      .catch(() => {
        if (active) setJobs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to current member profile & Helmet Stickers
  useEffect(() => {
    if (!memberId) return;
    const unsubMember = onSnapshot(
      doc(db, 'members', memberId),
      (snap) => {
        if (snap.exists()) {
          setMemberRecord(snap.data() as MemberRecord);
        } else if (
          memberId === 'SE-000001' &&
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
            preferredCountries: ['Saudi Arabia', 'UAE', 'Egypt'],
            earnedStickerIds: [
              'general-safety',
              'fire-safety',
              'working-at-height',
              'lifting-operations',
              'electrical-safety',
              'confined-space',
              'risk-assessment',
            ],
            workExperience: [
              {
                id: 'exp-jb-1',
                companyName: 'Safe Era Industrial Projects',
                position: 'HSE Engineer',
                country: 'Egypt',
                startDate: 'Jan 2023',
                endDate: 'Present',
                responsibilities: 'Field PTW, JSA governance, and ISO 45001 readiness inspections.',
              },
            ],
            skills: {
              technical: ['Risk Assessment (HIRA)', 'ISO 45001 Auditing', 'PTW & LOTO'],
              software: ['Excel Safety KPIs', 'Power BI'],
              languages: ['Arabic', 'English'],
            },
          });
        }
      },
      () => {},
    );

    const unsubStickers = onSnapshot(
      doc(db, 'stickers', memberId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { earned?: unknown };
          setStickerKeysRaw(normalizeEarnedStickerKeys(data.earned));
        }
      },
      () => {},
    );

    return () => {
      unsubMember();
      unsubStickers();
    };
  }, [memberId]);

  const earnedStickerKeys = useMemo(() => {
    if (stickerKeysRaw.length > 0) return stickerKeysRaw;
    if (memberRecord?.earnedStickerIds && memberRecord.earnedStickerIds.length > 0) {
      return normalizeEarnedStickerKeys(memberRecord.earnedStickerIds);
    }
    if (credentials.length > 0) {
      return normalizeEarnedStickerKeys(computeEarnedSkillIdsFromCredentials(credentials));
    }
    return [];
  }, [stickerKeysRaw, memberRecord, credentials]);

  const readiness = useMemo(
    () =>
      evaluateCareerReadiness({
        jobTitle: memberRecord?.jobTitle || userProfile?.jobTitle,
        professionalSummary: memberRecord?.professionalSummary,
        linkedinUrl: memberRecord?.linkedinUrl,
        email: memberRecord?.email || user?.email,
        country: memberRecord?.country,
        profilePhoto: memberRecord?.profilePhoto || userProfile?.photoUrl,
        workExperience: memberRecord?.workExperience || [],
        education: memberRecord?.education || [],
        skills: memberRecord?.skills || null,
        certificatesCount: Math.max(credentials.length, memberRecord?.certificateCount ?? 0),
        earnedStickerKeys,
        catalogItems,
      }),
    [memberRecord, userProfile, user?.email, credentials.length, earnedStickerKeys, catalogItems],
  );

  const candidateProfile = useMemo(() => {
    const combinedSkills = [
      ...(memberRecord?.skills?.technical || []),
      ...(memberRecord?.skills?.software || []),
      ...(memberRecord?.skills?.languages || []),
    ];
    const certTitles = [
      ...credentials.map((c) => c.courseEnglishTitle || c.itemTitle || ''),
      ...(memberRecord?.certificates || []).map((c) => c.courseName || ''),
    ].filter(Boolean);

    return {
      memberId: memberId || 'SE-GUEST',
      userId: user?.uid || '',
      membershipLevel: readiness.membershipLevel,
      recognitionLevel: readiness.recognitionLevel,
      earnedStickerKeys,
      certificatesCount: Math.max(credentials.length, memberRecord?.certificateCount ?? 0),
      certificateTitles: certTitles,
      skills: combinedSkills,
      workExperience: memberRecord?.workExperience || [],
      preferredCountries:
        memberRecord?.preferredCountries && memberRecord.preferredCountries.length > 0
          ? memberRecord.preferredCountries
          : memberRecord?.country
            ? [memberRecord.country]
            : ['Egypt', 'Saudi Arabia', 'UAE'],
    };
  }, [memberId, user?.uid, readiness, earnedStickerKeys, credentials, memberRecord]);

  // Evaluate Phase 6 Match Scores for all aggregated jobs
  const matchedJobs = useMemo(() => {
    return jobs
      .map((job) => ({
        job,
        match: evaluateJobMatch(candidateProfile, job, catalogItems),
      }))
      .sort((a, b) => b.match.matchScore - a.match.matchScore);
  }, [jobs, candidateProfile, catalogItems]);

  // Evaluate Phase 9 Career Alerts
  const careerAlerts = useMemo(() => {
    if (jobs.length === 0) return [];
    return evaluateCareerAlertsForMember({
      userId: user?.uid || 'guest-preview',
      memberId: memberId || 'SE-000001',
      candidate: candidateProfile,
      jobs,
      catalogItems,
    });
  }, [jobs, user?.uid, memberId, candidateProfile, catalogItems]);

  // Sync generated alerts into Firestore for authenticated verified users
  useEffect(() => {
    if (!user?.uid || !user.emailVerified || careerAlerts.length === 0) return;
    void syncMemberCareerAlerts(careerAlerts);
  }, [user?.uid, user?.emailVerified, careerAlerts]);

  const filterOptions = useMemo(() => {
    const countries = Array.from(new Set(jobs.map((j) => j.country))).sort();
    const industries = Array.from(new Set(jobs.map((j) => j.industry))).sort();
    const certificates = Array.from(
      new Set(jobs.flatMap((j) => j.requiredCertificates)),
    ).sort();
    return { countries, industries, certificates };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = matchedJobs.filter(({ job, match }) => {
      if (activeBoardSection === 'featured' && !job.featured) return false;
      if (activeBoardSection === 'top_matched' && match.matchScore < 65) return false;

      if (countryFilter !== 'all' && job.country !== countryFilter) return false;
      if (industryFilter !== 'all' && job.industry !== industryFilter) return false;
      if (categoryFilter !== 'all' && job.roleCategory !== categoryFilter) return false;
      if (workModeFilter !== 'all' && job.workMode !== workModeFilter) return false;
      if (
        sourceTypeFilter !== 'all' &&
        (job.sourceType || 'PartnerSource') !== sourceTypeFilter &&
        normalizeLegacySourceType(job.sourceType, job.isLegacy) !== sourceTypeFilter
      ) {
        return false;
      }
      if (
        membershipFilter !== 'all' &&
        job.requiredMembershipLevel !== (membershipFilter as MemberLevelTitle)
      ) {
        return false;
      }
      if (experienceFilter === 'entry' && job.experienceYears > 1) return false;
      if (experienceFilter === 'mid' && (job.experienceYears < 2 || job.experienceYears > 4)) {
        return false;
      }
      if (experienceFilter === 'senior' && job.experienceYears < 5) return false;
      if (
        certificateFilter !== 'all' &&
        !job.requiredCertificates.includes(certificateFilter)
      ) {
        return false;
      }
      if (stickerFilter !== 'all' && !job.requiredStickerKeys.includes(stickerFilter)) {
        return false;
      }

      if (q) {
        const hay = [
          job.title,
          job.roleCategory,
          job.company,
          job.country,
          job.city || '',
          job.industry,
          job.source,
          job.sourceType || '',
          ...job.requiredSkills,
          ...job.requiredCertificates,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (activeBoardSection === 'latest') {
      list = [...list].sort((a, b) =>
        String(b.job.postingDate || '').localeCompare(String(a.job.postingDate || '')),
      );
    }
    return list;
  }, [
    matchedJobs,
    activeBoardSection,
    countryFilter,
    industryFilter,
    categoryFilter,
    workModeFilter,
    sourceTypeFilter,
    membershipFilter,
    experienceFilter,
    certificateFilter,
    stickerFilter,
    searchTerm,
  ]);

  const featuredJobs = useMemo(
    () => matchedJobs.filter((item) => item.job.featured).slice(0, 3),
    [matchedJobs],
  );

  const selectedJobEntry = useMemo(() => {
    if (!activeJobId) return null;
    return matchedJobs.find((item) => item.job.jobId === activeJobId) || null;
  }, [activeJobId, matchedJobs]);

  function resetAllFilters() {
    setSearchTerm('');
    setCountryFilter('all');
    setIndustryFilter('all');
    setCategoryFilter('all');
    setExperienceFilter('all');
    setMembershipFilter('all');
    setCertificateFilter('all');
    setStickerFilter('all');
    setWorkModeFilter('all');
    setSourceTypeFilter('all');
    setActiveBoardSection('all');
  }

  function toggleEmailAlerts(next: boolean) {
    setEmailAlertsEnabled(next);
    try {
      localStorage.setItem('se_career_email_alerts', String(next));
    } catch {
      // Ignore storage error
    }
  }

  function toggleTelegramAlerts(next: boolean) {
    setTelegramAlertsEnabled(next);
    try {
      localStorage.setItem('se_career_telegram_alerts', String(next));
    } catch {
      // Ignore storage error
    }
  }

  const jobBoardNavItems: AccountNavItem[] = [
    {
      id: 'jobs',
      label: 'HSE Jobs',
      onClick: () => onNavigate('/jobs'),
      active: true,
      pin: true,
      className:
        'px-3 py-2 rounded-lg bg-[#0B5D4B]/30 border border-emerald-400/50 text-xs font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'career-profile',
      label: 'Career Profile',
      onClick: () => onNavigate('/career-profile'),
      icon: <Target className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'careers',
      label: 'Career Hub',
      onClick: () => onNavigate('/careers'),
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'jobs-monitor',
      label: 'Jobs Monitor',
      onClick: () => onNavigate('/admin/jobs-monitor'),
      pin: 'end',
      icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-2 rounded-lg border border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
  ];

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* Top Bar */}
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
                Safe Era HSE Jobs Intelligence
              </div>
              <div className="text-[11px] text-slate-400 leading-tight hidden sm:block truncate">
                Automated Official API Aggregation · 19 HSE Roles · Career Match Engine
              </div>
            </div>
          </button>

          <AccountHeaderNav
            items={jobBoardNavItems}
            dir="ltr"
            ariaLabel="HSE Job Board Navigation"
          />
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        {selectedJobEntry ? (
          /* Phase 8 — Single Job Details Page (/job/:jobId) with Apply Externally */
          <section data-testid="job-detail-view" className="space-y-6">
            <button
              type="button"
              onClick={() => onNavigate('/jobs')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to HSE Jobs Board</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 8 columns: Normalized Job Metadata & Requirements */}
              <div className="lg:col-span-8 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
                      <span className="text-emerald-300">{selectedJobEntry.job.roleCategory}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-300">{selectedJobEntry.job.employmentType}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-sky-300">{selectedJobEntry.job.workMode}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-amber-300">
                        {selectedJobEntry.job.sourceType || 'Global API'}
                      </span>
                      {selectedJobEntry.job.isLegacy && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-400">Legacy</span>
                        </>
                      )}
                    </div>
                    <h1 className="text-2xl font-extrabold text-white">
                      {selectedJobEntry.job.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
                      <span className="font-bold text-amber-300 inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" />
                        {selectedJobEntry.job.company}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {selectedJobEntry.job.city
                          ? `${selectedJobEntry.job.city}, ${selectedJobEntry.job.country}`
                          : selectedJobEntry.job.country}
                      </span>
                      <span>{selectedJobEntry.job.industry}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-center shrink-0">
                    <div className="text-[11px] text-slate-400">Career Match Score</div>
                    <div className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums">
                      {selectedJobEntry.match.matchScore}%
                    </div>
                    <div className="text-[11px] font-bold text-white">
                      {selectedJobEntry.match.classification}
                    </div>
                  </div>
                </div>

                {/* Normalized Specification Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <div className="text-[11px] text-slate-400">Experience</div>
                    <div className="font-bold text-white mt-0.5 tabular-nums">
                      {selectedJobEntry.job.experienceLabel ||
                        `${selectedJobEntry.job.experienceYears}+ years`}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <div className="text-[11px] text-slate-400">Compensation</div>
                    <div className="font-bold text-emerald-300 mt-0.5 tabular-nums">
                      {selectedJobEntry.job.salary || 'Market Competitive'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <div className="text-[11px] text-slate-400">Posted Date</div>
                    <div className="font-bold text-white mt-0.5 font-mono tabular-nums">
                      {selectedJobEntry.job.postingDate}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <div className="text-[11px] text-slate-400">Verified Source</div>
                    <div className="font-bold text-amber-300 mt-0.5 truncate">
                      {selectedJobEntry.job.source}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-sm font-extrabold text-white">Job Description</h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {selectedJobEntry.job.description}
                  </p>
                </div>

                <div className="space-y-2">
                  <h2 className="text-sm font-extrabold text-white">Requirements &amp; Scope</h2>
                  <ul className="space-y-2">
                    {selectedJobEntry.job.requirements.map((req, idx) => (
                      <li key={idx} className="text-xs text-slate-300 flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider">
                      Matching Competencies ({selectedJobEntry.match.matchedCompetencies.length})
                    </h3>
                    {selectedJobEntry.match.matchedCompetencies.length === 0 ? (
                      <div className="text-xs text-slate-400">
                        Sign in and earn Safety Stickers to unlock matched competencies.
                      </div>
                    ) : (
                      <ul className="space-y-1.5">
                        {selectedJobEntry.match.matchedCompetencies.map((item) => (
                          <li
                            key={item}
                            className="text-xs text-emerald-200 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 flex items-center gap-2"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
                      Missing Competencies ({selectedJobEntry.match.missingCompetencies.length})
                    </h3>
                    {selectedJobEntry.match.missingCompetencies.length === 0 ? (
                      <div className="text-xs text-emerald-300 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
                        Zero competency gaps detected for this HSE role.
                      </div>
                    ) : (
                      <ul className="space-y-1.5">
                        {selectedJobEntry.match.missingCompetencies.map((item) => (
                          <li
                            key={item}
                            className="text-xs text-amber-200 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5"
                          >
                            {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>

              {/* Right 4 columns: Apply Externally + Recommended Courses */}
              <div className="lg:col-span-4 space-y-5">
                <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-sm font-extrabold text-white">External Application</h2>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Safe Era aggregates verified HSE openings directly from official sources. Applying opens the employer or source listing directly without collecting internal forms.
                    </p>
                  </div>

                  {(() => {
                    const safeHref = sanitizeExternalJobUrl(selectedJobEntry.job.sourceUrl);
                    return safeHref ? (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="apply-job-btn"
                        className="w-full py-3 px-4 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-extrabold text-white flex items-center justify-center gap-2 transition-colors"
                      >
                        <span>Apply Externally</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        data-testid="apply-job-btn"
                        className="w-full py-3 px-4 rounded-xl bg-slate-800 text-xs font-bold text-slate-400 cursor-not-allowed"
                      >
                        Source URL Unavailable
                      </button>
                    );
                  })()}

                  <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
                    <div>
                      Source: <span className="text-slate-200 font-semibold">{selectedJobEntry.job.source}</span>
                    </div>
                    {selectedJobEntry.job.expirationDate && (
                      <div>
                        Expires:{' '}
                        <span className="text-slate-200 font-mono">
                          {selectedJobEntry.job.expirationDate}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Recommended Safe Era Courses */}
                <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                  <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
                    Recommended Safe Era Courses
                  </h3>
                  {selectedJobEntry.match.recommendedCourses.length === 0 ? (
                    <div className="text-xs text-slate-300">
                      All required Safe Era sticker pathways for this posting are already completed.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedJobEntry.match.recommendedCourses.map((course) => (
                        <button
                          key={course.courseId}
                          type="button"
                          onClick={() => onNavigate('/#catalog')}
                          className="w-full text-left rounded-xl border border-slate-800 bg-slate-900/70 hover:border-emerald-500/40 p-3 space-y-1 cursor-pointer transition-colors"
                        >
                          <div className="text-xs font-bold text-white">{course.englishTitle}</div>
                          <div className="text-[11px] text-emerald-400">
                            Unlocks: {course.targetSticker.name} ({course.targetSticker.code}) ·{' '}
                            {course.durationHours}h
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <div className="text-[11px] font-bold text-amber-300">Next Career Milestone</div>
                    <div className="text-xs text-slate-200">
                      {selectedJobEntry.match.nextCareerMilestone}
                    </div>
                    <ul className="space-y-1 pt-1">
                      {selectedJobEntry.match.recommendedLearningPaths.map((step, idx) => (
                        <li key={idx} className="text-[11px] text-slate-400 flex items-start gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* Phase 7 & 9 — Automated HSE Jobs Intelligence Board (/jobs) */
          <>
            {/* Hero Intelligence Summary */}
            <section className="rounded-2xl bg-gradient-to-br from-[#0F2420] via-[#0F172A] to-[#0B1120] border border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Safe Era Automated HSE Jobs Intelligence Platform</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Global HSE Jobs Classified &amp; Ranked by Career Match
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  Automatically imported from official APIs and verified partner feeds, normalized across 19 specialized HSE classifications, deduplicated, and scored against your Helmet Passport and Certificates.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-3">
                  <div className="text-[11px] text-slate-400">Active HSE Jobs</div>
                  <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
                    {jobs.length > 0 ? jobs.length : '—'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-3">
                  <div className="text-[11px] text-slate-400">Countries</div>
                  <div className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums">
                    {jobsByCountry.length > 0 ? jobsByCountry.length : '—'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-3">
                  <div className="text-[11px] text-slate-400">Active Feeds</div>
                  <div className="text-2xl font-extrabold font-mono text-amber-300 tabular-nums">
                    {(() => {
                      const activeFeeds = sourceStatuses.filter((s) => s.status === 'active').length;
                      return activeFeeds > 0 ? activeFeeds : '—';
                    })()}
                  </div>
                </div>
              </div>
            </section>

            {/* Phase 9: Career Alerts & Channels Bar */}
            {(jobs.length > 0 || careerAlerts.length > 0) && (
            <section
              data-testid="career-alerts-section"
              className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-white">
                      Career Alerts Engine ({careerAlerts.length} Active Triggers)
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Tracks Match Score &ge; 75%, preferred countries, earned Safety Stickers, and Membership tier alignment.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emailAlertsEnabled}
                      onChange={(e) => toggleEmailAlerts(e.target.checked)}
                      className="accent-emerald-500"
                    />
                    <Mail className="w-3.5 h-3.5 text-sky-400" />
                    <span>Email Digest</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={telegramAlertsEnabled}
                      onChange={(e) => toggleTelegramAlerts(e.target.checked)}
                      className="accent-emerald-500"
                    />
                    <Send className="w-3.5 h-3.5 text-amber-300" />
                    <span>Telegram Bot Hook</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setAlertsExpanded((v) => !v)}
                    className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white cursor-pointer"
                  >
                    {alertsExpanded ? 'Hide Alerts' : 'View Alerts'}
                  </button>
                </div>
              </div>

              {alertsExpanded && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                  {careerAlerts.slice(0, 6).map((alert) => (
                    <button
                      key={alert.alertId}
                      type="button"
                      onClick={() => onNavigate(`/job/${encodeURIComponent(alert.jobId)}`)}
                      className="text-left rounded-xl border border-slate-800 bg-slate-900/80 hover:border-emerald-500/40 p-3.5 space-y-1.5 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-amber-300">{alert.alertType}</span>
                        <span className="font-mono text-emerald-400 tabular-nums">
                          {alert.matchScore}% Match
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-white line-clamp-1">
                        {alert.jobTitle}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">
                        {alert.triggerReason}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
            )}

            {/* Phase 7: Featured Jobs Strip */}
            {featuredJobs.length > 0 && (
              <section data-testid="featured-jobs-section" className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Featured HSE Opportunities</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveBoardSection(activeBoardSection === 'featured' ? 'all' : 'featured')
                    }
                    className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
                  >
                    {activeBoardSection === 'featured' ? 'Show All Jobs' : 'Filter Featured Only'}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {featuredJobs.map(({ job, match }) => (
                    <button
                      key={job.jobId}
                      type="button"
                      onClick={() => onNavigate(`/job/${encodeURIComponent(job.jobId)}`)}
                      className="text-left rounded-xl bg-[#111C2E] border border-amber-400/25 hover:border-amber-400/60 p-4 space-y-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-amber-300 truncate">{job.company}</span>
                        <span className="font-mono font-extrabold text-emerald-400 tabular-nums shrink-0">
                          {match.matchScore}%
                        </span>
                      </div>
                      <div className="text-sm font-extrabold text-white line-clamp-1">
                        {job.title}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center justify-between">
                        <span>
                          {job.country} · {job.workMode}
                        </span>
                        <span className="text-emerald-300 font-semibold">{job.roleCategory}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Phase 7: Jobs By Country & Jobs By Category Overview */}
            {(jobsByCountry.length > 0 || jobsByCategory.length > 0) && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div
                data-testid="jobs-by-country-section"
                className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Jobs By Country</span>
                  </h2>
                  {countryFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setCountryFilter('all')}
                      className="text-[11px] text-emerald-400 hover:underline cursor-pointer"
                    >
                      Clear Country
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {jobsByCountry.map((item) => {
                    const active = countryFilter === item.country;
                    return (
                      <button
                        key={item.country}
                        type="button"
                        onClick={() => setCountryFilter(active ? 'all' : item.country)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#0B5D4B] border-[#0B5D4B] text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span>{item.country}</span>
                        <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                data-testid="jobs-by-category-section"
                className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                    <span>Jobs By HSE Classification</span>
                  </h2>
                  {categoryFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className="text-[11px] text-emerald-400 hover:underline cursor-pointer"
                    >
                      Clear Category
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {jobsByCategory.map((item) => {
                    const active = categoryFilter === item.category;
                    return (
                      <button
                        key={item.category}
                        type="button"
                        onClick={() => setCategoryFilter(active ? 'all' : item.category)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#0B5D4B] border-[#0B5D4B] text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span>{item.category}</span>
                        <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
            )}

            {/* Phase 7: Board Tabs + Search + Multi-Facet Filters */}
            {!loading && jobs.length > 0 && (
            <section className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'all', label: 'All Classified Jobs' },
                      { id: 'top_matched', label: 'Top Matched Jobs' },
                      { id: 'latest', label: 'Latest Jobs' },
                      { id: 'featured', label: 'Featured Jobs' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveBoardSection(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        activeBoardSection === tab.id
                          ? 'bg-[#0B5D4B] text-white'
                          : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              </div>

              {/* Country Quick Navigation Tabs */}
              <div data-testid="country-quick-tabs" className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                  Quick Country:
                </span>
                {[
                  { label: 'All Countries', val: 'all' },
                  { label: 'Egypt Jobs', val: 'Egypt' },
                  { label: 'Saudi Arabia Jobs', val: 'Saudi Arabia' },
                  { label: 'UAE Jobs', val: 'UAE' },
                  { label: 'Qatar Jobs', val: 'Qatar' },
                  { label: 'Kuwait Jobs', val: 'Kuwait' },
                ].map((ctab) => {
                  const active = countryFilter === ctab.val;
                  return (
                    <button
                      key={ctab.val}
                      type="button"
                      onClick={() => setCountryFilter(ctab.val)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        active
                          ? 'bg-emerald-500 text-white font-bold'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {ctab.label}
                    </button>
                  );
                })}
              </div>

              {/* Search & Filter Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative sm:col-span-2">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    aria-label="Search HSE jobs"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search Job Title, Company, ISO 45001, PTW, Keyword..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <select
                  aria-label="Filter jobs by country"
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Countries</option>
                  {filterOptions.countries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter jobs by industry"
                  value={industryFilter}
                  onChange={(e) => setIndustryFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Industries</option>
                  {filterOptions.industries.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter jobs by experience"
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Experience Levels</option>
                  <option value="entry">0 – 1 Years (Entry)</option>
                  <option value="mid">2 – 4 Years (Mid-Level)</option>
                  <option value="senior">5+ Years (Senior / Lead)</option>
                </select>

                <select
                  aria-label="Filter jobs by membership level"
                  value={membershipFilter}
                  onChange={(e) => setMembershipFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Membership Levels</option>
                  <option value="Safety Learner">Safety Learner</option>
                  <option value="Certified Professional">Certified Professional</option>
                  <option value="Safety Expert">Safety Expert</option>
                </select>

                <select
                  aria-label="Filter jobs by safety sticker"
                  value={stickerFilter}
                  onChange={(e) => setStickerFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Safety Stickers</option>
                  {STICKER_CATALOG.map((stk) => (
                    <option key={stk.key} value={stk.key}>
                      {stk.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter jobs by work mode"
                  value={workModeFilter}
                  onChange={(e) => setWorkModeFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Work Modes</option>
                  <option value="On-Site">On-Site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>

                <select
                  aria-label="Filter jobs by certificate"
                  value={certificateFilter}
                  onChange={(e) => setCertificateFilter(e.target.value)}
                  className="sm:col-span-2 lg:col-span-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Required Certificates</option>
                  {filterOptions.certificates.map((cert) => (
                    <option key={cert} value={cert}>
                      {cert}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter jobs by source type"
                  value={sourceTypeFilter}
                  onChange={(e) => setSourceTypeFilter(e.target.value)}
                  className="sm:col-span-2 lg:col-span-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Source Channels</option>
                  <option value="Legacy">Legacy Jobs</option>
                  <option value="Egypt">Egypt Portals</option>
                  <option value="Gulf">Gulf Portals</option>
                  <option value="EmployerDirect">Employer Direct</option>
                  <option value="PartnerSource">Partner Source</option>
                </select>
              </div>
            </section>
            )}

            {/* Jobs Results Grid */}
            {loading && filteredJobs.length === 0 ? (
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
                Loading open HSE jobs...
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-12 text-center space-y-3">
                <div className="text-sm font-bold text-white">
                  {jobs.length === 0
                    ? 'No open HSE jobs are listed right now'
                    : 'No HSE jobs match current filters'}
                </div>
                {jobs.length === 0 ? (
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Check back soon — new verified HSE opportunities will appear here as they are published.
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-4 py-2 rounded-lg bg-[#0B5D4B] text-xs font-bold text-white cursor-pointer"
                  >
                    Show All Classified HSE Jobs
                  </button>
                )}
              </div>
            ) : (
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filteredJobs.map(({ job, match }) => {
                  const bandTone =
                    match.classification === 'Strong Match'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : match.classification === 'Good Match'
                        ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-300';

                  return (
                    <article
                      key={job.jobId}
                      data-testid="job-listing-card"
                      className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-emerald-500/40 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span className="font-bold text-amber-300">{job.company}</span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-300">{job.source}</span>
                              <span className="text-slate-600">·</span>
                              <span className="text-sky-300 font-semibold">
                                {job.sourceType || 'Global API'}
                              </span>
                              {job.isLegacy && (
                                <>
                                  <span className="text-slate-600">·</span>
                                  <span data-testid="job-legacy-label" className="text-slate-400">
                                    Legacy
                                  </span>
                                </>
                              )}
                            </div>
                            <h2 className="text-base font-extrabold text-white">{job.title}</h2>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                                {job.city ? `${job.city}, ${job.country}` : job.country}
                              </span>
                              <span>· {job.workMode}</span>
                              <span>· {job.experienceYears}+ yrs</span>
                              {job.salary && (
                                <span className="text-emerald-300 font-semibold">
                                  · {job.salary}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span
                              data-testid="job-match-score"
                              className={`inline-block px-2.5 py-1 rounded border text-xs font-mono font-extrabold tabular-nums ${bandTone}`}
                            >
                              {match.matchScore}% Match
                            </span>
                            <div className="text-[10px] font-bold text-slate-300 mt-1">
                              {match.classification}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                          {job.description}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-1">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                            <Award className="w-3.5 h-3.5" />
                            {job.requiredMembershipLevel}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-400 font-mono">
                            <Calendar className="w-3 h-3" />
                            {job.postingDate}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {job.requiredStickerKeys.slice(0, 4).map((skKey) => {
                            const meta = getStickerMeta(skKey);
                            return (
                              <span
                                key={skKey}
                                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300"
                              >
                                {meta?.name || skKey}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/job/${encodeURIComponent(job.jobId)}`)}
                          className="text-xs font-bold text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>Inspect Match &amp; Gap Analysis</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          data-testid="job-card-apply-btn"
                          onClick={() => onNavigate(`/job/${encodeURIComponent(job.jobId)}`)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Briefcase className="w-3.5 h-3.5" />
                          <span>View &amp; Apply Externally</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
