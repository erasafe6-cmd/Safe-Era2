import {
  getEnglishCourseTitle,
  getTrainingHoursValue,
  SEED_CATALOG,
  type CatalogItem,
} from '../data/seedCatalog';
import { mapCourseToStickerKey } from './courseStickerMapping';
import {
  MEMBERSHIP_LEVEL_DEFINITIONS,
  resolveMembershipLevelFromStickers,
} from './membershipLevelService';
import {
  getStickerMeta,
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
  type StickerMeta,
} from './stickerAssetService';
import type {
  CvWorkExperienceItem,
  HseJobPosting,
  MemberLevelTitle,
} from '../types/platform';

export type CareerLadderTier =
  | 'Safety Learner Roles'
  | 'Certified Professional Roles'
  | 'Safety Expert Roles';

export type CareerMatchBand = 'Strong Match' | 'Good Fit' | 'Growth Opportunity';

export interface CareerRoleBlueprint {
  roleId: string;
  title: string;
  tier: CareerLadderTier;
  requiredMembershipLevel: MemberLevelTitle;
  minYearsExperience: number;
  industries: string[];
  requiredStickerKeys: string[];
  requiredCertificates: string[];
  requiredSkills: string[];
  summary: string;
  nextMilestoneHint: string;
}

export interface CareerMatchCandidateInput {
  membershipLevel?: MemberLevelTitle;
  earnedStickerKeys: string[];
  certificatesCount: number;
  certificateTitles?: string[];
  skills?: string[];
  workExperience?: CvWorkExperienceItem[];
  experienceYearsOverride?: number;
}

export interface CareerMatchRequirementInput {
  title: string;
  requiredMembershipLevel: MemberLevelTitle;
  minYearsExperience: number;
  requiredStickerKeys: string[];
  requiredCertificates: string[];
  requiredSkills: string[];
}

export interface CareerMatchCourseRecommendation {
  courseId: string;
  title: string;
  englishTitle: string;
  standardRef: string;
  durationHours: number;
  targetSticker: StickerMeta;
}

export interface CareerMatchResult {
  matchScore: number;
  matchBand: CareerMatchBand;
  breakdown: {
    stickersScore: number;
    certificatesScore: number;
    membershipScore: number;
    experienceScore: number;
    skillsScore: number;
  };
  matchedStickers: StickerMeta[];
  missingStickers: StickerMeta[];
  missingSkills: string[];
  missingCertifications: string[];
  recommendedCourses: CareerMatchCourseRecommendation[];
  careerImprovementPath: string[];
}

export const CAREER_LADDER_ROLES: CareerRoleBlueprint[] = [
  {
    roleId: 'role-hse-trainee',
    title: 'HSE Site Coordinator / Junior Safety Officer',
    tier: 'Safety Learner Roles',
    requiredMembershipLevel: 'Safety Learner',
    minYearsExperience: 0,
    industries: ['General Construction', 'Manufacturing', 'Logistics'],
    requiredStickerKeys: ['general-safety', 'fire-safety'],
    requiredCertificates: ['Occupational Health & Safety Foundations'],
    requiredSkills: ['Toolbox Talks', 'Hazard Reporting', 'PPE Compliance'],
    summary:
      'Entry-level field safety supervision covering daily site walkthroughs, fire point inspections, and workforce safety orientation.',
    nextMilestoneHint: 'Earn General Safety + Fire Safety stickers and log 1+ safety coordination role.',
  },
  {
    roleId: 'role-fire-watch-supervisor',
    title: 'Emergency Response & Fire Watch Coordinator',
    tier: 'Safety Learner Roles',
    requiredMembershipLevel: 'Safety Learner',
    minYearsExperience: 1,
    industries: ['Warehousing', 'Commercial Facilities', 'Oil & Gas'],
    requiredStickerKeys: ['general-safety', 'fire-safety', 'working-at-height'],
    requiredCertificates: ['Fire Prevention & Emergency Evacuation'],
    requiredSkills: ['Hot Work Permit Watch', 'Evacuation Drills', 'Fire Extinguisher Audit'],
    summary:
      'Focuses on fire prevention controls, emergency egress verification, and hot-work safety monitoring across active job fronts.',
    nextMilestoneHint: 'Unlock Working At Height sticker to advance toward Certified Professional.',
  },
  {
    roleId: 'role-hse-supervisor',
    title: 'Certified HSE Supervisor / Site Safety Engineer',
    tier: 'Certified Professional Roles',
    requiredMembershipLevel: 'Certified Professional',
    minYearsExperience: 2,
    industries: ['Oil & Gas', 'Heavy Construction', 'Infrastructure'],
    requiredStickerKeys: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
      'electrical-safety',
    ],
    requiredCertificates: [
      'Working at Heights & Scaffolding Inspection',
      'Lifting Operations & Rigging Safety',
    ],
    requiredSkills: ['Permit To Work (PTW)', 'LOTO Isolation', 'Crane Lift Plan Review'],
    summary:
      'Mid-career technical specialist managing high-risk activities including scaffolding, heavy crane lifts, and LOTO electrical isolation.',
    nextMilestoneHint: 'Earn Risk Assessment + Confined Space stickers to reach Safety Expert tier.',
  },
  {
    roleId: 'role-hira-specialist',
    title: 'Risk Assessment & Confined Space HSE Officer',
    tier: 'Certified Professional Roles',
    requiredMembershipLevel: 'Certified Professional',
    minYearsExperience: 3,
    industries: ['Petrochemicals', 'Energy & Utilities', 'Manufacturing'],
    requiredStickerKeys: [
      'general-safety',
      'risk-assessment',
      'confined-space',
      'chemical-safety',
    ],
    requiredCertificates: ['Risk Assessment (HIRA)', 'Confined Space Entry & Gas Testing'],
    requiredSkills: ['JSA / HIRA Matrix', 'Gas Testing Calibration', 'MSDS Chemical Handling'],
    summary:
      'Specialized technical role leading pre-task hazard evaluations, atmospheric testing, and chemical storage controls.',
    nextMilestoneHint: 'Complete ISO 45001 Internal Auditor diploma for Lead Auditor & Expert roles.',
  },
  {
    roleId: 'role-iso-auditor',
    title: 'ISO 45001 Lead Internal Auditor & Compliance Specialist',
    tier: 'Safety Expert Roles',
    requiredMembershipLevel: 'Safety Expert',
    minYearsExperience: 4,
    industries: ['Energy & EPC', 'Multinational Manufacturing', 'Oil & Gas'],
    requiredStickerKeys: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
      'electrical-safety',
      'risk-assessment',
      'iso-45001-internal-auditor',
    ],
    requiredCertificates: [
      'ISO 45001 Occupational Health & Safety Internal Auditor',
      'Risk Assessment & Management Governance',
    ],
    requiredSkills: ['ISO 45001 Auditing', 'CAPA Root Cause Analysis', 'HSE KPI Governance'],
    summary:
      'Senior governance role auditing management systems against ISO 45001 clauses, leading incident RCA, and reporting KPIs to executive leadership.',
    nextMilestoneHint: 'Achieve 7+ verified stickers for full Safety Expert recognition.',
  },
  {
    roleId: 'role-hse-manager',
    title: 'Regional HSE Manager / Technical Safety Advisor',
    tier: 'Safety Expert Roles',
    requiredMembershipLevel: 'Safety Expert',
    minYearsExperience: 5,
    industries: ['Mega Infrastructure', 'Oil & Gas EPC', 'Industrial Projects'],
    requiredStickerKeys: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
      'electrical-safety',
      'risk-assessment',
      'confined-space',
      'chemical-safety',
      'iso-45001-internal-auditor',
    ],
    requiredCertificates: [
      'ISO 45001 Occupational Health & Safety Internal Auditor',
      'Chemical Safety & HAZMAT Governance',
      'Confined Space Entry & Rescue Supervision',
    ],
    requiredSkills: [
      'Enterprise HSE Strategy',
      'Contractor Safety Pre-Qualification',
      'ISO 45001 Management Review',
    ],
    summary:
      'Executive safety leadership overseeing multi-site HSE teams, contractor compliance, and regulatory standards across MENA & GCC.',
    nextMilestoneHint: 'Complete all 9 Safe Era stickers (100% Helmet Passport).',
  },
];

export interface IndustryDemandItem {
  industry: string;
  demandLevel: 'High Demand' | 'Growing' | 'Specialized';
  keyRegions: string[];
  priorityStickers: string[];
  typicalRoles: string[];
}

export const INDUSTRY_DEMAND_PROFILES: IndustryDemandItem[] = [
  {
    industry: 'Oil, Gas & Petrochemicals',
    demandLevel: 'High Demand',
    keyRegions: ['Saudi Arabia', 'UAE', 'Qatar', 'Egypt'],
    priorityStickers: ['confined-space', 'chemical-safety', 'risk-assessment', 'fire-safety'],
    typicalRoles: ['PTW Coordinator', 'Confined Space HSE Lead', 'Process Safety Officer'],
  },
  {
    industry: 'Mega Construction & EPC Infrastructure',
    demandLevel: 'High Demand',
    keyRegions: ['Saudi Arabia', 'Egypt', 'UAE', 'Kuwait'],
    priorityStickers: ['working-at-height', 'lifting-operations', 'electrical-safety', 'general-safety'],
    typicalRoles: ['Site HSE Engineer', 'Scaffolding & Lifting Inspector', 'Project HSE Manager'],
  },
  {
    industry: 'Industrial Manufacturing & Logistics',
    demandLevel: 'Growing',
    keyRegions: ['Egypt', 'Jordan', 'Oman', 'UAE'],
    priorityStickers: ['iso-45001-internal-auditor', 'electrical-safety', 'risk-assessment', 'fire-safety'],
    typicalRoles: ['ISO 45001 Auditor', 'Plant EHS Specialist', 'Warehouse Safety Supervisor'],
  },
];

export const VERIFIED_SAFE_ERA_PARTNER_JOBS: HseJobPosting[] = [
  {
    jobId: 'se-job-iso-auditor-ksa',
    employerUid: 'safe-era-verified-employer-1',
    companyName: 'Al-Binaa Energy & Industrial EPC',
    title: 'Senior HSE & ISO 45001 Compliance Lead',
    country: 'Saudi Arabia',
    industry: 'Oil, Gas & Petrochemicals',
    employmentType: 'Full-Time',
    experienceYears: 3,
    requiredMembershipLevel: 'Safety Expert',
    requiredCertificates: [
      'ISO 45001 Occupational Health & Safety Internal Auditor',
      'Risk Assessment & Hazard Control',
    ],
    requiredStickerKeys: [
      'general-safety',
      'risk-assessment',
      'iso-45001-internal-auditor',
      'fire-safety',
      'confined-space',
    ],
    requiredSkills: ['ISO 45001 Auditing', 'Risk Assessment (HIRA)', 'PTW & LOTO'],
    requirements: [
      '3+ years industrial or EPC site HSE experience across GCC / MENA projects.',
      'Verified ISO 45001 Internal Auditor & Risk Assessment Safe Era competencies.',
      'Fluency in English safety reporting, CAPA tracking, and contractor audit KPIs.',
    ],
    description:
      'Lead site ISO 45001 internal audits, permit-to-work compliance inspections, and high-risk confined space & lifting reviews for an energy infrastructure contractor.',
    salaryRange: 'Competitive Regional Package',
    status: 'active',
    isVerifiedEmployer: true,
  },
  {
    jobId: 'se-job-site-hse-egypt',
    employerUid: 'safe-era-verified-employer-2',
    companyName: 'Nile Delta Engineering & Construction',
    title: 'Site HSE Engineer (High-Risk Operations)',
    country: 'Egypt',
    industry: 'Mega Construction & EPC Infrastructure',
    employmentType: 'Full-Time',
    experienceYears: 1,
    requiredMembershipLevel: 'Certified Professional',
    requiredCertificates: [
      'Working at Heights & Scaffolding Safety',
      'Industrial Fire Prevention & Emergency Response',
    ],
    requiredStickerKeys: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
    ],
    requiredSkills: ['JSA / Risk Assessment', 'Scaffolding Inspection', 'Crane Lift Supervision'],
    requirements: [
      '1+ year construction or mechanical installation supervision.',
      'Active Safe Era Certified Professional or Safety Expert credential standing.',
      'Verified competencies in Working at Height, Fire Safety, and Lifting Operations.',
    ],
    description:
      'Supervise daily high-risk site operations including elevated scaffolding assemblies, mobile crane rigging zones, and emergency fire readiness.',
    salaryRange: 'Competitive + Site Allowance',
    status: 'active',
    isVerifiedEmployer: true,
  },
  {
    jobId: 'se-job-ehs-plant-uae',
    employerUid: 'safe-era-verified-employer-3',
    companyName: 'Gulf Precision Manufacturing Group',
    title: 'EHS Specialist — Electrical & Chemical Safety',
    country: 'UAE',
    industry: 'Industrial Manufacturing & Logistics',
    employmentType: 'Full-Time',
    experienceYears: 2,
    requiredMembershipLevel: 'Certified Professional',
    requiredCertificates: [
      'Electrical Safety & LOTO Governance',
      'Chemical Safety & MSDS Control',
    ],
    requiredStickerKeys: [
      'general-safety',
      'electrical-safety',
      'chemical-safety',
      'risk-assessment',
    ],
    requiredSkills: ['LOTO Isolation', 'Chemical MSDS Control', 'Excel Safety KPIs'],
    requirements: [
      '2+ years factory EHS coordination with Lockout/Tagout and HAZMAT exposure.',
      'Strong documentation skills for incident root cause analysis and KPI dashboards.',
    ],
    description:
      'Own plant electrical energy isolation (LOTO) verification, chemical storage compatibility audits, and monthly occupational health metrics.',
    salaryRange: 'Full-Time On-Site Package',
    status: 'active',
    isVerifiedEmployer: true,
  },
];

function getMembershipRank(level: MemberLevelTitle): number {
  const def = MEMBERSHIP_LEVEL_DEFINITIONS.find((m) => m.title === level);
  return def ? def.levelNumber : 1;
}

export function estimateExperienceYears(workExperience?: CvWorkExperienceItem[]): number {
  const entries = (workExperience || []).filter(
    (e) => Boolean(e.companyName?.trim()) || Boolean(e.position?.trim()),
  );
  if (entries.length === 0) return 0;
  // Deterministic baseline: each documented role counts as >= 1.5 years unless dates specify otherwise
  let total = 0;
  for (const exp of entries) {
    const startMatch = String(exp.startDate || '').match(/(20\d\d|19\d\d)/);
    const endRaw = String(exp.endDate || '');
    const endMatch = endRaw.match(/(20\d\d|19\d\d)/);
    if (startMatch) {
      const startYr = Number(startMatch[1]);
      const endYr = /present|current|now/i.test(endRaw)
        ? new Date().getFullYear()
        : endMatch
          ? Number(endMatch[1])
          : startYr + 1;
      total += Math.max(1, endYr - startYr);
    } else {
      total += 1.5;
    }
  }
  return Math.round(total * 10) / 10;
}

/**
 * Phase 7E — Career Matching Engine
 * Analyzes Certificates, Stickers, Membership Level, Work Experience, and Skills
 * and returns a deterministic Match Score (0-100), Match Band, Gaps, and Course Path.
 */
export function evaluateCareerMatch(
  candidate: CareerMatchCandidateInput,
  requirement: CareerMatchRequirementInput,
  catalogItems?: CatalogItem[],
): CareerMatchResult {
  const normalizedStickers = normalizeEarnedStickerKeys(candidate.earnedStickerKeys);
  const earnedSet = new Set<string>(normalizedStickers);
  const requiredStickers = normalizeEarnedStickerKeys(requirement.requiredStickerKeys);

  const matchedStickers: StickerMeta[] = [];
  const missingStickers: StickerMeta[] = [];

  for (const key of requiredStickers) {
    const meta = getStickerMeta(key);
    if (!meta) continue;
    if (earnedSet.has(key)) {
      matchedStickers.push(meta);
    } else {
      missingStickers.push(meta);
    }
  }

  // 1. Stickers Score (max 35 pts)
  const stickersScore =
    requiredStickers.length === 0
      ? 35
      : Math.round((matchedStickers.length / requiredStickers.length) * 35);

  // 2. Certificates Score (max 20 pts)
  const requiredCerts = requirement.requiredCertificates || [];
  const candidateCertTitles = (candidate.certificateTitles || []).map((c) => c.toLowerCase());
  const missingCertifications: string[] = [];

  let matchedCertCount = 0;
  for (const reqCert of requiredCerts) {
    const tokens = reqCert
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 4);
    const hasTitleMatch = candidateCertTitles.some((title) =>
      tokens.some((tok) => title.includes(tok)),
    );
    if (hasTitleMatch) {
      matchedCertCount += 1;
    } else {
      missingCertifications.push(reqCert);
    }
  }

  // Also credit verified certificate count proportionally if candidate holds multiple certificates
  const certDepthRatio =
    requiredCerts.length === 0
      ? candidate.certificatesCount > 0
        ? 1
        : 0.5
      : Math.max(
          matchedCertCount / requiredCerts.length,
          Math.min(1, candidate.certificatesCount / Math.max(2, requiredCerts.length)) * 0.75,
        );
  const certificatesScore = Math.round(certDepthRatio * 20);

  // 3. Membership Level Score (max 15 pts)
  const candidateLevel =
    candidate.membershipLevel || resolveMembershipLevelFromStickers(normalizedStickers.length).title;
  const candRank = getMembershipRank(candidateLevel);
  const reqRank = getMembershipRank(requirement.requiredMembershipLevel);
  const membershipScore = candRank >= reqRank ? 15 : candRank === reqRank - 1 ? 8 : 3;

  // 4. Experience Score (max 15 pts)
  const estYears =
    candidate.experienceYearsOverride !== undefined
      ? candidate.experienceYearsOverride
      : estimateExperienceYears(candidate.workExperience);
  const reqYears = Math.max(0, requirement.minYearsExperience);
  const experienceScore =
    reqYears === 0
      ? 15
      : estYears >= reqYears
        ? 15
        : Math.round((estYears / reqYears) * 15);

  // 5. Skills Score (max 15 pts)
  const reqSkills = requirement.requiredSkills || [];
  const candSkillsLower = (candidate.skills || []).map((s) => s.toLowerCase());
  const missingSkills: string[] = [];
  let matchedSkillCount = 0;

  for (const skill of reqSkills) {
    const tokens = skill
      .toLowerCase()
      .split(/[\s/()&,]+/)
      .filter((t) => t.length >= 3);
    const found = candSkillsLower.some(
      (cs) => cs.includes(skill.toLowerCase()) || tokens.some((tok) => cs.includes(tok)),
    );
    if (found) {
      matchedSkillCount += 1;
    } else {
      missingSkills.push(skill);
    }
  }
  const skillsScore =
    reqSkills.length === 0 ? 15 : Math.round((matchedSkillCount / reqSkills.length) * 15);

  const matchScore = Math.min(
    100,
    Math.max(0, stickersScore + certificatesScore + membershipScore + experienceScore + skillsScore),
  );

  const matchBand: CareerMatchBand =
    matchScore >= 75 ? 'Strong Match' : matchScore >= 50 ? 'Good Fit' : 'Growth Opportunity';

  // Map Missing Stickers -> Recommended Safe Era Courses
  const sourceCatalog = (catalogItems && catalogItems.length > 0 ? catalogItems : SEED_CATALOG).filter(
    (c) => !c.isDeleted,
  );
  const recommendedCourses: CareerMatchCourseRecommendation[] = [];
  const usedIds = new Set<string>();

  for (const missing of missingStickers) {
    const matchedCourse = sourceCatalog.find((course) => {
      if (usedIds.has(course.id)) return false;
      const mapped = mapCourseToStickerKey({
        id: course.id,
        title: course.title,
        englishTitle: course.englishTitle,
        credentialCode: course.credentialCode,
        specialtyTitle: course.specialtyTitle,
        standardRef: course.standardRef,
      });
      return mapped === missing.key;
    });
    if (matchedCourse) {
      usedIds.add(matchedCourse.id);
      recommendedCourses.push({
        courseId: matchedCourse.id,
        title: matchedCourse.title,
        englishTitle: getEnglishCourseTitle(matchedCourse),
        standardRef: matchedCourse.standardRef || 'OSHA · ISO 45001',
        durationHours: getTrainingHoursValue(matchedCourse),
        targetSticker: missing,
      });
    }
  }

  // Career Improvement Path
  const careerImprovementPath: string[] = [];
  if (missingStickers.length > 0) {
    careerImprovementPath.push(
      `Earn ${missingStickers.map((s) => `${s.name} Sticker`).join(', ')} to cover required competencies.`,
    );
  }
  if (candRank < reqRank) {
    careerImprovementPath.push(
      `Advance Safe Era Membership Level from ${candidateLevel} to ${requirement.requiredMembershipLevel}.`,
    );
  }
  if (estYears < reqYears) {
    careerImprovementPath.push(
      `Document ${Math.max(0.5, Math.round((reqYears - estYears) * 10) / 10)}+ years of HSE experience in CV Builder.`,
    );
  }
  if (missingSkills.length > 0) {
    careerImprovementPath.push(
      `Develop & verify practical skills in: ${missingSkills.slice(0, 3).join(', ')}.`,
    );
  }
  if (careerImprovementPath.length === 0) {
    careerImprovementPath.push(
      'Your verified Safe Era credentials meet all primary benchmarks for this target role.',
    );
  }

  return {
    matchScore,
    matchBand,
    breakdown: {
      stickersScore,
      certificatesScore,
      membershipScore,
      experienceScore,
      skillsScore,
    },
    matchedStickers,
    missingStickers,
    missingSkills,
    missingCertifications,
    recommendedCourses,
    careerImprovementPath,
  };
}

export function getMostRequestedSkills(): { skill: string; count: number; relatedSticker: string }[] {
  const counts = new Map<string, { count: number; sticker: string }>();
  for (const role of CAREER_LADDER_ROLES) {
    const primarySticker = getStickerMeta(role.requiredStickerKeys[0])?.name || 'General Safety';
    for (const skill of role.requiredSkills) {
      const prev = counts.get(skill);
      counts.set(skill, {
        count: (prev?.count || 0) + 1,
        sticker: prev?.sticker || primarySticker,
      });
    }
  }
  for (const job of VERIFIED_SAFE_ERA_PARTNER_JOBS) {
    const primarySticker = getStickerMeta(job.requiredStickerKeys[0])?.name || 'General Safety';
    for (const skill of job.requiredSkills) {
      const prev = counts.get(skill);
      counts.set(skill, {
        count: (prev?.count || 0) + 1,
        sticker: prev?.sticker || primarySticker,
      });
    }
  }
  return Array.from(counts.entries())
    .map(([skill, val]) => ({ skill, count: val.count, relatedSticker: val.sticker }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

export function getMostValuableCertifications(): {
  title: string;
  stickerKey: string;
  stickerName: string;
  demandRolesCount: number;
}[] {
  return STICKER_CATALOG.map((sticker) => {
    const rolesCount =
      CAREER_LADDER_ROLES.filter((r) => r.requiredStickerKeys.includes(sticker.key)).length +
      VERIFIED_SAFE_ERA_PARTNER_JOBS.filter((j) => j.requiredStickerKeys.includes(sticker.key)).length;
    return {
      title: `${sticker.name} (${sticker.code})`,
      stickerKey: sticker.key,
      stickerName: sticker.name,
      demandRolesCount: rolesCount,
    };
  }).sort((a, b) => b.demandRolesCount - a.demandRolesCount);
}
