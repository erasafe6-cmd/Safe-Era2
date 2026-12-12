import {
  getEnglishCourseTitle,
  getTrainingHoursValue,
  SEED_CATALOG,
  type CatalogCategory,
  type CatalogItem,
} from '../data/seedCatalog';
import {
  getNextMembershipLevelInfo,
  resolveMembershipLevelFromStickers,
  type MembershipLevelDefinition,
} from './membershipLevelService';
import { mapCourseToStickerKey, type ApprovedStickerKey } from './courseStickerMapping';
import {
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
  type StickerMeta,
} from './stickerAssetService';
import type {
  CvEducationItem,
  CvSkillsSet,
  CvWorkExperienceItem,
  MemberLevelTitle,
} from '../types/platform';

export interface ResumeScoreCategory {
  id: 'credentials' | 'experience' | 'education' | 'skills' | 'completeness';
  label: string;
  earned: number;
  max: number;
  status: 'complete' | 'partial' | 'missing';
  detail: string;
}

export interface ResumeImprovementAction {
  id: string;
  title: string;
  impactLabel: string;
  pointsAvailable: number;
  targetRoute: string;
  actionLabel: string;
}

export interface ResumeChecklistItem {
  id: string;
  label: string;
  category: string;
  completed: boolean;
  pointsEarned: number;
  pointsMax: number;
  hint: string;
  targetRoute: string;
}

export type CareerReadinessLevel =
  | 'Deployment Ready'
  | 'Market Ready'
  | 'Building Readiness'
  | 'Foundational Stage';

export interface RecommendedCourseItem {
  courseId: string;
  title: string;
  englishTitle: string;
  category: CatalogCategory;
  categoryLabel: string;
  standardRef: string;
  durationHours: number;
  priceEgp: number;
  targetSticker: StickerMeta;
}

export interface CareerReadinessEvaluation {
  resumeScore: number;
  careerReadinessScore: number;
  helmetProgressPercent: number;
  scoreBandLabel: string;
  categories: ResumeScoreCategory[];
  improvementActions: ResumeImprovementAction[];
  improvementChecklist: ResumeChecklistItem[];
  careerReadiness: CareerReadinessLevel;
  careerReadinessSummary: string;
  membershipLevel: MemberLevelTitle;
  membershipDefinition: MembershipLevelDefinition;
  nextMembershipLevel: MembershipLevelDefinition | null;
  stickersToNextLevel: number;
  recognitionLevel: string;
  earnedStickers: StickerMeta[];
  missingCompetencies: StickerMeta[];
  recommendedCourses: RecommendedCourseItem[];
}

export interface EvaluateCareerReadinessInput {
  jobTitle?: string | null;
  professionalSummary?: string | null;
  linkedinUrl?: string | null;
  email?: string | null;
  phone?: string | null;
  country?: string | null;
  profilePhoto?: string | null;
  workExperience?: CvWorkExperienceItem[];
  education?: CvEducationItem[];
  skills?: CvSkillsSet | null;
  certificatesCount: number;
  earnedStickerKeys: string[];
  openToWork?: boolean;
  preferredCountriesCount?: number;
  catalogItems?: CatalogItem[];
}

function getCategoryDisplayLabel(cat: CatalogCategory): string {
  if (cat === 'advanced_course') return 'Advanced Technical Diploma';
  if (cat === 'paid_podcast') return 'Specialized Audio Masterclass';
  return 'Free HSE Foundation';
}

/**
 * Phase 7B — Resume Score & Career Readiness Engine (Deterministic, 0-100)
 * Evaluates 5 transparent categories:
 * 1. Verified Credentials (30 pts)
 * 2. Work Experience (25 pts)
 * 3. Education (15 pts)
 * 4. Skills (15 pts)
 * 5. Profile Completeness (15 pts)
 */
export function evaluateCareerReadiness(
  input: EvaluateCareerReadinessInput,
): CareerReadinessEvaluation {
  const normalizedStickers = normalizeEarnedStickerKeys(input.earnedStickerKeys) as ApprovedStickerKey[];
  const earnedSet = new Set<string>(normalizedStickers);

  const earnedStickers = STICKER_CATALOG.filter((s) => earnedSet.has(s.key));
  const missingCompetencies = STICKER_CATALOG.filter((s) => !earnedSet.has(s.key));
  const helmetProgressPercent = Math.round(
    (normalizedStickers.length / STICKER_CATALOG.length) * 100,
  );

  const membershipInfo = getNextMembershipLevelInfo(normalizedStickers.length);
  const membershipDefinition = resolveMembershipLevelFromStickers(normalizedStickers.length);
  const membershipLevel = membershipDefinition.title;
  const recognitionLevel = `${membershipDefinition.tierBadge} (${normalizedStickers.length}/${STICKER_CATALOG.length} Stickers)`;

  // 1. Verified Credentials (max 30 pts)
  const certCount = Math.max(0, Math.floor(Number(input.certificatesCount) || 0));
  const certPoints = certCount >= 3 ? 15 : certCount === 2 ? 12 : certCount === 1 ? 8 : 0;
  const stickerPoints = Math.min(
    15,
    Math.round((normalizedStickers.length / STICKER_CATALOG.length) * 15),
  );
  const credentialsEarned = Math.min(30, certPoints + stickerPoints);

  // 2. Work Experience (max 25 pts)
  const validExp = (input.workExperience || []).filter(
    (exp) => Boolean(exp.companyName?.trim()) || Boolean(exp.position?.trim()),
  );
  const hasMultipleExp = validExp.length >= 2;
  const totalRespChars = validExp.reduce(
    (sum, exp) => sum + String(exp.responsibilities || '').trim().length,
    0,
  );
  const hasDetailedResp = totalRespChars >= 60;
  const hasCompleteDates =
    validExp.length > 0 &&
    validExp.every(
      (exp) =>
        Boolean(exp.startDate?.trim()) &&
        Boolean(exp.companyName?.trim()) &&
        Boolean(exp.position?.trim()),
    );

  let experienceEarned = 0;
  if (validExp.length >= 1) experienceEarned += 10;
  if (hasMultipleExp) experienceEarned += 5;
  if (hasDetailedResp) experienceEarned += 6;
  if (hasCompleteDates) experienceEarned += 4;
  experienceEarned = Math.min(25, experienceEarned);

  // 3. Education (max 15 pts)
  const validEdu = (input.education || []).filter(
    (edu) => Boolean(edu.degree?.trim()) || Boolean(edu.institution?.trim()),
  );
  const hasGraduationYear = validEdu.some((edu) => Boolean(edu.graduationYear?.trim()));
  const hasMultipleEdu = validEdu.length >= 2;
  let educationEarned = 0;
  if (validEdu.length >= 1) educationEarned += 11;
  if (hasGraduationYear) educationEarned += 2;
  if (hasMultipleEdu) educationEarned += 2;
  educationEarned = Math.min(15, educationEarned);

  // 4. Skills (max 15 pts)
  const techCount = (input.skills?.technical || []).filter(Boolean).length;
  const softwareCount = (input.skills?.software || []).filter(Boolean).length;
  const langCount = (input.skills?.languages || []).filter(Boolean).length;
  let skillsEarned = 0;
  skillsEarned += techCount >= 3 ? 7 : techCount >= 1 ? 4 : 0;
  skillsEarned += softwareCount >= 2 ? 4 : softwareCount >= 1 ? 2 : 0;
  skillsEarned += langCount >= 2 ? 4 : langCount >= 1 ? 2 : 0;
  skillsEarned = Math.min(15, skillsEarned);

  // 5. Profile Completeness (max 15 pts)
  const cleanJobTitle = String(input.jobTitle || '').trim();
  const cleanSummary = String(input.professionalSummary || '').trim();
  const hasPhoto = Boolean(String(input.profilePhoto || '').trim());
  const hasEmailAndCountry =
    Boolean(String(input.email || '').trim()) && Boolean(String(input.country || '').trim());
  const hasLinkedin = Boolean(String(input.linkedinUrl || '').trim());

  let completenessEarned = 0;
  if (cleanJobTitle.length >= 2) completenessEarned += 3;
  if (cleanSummary.length >= 80) completenessEarned += 4;
  else if (cleanSummary.length >= 25) completenessEarned += 2;
  if (hasPhoto) completenessEarned += 3;
  if (hasEmailAndCountry) completenessEarned += 3;
  if (hasLinkedin) completenessEarned += 2;
  completenessEarned = Math.min(15, completenessEarned);

  const resumeScore = Math.min(
    100,
    Math.max(
      0,
      credentialsEarned + experienceEarned + educationEarned + skillsEarned + completenessEarned,
    ),
  );

  const scoreBandLabel =
    resumeScore >= 85
      ? 'Excellent ATS & HSE Alignment'
      : resumeScore >= 65
        ? 'Strong Professional Resume'
        : resumeScore >= 40
          ? 'Developing Profile'
          : 'Needs Completion';

  const categories: ResumeScoreCategory[] = [
    {
      id: 'credentials',
      label: 'Verified Credentials',
      earned: credentialsEarned,
      max: 30,
      status: credentialsEarned >= 24 ? 'complete' : credentialsEarned > 0 ? 'partial' : 'missing',
      detail: `${certCount} certificate${certCount === 1 ? '' : 's'} · ${normalizedStickers.length}/${STICKER_CATALOG.length} safety stickers`,
    },
    {
      id: 'experience',
      label: 'Work Experience',
      earned: experienceEarned,
      max: 25,
      status: experienceEarned >= 20 ? 'complete' : experienceEarned > 0 ? 'partial' : 'missing',
      detail:
        validExp.length === 0
          ? 'No work experience entries documented yet'
          : `${validExp.length} role${validExp.length === 1 ? '' : 's'} documented`,
    },
    {
      id: 'education',
      label: 'Education',
      earned: educationEarned,
      max: 15,
      status: educationEarned >= 13 ? 'complete' : educationEarned > 0 ? 'partial' : 'missing',
      detail:
        validEdu.length === 0
          ? 'Add degree, safety diploma, or academic qualification'
          : `${validEdu.length} academic qualification${validEdu.length === 1 ? '' : 's'}`,
    },
    {
      id: 'skills',
      label: 'Skills',
      earned: skillsEarned,
      max: 15,
      status: skillsEarned >= 12 ? 'complete' : skillsEarned > 0 ? 'partial' : 'missing',
      detail: `${techCount} technical · ${softwareCount} software · ${langCount} language`,
    },
    {
      id: 'completeness',
      label: 'Profile Completeness',
      earned: completenessEarned,
      max: 15,
      status: completenessEarned >= 12 ? 'complete' : completenessEarned > 0 ? 'partial' : 'missing',
      detail: `${hasPhoto ? 'Photo ready' : 'Missing photo'} · ${cleanJobTitle || 'Missing job title'}`,
    },
  ];

  // Improvement Checklist (Phase 7B)
  const improvementChecklist: ResumeChecklistItem[] = [
    {
      id: 'chk-photo',
      label: 'Complete profile photo',
      category: 'Profile Completeness',
      completed: hasPhoto,
      pointsEarned: hasPhoto ? 3 : 0,
      pointsMax: 3,
      hint: hasPhoto
        ? 'Member headshot verified for credential display.'
        : 'Upload a professional headshot in Member Dashboard or CV Builder.',
      targetRoute: '/dashboard/cv-builder',
    },
    {
      id: 'chk-headline-summary',
      label: 'Set current HSE Job Title & professional summary',
      category: 'Profile Completeness',
      completed: cleanJobTitle.length >= 2 && cleanSummary.length >= 80,
      pointsEarned:
        (cleanJobTitle.length >= 2 ? 3 : 0) +
        (cleanSummary.length >= 80 ? 4 : cleanSummary.length >= 25 ? 2 : 0),
      pointsMax: 7,
      hint: 'Include target HSE role, standards (ISO 45001 / OSHA), and measurable safety scope.',
      targetRoute: '/dashboard/cv-builder',
    },
    {
      id: 'chk-experience',
      label: 'Add work experience with responsibilities & dates',
      category: 'Work Experience',
      completed: experienceEarned >= 20,
      pointsEarned: experienceEarned,
      pointsMax: 25,
      hint:
        validExp.length < 2
          ? 'Add at least 2 roles or expand field audit responsibilities to reach full marks.'
          : 'Work experience history satisfies ATS review criteria.',
      targetRoute: '/dashboard/cv-builder',
    },
    {
      id: 'chk-education',
      label: 'Add education details',
      category: 'Education',
      completed: validEdu.length >= 1 && hasGraduationYear,
      pointsEarned: educationEarned,
      pointsMax: 15,
      hint: 'Document your engineering/science degree or NEBOSH/HSE diploma.',
      targetRoute: '/dashboard/cv-builder',
    },
    {
      id: 'chk-skills',
      label: 'Add technical HSE, software & language skills',
      category: 'Skills',
      completed: skillsEarned >= 12,
      pointsEarned: skillsEarned,
      pointsMax: 15,
      hint: 'List 3+ technical competencies, 2+ software tools, and 2+ languages.',
      targetRoute: '/dashboard/cv-builder',
    },
    {
      id: 'chk-risk-sticker',
      label: 'Earn Risk Assessment Sticker',
      category: 'Verified Credentials',
      completed: earnedSet.has('risk-assessment'),
      pointsEarned: earnedSet.has('risk-assessment') ? 2 : 0,
      pointsMax: 2,
      hint: 'Complete the Hazard Identification & Risk Assessment (HIRA) program.',
      targetRoute: '/#catalog',
    },
    {
      id: 'chk-iso-sticker',
      label: 'Earn ISO 45001 Sticker',
      category: 'Verified Credentials',
      completed: earnedSet.has('iso-45001-internal-auditor'),
      pointsEarned: earnedSet.has('iso-45001-internal-auditor') ? 2 : 0,
      pointsMax: 2,
      hint: 'Complete ISO 45001 Occupational Health & Safety Internal Auditor qualification.',
      targetRoute: '/#catalog',
    },
    {
      id: 'chk-contact-country',
      label: 'Add country & LinkedIn profile in CV Builder',
      category: 'Profile Completeness',
      completed: hasEmailAndCountry && hasLinkedin,
      pointsEarned: (hasEmailAndCountry ? 3 : 0) + (hasLinkedin ? 2 : 0),
      pointsMax: 5,
      hint: 'Verified location and LinkedIn link improve employer placement trust.',
      targetRoute: '/dashboard/cv-builder',
    },
  ];

  // Prioritized Actionable Recommendations
  const improvementActions: ResumeImprovementAction[] = [];

  if (!hasPhoto) {
    improvementActions.push({
      id: 'complete-profile-photo',
      title: 'Complete profile photo to strengthen member card & ATS completeness',
      impactLabel: '+3 pts',
      pointsAvailable: 3,
      targetRoute: '/dashboard/cv-builder',
      actionLabel: 'Upload Photo',
    });
  }

  if (validEdu.length === 0) {
    improvementActions.push({
      id: 'add-education-details',
      title: 'Add education details (degree, institution & graduation year)',
      impactLabel: '+13 pts',
      pointsAvailable: 13,
      targetRoute: '/dashboard/cv-builder',
      actionLabel: 'Add Education',
    });
  } else if (educationEarned < 15) {
    improvementActions.push({
      id: 'expand-education-details',
      title: 'Add graduation year or additional HSE qualification in Education',
      impactLabel: `+${15 - educationEarned} pts`,
      pointsAvailable: 15 - educationEarned,
      targetRoute: '/dashboard/cv-builder',
      actionLabel: 'Update Education',
    });
  }

  if (experienceEarned < 25) {
    const pts = 25 - experienceEarned;
    improvementActions.push({
      id: 'add-more-experience',
      title:
        validExp.length === 0
          ? 'Add more work experience: document your HSE roles and responsibilities'
          : 'Add more work experience or expand site responsibilities & dates',
      impactLabel: `+${pts} pts`,
      pointsAvailable: pts,
      targetRoute: '/dashboard/cv-builder',
      actionLabel: 'Add Experience',
    });
  }

  if (cleanJobTitle.length < 2 || cleanSummary.length < 80) {
    const pts = (cleanJobTitle.length < 2 ? 3 : 0) + (cleanSummary.length < 80 ? 4 : 0);
    improvementActions.push({
      id: 'complete-summary',
      title: !cleanJobTitle
        ? 'Add your current HSE Job Title and executive summary'
        : 'Expand your Professional Summary with ISO 45001 / OSHA keywords',
      impactLabel: `+${pts} pts`,
      pointsAvailable: pts,
      targetRoute: '/dashboard/cv-builder',
      actionLabel: 'Edit in CV Builder',
    });
  }

  if (skillsEarned < 15) {
    const pts = 15 - skillsEarned;
    improvementActions.push({
      id: 'complete-skills',
      title: 'Include at least 3 technical HSE skills, 2 software tools, and 2 languages',
      impactLabel: `+${pts} pts`,
      pointsAvailable: pts,
      targetRoute: '/dashboard/cv-builder',
      actionLabel: 'Update Skills',
    });
  }

  if (!earnedSet.has('risk-assessment')) {
    improvementActions.push({
      id: 'earn-risk-assessment-sticker',
      title: 'Earn Risk Assessment Sticker via HIRA & Risk Governance accreditation',
      impactLabel: '+4 pts & Sticker',
      pointsAvailable: 6,
      targetRoute: '/#catalog',
      actionLabel: 'View Course',
    });
  }

  if (!earnedSet.has('iso-45001-internal-auditor')) {
    improvementActions.push({
      id: 'earn-iso-45001-sticker',
      title: 'Earn ISO 45001 Sticker to qualify for audit & senior HSE positions',
      impactLabel: '+5 pts & Sticker',
      pointsAvailable: 7,
      targetRoute: '/#catalog',
      actionLabel: 'View ISO Course',
    });
  }

  const remainingGeneralMissing = missingCompetencies.filter(
    (s) => s.key !== 'risk-assessment' && s.key !== 'iso-45001-internal-auditor',
  );
  if (remainingGeneralMissing.length > 0 && credentialsEarned < 30) {
    const nextSticker = remainingGeneralMissing[0];
    improvementActions.push({
      id: `earn-${nextSticker.key}-sticker`,
      title: `Earn ${nextSticker.name} Sticker (${remainingGeneralMissing.length} other missing sticker${remainingGeneralMissing.length === 1 ? '' : 's'})`,
      impactLabel: `+${Math.max(2, 30 - credentialsEarned)} pts`,
      pointsAvailable: Math.max(2, 30 - credentialsEarned),
      targetRoute: '/#catalog',
      actionLabel: 'Explore Courses',
    });
  }

  if (membershipInfo.next && membershipInfo.stickersRemaining > 0) {
    improvementActions.push({
      id: 'unlock-next-membership-tier',
      title: `Unlock ${membershipInfo.next.title} tier by earning ${membershipInfo.stickersRemaining} more Safety Sticker${membershipInfo.stickersRemaining === 1 ? '' : 's'}`,
      impactLabel: 'Tier Upgrade',
      pointsAvailable: Math.max(3, 10 - membershipInfo.stickersRemaining),
      targetRoute: '/skill-passport',
      actionLabel: 'View Helmet',
    });
  }

  if ((input.preferredCountriesCount ?? 0) === 0) {
    improvementActions.push({
      id: 'set-preferred-countries',
      title: 'Select at least one Preferred Country to target regional HSE opportunities',
      impactLabel: '+4 readiness',
      pointsAvailable: 4,
      targetRoute: '#career-availability',
      actionLabel: 'Select Countries',
    });
  }

  improvementActions.sort((a, b) => b.pointsAvailable - a.pointsAvailable);

  // Deterministic Career Readiness Score (0-100) using existing platform data only
  const certDepthPct = Math.min(100, Math.round((certCount / 3) * 100));
  const availabilityScore =
    (input.openToWork !== false ? 50 : 0) + ((input.preferredCountriesCount ?? 0) > 0 ? 50 : 0);
  const careerReadinessScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        resumeScore * 0.5 +
          helmetProgressPercent * 0.3 +
          certDepthPct * 0.12 +
          availabilityScore * 0.08,
      ),
    ),
  );

  let careerReadiness: CareerReadinessLevel;
  let careerReadinessSummary: string;

  if (careerReadinessScore >= 80 && resumeScore >= 75 && normalizedStickers.length >= 5) {
    careerReadiness = 'Deployment Ready';
    careerReadinessSummary =
      'Strong ATS resume completeness backed by advanced Safe Era verified credentials. Ready for Senior HSE and regional specialist roles.';
  } else if (careerReadinessScore >= 60 && normalizedStickers.length >= 2) {
    careerReadiness = 'Market Ready';
    careerReadinessSummary =
      'Competitive HSE profile with verified platform credentials. Adding missing stickers or expanding role metrics will unlock top-tier readiness.';
  } else if (careerReadinessScore >= 35 || normalizedStickers.length >= 1 || certCount >= 1) {
    careerReadiness = 'Building Readiness';
    careerReadinessSummary =
      'Core Safe Era identity is active. Complete remaining CV sections and earn targeted safety stickers to elevate your readiness score.';
  } else {
    careerReadiness = 'Foundational Stage';
    careerReadinessSummary =
      'Complete your first HSE course for a verified certificate & sticker, then populate your CV Builder sections.';
  }

  // Map Missing Competencies -> Recommended Safe Era Courses
  const sourceCatalog =
    input.catalogItems && input.catalogItems.length > 0 ? input.catalogItems : SEED_CATALOG;
  const activeCatalog = sourceCatalog.filter((c) => !c.isDeleted);

  const recommendedCourses: RecommendedCourseItem[] = [];
  const usedCourseIds = new Set<string>();

  for (const missingSticker of missingCompetencies) {
    const matchedCourse = activeCatalog.find((course) => {
      if (usedCourseIds.has(course.id)) return false;
      const mappedKey = mapCourseToStickerKey({
        id: course.id,
        title: course.title,
        englishTitle: course.englishTitle,
        credentialCode: course.credentialCode,
        specialtyTitle: course.specialtyTitle,
        standardRef: course.standardRef,
      });
      return mappedKey === missingSticker.key;
    });

    if (matchedCourse) {
      usedCourseIds.add(matchedCourse.id);
      recommendedCourses.push({
        courseId: matchedCourse.id,
        title: matchedCourse.title,
        englishTitle: getEnglishCourseTitle(matchedCourse),
        category: matchedCourse.category,
        categoryLabel: getCategoryDisplayLabel(matchedCourse.category),
        standardRef: matchedCourse.standardRef || 'OSHA · ISO 45001',
        durationHours: getTrainingHoursValue(matchedCourse),
        priceEgp: matchedCourse.priceEgp ?? 0,
        targetSticker: missingSticker,
      });
    }
  }

  return {
    resumeScore,
    careerReadinessScore,
    helmetProgressPercent,
    scoreBandLabel,
    categories,
    improvementActions,
    improvementChecklist,
    careerReadiness,
    careerReadinessSummary,
    membershipLevel,
    membershipDefinition,
    nextMembershipLevel: membershipInfo.next,
    stickersToNextLevel: membershipInfo.stickersRemaining,
    recognitionLevel,
    earnedStickers,
    missingCompetencies,
    recommendedCourses,
  };
}
