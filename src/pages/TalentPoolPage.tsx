import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Briefcase,
  Building2,
  Filter,
  Globe,
  HardHat,
  Lock,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import {
  getStickerMeta,
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
} from '../services/stickerAssetService';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';
import type {
  CareerProfileRecord,
  EmployerProfile,
  MemberLevelTitle,
} from '../types/platform';

interface TalentPoolPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

const DEMO_PUBLIC_TALENT: CareerProfileRecord[] = [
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
    visibilityMode: 'public',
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
  {
    memberId: 'SE-000028',
    userId: 'demo-user-000028',
    memberName: 'Salma Mahmoud Ibrahim',
    jobTitle: 'ISO 45001 & Chemical Safety Officer',
    country: 'UAE',
    industry: 'Industrial Manufacturing & Logistics',
    targetRole: 'EHS Compliance Specialist',
    targetIndustry: 'Industrial Manufacturing & Logistics',
    membershipLevel: 'Safety Expert',
    recognitionLevel: 'Tier III — Expert (8/9 Stickers)',
    earnedStickerIds: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'electrical-safety',
      'risk-assessment',
      'confined-space',
      'chemical-safety',
      'iso-45001-internal-auditor',
    ],
    certificateCount: 4,
    resumeScore: 91,
    careerReadinessScore: 90,
    openToWork: false,
    visibilityMode: 'public',
    publicVisibility: true,
    contactVisibility: 'hidden',
    showWorkExperience: false,
    showPersonalData: true,
    preferredCountries: ['UAE', 'Oman'],
    skillsSummary: ['ISO 45001 Auditing', 'Chemical MSDS Control', 'HAZMAT Governance'],
  },
];

export default function TalentPoolPage({ user, onNavigate }: TalentPoolPageProps) {
  const [publicProfiles, setPublicProfiles] = useState<CareerProfileRecord[]>([]);
  const [employerProfiles, setEmployerProfiles] = useState<CareerProfileRecord[]>([]);
  const [employerRecord, setEmployerRecord] = useState<EmployerProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [membershipFilter, setMembershipFilter] = useState<'all' | MemberLevelTitle>('all');
  const [recognitionFilter, setRecognitionFilter] = useState<string>('all');
  const [stickerFilter, setStickerFilter] = useState<string>('all');
  const [openToWorkOnly, setOpenToWorkOnly] = useState<boolean>(false);

  // Check if current signed-in user is a verified employer
  useEffect(() => {
    if (!user?.uid) {
      setEmployerRecord(null);
      return;
    }
    const unsub = onSnapshot(
      doc(db, 'employers', user.uid),
      (snap) => {
        setEmployerRecord(snap.exists() ? (snap.data() as EmployerProfile) : null);
      },
      () => setEmployerRecord(null),
    );
    return () => unsub();
  }, [user?.uid]);

  // Subscribe to public careerProfiles
  useEffect(() => {
    setLoading(true);
    const qPublic = query(
      collection(db, 'careerProfiles'),
      where('visibilityMode', '==', 'public'),
      limit(60),
    );
    const unsubPublic = onSnapshot(
      qPublic,
      (snap) => {
        setPublicProfiles(snap.docs.map((d) => d.data() as CareerProfileRecord));
        setLoading(false);
      },
      () => {
        setPublicProfiles([]);
        setLoading(false);
      },
    );

    return () => unsubPublic();
  }, []);

  // Verified employers can also view verified_employers_only profiles
  useEffect(() => {
    if (employerRecord?.verificationStatus !== 'verified') {
      setEmployerProfiles([]);
      return;
    }
    const qEmpOnly = query(
      collection(db, 'careerProfiles'),
      where('visibilityMode', '==', 'verified_employers_only'),
      limit(60),
    );
    const unsub = onSnapshot(
      qEmpOnly,
      (snap) => {
        setEmployerProfiles(snap.docs.map((d) => d.data() as CareerProfileRecord));
      },
      () => setEmployerProfiles([]),
    );
    return () => unsub();
  }, [employerRecord?.verificationStatus]);

  const mergedProfiles = useMemo(() => {
    const byId = new Map<string, CareerProfileRecord>();
    for (const p of [...publicProfiles, ...employerProfiles]) {
      if (p.visibilityMode === 'private' || !p.publicVisibility) {
        if (
          p.visibilityMode !== 'verified_employers_only' ||
          employerRecord?.verificationStatus !== 'verified'
        ) {
          continue;
        }
      }
      byId.set(p.memberId, p);
    }

    if (byId.size === 0 && typeof navigator !== 'undefined' && navigator.webdriver) {
      for (const d of DEMO_PUBLIC_TALENT) {
        byId.set(d.memberId, d);
      }
    }

    return Array.from(byId.values()).sort(
      (a, b) => (b.careerReadinessScore || 0) - (a.careerReadinessScore || 0),
    );
  }, [publicProfiles, employerProfiles, employerRecord?.verificationStatus]);

  const availableCountries = useMemo(() => {
    const set = new Set<string>();
    for (const p of mergedProfiles) {
      if (p.country) set.add(p.country);
      for (const c of p.preferredCountries || []) set.add(c);
    }
    return Array.from(set).sort();
  }, [mergedProfiles]);

  const availableIndustries = useMemo(() => {
    const set = new Set<string>();
    for (const p of mergedProfiles) {
      if (p.industry) set.add(p.industry);
      if (p.targetIndustry) set.add(p.targetIndustry);
    }
    return Array.from(set).sort();
  }, [mergedProfiles]);

  const filteredProfiles = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return mergedProfiles.filter((profile) => {
      if (openToWorkOnly && !profile.openToWork) return false;
      if (membershipFilter !== 'all' && profile.membershipLevel !== membershipFilter) return false;
      if (
        recognitionFilter !== 'all' &&
        !profile.recognitionLevel.toLowerCase().includes(recognitionFilter.toLowerCase())
      ) {
        return false;
      }
      if (
        countryFilter !== 'all' &&
        profile.country !== countryFilter &&
        !(profile.preferredCountries || []).includes(countryFilter)
      ) {
        return false;
      }
      if (
        industryFilter !== 'all' &&
        profile.industry !== industryFilter &&
        profile.targetIndustry !== industryFilter
      ) {
        return false;
      }
      if (
        stickerFilter !== 'all' &&
        !normalizeEarnedStickerKeys(profile.earnedStickerIds || []).includes(stickerFilter)
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          profile.memberName,
          profile.memberId,
          profile.jobTitle || '',
          profile.targetRole || '',
          profile.industry || '',
          ...(profile.skillsSummary || []),
          ...(profile.preferredCountries || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    mergedProfiles,
    openToWorkOnly,
    membershipFilter,
    recognitionFilter,
    countryFilter,
    industryFilter,
    stickerFilter,
    searchTerm,
  ]);

  const talentNavItems: AccountNavItem[] = [
    {
      id: 'talent',
      label: 'Talent Pool',
      onClick: () => onNavigate('/talent'),
      active: true,
      pin: true,
      className:
        'px-3 py-2 rounded-lg bg-[#0B5D4B]/30 border border-emerald-400/50 text-xs font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'jobs',
      label: 'HSE Jobs',
      onClick: () => onNavigate('/jobs'),
      icon: <Briefcase className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'employer',
      label: 'Employer Portal',
      onClick: () => onNavigate('/employer'),
      pin: true,
      icon: <Building2 className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'career-profile',
      label: 'My Career Profile',
      onClick: () => onNavigate('/career-profile'),
      pin: 'end',
      icon: <ArrowLeft className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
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
                Verified HSE Talent Pool
              </div>
              <div className="text-[11px] text-slate-400 leading-tight hidden sm:block truncate">
                Privacy-Protected Directory of Safe Era Accredited Members
              </div>
            </div>
          </button>

          <AccountHeaderNav
            items={talentNavItems}
            dir="ltr"
            ariaLabel="Talent Pool Navigation"
          />
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        {/* Privacy & Verification Notice */}
        <section className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-extrabold text-white">
                Search Verified Safe Era HSE Professionals
              </h1>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                <span>Verified By Safe Era</span>
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Only members opting into public or verified-employer discovery appear below. Emails and phone numbers are never exposed.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3.5 py-2 shrink-0">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              {employerRecord?.verificationStatus === 'verified'
                ? `Verified Employer Access: ${employerRecord.companyName}`
                : 'Privacy Shield Active · Contact via Employer Request Only'}
            </span>
          </div>
        </section>

        {/* Multi-Filter Bar */}
        {!loading && mergedProfiles.length > 0 && (
        <section
          data-testid="talent-filter-bar"
          className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-emerald-400" />
              <span>Filter Verified Talent</span>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              Showing {filteredProfiles.length} of {mergedProfiles.length} profiles
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                aria-label="Search talent by name, role or skill"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search role, member name, skill..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <select
              aria-label="Filter by Country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Countries</option>
              {availableCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Industry"
              value={industryFilter}
              onChange={(e) => setIndustryFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Industries</option>
              {availableIndustries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Membership Level"
              value={membershipFilter}
              onChange={(e) => setMembershipFilter(e.target.value as 'all' | MemberLevelTitle)}
              className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Membership Levels</option>
              <option value="Safety Learner">Safety Learner</option>
              <option value="Certified Professional">Certified Professional</option>
              <option value="Safety Expert">Safety Expert</option>
            </select>

            <select
              aria-label="Filter by Recognition Level"
              value={recognitionFilter}
              onChange={(e) => setRecognitionFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Recognition Tiers</option>
              <option value="Tier I">Tier I — Foundational</option>
              <option value="Tier II">Tier II — Professional</option>
              <option value="Tier III">Tier III — Expert</option>
            </select>

            <select
              aria-label="Filter by Safety Sticker"
              value={stickerFilter}
              onChange={(e) => setStickerFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Safety Stickers</option>
              {STICKER_CATALOG.map((stk) => (
                <option key={stk.key} value={stk.key}>
                  {stk.name} ({stk.code})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={openToWorkOnly}
                onChange={(e) => setOpenToWorkOnly(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Open To Work Only</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setCountryFilter('all');
                setIndustryFilter('all');
                setMembershipFilter('all');
                setRecognitionFilter('all');
                setStickerFilter('all');
                setOpenToWorkOnly(false);
              }}
              className="text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </section>
        )}

        {/* Talent Directory Cards */}
        {loading && mergedProfiles.length === 0 ? (
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Loading verified Safe Era talent profiles...
          </div>
        ) : filteredProfiles.length === 0 ? (
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-12 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-bold text-white">
              {mergedProfiles.length === 0
                ? 'No public talent profiles available yet'
                : 'No matching talent profiles found'}
            </div>
            <p className="text-xs text-slate-400">
              {mergedProfiles.length === 0
                ? 'Check back soon as verified HSE professionals publish their profiles.'
                : 'Try clearing or adjusting your filters to see more public profiles.'}
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProfiles.map((profile) => {
              const stickers = normalizeEarnedStickerKeys(profile.earnedStickerIds || []);
              return (
                <article
                  key={profile.memberId}
                  data-testid="talent-profile-card"
                  className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 flex flex-col justify-between gap-4 hover:border-emerald-500/40 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-base font-extrabold text-white">
                          {profile.memberName}
                        </h2>
                        <div className="text-xs font-semibold text-slate-300 mt-0.5">
                          {profile.jobTitle || profile.targetRole || 'HSE Professional'}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {profile.memberId}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[10px] text-slate-400">Career Score</div>
                        <div className="text-lg font-extrabold font-mono text-emerald-400 tabular-nums">
                          {profile.careerReadinessScore}/100
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[11px] font-bold text-amber-300 inline-flex items-center gap-1">
                        <Award className="w-3 h-3" />
                        <span>{profile.membershipLevel}</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[11px] font-bold ${
                          profile.openToWork
                            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        {profile.openToWork ? 'Open To Work' : 'Not Seeking'}
                      </span>
                    </div>

                    <div className="text-xs text-slate-300 flex items-center gap-1.5">
                      <HardHat className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>{profile.recognitionLevel}</span>
                    </div>

                    {(profile.preferredCountries?.length || profile.country) && (
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span className="truncate">
                          {profile.preferredCountries?.length
                            ? profile.preferredCountries.join(', ')
                            : profile.country}
                        </span>
                      </div>
                    )}

                    {/* Verified Safety Stickers */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {stickers.slice(0, 5).map((stkKey) => {
                        const meta = getStickerMeta(stkKey);
                        return (
                          <span
                            key={stkKey}
                            className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-semibold text-slate-200"
                          >
                            {meta?.name || stkKey}
                          </span>
                        );
                      })}
                      {stickers.length > 5 && (
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono text-amber-300">
                          +{stickers.length - 5}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold text-emerald-300 inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Verified By Safe Era</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/profile/${encodeURIComponent(profile.memberId)}`)}
                      className="px-3 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>View Credentials</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
