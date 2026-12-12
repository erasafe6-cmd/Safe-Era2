import {
  getEnglishCourseTitle,
  getTrainingHoursValue,
  SEED_CATALOG,
  type CatalogItem,
} from '../data/seedCatalog';
import {
  CAREER_LADDER_ROLES,
  estimateExperienceYears,
} from './careerMatchingService';
import { mapCourseToStickerKey } from './courseStickerMapping';
import {
  MEMBERSHIP_LEVEL_DEFINITIONS,
  resolveMembershipLevelFromStickers,
} from './membershipLevelService';
import {
  getStickerMeta,
  normalizeEarnedStickerKeys,
  type StickerMeta,
} from './stickerAssetService';
import type {
  CareerAlertRecord,
  CareerAlertType,
  CvWorkExperienceItem,
  MemberLevelTitle,
  NormalizedHseJob,
} from '../types/platform';

export type JobMatchClassification = 'Strong Match' | 'Good Match' | 'Growth Opportunity';

export interface JobMatchCandidateProfile {
  memberId?: string;
  userId?: string;
  membershipLevel?: MemberLevelTitle;
  recognitionLevel?: string;
  earnedStickerKeys: string[];
  certificatesCount: number;
  certificateTitles?: string[];
  skills?: string[];
  workExperience?: CvWorkExperienceItem[];
  preferredCountries?: string[];
  targetRole?: string;
}

export interface JobMatchCourseSuggestion {
  courseId: string;
  title: string;
  englishTitle: string;
  standardRef: string;
  durationHours: number;
  targetSticker: StickerMeta;
}

export interface JobMatchEvaluation {
  matchScore: number;
  classification: JobMatchClassification;
  matchedCompetencies: string[];
  missingCompetencies: string[];
  missingStickers: StickerMeta[];
  missingCertificates: string[];
  missingExperienceYears: number;
  recommendedCourses: JobMatchCourseSuggestion[];
  recommendedLearningPaths: string[];
  nextCareerMilestone: string;
}

function getMembershipRank(level: MemberLevelTitle): number {
  const def = MEMBERSHIP_LEVEL_DEFINITIONS.find((m) => m.title === level);
  return def ? def.levelNumber : 1;
}

/**
 * Phase 6 — Automated Job Matching Engine
 * Integrates Membership Level, Recognition Level, Certificates, Issued Credentials,
 * Helmet Passport, Safety Stickers, CV Builder, and Career Profile.
 */
export function evaluateJobMatch(
  candidate: JobMatchCandidateProfile,
  job: NormalizedHseJob,
  catalogItems?: CatalogItem[],
): JobMatchEvaluation {
  const normalizedStickers = normalizeEarnedStickerKeys(candidate.earnedStickerKeys);
  const earnedSet = new Set<string>(normalizedStickers);

  const matchedCompetencies: string[] = [];
  const missingCompetencies: string[] = [];
  const missingStickers: StickerMeta[] = [];

  for (const stkKey of job.requiredStickerKeys) {
    const meta = getStickerMeta(stkKey);
    if (!meta) continue;
    if (earnedSet.has(stkKey)) {
      matchedCompetencies.push(`${meta.name} Sticker (${meta.code})`);
    } else {
      missingStickers.push(meta);
      missingCompetencies.push(`Sticker: ${meta.name}`);
    }
  }

  // 1. Safety Stickers (max 35 pts)
  const stickersScore =
    job.requiredStickerKeys.length === 0
      ? 35
      : Math.round(
          ((job.requiredStickerKeys.length - missingStickers.length) /
            job.requiredStickerKeys.length) *
            35,
        );

  // 2. Verified Certificates & Issued Credentials (max 20 pts)
  const candidateCertLower = (candidate.certificateTitles || []).map((t) => t.toLowerCase());
  const missingCertificates: string[] = [];
  let matchedCertCount = 0;

  for (const reqCert of job.requiredCertificates) {
    const tokens = reqCert
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 4);
    const hasMatch = candidateCertLower.some((ct) => tokens.some((tok) => ct.includes(tok)));
    if (hasMatch) {
      matchedCertCount += 1;
      matchedCompetencies.push(`Credential: ${reqCert}`);
    } else {
      missingCertificates.push(reqCert);
    }
  }

  const certRatio =
    job.requiredCertificates.length === 0
      ? candidate.certificatesCount > 0
        ? 1
        : 0.5
      : Math.max(
          matchedCertCount / job.requiredCertificates.length,
          Math.min(1, candidate.certificatesCount / Math.max(2, job.requiredCertificates.length)) *
            0.75,
        );
  const certificatesScore = Math.round(certRatio * 20);

  // 3. Membership Level & Recognition Level (max 15 pts)
  const candLevel =
    candidate.membershipLevel || resolveMembershipLevelFromStickers(normalizedStickers.length).title;
  const candRank = getMembershipRank(candLevel);
  const reqRank = getMembershipRank(job.requiredMembershipLevel);
  const membershipScore = candRank >= reqRank ? 15 : candRank === reqRank - 1 ? 8 : 3;
  if (candRank >= reqRank) {
    matchedCompetencies.push(`Membership Level: ${candLevel}`);
  } else {
    missingCompetencies.push(`Membership Tier: ${job.requiredMembershipLevel}`);
  }

  // 4. Work Experience from CV Builder (max 15 pts)
  const estYears = estimateExperienceYears(candidate.workExperience);
  const reqYears = Math.max(0, job.experienceYears);
  const missingExperienceYears = Math.max(0, Math.round((reqYears - estYears) * 10) / 10);
  const experienceScore =
    reqYears === 0 ? 15 : estYears >= reqYears ? 15 : Math.round((estYears / reqYears) * 15);
  if (missingExperienceYears === 0 && reqYears > 0) {
    matchedCompetencies.push(`${estYears}+ yrs HSE Experience`);
  }

  // 5. Required Skills (max 15 pts)
  const candSkillsLower = (candidate.skills || []).map((s) => s.toLowerCase());
  let matchedSkillsCount = 0;
  for (const reqSkill of job.requiredSkills) {
    const tokens = reqSkill
      .toLowerCase()
      .split(/[\s/()&,]+/)
      .filter((t) => t.length >= 3);
    const hasSkill = candSkillsLower.some(
      (cs) => cs.includes(reqSkill.toLowerCase()) || tokens.some((tok) => cs.includes(tok)),
    );
    if (hasSkill) {
      matchedSkillsCount += 1;
      matchedCompetencies.push(reqSkill);
    } else {
      missingCompetencies.push(reqSkill);
    }
  }
  const skillsScore =
    job.requiredSkills.length === 0
      ? 15
      : Math.round((matchedSkillsCount / job.requiredSkills.length) * 15);

  const matchScore = Math.min(
    100,
    Math.max(0, stickersScore + certificatesScore + membershipScore + experienceScore + skillsScore),
  );

  const classification: JobMatchClassification =
    matchScore >= 75
      ? 'Strong Match'
      : matchScore >= 50
        ? 'Good Match'
        : 'Growth Opportunity';

  // Map Missing Stickers -> Safe Era Courses & Learning Paths
  const sourceCatalog = (
    catalogItems && catalogItems.length > 0 ? catalogItems : SEED_CATALOG
  ).filter((c) => !c.isDeleted);

  const recommendedCourses: JobMatchCourseSuggestion[] = [];
  const usedIds = new Set<string>();

  for (const missing of missingStickers) {
    const course = sourceCatalog.find((item) => {
      if (usedIds.has(item.id)) return false;
      const mapped = mapCourseToStickerKey({
        id: item.id,
        title: item.title,
        englishTitle: item.englishTitle,
        credentialCode: item.credentialCode,
        specialtyTitle: item.specialtyTitle,
        standardRef: item.standardRef,
      });
      return mapped === missing.key;
    });
    if (course) {
      usedIds.add(course.id);
      recommendedCourses.push({
        courseId: course.id,
        title: course.title,
        englishTitle: getEnglishCourseTitle(course),
        standardRef: course.standardRef || 'OSHA · ISO 45001',
        durationHours: getTrainingHoursValue(course),
        targetSticker: missing,
      });
    }
  }

  const recommendedLearningPaths: string[] = [];
  if (missingStickers.length > 0) {
    recommendedLearningPaths.push(
      `Complete ${missingStickers.map((s) => s.name).join(' + ')} pathway to unlock missing Helmet Passport stickers.`,
    );
  }
  if (missingCertificates.length > 0) {
    recommendedLearningPaths.push(
      `Earn Safe Era verified credentials covering: ${missingCertificates.slice(0, 2).join(', ')}.`,
    );
  }
  if (missingExperienceYears > 0) {
    recommendedLearningPaths.push(
      `Document ${missingExperienceYears}+ additional years of HSE field responsibilities inside CV Builder.`,
    );
  }
  if (recommendedLearningPaths.length === 0) {
    recommendedLearningPaths.push(
      'Your Helmet Passport, Certificates, and Experience align strongly with this position.',
    );
  }

  // Next Career Milestone
  const matchingLadder = CAREER_LADDER_ROLES.find((r) =>
    r.title.toLowerCase().includes(job.roleCategory.toLowerCase()),
  );
  const nextCareerMilestone =
    candRank < reqRank
      ? `Advance to ${job.requiredMembershipLevel} membership tier`
      : missingStickers.length > 0
        ? `Earn ${missingStickers[0].name} Sticker (${missingStickers[0].code})`
        : matchingLadder?.nextMilestoneHint || `Apply directly as ${job.roleCategory}`;

  return {
    matchScore,
    classification,
    matchedCompetencies: Array.from(new Set(matchedCompetencies)),
    missingCompetencies: Array.from(new Set(missingCompetencies)),
    missingStickers,
    missingCertificates,
    missingExperienceYears,
    recommendedCourses,
    recommendedLearningPaths,
    nextCareerMilestone,
  };
}

/**
 * Phase 9 — Automated Career Alerts Trigger Evaluator
 * Evaluates:
 * 1) Match Score >= 75% (Job Alerts)
 * 2) Preferred country match (Opportunity Alerts)
 * 3) Earned stickers alignment (Career Alerts)
 * 4) Membership level fit + close skill gap (Skill Gap Alerts)
 */
export function evaluateCareerAlertsForMember(params: {
  userId: string;
  memberId: string;
  candidate: JobMatchCandidateProfile;
  jobs: NormalizedHseJob[];
  catalogItems?: CatalogItem[];
}): CareerAlertRecord[] {
  const alerts: CareerAlertRecord[] = [];
  const preferredLower = new Set(
    (params.candidate.preferredCountries || []).map((c) => c.trim().toLowerCase()).filter(Boolean),
  );
  const earnedSet = new Set(normalizeEarnedStickerKeys(params.candidate.earnedStickerKeys));
  const candLevel =
    params.candidate.membershipLevel || resolveMembershipLevelFromStickers(earnedSet.size).title;
  const candRank = getMembershipRank(candLevel);

  for (const job of params.jobs) {
    const match = evaluateJobMatch(params.candidate, job, params.catalogItems);
    const inPreferredCountry =
      preferredLower.size > 0 && preferredLower.has(job.country.toLowerCase());
    const matchesEarnedStickers = job.requiredStickerKeys.some((k) => earnedSet.has(k));
    const matchesMembershipLevel = candRank >= getMembershipRank(job.requiredMembershipLevel);

    let alertType: CareerAlertType | null = null;
    let triggerReason = '';

    if (match.matchScore >= 75) {
      alertType = 'Job Alerts';
      triggerReason = `Match Score ${match.matchScore}% (${match.classification}) in ${job.country}`;
    } else if (inPreferredCountry && matchesMembershipLevel) {
      alertType = 'Opportunity Alerts';
      triggerReason = `New ${job.roleCategory} opening in preferred country (${job.country}) matching ${candLevel}`;
    } else if (matchesEarnedStickers && matchesMembershipLevel && match.missingStickers.length === 1) {
      alertType = 'Skill Gap Alerts';
      triggerReason = `1 missing sticker (${match.missingStickers[0].name}) away from Strong Match`;
    } else if (matchesEarnedStickers && matchesMembershipLevel) {
      alertType = 'Career Alerts';
      triggerReason = `Matches your ${candLevel} tier and verified Helmet Stickers`;
    }

    if (alertType) {
      alerts.push({
        alertId: `alert_${params.userId}_${job.jobId}`.slice(0, 120),
        userId: params.userId,
        memberId: params.memberId,
        jobId: job.jobId,
        jobTitle: job.title,
        company: job.company,
        country: job.country,
        alertType,
        triggerReason: triggerReason.slice(0, 240),
        matchScore: match.matchScore,
        read: false,
      });
    }
  }

  return alerts.sort((a, b) => b.matchScore - a.matchScore).slice(0, 15);
}
