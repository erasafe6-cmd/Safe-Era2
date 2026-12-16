import type {
  AutomatedSourceRegistryItem,
  ContentSourceMeta,
  ContentType,
  IncidentArticleDetails,
  IncidentCoverageType,
  IncidentSeverity,
  PublishedContentItem,
  SafetyCountry,
  SafetyEducationLayer,
  SafetyIndustry,
  SafetyKnowledgeEnrichment,
} from '../types/platform.ts';
import { STICKER_CATALOG } from './stickerAssetService.ts';

export const SAFETY_COUNTRIES: SafetyCountry[] = [
  'Egypt',
  'Saudi Arabia',
  'UAE',
  'Qatar',
  'Kuwait',
  'Bahrain',
  'Oman',
  'Global',
];

export const SAFETY_INDUSTRIES: SafetyIndustry[] = [
  'Construction',
  'Oil & Gas',
  'Manufacturing',
  'Logistics',
  'Transportation',
  'Utilities',
  'Marine',
  'Aviation',
  'Mining',
  'Healthcare',
  'Facilities Management',
  'Public Safety',
];

export const INCIDENT_COVERAGE_TYPES: IncidentCoverageType[] = [
  'Construction Sites',
  'Road Accidents',
  'Highway Incidents',
  'Industrial Plants',
  'Factories',
  'Warehouses',
  'Ports',
  'Airports',
  'Railways',
  'Heavy Equipment',
  'Mining Operations',
  'Utilities',
  'Power Plants',
  'Chemical Facilities',
  'Public Safety Events',
  'Standards & Policy',
  'Training & Awareness',
];

export const PHASE81_CATEGORIES: Array<{ id: string; label: string; group: 'intelligence' | 'publishing' }> = [
  { id: 'all', label: 'All Intelligence', group: 'intelligence' },
  { id: 'Safety Incidents', label: 'Safety Incidents', group: 'intelligence' },
  { id: 'Construction Incidents', label: 'Construction Incidents', group: 'intelligence' },
  { id: 'Road & Transport Safety', label: 'Road & Transport Safety', group: 'intelligence' },
  { id: 'Industrial Incidents', label: 'Industrial Incidents', group: 'intelligence' },
  { id: 'Fire & Emergency Events', label: 'Fire & Emergency Events', group: 'intelligence' },
  { id: 'Environmental Incidents', label: 'Environmental Incidents', group: 'intelligence' },
  { id: 'Standards & Regulations', label: 'Standards & Regulations', group: 'intelligence' },
  { id: 'Safety Lessons Learned', label: 'Safety Lessons Learned', group: 'intelligence' },
  { id: 'Learning & Awareness', label: 'Learning & Awareness', group: 'intelligence' },
  { id: 'Near Miss Events', label: 'Near Miss Events', group: 'intelligence' },
  { id: 'Investigation Reports', label: 'Investigation Reports', group: 'intelligence' },
  { id: 'Course', label: 'Courses', group: 'publishing' },
  { id: 'Podcast', label: 'Podcasts', group: 'publishing' },
  { id: 'News', label: 'News', group: 'publishing' },
  { id: 'Standard Update', label: 'Standard Updates', group: 'publishing' },
  { id: 'Safety Alert', label: 'Safety Alerts', group: 'publishing' },
  { id: 'Job Opportunity', label: 'Job Opportunities', group: 'publishing' },
];

export const ALL_CONTENT_TYPES: ContentType[] = [
  'Safety Incidents',
  'Construction Incidents',
  'Road & Transport Safety',
  'Road Safety Events',
  'Industrial Incidents',
  'Industrial Accidents',
  'Fire & Emergency Events',
  'Fire Incidents',
  'Environmental Incidents',
  'Environmental Events',
  'Standards & Regulations',
  'Regulatory Updates',
  'Standards Updates',
  'Safety Lessons Learned',
  'Learning & Awareness',
  'Near Miss Events',
  'Investigation Reports',
  'Course',
  'Course Announcement',
  'Podcast',
  'Podcast Announcement',
  'News',
  'News Article',
  'Safety Incident',
  'Standard Update',
  'Standards Update',
  'Safety Alert',
  'Job Opportunity',
  'Learning Article',
  'Lessons Learned',
  'Risk Awareness Campaign',
  'Video',
];

export const AUTOMATED_SOURCE_REGISTRY: AutomatedSourceRegistryItem[] = [
  {
    sourceId: 'src_gov_safety',
    authorityCategory: 'Government Safety Authorities',
    name: 'MENA & GCC Ministries of Labor & Civil Defense Bulletins',
    regionCoverage: 'Egypt, Saudi Arabia, UAE, Qatar, Kuwait, Bahrain, Oman',
    focusAreas: ['Occupational Regulations', 'Municipal Construction Inspections', 'Heat Stress Directives'],
    ingestionProtocol: 'Structured RSS / Official Regulatory Feed Parser',
    validationPolicy: 'Verified government domain & non-graphic editorial filter',
    enabled: true,
  },
  {
    sourceId: 'src_transport_auth',
    authorityCategory: 'Transportation Safety Authorities',
    name: 'National Road, Aviation, Rail & Maritime Safety Boards',
    regionCoverage: 'Regional & Global Corridors',
    focusAreas: ['Highway Fleet Safety', 'Port & Maritime Operations', 'Railway & Airport Ground Safety'],
    ingestionProtocol: 'Official Aviation/Maritime/Road Safety Advisory Sync',
    validationPolicy: 'Root-cause & preventive control extraction only',
    enabled: true,
  },
  {
    sourceId: 'src_ind_bulletins',
    authorityCategory: 'Industrial Safety Bulletins',
    name: 'Process Safety, Oil & Gas & Manufacturing Alerts (IOGP / CSB)',
    regionCoverage: 'GCC Energy & Global Industrial Hubs',
    focusAreas: ['Process Safety', 'LOTO & PTW', 'Chemical Containment', 'Power Plants'],
    ingestionProtocol: 'XML/Atom Technical Bulletin Ingestion',
    validationPolicy: 'Technical engineering controls verification',
    enabled: true,
  },
  {
    sourceId: 'src_occ_agencies',
    authorityCategory: 'Occupational Safety Agencies',
    name: 'OSHA, HSE UK & NIOSH Workplace Hazard Advisories',
    regionCoverage: 'Global Benchmark Standards',
    focusAreas: ['Working at Height', 'Excavation', 'Confined Space', 'Machine Guarding'],
    ingestionProtocol: 'Official Agency RSS / JSON API Connector',
    validationPolicy: 'Zero sensationalism; educational compliance mapping',
    enabled: true,
  },
  {
    sourceId: 'src_standards_orgs',
    authorityCategory: 'Standards Organizations',
    name: 'ISO 45001, NFPA & ANSI Technical Committees',
    regionCoverage: 'International Standards',
    focusAreas: ['ISO 45001:2026', 'NFPA Life Safety', 'Contractor Pre-Qualification'],
    ingestionProtocol: 'Standards Revision Feed & Technical Notes',
    validationPolicy: 'Clause-level alignment with Safe Era Standards Library',
    enabled: true,
  },
  {
    sourceId: 'src_public_reports',
    authorityCategory: 'Public Safety Reports',
    name: 'Civil Infrastructure & Public Venue Emergency Reviews',
    regionCoverage: 'MENA & Global Municipalities',
    focusAreas: ['Fire & Evacuation Readiness', 'Crowd Safety', 'Utilities & Grid Resilience'],
    ingestionProtocol: 'Sanitized Public Safety Digest Pipeline',
    validationPolicy: 'Strict non-graphic, non-political awareness framing',
    enabled: true,
  },
  {
    sourceId: 'src_verified_pubs',
    authorityCategory: 'Verified Industry Publications',
    name: 'Peer-Reviewed HSE Engineering & Risk Management Journals',
    regionCoverage: 'Global HSE Community',
    focusAreas: ['Near Miss Analytics', 'Human Factors', 'Safety Culture Leadership'],
    ingestionProtocol: 'Curated Editorial Digest & Metadata Tagging',
    validationPolicy: 'Peer-reviewed or accredited safety organization verification',
    enabled: true,
  },
];

const COURSE_LINK_CATALOG: Array<{
  id: string;
  title: string;
  keywords: string[];
  stickerKey: string;
  competency: string;
  learningPath: string;
}> = [
  {
    id: 'ac-1',
    title: 'دبلوم تطبيقات السلامة المهنية المتقدمة OSHA & ISO 45001',
    keywords: ['iso', '45001', 'osha', 'audit', 'contractor', 'construction', 'scaffold', 'compliance', 'standard', 'regulation'],
    stickerKey: 'iso-45001-internal-auditor',
    competency: 'ISO 45001 Auditing & Site HSE Governance',
    learningPath: 'Certified Safety Lead & ISO 45001 Auditor Track',
  },
  {
    id: 'ac-2',
    title: 'هندسة الوقاية من الحرائق وخطط الطوارئ والإخلاء الصناعي',
    keywords: ['fire', 'nfpa', 'emergency', 'evacuation', 'explosion', 'thermal', 'smoke', 'alarm', 'utility', 'power'],
    stickerKey: 'fire-safety',
    competency: 'Industrial Fire Prevention & Emergency Response',
    learningPath: 'Fire Protection & Emergency Readiness Specialist',
  },
  {
    id: 'ac-3',
    title: 'تقييم المخاطر الكيميائية ومناولة المواد الخطرة HAZMAT & COSHH',
    keywords: ['chemical', 'hazmat', 'coshh', 'spill', 'environmental', 'toxic', 'gas', 'leak', 'sds', 'port', 'warehouse'],
    stickerKey: 'chemical-safety',
    competency: 'HAZMAT Containment & Environmental Risk Control',
    learningPath: 'Chemical & Environmental Process Safety Track',
  },
  {
    id: 'fp-3',
    title: 'الحلقة ٣: العمل على المرتفعات وفحص السقالات بأمان',
    keywords: ['height', 'scaffold', 'fall', 'crane', 'rigging', 'lift', 'lifting', 'excavation', 'heavy equipment'],
    stickerKey: 'working-at-height',
    competency: 'Fall Protection & Elevated Work Inspection',
    learningPath: 'Construction & Heavy Operations Field Safety Track',
  },
  {
    id: 'pp-1',
    title: 'الحلقة المعمقة ١: نظام تصاريح العمل PTW وعزل الطاقة LOTO',
    keywords: ['loto', 'ptw', 'electrical', 'energy', 'isolation', 'plant', 'factory', 'substation', 'power plant', 'maintenance'],
    stickerKey: 'electrical-safety',
    competency: 'Permit-to-Work & Zero-Energy LOTO Isolation',
    learningPath: 'Industrial Plant & Energy Isolation Track',
  },
  {
    id: 'pp-2',
    title: 'الحلقة المعمقة ٢: التحقيق في الحوادث والوصول للجذر Root Cause',
    keywords: ['investigation', 'root cause', 'near miss', 'road', 'highway', 'transport', 'rail', 'airport', 'fleet', 'driver'],
    stickerKey: 'risk-assessment',
    competency: 'Root Cause Investigation & Systemic Risk Analysis',
    learningPath: 'HSE Incident Investigator & Transport Safety Track',
  },
  {
    id: 'pp-3',
    title: 'الحلقة المعمقة ٣: دخول الأماكن المغلقة واختبار الغازات Confined Spaces',
    keywords: ['confined', 'mining', 'tank', 'manhole', 'tunnel', 'oxygen', 'atmosphere', 'rescue'],
    stickerKey: 'confined-space',
    competency: 'Confined Space Entry & Atmospheric Monitoring',
    learningPath: 'High-Risk Confined Space & Mining Safety Track',
  },
  {
    id: 'fp-2',
    title: 'الحلقة ٢: تحليل المخاطر الميداني JSA & HIRA من الصفر',
    keywords: ['hira', 'jsa', 'risk', 'lifting', 'rigging', 'port', 'logistics', 'warehouse', 'crane', 'marine'],
    stickerKey: 'lifting-operations',
    competency: 'Field HIRA / JSA & Rigging Control Planning',
    learningPath: 'Safe Era Field Risk Assessment Core Track',
  },
];

export function enrichSafetyKnowledge(
  item: Pick<PublishedContentItem, 'title' | 'summary' | 'contentBody' | 'contentType' | 'industry' | 'incidentType'>,
): SafetyKnowledgeEnrichment {
  const haystack = [
    item.title,
    item.summary,
    item.contentBody,
    item.contentType,
    item.industry || '',
    item.incidentType || '',
  ]
    .join(' ')
    .toLowerCase();

  const matched = COURSE_LINK_CATALOG.filter((entry) =>
    entry.keywords.some((kw) => haystack.includes(kw)),
  );

  const selected = matched.length > 0 ? matched.slice(0, 3) : [COURSE_LINK_CATALOG[0], COURSE_LINK_CATALOG[5]];
  const stickerKeys = Array.from(new Set(selected.map((s) => s.stickerKey)));

  // Always include general-safety if fewer than 2 stickers matched
  if (stickerKeys.length < 2 && !stickerKeys.includes('general-safety')) {
    stickerKeys.push('general-safety');
  }

  const linkedStickers = stickerKeys
    .map((key) => STICKER_CATALOG.find((st) => st.key === key))
    .filter((st): st is NonNullable<typeof st> => Boolean(st))
    .map((st) => ({
      key: st.key,
      code: st.code,
      name: st.name,
    }));

  const careerPathsByIndustry: Record<string, string[]> = {
    Construction: ['Site HSE Officer', 'Rigging & Working-at-Height Supervisor', 'EPC HSE Manager'],
    'Oil & Gas': ['Permit-to-Work Coordinator', 'Process Safety Engineer', 'Corporate HSE Director'],
    Manufacturing: ['Plant Safety Specialist', 'LOTO & Machine Guarding Auditor', 'Operations HSE Lead'],
    Logistics: ['Warehouse Safety Officer', 'Fleet & Forklift Safety Lead', 'Supply Chain HSE Manager'],
    Transportation: ['Fleet Road Safety Coordinator', 'Journey Management Lead', 'Transport HSE Manager'],
    Utilities: ['Substation Electrical Safety Engineer', 'High-Voltage Isolation Lead', 'Utilities HSE Director'],
    Marine: ['Port HSE Inspector', 'Maritime Lifting & HAZMAT Officer', 'Terminal Safety Director'],
    Aviation: ['Airside Ground Safety Officer', 'Aviation Fuel & Fire Lead', 'Airport HSE Manager'],
    Mining: ['Confined Space & Gas Monitoring Officer', 'Mining Emergency Response Lead', 'Mining HSE Director'],
    Healthcare: ['Healthcare Biosafety & Fire Officer', 'Facility Risk Coordinator', 'Clinical HSE Lead'],
    'Facilities Management': ['Life Safety & NFPA Coordinator', 'Building Compliance Auditor', 'FM HSE Manager'],
    'Public Safety': ['Public Venue Emergency Coordinator', 'Civil Fire Readiness Specialist', 'Public Safety Advisor'],
  };

  const industryCareerPaths =
    careerPathsByIndustry[item.industry || 'Construction'] || careerPathsByIndustry.Construction;

  return {
    linkedCourses: selected.map((c) => ({
      id: c.id,
      title: c.title,
      route: '/#catalog',
    })),
    linkedStickers,
    helmetCompetencies: Array.from(new Set(selected.map((c) => c.competency))),
    recommendedLearningPaths: Array.from(new Set(selected.map((c) => c.learningPath))),
    careerPaths: industryCareerPaths,
  };
}

const SENSATIONAL_BLOCKLIST = ['graphic footage', 'graphic photo', 'graphic image', 'gruesome', 'gore', 'horrific video', 'shocking footage', 'bloodshed', 'corpse'];

export function evaluateContentQuality(
  item: Partial<PublishedContentItem>,
): { qualityScore: number; nonGraphicCompliant: boolean; notes: string[] } {
  const combined = `${item.title || ''} ${item.summary || ''} ${item.contentBody || ''}`
    .toLowerCase()
    .replace(/non-graphic/g, '');
  const hasSensational = SENSATIONAL_BLOCKLIST.some((word) => combined.includes(word));

  let score = 68;
  const notes: string[] = [];

  if ((item.title || '').trim().length >= 16) score += 6;
  if ((item.summary || '').trim().length >= 40) score += 6;
  if ((item.contentBody || '').trim().length >= 100) score += 6;
  if (item.incidentDetails?.lessonsLearned?.length) score += 5;
  if (item.incidentDetails?.recommendedControls?.length) score += 5;
  if (item.educationalLayer?.preventiveActions?.length) score += 4;
  if (hasSensational) {
    score -= 35;
    notes.push('Detected sensational/graphic wording; requires neutral educational rewriting.');
  } else {
    notes.push('Non-graphic, educational awareness standard verified.');
  }

  return {
    qualityScore: Math.max(25, Math.min(99, score)),
    nonGraphicCompliant: !hasSensational,
    notes,
  };
}

export function buildDefaultIncidentDetails(item: PublishedContentItem): IncidentArticleDetails {
  if (item.incidentDetails) return item.incidentDetails;

  const industry: SafetyIndustry = item.industry || 'Construction';
  const incidentType: IncidentCoverageType =
    item.incidentType ||
    (item.contentType === 'Standard Update' || item.contentType === 'Standards & Regulations'
      ? 'Standards & Policy'
      : item.contentType === 'Course' || item.contentType === 'Podcast' || item.contentType === 'Learning & Awareness'
        ? 'Training & Awareness'
        : 'Construction Sites');

  return {
    whatHappened: item.summary,
    location: item.country ? `${item.country} Regional Operations` : 'MENA & GCC Operations',
    industry,
    incidentCategory: item.contentType,
    incidentType,
    potentialCauses: [
      'Gaps in pre-task Job Safety Analysis (JSA) verification prior to work authorization',
      'Insufficient verification of engineering and administrative controls at site boundary',
    ],
    contributingFactors: [
      'Subcontractor onboarding alignment and toolbox briefing consistency',
      'Environmental and operational tempo pressures during peak activity windows',
    ],
    lessonsLearned: [
      'Verify physical and procedural barriers before authorizing high-risk tasks',
      'Embed daily supervisor safety walkdowns with documented close-out verification',
    ],
    recommendedControls: [
      'Mandate Permit-to-Work (PTW) hold points and independent pre-start inspections',
      'Reinforce hierarchy of controls (Elimination & Engineering Controls) over PPE alone',
    ],
    relatedSafetyTopics: [item.contentType, industry, 'Risk Prevention', 'ISO 45001'],
  };
}

export function buildDefaultEducationLayer(
  item: PublishedContentItem,
  details: IncidentArticleDetails,
): SafetyEducationLayer {
  if (item.educationalLayer) return item.educationalLayer;
  return {
    educationalSummary: `Safe Era Educational Digest: ${item.summary} This briefing translates field findings into actionable risk prevention controls for HSE teams across ${item.country || 'Egypt and the Gulf'}.`,
    rootCauseInsights: details.potentialCauses,
    preventiveActions: details.recommendedControls,
    trainingRecommendations: [
      `Complete verified competency module linked to ${details.industry} hazard controls`,
      'Conduct targeted 15-minute crew toolbox talk covering lessons learned and stop-work authority',
    ],
  };
}

export function buildDefaultSourceMeta(item: PublishedContentItem): ContentSourceMeta {
  if (item.sourceMeta) return item.sourceMeta;
  const quality = evaluateContentQuality(item);
  return {
    authorityCategory:
      item.contentType === 'Standard Update' || item.contentType === 'Standards & Regulations'
        ? 'Standards Organizations'
        : item.contentType === 'Road & Transport Safety'
          ? 'Transportation Safety Authorities'
          : item.contentType === 'Industrial Incidents' || item.contentType === 'Fire & Emergency Events'
            ? 'Industrial Safety Bulletins'
            : 'Safe Era Editorial',
    sourceName: 'Safe Era Global Safety Intelligence Desk',
    validationStatus: 'Verified',
    qualityScore: quality.qualityScore,
    nonGraphicCompliant: quality.nonGraphicCompliant,
  };
}

export function normalizeCategoryGroup(contentType: string): string {
  if (contentType === 'Safety Incident') return 'Safety Incidents';
  if (
    contentType === 'Standard Update' ||
    contentType === 'Standards Update' ||
    contentType === 'Standards Updates' ||
    contentType === 'Regulatory Updates'
  ) {
    return 'Standards & Regulations';
  }
  if (contentType === 'Road Safety Events') return 'Road & Transport Safety';
  if (contentType === 'Industrial Accidents') return 'Industrial Incidents';
  if (contentType === 'Fire Incidents') return 'Fire & Emergency Events';
  if (contentType === 'Environmental Events') return 'Environmental Incidents';
  if (contentType === 'Lessons Learned' || contentType === 'Safety Lessons Learned') {
    return 'Safety Lessons Learned';
  }
  if (contentType === 'Course Announcement') return 'Course';
  if (contentType === 'Podcast Announcement') return 'Podcast';
  if (contentType === 'News Article') return 'News';
  return contentType;
}
