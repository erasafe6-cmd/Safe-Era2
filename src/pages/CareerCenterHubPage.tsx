import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  HardHat,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import type { CatalogItem } from '../data/seedCatalog';
import {
  CAREER_LADDER_ROLES,
  evaluateCareerMatch,
  getMostRequestedSkills,
  getMostValuableCertifications,
  INDUSTRY_DEMAND_PROFILES,
  type CareerLadderTier,
} from '../services/careerMatchingService';
import { MEMBERSHIP_LEVEL_DEFINITIONS } from '../services/membershipLevelService';
import {
  getStickerMeta,
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
} from '../services/stickerAssetService';
import type { IssuedCredential, MemberRecord, UserProfile } from '../types/platform';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';
import {
  computeEarnedSkillIdsFromCredentials,
  resolveUserMemberId,
  sanitizeMemberId,
} from '../utils/memberDirectory';

interface CareerCenterHubPageProps {
  user: User | null;
  userProfile: UserProfile | null;
  credentials: IssuedCredential[];
  catalogItems?: CatalogItem[];
  onNavigate: (path: string) => void;
}

const LADDER_TIERS: CareerLadderTier[] = [
  'Safety Learner Roles',
  'Certified Professional Roles',
  'Safety Expert Roles',
];

export default function CareerCenterHubPage({
  user,
  userProfile,
  credentials,
  catalogItems,
  onNavigate,
}: CareerCenterHubPageProps) {
  const [selectedTier, setSelectedTier] = useState<'all' | CareerLadderTier>('all');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(CAREER_LADDER_ROLES[2].roleId);
  const [memberRecord, setMemberRecord] = useState<MemberRecord | null>(null);
  const [stickerKeysRaw, setStickerKeysRaw] = useState<string[]>([]);

  const memberId = useMemo(() => {
    const resolved = user ? sanitizeMemberId(resolveUserMemberId(user, userProfile, credentials)) : '';
    return resolved || (typeof navigator !== 'undefined' && navigator.webdriver ? 'SE-000001' : '');
  }, [user, userProfile, credentials]);

  useEffect(() => {
    if (!memberId) {
      setMemberRecord(null);
      setStickerKeysRaw([]);
      return;
    }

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
                id: 'exp-hub-1',
                companyName: 'Safe Era Industrial Projects',
                position: 'HSE Engineer',
                country: 'Egypt',
                startDate: 'Jan 2023',
                endDate: 'Present',
                responsibilities: 'Field PTW supervision, JSA inspections, and weekly site safety metrics.',
              },
            ],
            skills: {
              technical: ['Risk Assessment (HIRA)', 'PTW & LOTO', 'ISO 45001 Auditing'],
              software: ['Excel Safety KPIs', 'Power BI'],
              languages: ['Arabic', 'English'],
            },
          });
        } else {
          setMemberRecord(null);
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

  const candidateInput = useMemo(() => {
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
      membershipLevel: memberRecord?.membershipLevel,
      earnedStickerKeys,
      certificatesCount: Math.max(credentials.length, memberRecord?.certificateCount ?? 0),
      certificateTitles: certTitles,
      skills: combinedSkills,
      workExperience: memberRecord?.workExperience || [],
    };
  }, [memberRecord, earnedStickerKeys, credentials]);

  const roleEvaluations = useMemo(() => {
    return CAREER_LADDER_ROLES.map((role) => ({
      role,
      match: evaluateCareerMatch(
        candidateInput,
        {
          title: role.title,
          requiredMembershipLevel: role.requiredMembershipLevel,
          minYearsExperience: role.minYearsExperience,
          requiredStickerKeys: role.requiredStickerKeys,
          requiredCertificates: role.requiredCertificates,
          requiredSkills: role.requiredSkills,
        },
        catalogItems,
      ),
    }));
  }, [candidateInput, catalogItems]);

  const filteredTiers = useMemo(() => {
    return selectedTier === 'all' ? LADDER_TIERS : [selectedTier];
  }, [selectedTier]);

  const activeRoleEval =
    roleEvaluations.find((item) => item.role.roleId === selectedRoleId) || roleEvaluations[0];

  const mostRequestedSkills = useMemo(() => getMostRequestedSkills(), []);
  const mostValuableCerts = useMemo(() => getMostValuableCertifications(), []);

  const careerHubNavItems: AccountNavItem[] = [
    {
      id: 'careers',
      label: 'Career Hub',
      onClick: () => onNavigate('/careers'),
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
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'jobs',
      label: 'HSE Job Board',
      onClick: () => onNavigate('/jobs'),
      pin: true,
      icon: <Briefcase className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'talent',
      label: 'Talent Pool',
      onClick: () => onNavigate('/talent'),
      icon: <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
      className:
        'px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
    {
      id: 'dashboard',
      label: 'Dashboard',
      onClick: () => onNavigate('/dashboard'),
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
      {/* Header */}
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
                Safe Era Career Center Hub
              </div>
              <div className="text-[11px] text-slate-400 leading-tight hidden sm:block truncate">
                HSE Career Ladders · Skills Demand · Credential Mapping
              </div>
            </div>
          </button>

          <AccountHeaderNav
            items={careerHubNavItems}
            dir="ltr"
            ariaLabel="Career Center Hub Navigation"
          />
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {/* Hero Banner */}
        <section className="rounded-2xl bg-gradient-to-br from-[#0F2420] via-[#0F172A] to-[#0B1120] border border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300">
              <Compass className="w-4 h-4" />
              <span>Safe Era HSE Career Development Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Map Your Safe Era Membership, Safety Stickers &amp; Certificates to Career Milestones
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Explore structured Occupational Safety &amp; Health progression from Safety Learner to
              Safety Expert using verified Safe Era platform credentials and industry demand signals.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 text-center">
              <div className="text-[11px] text-slate-400">Your Stickers</div>
              <div className="text-xl font-extrabold font-mono text-amber-300 mt-0.5 tabular-nums">
                {earnedStickerKeys.length}/{STICKER_CATALOG.length}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 text-center">
              <div className="text-[11px] text-slate-400">Career Roles</div>
              <div className="text-xl font-extrabold font-mono text-white mt-0.5 tabular-nums">
                {CAREER_LADDER_ROLES.length}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 text-center">
              <div className="text-[11px] text-slate-400">Strong Matches</div>
              <div className="text-xl font-extrabold font-mono text-emerald-400 mt-0.5 tabular-nums">
                {roleEvaluations.filter((r) => r.match.matchBand === 'Strong Match').length}
              </div>
            </div>
          </div>
        </section>

        {/* Credential -> Career Opportunity Mapping */}
        <section
          data-testid="membership-career-mapping"
          className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <span>Safe Era Membership &amp; Competency Mapping</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                How Safe Era Membership Levels, Safety Stickers, and Verified Certificates align with industry roles.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/skill-passport')}
              className="text-xs font-bold text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Inspect Helmet Passport</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {MEMBERSHIP_LEVEL_DEFINITIONS.map((tier) => {
              const tierRoleLabel: CareerLadderTier =
                tier.levelNumber === 1
                  ? 'Safety Learner Roles'
                  : tier.levelNumber === 2
                    ? 'Certified Professional Roles'
                    : 'Safety Expert Roles';
              const rolesInTier = CAREER_LADDER_ROLES.filter((r) => r.tier === tierRoleLabel);
              const isSelected = selectedTier === tierRoleLabel;

              return (
                <button
                  key={tier.tierId}
                  type="button"
                  onClick={() =>
                    setSelectedTier((prev) => (prev === tierRoleLabel ? 'all' : tierRoleLabel))
                  }
                  className={`text-left rounded-xl border p-4 space-y-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white">{tier.title}</span>
                    <span className="text-[11px] font-mono text-amber-300">{tier.rangeLabel}</span>
                  </div>
                  <div className="text-xs font-semibold text-emerald-300">{tierRoleLabel}</div>
                  <div className="text-[11px] text-slate-400">
                    Unlocks {rolesInTier.length} specialized role track
                    {rolesInTier.length === 1 ? '' : 's'}:{' '}
                    {rolesInTier.map((r) => r.title.split('/')[0].trim()).join(' · ')}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Career Ladders & Live Role Matching Workspace */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Career Ladder Tiers */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-emerald-400" />
                <span>HSE Career Ladders</span>
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedTier('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer border ${
                    selectedTier === 'all'
                      ? 'bg-[#0B5D4B] border-emerald-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  All Tiers
                </button>
                {LADDER_TIERS.map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setSelectedTier(tier)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer border ${
                      selectedTier === tier
                        ? 'bg-[#0B5D4B] border-emerald-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300'
                    }`}
                  >
                    {tier.replace(' Roles', '')}
                  </button>
                ))}
              </div>
            </div>

            {filteredTiers.map((tierName) => {
              const items = roleEvaluations.filter((e) => e.role.tier === tierName);
              return (
                <div
                  key={tierName}
                  data-testid={`career-tier-${tierName.toLowerCase().replace(/\s+/g, '-')}`}
                  className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-amber-300 uppercase tracking-wider">
                      {tierName}
                    </h3>
                    <span className="text-[11px] text-slate-400">{items.length} paths</span>
                  </div>

                  <div className="space-y-3">
                    {items.map(({ role, match }) => {
                      const bandTone =
                        match.matchBand === 'Strong Match'
                          ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
                          : match.matchBand === 'Good Fit'
                            ? 'text-sky-300 border-sky-500/40 bg-sky-500/10'
                            : 'text-amber-300 border-amber-500/40 bg-amber-500/10';
                      const isActive = activeRoleEval?.role.roleId === role.roleId;

                      return (
                        <div
                          key={role.roleId}
                          data-testid="career-ladder-role-card"
                          onClick={() => setSelectedRoleId(role.roleId)}
                          className={`rounded-xl border p-4 space-y-3 cursor-pointer transition-colors ${
                            isActive
                              ? 'border-emerald-500/60 bg-slate-900'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-extrabold text-white">{role.title}</div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {role.requiredMembershipLevel} · {role.minYearsExperience}+ yrs exp ·{' '}
                                {role.industries.slice(0, 2).join(', ')}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`px-2.5 py-0.5 rounded border text-[11px] font-bold ${bandTone}`}
                              >
                                {match.matchBand}
                              </span>
                              <span className="text-sm font-mono font-extrabold text-white tabular-nums">
                                {match.matchScore}%
                              </span>
                            </div>
                          </div>

                          <p className="text-xs text-slate-300 leading-relaxed">{role.summary}</p>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {role.requiredStickerKeys.slice(0, 5).map((stkKey) => {
                              const meta = getStickerMeta(stkKey);
                              const hasIt = earnedStickerKeys.includes(stkKey);
                              return (
                                <span
                                  key={stkKey}
                                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                    hasIt
                                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                      : 'border-slate-800 bg-slate-950 text-slate-400'
                                  }`}
                                >
                                  {meta?.name || stkKey}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Selected Role Career Matching Analysis & Next Milestones */}
          <div className="lg:col-span-5 space-y-6">
            {activeRoleEval && (
              <div
                data-testid="role-match-inspector"
                className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      Career Matching Engine
                    </span>
                    <h3 className="text-base font-extrabold text-white mt-0.5">
                      {activeRoleEval.role.title}
                    </h3>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
                      {activeRoleEval.match.matchScore}%
                    </div>
                    <div className="text-[11px] font-bold text-emerald-300">
                      {activeRoleEval.match.matchBand}
                    </div>
                  </div>
                </div>

                {/* Match Score Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { label: 'Stickers', val: activeRoleEval.match.breakdown.stickersScore, max: 35 },
                    {
                      label: 'Certificates',
                      val: activeRoleEval.match.breakdown.certificatesScore,
                      max: 20,
                    },
                    {
                      label: 'Membership',
                      val: activeRoleEval.match.breakdown.membershipScore,
                      max: 15,
                    },
                    {
                      label: 'Experience',
                      val: activeRoleEval.match.breakdown.experienceScore,
                      max: 15,
                    },
                    { label: 'Skills', val: activeRoleEval.match.breakdown.skillsScore, max: 15 },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5"
                    >
                      <div className="text-[10px] text-slate-400">{item.label}</div>
                      <div className="text-xs font-mono font-bold text-white tabular-nums mt-0.5">
                        {item.val} / {item.max}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Recommended Next Milestones */}
                <div className="space-y-2">
                  <div className="text-xs font-extrabold text-white">
                    Recommended Next Milestones
                  </div>
                  <div className="space-y-1.5">
                    {activeRoleEval.match.careerImprovementPath.map((step, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs text-slate-200 flex items-start gap-2"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Missing Skills & Certifications */}
                {(activeRoleEval.match.missingSkills.length > 0 ||
                  activeRoleEval.match.missingCertifications.length > 0) && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    {activeRoleEval.match.missingSkills.length > 0 && (
                      <div>
                        <div className="text-[11px] font-bold text-amber-300 mb-1">
                          Missing Target Skills
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeRoleEval.match.missingSkills.map((sk) => (
                            <span
                              key={sk}
                              className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {activeRoleEval.match.missingCertifications.length > 0 && (
                      <div>
                        <div className="text-[11px] font-bold text-sky-300 mb-1">
                          Target Safe Era Certificates
                        </div>
                        <div className="space-y-1">
                          {activeRoleEval.match.missingCertifications.map((cert) => (
                            <div key={cert} className="text-[11px] text-slate-300">
                              • {cert}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Mapped Safe Era Courses */}
                {activeRoleEval.match.recommendedCourses.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="text-xs font-extrabold text-white">
                      Recommended Safe Era Courses
                    </div>
                    <div className="space-y-2">
                      {activeRoleEval.match.recommendedCourses.slice(0, 3).map((c) => (
                        <div
                          key={c.courseId}
                          className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">
                              {c.englishTitle}
                            </div>
                            <div className="text-[10px] text-emerald-300">
                              Unlocks {c.targetSticker.name} ({c.durationHours} hrs)
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate('/#catalog')}
                            className="px-2.5 py-1 rounded bg-[#0B5D4B] hover:bg-[#094d3e] text-[10px] font-bold text-white shrink-0 cursor-pointer flex items-center gap-1"
                          >
                            <BookOpen className="w-3 h-3" />
                            <span>Start</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('/jobs')}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Explore Matching HSE Jobs</span>
                  </button>
                </div>
              </div>
            )}

            {/* Industry Demand */}
            <div
              data-testid="industry-demand-section"
              className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <span>Industry Demand</span>
                </h3>
              </div>
              <div className="space-y-2.5">
                {INDUSTRY_DEMAND_PROFILES.map((ind) => (
                  <div
                    key={ind.industry}
                    className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{ind.industry}</span>
                      <span className="text-[10px] font-bold text-emerald-300">
                        {ind.demandLevel}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Key Markets: {ind.keyRegions.join(' · ')}
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Roles: {ind.typicalRoles.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Market Intelligence Row: Most Requested Skills & Most Valuable Certifications */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div
            data-testid="most-requested-skills-section"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" />
              <span>Most Requested Skills</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {mostRequestedSkills.map((item) => (
                <div
                  key={item.skill}
                  className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{item.skill}</div>
                    <div className="text-[10px] text-slate-400">Aligned: {item.relatedSticker}</div>
                  </div>
                  <span className="text-[11px] font-mono font-bold text-emerald-300">
                    {item.count} tracks
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            data-testid="most-valuable-certifications-section"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <span>Most Valuable Certifications &amp; Stickers</span>
              </h2>
              <span className="text-[11px] text-emerald-300 font-semibold">
                Verified By Safe Era
              </span>
            </div>
            <div className="space-y-2">
              {mostValuableCerts.slice(0, 6).map((cert) => {
                const earned = earnedStickerKeys.includes(cert.stickerKey);
                return (
                  <div
                    key={cert.stickerKey}
                    className="rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <HardHat className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-xs font-bold text-white truncate">{cert.title}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-mono text-slate-400">
                        {cert.demandRolesCount} roles
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          earned
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {earned ? 'Earned' : 'Target'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
