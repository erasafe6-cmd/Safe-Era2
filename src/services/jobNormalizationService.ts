import type {
  HseRoleCategory,
  JobSourceType,
  MemberLevelTitle,
  NormalizedEmploymentType,
  NormalizedHseJob,
  NormalizedWorkMode,
  RawExternalJobRecord,
} from '../types/platform';

export const HSE_ROLE_CATEGORIES: HseRoleCategory[] = [
  'Safety Officer',
  'HSE Officer',
  'Safety Supervisor',
  'Safety Engineer',
  'HSE Engineer',
  'QHSE Engineer',
  'EHS Engineer',
  'Fire Safety Engineer',
  'Fire Protection Engineer',
  'Environmental Engineer',
  'Occupational Health Specialist',
  'Permit To Work Coordinator',
  'Risk Assessment Specialist',
  'ISO 45001 Internal Auditor',
  'Safety Trainer',
  'Safety Manager',
  'HSE Manager',
  'Corporate HSE Lead',
  'QHSE Manager',
];

const ROLE_PATTERNS: Array<{ category: HseRoleCategory; regex: RegExp; weight: number }> = [
  { category: 'Corporate HSE Lead', regex: /\b(corporate|regional|group|head of)\s+(hse|ehs|qhse|safety)\b/i, weight: 10 },
  { category: 'QHSE Manager', regex: /\b(qhse|hseq)\s+(manager|director|head)\b/i, weight: 9 },
  { category: 'HSE Manager', regex: /\b(hse|ehs)\s+(manager|director|superintendent)\b/i, weight: 9 },
  { category: 'Safety Manager', regex: /\b(occupational\s+)?safety\s+(manager|director|head)\b/i, weight: 8 },
  { category: 'ISO 45001 Internal Auditor', regex: /\b(iso\s*45001|internal\s+auditor|hse\s+auditor|ohsas)\b/i, weight: 9 },
  { category: 'Permit To Work Coordinator', regex: /\b(permit\s*to\s*work|ptw\s+(coordinator|specialist|officer|lead))\b/i, weight: 9 },
  { category: 'Risk Assessment Specialist', regex: /\b(risk\s+assessment|hira|jsa|process\s+safety)\s*(specialist|analyst|coordinator|engineer)?\b/i, weight: 8 },
  { category: 'Fire Protection Engineer', regex: /\bfire\s+protection\s+(engineer|specialist|consultant)\b/i, weight: 9 },
  { category: 'Fire Safety Engineer', regex: /\bfire\s+safety\s+(engineer|officer|inspector|specialist)\b/i, weight: 9 },
  { category: 'Occupational Health Specialist', regex: /\b(occupational\s+health|industrial\s+hygien|ohs\s+specialist)\b/i, weight: 8 },
  { category: 'Environmental Engineer', regex: /\b(environmental|hse\s*&\s*env|environment\s+health)\s+(engineer|specialist|officer)\b/i, weight: 7 },
  { category: 'QHSE Engineer', regex: /\b(qhse|hseq)\s+(engineer|specialist|advisor)\b/i, weight: 8 },
  { category: 'EHS Engineer', regex: /\b(ehs|environment(al)?,?\s*health\s*(&|and)\s*safety)\s+(engineer|specialist|advisor)\b/i, weight: 8 },
  { category: 'HSE Engineer', regex: /\b(hse|health,?\s*safety\s*(&|and)\s*environment)\s+(engineer|advisor|specialist)\b/i, weight: 8 },
  { category: 'Safety Engineer', regex: /\b(site\s+|industrial\s+|construction\s+|field\s+)?safety\s+engineer\b/i, weight: 7 },
  { category: 'Safety Trainer', regex: /\b(safety|hse)\s+(trainer|instructor|coach|training\s+specialist)\b/i, weight: 8 },
  { category: 'Safety Supervisor', regex: /\b(safety|hse|ehs)\s+(supervisor|inspector|foreman)\b/i, weight: 7 },
  { category: 'HSE Officer', regex: /\b(hse|ehs|qhse)\s+(officer|coordinator|advisor)\b/i, weight: 7 },
  { category: 'Safety Officer', regex: /\b(occupational\s+)?safety\s+(officer|coordinator|technician|specialist)\b/i, weight: 6 },
  { category: 'HSE Manager', regex: /مدير\s+(?:السلامة|الأمن الصناعي|HSE)/i, weight: 9 },
  { category: 'HSE Engineer', regex: /مهندس\s+(?:السلامة|الصحة المهنية|السلامة والصحة المهنية|HSE)/i, weight: 8 },
  { category: 'Fire Safety Engineer', regex: /مهندس\s+(?:إطفاء|حماية من الحريق|سلامة الحريق)/i, weight: 9 },
  { category: 'Safety Supervisor', regex: /مشرف\s+(?:السلامة|الأمن الصناعي|السلامة والصحة المهنية)/i, weight: 7 },
  { category: 'HSE Officer', regex: /(?:أخصائي|مسئول|مسؤول)\s+(?:السلامة|الصحة المهنية|السلامة والصحة المهنية)/i, weight: 7 },
];

const UNRELATED_ROLE_BLACKLIST =
  /\b(software\s+engineer|frontend|backend|full\s*stack|accountant|payroll|sales\s+representative|marketing\s+manager|graphic\s+designer|customer\s+service|cashier|recruiter|hr\s+generalist|data\s+scientist|product\s+manager)\b/i;

const EMPLOYER_DIRECT_NAMES = [
  'arab contractors',
  'المقاولون العرب',
  'orascom',
  'أوراسكوم',
  'hassan allam',
  'حسن علام',
  'petrojet',
  'بتروجت',
  'enppi',
  'إنبي',
  'gasco',
  'جاسكو',
  'elsewedy',
  'السويدي',
  'siemens egypt',
  'schneider electric egypt',
  'egyptian lng',
  'saudi aramco',
  'sabic',
  'maaden',
  "ma'aden",
  'neom',
];

const PARTNER_SOURCE_NAMES = [
  'parsons',
  'aecom',
  'ccc',
  'consolidated contractors',
  'bechtel',
  'petrofac',
  'nes fircroft',
  'airswift',
  'brunel',
  'petroplan',
  'jooble',
  'adzuna',
  'usajobs',
  'themuse',
  'the muse',
  'reed',
  'admin import url',
  'safe era partner career feed',
  'oilandgasjobsearch',
];

export function normalizeLegacySourceType(
  rawType?: string,
  isLegacy?: boolean,
): JobSourceType | undefined {
  if (!rawType) return undefined;
  if (
    rawType === 'Legacy' ||
    rawType === 'Egypt' ||
    rawType === 'Gulf' ||
    rawType === 'EmployerDirect' ||
    rawType === 'PartnerSource'
  ) {
    return rawType;
  }
  if (rawType === 'Egypt Source') return 'Egypt';
  if (rawType === 'Gulf Source') return 'Gulf';
  if (rawType === 'Employer Direct') return 'EmployerDirect';
  if (rawType === 'Global API') return isLegacy ? 'Legacy' : 'PartnerSource';
  return undefined;
}

export function inferJobSourceType(params: {
  source?: string;
  company?: string;
  country?: string;
  sourceTier?: string;
  sourceUrl?: string;
  isLegacy?: boolean;
  explicitSourceType?: JobSourceType | string;
}): JobSourceType {
  const mappedExplicit = normalizeLegacySourceType(params.explicitSourceType, params.isLegacy);
  if (mappedExplicit) {
    return mappedExplicit;
  }

  if (params.isLegacy) {
    return 'Legacy';
  }

  const src = `${params.source || ''} ${params.sourceUrl || ''}`.toLowerCase();
  const company = (params.company || '').toLowerCase();
  const country = (params.country || '').toLowerCase();

  if (
    EMPLOYER_DIRECT_NAMES.some((name) => src.includes(name) || company.includes(name)) ||
    src.includes('employer direct') ||
    src.includes('career page') ||
    src.includes('careers.')
  ) {
    return 'EmployerDirect';
  }

  if (PARTNER_SOURCE_NAMES.some((name) => src.includes(name) || company.includes(name))) {
    return 'PartnerSource';
  }

  if (
    src.includes('wuzzuf') ||
    src.includes('forasna') ||
    src.includes('ahram') ||
    src.includes('الأهرام') ||
    src.includes('gomhuria') ||
    src.includes('الجمهورية')
  ) {
    return 'Egypt';
  }

  if (
    src.includes('bayt') ||
    src.includes('gulftalent') ||
    src.includes('naukrigulf') ||
    src.includes('rigzone')
  ) {
    return 'Gulf';
  }

  if (country === 'egypt') return 'Egypt';
  if (['saudi arabia', 'uae', 'qatar', 'oman', 'kuwait', 'bahrain'].includes(country)) {
    return 'Gulf';
  }
  return 'PartnerSource';
}

/**
 * Classifies a raw job title & description into one of the 19 official Safe Era HSE role categories.
 * Returns null if the role is unrelated to HSE / Occupational Health & Safety.
 */
export function classifyHseRole(title: string, description = ''): HseRoleCategory | null {
  const cleanTitle = String(title || '').trim();
  const cleanDesc = String(description || '').trim();
  if (!cleanTitle) return null;

  // Reject clear non-HSE roles unless title itself explicitly signals HSE/Safety
  if (
    UNRELATED_ROLE_BLACKLIST.test(cleanTitle) &&
    !/\b(hse|ehs|qhse|safety|iso\s*45001|occupational\s+health|fire\s+safety|fire\s+protection)\b/i.test(
      cleanTitle,
    )
  ) {
    return null;
  }

  for (const rule of ROLE_PATTERNS) {
    if (rule.regex.test(cleanTitle)) {
      return rule.category;
    }
  }

  const combined = `${cleanTitle} ${cleanDesc.slice(0, 600)}`;
  const hasStrongHseContext =
    /\b(osha|iso\s*45001|nebosh|iosh|nfpa|permit\s*to\s*work|lockout\s*tagout|loto|hira|jsa|risk\s*assessment|scaffolding|confined\s*space|occupational\s*safety)\b/i.test(
      combined,
    ) || /(السلامة|الصحة المهنية|الأمن الصناعي|مكافحة الحريق)/i.test(combined);

  if (hasStrongHseContext) {
    for (const rule of ROLE_PATTERNS) {
      if (rule.regex.test(combined)) {
        return rule.category;
      }
    }
    if (/\b(safety|hse|ehs|qhse)\b/i.test(cleanTitle) || /(سلامة|صحة مهنية)/i.test(cleanTitle)) {
      return 'HSE Officer';
    }
  }

  return null;
}

export function sanitizeExternalJobUrl(rawUrl: string): string | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 500);
    }
    return null;
  } catch {
    return null;
  }
}

function stripHtmlAndCollapse(input: string): string {
  return String(input || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeCountryAndCity(
  countryRaw?: string,
  cityRaw?: string,
  locationRaw?: string,
): { country: string; city?: string } {
  const loc = stripHtmlAndCollapse(locationRaw || '');
  let country = stripHtmlAndCollapse(countryRaw || '');
  let city = stripHtmlAndCollapse(cityRaw || '');

  if (!country && loc) {
    if (/\b(saudi|ksa|riyadh|jeddah|dammam|jubail|khobar|neom)\b/i.test(loc)) {
      country = 'Saudi Arabia';
    } else if (/\b(uae|dubai|abu\s*dhabi|sharjah|emirates)\b/i.test(loc)) {
      country = 'UAE';
    } else if (/\b(egypt|cairo|alexandria|giza|suez|ain\s*sokhna)\b/i.test(loc)) {
      country = 'Egypt';
    } else if (/\b(qatar|doha|ras\s*laffan)\b/i.test(loc)) {
      country = 'Qatar';
    } else if (/\b(oman|muscat|sohar)\b/i.test(loc)) {
      country = 'Oman';
    } else if (/\b(kuwait)\b/i.test(loc)) {
      country = 'Kuwait';
    } else if (/\b(uk|united\s+kingdom|london|manchester|aberdeen|birmingham)\b/i.test(loc)) {
      country = 'United Kingdom';
    } else if (/\b(usa|united\s+states|houston|texas|new\s+york|california|us)\b/i.test(loc)) {
      country = 'United States';
    } else if (/remote|anywhere|flexible/i.test(loc)) {
      country = 'Global / Remote';
    } else {
      const parts = loc.split(',').map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        city = city || parts[0];
        country = parts[parts.length - 1];
      } else if (parts.length === 1) {
        country = parts[0];
      }
    }
  }

  if (!city && loc) {
    const firstPart = loc.split(',')[0]?.trim();
    if (firstPart && firstPart.toLowerCase() !== country.toLowerCase()) {
      city = firstPart;
    }
  }

  const normalizedCountry =
    /^(uk|gb|great britain)$/i.test(country)
      ? 'United Kingdom'
      : /^(us|usa)$/i.test(country)
        ? 'United States'
        : /^(ksa)$/i.test(country)
          ? 'Saudi Arabia'
          : country || 'International';

  return {
    country: normalizedCountry.slice(0, 80),
    city: city ? city.slice(0, 100) : undefined,
  };
}

function normalizeWorkMode(rawMode?: string, title = '', desc = '', loc = ''): NormalizedWorkMode {
  const combined = `${rawMode || ''} ${title} ${desc.slice(0, 400)} ${loc}`.toLowerCase();
  if (/\bremote\b|\bwork from home\b|\bwfh\b/.test(combined)) return 'Remote';
  if (/\bhybrid\b/.test(combined)) return 'Hybrid';
  return 'On-Site';
}

function normalizeEmploymentType(rawType?: string, desc = ''): NormalizedEmploymentType {
  const combined = `${rawType || ''} ${desc.slice(0, 250)}`.toLowerCase();
  if (/\brotat|28\/28|14\/14|offshore\b/.test(combined)) return 'Rotation';
  if (/\bcontract|freelance|fixed[- ]term|temporary\b/.test(combined)) return 'Contract';
  if (/\bpart[- ]?time\b/.test(combined)) return 'Part-Time';
  return 'Full-Time';
}

function inferIndustry(rawIndustry?: string, title = '', desc = ''): string {
  if (rawIndustry && rawIndustry.trim().length >= 2) return rawIndustry.trim().slice(0, 100);
  const text = `${title} ${desc}`.toLowerCase();
  if (/oil|gas|petrochem|refiner|offshore|rig|lng/.test(text)) return 'Oil, Gas & Petrochemicals';
  if (/construct|epc|scaffold|civil|infrastructure|metro|neom|crane/.test(text))
    return 'Mega Construction & EPC Infrastructure';
  if (/manufactur|plant|factory|warehouse|logistics|supply chain/.test(text))
    return 'Industrial Manufacturing & Logistics';
  if (/fire|sprinkler|nfpa|emergency/.test(text)) return 'Fire & Life Safety Engineering';
  if (/hospital|clinic|pharma|occupational health|hygiene/.test(text))
    return 'Healthcare & Occupational Hygiene';
  if (/power|solar|wind|energy|utility|substation|electrical/.test(text))
    return 'Energy, Utilities & Power';
  return 'Industrial & Occupational HSE';
}

function inferExperienceYears(rawYears?: number, expLabel?: string, title = '', desc = ''): number {
  if (typeof rawYears === 'number' && !Number.isNaN(rawYears) && rawYears >= 0) {
    return Math.min(30, Math.round(rawYears));
  }
  const combined = `${expLabel || ''} ${title} ${desc.slice(0, 600)}`;
  const match = combined.match(/(\d{1,2})\s*\+?\s*(?:-|to\s*\d{1,2}\s*)?years?/i);
  if (match) {
    return Math.min(25, Math.max(0, Number(match[1])));
  }
  if (/\b(manager|lead|corporate|principal|senior)\b/i.test(title)) return 5;
  if (/\b(engineer|auditor|specialist|coordinator)\b/i.test(title)) return 2;
  return 1;
}

function inferStickersAndRequirements(
  roleCategory: HseRoleCategory,
  title: string,
  desc: string,
  expYears: number,
  raw: RawExternalJobRecord,
): {
  requiredMembershipLevel: MemberLevelTitle;
  requiredStickerKeys: string[];
  requiredCertificates: string[];
  requiredSkills: string[];
  requirements: string[];
} {
  const text = `${title} ${desc}`.toLowerCase();

  const stickers = new Set<string>(raw.requiredStickerKeys || ['general-safety']);
  if (/fire|nfpa|extinguisher|emergency|evacuation/.test(text) || roleCategory.includes('Fire')) {
    stickers.add('fire-safety');
  }
  if (/height|scaffold|fall\s+protection|roof|rope/.test(text)) {
    stickers.add('working-at-height');
  }
  if (/lift|crane|rigging|hoist/.test(text)) {
    stickers.add('lifting-operations');
  }
  if (/electrical|loto|lockout|tagout|arc\s*flash|high\s*voltage/.test(text)) {
    stickers.add('electrical-safety');
  }
  if (/risk|hira|jsa|hazop|hazard/.test(text) || roleCategory === 'Risk Assessment Specialist') {
    stickers.add('risk-assessment');
  }
  if (/confined\s*space|gas\s*test|ptw|permit\s*to\s*work/.test(text) || roleCategory === 'Permit To Work Coordinator') {
    stickers.add('confined-space');
  }
  if (/chemical|msds|sds|hazmat|coshh|environment/.test(text) || roleCategory === 'Environmental Engineer') {
    stickers.add('chemical-safety');
  }
  if (/iso\s*45001|auditor|audit|ohsas|management\s+system/.test(text) || roleCategory === 'ISO 45001 Internal Auditor') {
    stickers.add('iso-45001-internal-auditor');
  }

  if (stickers.size < 2) {
    stickers.add('risk-assessment');
  }
  const stickerList = Array.from(stickers).slice(0, 9);

  let requiredMembershipLevel: MemberLevelTitle = raw.requiredMembershipLevel || 'Safety Learner';
  if (!raw.requiredMembershipLevel) {
    if (
      expYears >= 4 ||
      /Manager|Lead|ISO 45001|Fire Protection/.test(roleCategory) ||
      stickerList.length >= 5
    ) {
      requiredMembershipLevel = 'Safety Expert';
    } else if (expYears >= 2 || stickerList.length >= 3 || /Engineer|Specialist|Auditor|Coordinator/.test(roleCategory)) {
      requiredMembershipLevel = 'Certified Professional';
    } else {
      requiredMembershipLevel = 'Safety Learner';
    }
  }

  const certs = new Set<string>(raw.requiredCertificates || []);
  if (certs.size === 0) {
    if (stickers.has('iso-45001-internal-auditor')) certs.add('ISO 45001 Occupational Health & Safety Internal Auditor');
    if (stickers.has('risk-assessment')) certs.add('Risk Assessment & HIRA Governance');
    if (stickers.has('working-at-height')) certs.add('Working at Heights & Scaffolding Safety');
    if (stickers.has('fire-safety')) certs.add('Fire Prevention & Emergency Response (NFPA)');
    if (stickers.has('confined-space')) certs.add('Confined Space Entry & Permit To Work (PTW)');
    if (stickers.has('electrical-safety')) certs.add('Electrical Safety & LOTO Energy Isolation');
    if (stickers.has('chemical-safety')) certs.add('Chemical Safety & GHS/MSDS Control');
    if (certs.size === 0) certs.add('OSHA Occupational Health & Safety Foundations');
  }

  const skills = new Set<string>(raw.requiredSkills || []);
  if (skills.size === 0) {
    skills.add('JSA / Risk Assessment');
    if (stickers.has('iso-45001-internal-auditor')) skills.add('ISO 45001 Auditing');
    if (stickers.has('confined-space')) skills.add('Permit To Work (PTW)');
    if (stickers.has('electrical-safety')) skills.add('LOTO Isolation');
    if (stickers.has('fire-safety')) skills.add('Emergency Response Planning');
    if (stickers.has('working-at-height')) skills.add('Scaffolding Inspection');
    if (stickers.has('lifting-operations')) skills.add('Crane Lift Plan Review');
    if (stickers.has('chemical-safety')) skills.add('Chemical MSDS Control');
  }

  const requirements =
    raw.requirements && raw.requirements.length > 0
      ? raw.requirements.map((r) => stripHtmlAndCollapse(r).slice(0, 260)).filter(Boolean).slice(0, 12)
      : [
          `${expYears}+ years progressive HSE field or engineering experience.`,
          `Competency alignment with ${roleCategory} duties and international standards (OSHA / ISO 45001 / NFPA).`,
          'Strong incident investigation, toolbox talks, and corrective action reporting discipline.',
        ];

  return {
    requiredMembershipLevel,
    requiredStickerKeys: stickerList,
    requiredCertificates: Array.from(certs).slice(0, 10),
    requiredSkills: Array.from(skills).slice(0, 12),
    requirements,
  };
}

export function buildDeterministicJobId(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  const slug = seed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `job_${slug || 'hse'}_${hex}`.slice(0, 90);
}

export function buildDedupFingerprint(params: {
  title: string;
  company: string;
  country: string;
  city?: string;
}): string {
  const norm = (v: string) =>
    v
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .slice(0, 48);
  return [norm(params.title), norm(params.company), norm(params.country), norm(params.city || '')].join(
    '|',
  );
}

export function normalizeJobRecord(raw: RawExternalJobRecord): NormalizedHseJob | null {
  const safeUrl = sanitizeExternalJobUrl(raw.sourceUrl);
  if (!safeUrl) return null;

  const cleanTitle = stripHtmlAndCollapse(raw.title).slice(0, 180);
  const cleanDescription = stripHtmlAndCollapse(raw.description).slice(0, 3800);
  if (cleanTitle.length < 3 || cleanDescription.length < 10) return null;

  const roleCategory = classifyHseRole(cleanTitle, cleanDescription);
  if (!roleCategory) return null;

  const cleanCompany = stripHtmlAndCollapse(raw.company || 'Confidential HSE Employer').slice(0, 140);
  const { country, city } = normalizeCountryAndCity(raw.country, raw.city, raw.locationRaw);
  const industry = inferIndustry(raw.industry, cleanTitle, cleanDescription);
  const experienceYears = inferExperienceYears(
    raw.experienceYears,
    raw.experienceLabel,
    cleanTitle,
    cleanDescription,
  );
  const experienceLabel =
    raw.experienceLabel?.trim().slice(0, 80) ||
    (experienceYears === 0 ? 'Entry Level / 0–1 yrs' : `${experienceYears}+ years`);
  const employmentType = normalizeEmploymentType(raw.employmentType, cleanDescription);
  const workMode = normalizeWorkMode(raw.workMode, cleanTitle, cleanDescription, raw.locationRaw);

  const postingIso = raw.postingDate
    ? new Date(raw.postingDate).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const safePostingDate = Number.isNaN(Date.parse(postingIso))
    ? new Date().toISOString().slice(0, 10)
    : postingIso;

  const expDateObj = raw.expirationDate
    ? new Date(raw.expirationDate)
    : new Date(Date.parse(safePostingDate) + 30 * 86400 * 1000);
  const expirationDate = Number.isNaN(expDateObj.getTime())
    ? null
    : expDateObj.toISOString().slice(0, 10);

  const inferred = inferStickersAndRequirements(
    roleCategory,
    cleanTitle,
    cleanDescription,
    experienceYears,
    raw,
  );

  const jobId = raw.jobId
    ? raw.jobId
    : raw.externalId
      ? `job_${String(raw.externalId).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 72)}`
      : buildDeterministicJobId(`${cleanTitle}_${cleanCompany}_${country}_${safeUrl}`);

  const fingerprint = buildDedupFingerprint({
    title: cleanTitle,
    company: cleanCompany,
    country,
    city,
  });

  const sourceType = inferJobSourceType({
    source: raw.source,
    company: cleanCompany,
    country,
    sourceTier: raw.sourceTier,
    sourceUrl: safeUrl,
    isLegacy: Boolean(raw.isLegacy),
    explicitSourceType: raw.sourceType,
  });

  return {
    jobId,
    title: cleanTitle,
    roleCategory,
    company: cleanCompany,
    country,
    city,
    industry,
    experienceYears,
    experienceLabel,
    employmentType,
    workMode,
    salary: raw.salary ? stripHtmlAndCollapse(raw.salary).slice(0, 120) : null,
    currency: raw.currency ? raw.currency.trim().slice(0, 16) : null,
    postingDate: safePostingDate,
    expirationDate,
    source: raw.source.trim().slice(0, 80),
    sourceTier: raw.sourceTier,
    sourceType,
    sourceUrl: safeUrl,
    requiredMembershipLevel: inferred.requiredMembershipLevel,
    requiredStickerKeys: inferred.requiredStickerKeys,
    requiredCertificates: inferred.requiredCertificates,
    requiredSkills: inferred.requiredSkills,
    requirements: inferred.requirements,
    description: cleanDescription,
    fingerprint,
    featured: Boolean(raw.featured),
    status: 'active',
    isLegacy: Boolean(raw.isLegacy),
    legacyLabel: raw.isLegacy ? 'Legacy' : (raw.legacyLabel ?? null),
    migratedAt: raw.migratedAt ?? null,
    backupRef: raw.backupRef ?? null,
  };
}

export function normalizeAndFilterJobs(rawRecords: RawExternalJobRecord[]): {
  normalizedJobs: NormalizedHseJob[];
  rejectedCount: number;
} {
  const normalizedJobs: NormalizedHseJob[] = [];
  let rejectedCount = 0;

  for (const raw of rawRecords) {
    const normalized = normalizeJobRecord(raw);
    if (normalized) {
      normalizedJobs.push(normalized);
    } else {
      rejectedCount += 1;
    }
  }

  return { normalizedJobs, rejectedCount };
}

function extractXmlTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(regex);
  if (!m) return '';
  return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
}

function convertSchemaJobPosting(
  node: Record<string, unknown>,
  fallbackUrl: string,
  sourceLabel: string,
): RawExternalJobRecord | null {
  const title = String(node.title || node.name || '').trim();
  const desc = stripHtmlAndCollapse(String(node.description || ''));
  if (!title || desc.length < 10) return null;

  const org = node.hiringOrganization as Record<string, unknown> | undefined;
  const company = String(org?.name || node.company || 'Verified Partner Employer').trim();

  const loc = node.jobLocation as Record<string, unknown> | Array<Record<string, unknown>> | undefined;
  const firstLoc = Array.isArray(loc) ? loc[0] : loc;
  const addr = (firstLoc?.address as Record<string, unknown> | undefined) || {};
  const country = String(addr.addressCountry || node.country || '').trim() || undefined;
  const city = String(addr.addressLocality || node.city || '').trim() || undefined;
  const url = String(node.url || node.sameAs || fallbackUrl).trim();

  return {
    title,
    company,
    country,
    city,
    locationRaw: [city, country].filter(Boolean).join(', ') || undefined,
    employmentType: String(node.employmentType || 'Full-Time'),
    postingDate: String(node.datePosted || new Date().toISOString().slice(0, 10)),
    expirationDate: node.validThrough ? String(node.validThrough) : undefined,
    source: sourceLabel,
    sourceTier: 'verified_feed',
    sourceType: 'PartnerSource',
    sourceUrl: sanitizeExternalJobUrl(url) || fallbackUrl,
    description: desc,
  };
}

/**
 * Legal structured-feed parser for Admin Import URL:
 * Supports JSON arrays / JobPosting JSON, HTML Schema.org JSON-LD (<script type="application/ld+json">),
 * and RSS / Atom XML feeds without arbitrary DOM scraping.
 */
export function parseStructuredJobsFromContent(
  content: string,
  sourceUrl: string,
  sourceLabel = 'Admin Import URL',
): RawExternalJobRecord[] {
  const trimmed = String(content || '').trim();
  if (!trimmed) return [];

  const records: RawExternalJobRecord[] = [];

  // 1. Direct JSON (JSON feed or { jobs: [...] } or Schema.org JobPosting JSON)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const items = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object'
          ? Array.isArray((parsed as { jobs?: unknown[] }).jobs)
            ? (parsed as { jobs: unknown[] }).jobs
            : Array.isArray((parsed as { '@graph'?: unknown[] })['@graph'])
              ? (parsed as { '@graph': unknown[] })['@graph']
              : [parsed]
          : [];

      for (const entry of items) {
        if (!entry || typeof entry !== 'object') continue;
        const obj = entry as Record<string, unknown>;
        if (obj['@type'] === 'JobPosting' || obj.hiringOrganization) {
          const converted = convertSchemaJobPosting(obj, sourceUrl, sourceLabel);
          if (converted) records.push(converted);
        } else if (typeof obj.title === 'string' && typeof obj.description === 'string') {
          records.push({
            externalId: typeof obj.externalId === 'string' ? obj.externalId : undefined,
            title: obj.title,
            company: typeof obj.company === 'string' ? obj.company : 'Verified Partner Employer',
            country: typeof obj.country === 'string' ? obj.country : undefined,
            city: typeof obj.city === 'string' ? obj.city : undefined,
            locationRaw: typeof obj.locationRaw === 'string' ? obj.locationRaw : undefined,
            industry: typeof obj.industry === 'string' ? obj.industry : undefined,
            salary: typeof obj.salary === 'string' ? obj.salary : undefined,
            postingDate: typeof obj.postingDate === 'string' ? obj.postingDate : undefined,
            source: sourceLabel,
            sourceTier: 'verified_feed',
            sourceType: 'PartnerSource',
            sourceUrl: sanitizeExternalJobUrl(String(obj.sourceUrl || sourceUrl)) || sourceUrl,
            description: obj.description,
          });
        }
      }
      return records;
    } catch {
      // Fallback to JSON-LD or XML check below
    }
  }

  // 2. HTML <script type="application/ld+json"> Schema.org JobPosting blocks
  const jsonLdRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let ldMatch: RegExpExecArray | null;
  while ((ldMatch = jsonLdRegex.exec(trimmed)) !== null) {
    try {
      const ldParsed = JSON.parse(ldMatch[1].trim()) as unknown;
      const nodes = Array.isArray(ldParsed)
        ? ldParsed
        : ldParsed && typeof ldParsed === 'object' && Array.isArray((ldParsed as { '@graph'?: unknown[] })['@graph'])
          ? (ldParsed as { '@graph': unknown[] })['@graph']
          : [ldParsed];

      for (const node of nodes) {
        if (!node || typeof node !== 'object') continue;
        const obj = node as Record<string, unknown>;
        const typeVal = String(obj['@type'] || '');
        if (typeVal === 'JobPosting' || typeVal.includes('JobPosting')) {
          const converted = convertSchemaJobPosting(obj, sourceUrl, sourceLabel);
          if (converted) records.push(converted);
        }
      }
    } catch {
      // Skip malformed JSON-LD block
    }
  }
  if (records.length > 0) return records;

  // 3. RSS <item> / Atom <entry> feeds
  const rssItemRegex = /<(?:item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/(?:item|entry)>/gi;
  let rssMatch: RegExpExecArray | null;
  while ((rssMatch = rssItemRegex.exec(trimmed)) !== null) {
    const block = rssMatch[1];
    const title = stripHtmlAndCollapse(extractXmlTag(block, 'title'));
    const linkMatch = block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
    const link = extractXmlTag(block, 'link') || (linkMatch ? linkMatch[1] : '') || sourceUrl;
    const desc = stripHtmlAndCollapse(
      extractXmlTag(block, 'description') ||
        extractXmlTag(block, 'summary') ||
        extractXmlTag(block, 'content'),
    );
    const pubDate =
      extractXmlTag(block, 'pubDate') ||
      extractXmlTag(block, 'updated') ||
      extractXmlTag(block, 'published') ||
      new Date().toISOString().slice(0, 10);
    const company =
      stripHtmlAndCollapse(extractXmlTag(block, 'author') || extractXmlTag(block, 'dc:creator')) ||
      'Verified Feed Employer';

    if (title && desc.length >= 10) {
      records.push({
        title,
        company,
        postingDate: pubDate,
        source: sourceLabel,
        sourceTier: 'verified_feed',
        sourceType: 'PartnerSource',
        sourceUrl: sanitizeExternalJobUrl(link) || sourceUrl,
        description: desc,
      });
    }
  }

  return records;
}
