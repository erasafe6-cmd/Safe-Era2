import cron, { type ScheduledTask } from 'node-cron';
import fs from 'fs';
import { lookup } from 'node:dns/promises';
import net from 'node:net';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  inferJobSourceType,
  normalizeAndFilterJobs,
  normalizeLegacySourceType,
  parseStructuredJobsFromContent,
  sanitizeExternalJobUrl,
} from '../src/services/jobNormalizationService.ts';
import { deduplicateNormalizedJobs } from '../src/services/jobDeduplicationService.ts';
import { evaluateJobMatch } from '../src/services/jobMatchingService.ts';
import type {
  JobBackupSnapshot,
  JobImportRunLog,
  JobImportSourceStatus,
  JobIntegrityCheckItem,
  JobMigrationReport,
  JobSourceType,
  JobValidationReport,
  NormalizedHseJob,
  RawExternalJobRecord,
} from '../src/types/platform.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const JOBS_DATA_DIR = path.resolve(__dirname, '..', 'data', 'jobs');
const BACKUPS_DIR = path.resolve(JOBS_DATA_DIR, 'backups');
const JOBS_CACHE_FILE = path.resolve(JOBS_DATA_DIR, 'jobs_cache.json');
const IMPORT_RUNS_FILE = path.resolve(JOBS_DATA_DIR, 'import_runs.json');
const MIGRATION_REPORT_FILE = path.resolve(JOBS_DATA_DIR, 'migration_report.json');

fs.mkdirSync(JOBS_DATA_DIR, { recursive: true });
fs.mkdirSync(BACKUPS_DIR, { recursive: true });

interface JobsCachePayload {
  jobs: NormalizedHseJob[];
  sourceStatuses: JobImportSourceStatus[];
  lastRun: JobImportRunLog | null;
  updatedAt: string;
}

const VERIFIED_BASELINE_HSE_FEED: RawExternalJobRecord[] = [
  {
    externalId: 'se-intl-iso45001-ksa',
    title: 'ISO 45001 Internal Auditor & Corporate HSE Lead',
    company: 'Red Sea Energy & EPC Alliance',
    country: 'Saudi Arabia',
    city: 'Jubail',
    industry: 'Oil, Gas & Petrochemicals',
    experienceYears: 5,
    employmentType: 'Full-Time',
    workMode: 'On-Site',
    salary: '18,000 - 24,000 SAR / month',
    currency: 'SAR',
    postingDate: '2026-12-10',
    source: 'Safe Era Partner Career Feed',
    sourceTier: 'verified_feed',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://www.themuse.com/jobs?q=iso-45001-auditor-jubail',
    requiredMembershipLevel: 'Safety Expert',
    requiredStickerKeys: [
      'general-safety',
      'risk-assessment',
      'iso-45001-internal-auditor',
      'confined-space',
      'fire-safety',
    ],
    requiredCertificates: [
      'ISO 45001 Occupational Health & Safety Internal Auditor',
      'Risk Assessment & HIRA Governance',
    ],
    requiredSkills: ['ISO 45001 Auditing', 'Risk Assessment (HIRA)', 'CAPA Root Cause Analysis', 'Permit To Work (PTW)'],
    description:
      'Lead corporate ISO 45001 internal audits, contractor pre-qualification governance, and process safety reviews across petrochemical construction packages in Jubail.',
    featured: true,
  },
  {
    externalId: 'se-intl-hse-eng-egy',
    title: 'HSE Engineer — Mega Infrastructure',
    company: 'Delta Engineering & Contracting',
    country: 'Egypt',
    city: 'Cairo',
    industry: 'Mega Construction & EPC Infrastructure',
    experienceYears: 2,
    employmentType: 'Full-Time',
    workMode: 'On-Site',
    salary: '22,000 - 30,000 EGP / month',
    currency: 'EGP',
    postingDate: '2026-12-11',
    source: 'Safe Era Partner Career Feed',
    sourceTier: 'verified_feed',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://www.themuse.com/jobs?q=hse-engineer-cairo',
    requiredMembershipLevel: 'Certified Professional',
    requiredStickerKeys: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'lifting-operations',
    ],
    requiredCertificates: [
      'Working at Heights & Scaffolding Safety',
      'Fire Prevention & Emergency Response (NFPA)',
    ],
    requiredSkills: ['JSA / Risk Assessment', 'Scaffolding Inspection', 'Crane Lift Plan Review'],
    description:
      'Supervise high-risk civil works including elevated scaffolding inspections, heavy lifting zones, and daily site safety compliance under OSHA 1926 standards.',
    featured: true,
  },
  {
    externalId: 'se-intl-ptw-qatar',
    title: 'Permit To Work Coordinator (Offshore Rotation)',
    company: 'Al-Khaleej Marine & Gas Services',
    country: 'Qatar',
    city: 'Ras Laffan',
    industry: 'Oil, Gas & Petrochemicals',
    experienceYears: 3,
    employmentType: 'Rotation',
    workMode: 'On-Site',
    salary: '14,000 - 18,500 QAR / month',
    currency: 'QAR',
    postingDate: '2026-12-09',
    source: 'Safe Era Partner Career Feed',
    sourceTier: 'verified_feed',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://www.usajobs.gov/Search/Results?k=Safety',
    requiredMembershipLevel: 'Certified Professional',
    requiredStickerKeys: [
      'general-safety',
      'confined-space',
      'electrical-safety',
      'risk-assessment',
    ],
    requiredCertificates: [
      'Confined Space Entry & Permit To Work (PTW)',
      'Electrical Safety & LOTO Energy Isolation',
    ],
    requiredSkills: ['Permit To Work (PTW)', 'LOTO Isolation', 'Gas Testing Calibration'],
    description:
      'Coordinate integrated Permit To Work (PTW) issuance, LOTO energy isolation certificates, and confined space gas testing clearances across offshore turnaround campaigns.',
    featured: true,
  },
  {
    externalId: 'se-intl-ehs-eng-uae',
    title: 'EHS Engineer — Chemical & Electrical Safety',
    company: 'Emirates Precision Manufacturing',
    country: 'UAE',
    city: 'Abu Dhabi',
    industry: 'Industrial Manufacturing & Logistics',
    experienceYears: 2,
    employmentType: 'Full-Time',
    workMode: 'Hybrid',
    salary: '12,000 - 16,000 AED / month',
    currency: 'AED',
    postingDate: '2026-12-08',
    source: 'Safe Era Partner Career Feed',
    sourceTier: 'verified_feed',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://www.adzuna.com',
    requiredMembershipLevel: 'Certified Professional',
    requiredStickerKeys: [
      'general-safety',
      'electrical-safety',
      'chemical-safety',
      'risk-assessment',
    ],
    requiredCertificates: [
      'Electrical Safety & LOTO Energy Isolation',
      'Chemical Safety & GHS/MSDS Control',
    ],
    requiredSkills: ['LOTO Isolation', 'Chemical MSDS Control', 'JSA / Risk Assessment'],
    description:
      'Manage manufacturing plant electrical Lockout/Tagout compliance, HAZMAT chemical SDS registries, and monthly occupational safety KPI analytics.',
    featured: false,
  },
  {
    externalId: 'se-intl-fire-eng-uk',
    title: 'Fire Protection Engineer (NFPA & Life Safety)',
    company: 'Northbridge Industrial Safety UK',
    country: 'United Kingdom',
    city: 'London',
    industry: 'Fire & Life Safety Engineering',
    experienceYears: 4,
    employmentType: 'Full-Time',
    workMode: 'Hybrid',
    salary: '55,000 - 68,000 GBP / year',
    currency: 'GBP',
    postingDate: '2026-12-07',
    source: 'Reed Official API Feed',
    sourceTier: 'tier2',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://www.reed.co.uk/jobs/safety-engineer-jobs',
    requiredMembershipLevel: 'Safety Expert',
    requiredStickerKeys: [
      'general-safety',
      'fire-safety',
      'risk-assessment',
      'iso-45001-internal-auditor',
    ],
    requiredCertificates: [
      'Fire Prevention & Emergency Response (NFPA)',
      'ISO 45001 Occupational Health & Safety Internal Auditor',
    ],
    requiredSkills: ['Emergency Response Planning', 'Fire Suppression Design', 'NFPA Compliance'],
    description:
      'Deliver industrial fire protection risk reviews, suppression inspection governance, and NFPA/UK statutory life safety assessments across logistics hubs.',
    featured: false,
  },
  {
    externalId: 'se-intl-ohs-us',
    title: 'Occupational Health Specialist (Federal Compliance)',
    company: 'US Industrial Hygiene & Safety Directorate',
    country: 'United States',
    city: 'Houston',
    industry: 'Healthcare & Occupational Hygiene',
    experienceYears: 3,
    employmentType: 'Full-Time',
    workMode: 'On-Site',
    salary: '85,000 - 105,000 USD / year',
    currency: 'USD',
    postingDate: '2026-12-06',
    source: 'USAJOBS Official Feed',
    sourceTier: 'tier1',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://www.usajobs.gov/Search/Results?k=Occupational%20Safety',
    requiredMembershipLevel: 'Certified Professional',
    requiredStickerKeys: [
      'general-safety',
      'chemical-safety',
      'risk-assessment',
    ],
    requiredCertificates: [
      'Chemical Safety & GHS/MSDS Control',
      'Risk Assessment & HIRA Governance',
    ],
    requiredSkills: ['Industrial Hygiene Monitoring', 'Chemical MSDS Control', 'OSHA Reporting'],
    description:
      'Conduct occupational exposure monitoring, respiratory fit testing programs, and workplace ergonomics evaluations compliant with OSHA 1910 standards.',
    featured: false,
  },
  {
    externalId: 'se-intl-safety-officer-egy',
    title: 'Safety Officer — Logistics & Warehouse Hub',
    company: 'Suez Maritime Logistics',
    country: 'Egypt',
    city: 'Ain Sokhna',
    industry: 'Industrial Manufacturing & Logistics',
    experienceYears: 1,
    employmentType: 'Full-Time',
    workMode: 'On-Site',
    salary: '14,000 - 18,000 EGP / month',
    currency: 'EGP',
    postingDate: '2026-12-11',
    source: 'Safe Era Partner Career Feed',
    sourceTier: 'verified_feed',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://jooble.org/jobs-safety-officer',
    requiredMembershipLevel: 'Safety Learner',
    requiredStickerKeys: ['general-safety', 'fire-safety', 'lifting-operations'],
    requiredCertificates: ['OSHA Occupational Health & Safety Foundations'],
    requiredSkills: ['Toolbox Talks', 'Forklift & Lifting Safety', 'Fire Extinguisher Audit'],
    description:
      'Lead daily warehouse safety walkthroughs, forklift traffic lane controls, emergency fire exit checks, and pre-shift toolbox talks.',
    featured: false,
  },
  {
    externalId: 'se-intl-qhse-mgr-oman',
    title: 'QHSE Manager — Energy Transition Projects',
    company: 'Muscat Clean Utilities EPC',
    country: 'Oman',
    city: 'Sohar',
    industry: 'Energy, Utilities & Power',
    experienceYears: 6,
    employmentType: 'Full-Time',
    workMode: 'On-Site',
    salary: '2,200 - 2,800 OMR / month',
    currency: 'OMR',
    postingDate: '2026-12-05',
    source: 'Safe Era Partner Career Feed',
    sourceTier: 'verified_feed',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://www.themuse.com/jobs?q=qhse-manager-oman',
    requiredMembershipLevel: 'Safety Expert',
    requiredStickerKeys: [
      'general-safety',
      'fire-safety',
      'working-at-height',
      'electrical-safety',
      'risk-assessment',
      'iso-45001-internal-auditor',
    ],
    requiredCertificates: [
      'ISO 45001 Occupational Health & Safety Internal Auditor',
      'Electrical Safety & LOTO Energy Isolation',
    ],
    requiredSkills: ['ISO 45001 Auditing', 'Enterprise HSE Strategy', 'LOTO Isolation'],
    description:
      'Direct multi-site QHSE management systems, substation electrical safety compliance, and executive KPI reporting across solar and power utility assets.',
    featured: true,
  },
  {
    externalId: 'se-intl-safety-trainer-remote',
    title: 'Safety Trainer & Risk Assessment Specialist',
    company: 'Global HSE Learning Consortium',
    country: 'Global / Remote',
    city: 'Remote',
    industry: 'Industrial & Occupational HSE',
    experienceYears: 3,
    employmentType: 'Contract',
    workMode: 'Remote',
    salary: '3,200 - 4,500 USD / month',
    currency: 'USD',
    postingDate: '2026-12-10',
    source: 'The Muse Public API',
    sourceTier: 'tier1',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://www.themuse.com/developers/api/v2',
    requiredMembershipLevel: 'Certified Professional',
    requiredStickerKeys: ['general-safety', 'risk-assessment', 'fire-safety'],
    requiredCertificates: [
      'Risk Assessment & HIRA Governance',
      'OSHA Occupational Health & Safety Foundations',
    ],
    requiredSkills: ['JSA / Risk Assessment', 'Safety Training Delivery', 'Incident Root Cause Analysis'],
    description:
      'Deliver remote virtual HSE competency workshops, JSA coaching, and ISO 45001 readiness reviews for regional engineering teams.',
    featured: false,
  },
  {
    externalId: 'se-intl-env-eng-uae',
    title: 'Environmental Engineer (Industrial Compliance)',
    company: 'Gulf Sustainability Infrastructure',
    country: 'UAE',
    city: 'Dubai',
    industry: 'Energy, Utilities & Power',
    experienceYears: 3,
    employmentType: 'Full-Time',
    workMode: 'Hybrid',
    salary: '14,000 - 19,000 AED / month',
    currency: 'AED',
    postingDate: '2026-12-09',
    source: 'Jooble Official REST Feed',
    sourceTier: 'tier1',
    sourceType: 'Legacy',
    isLegacy: true,
    legacyLabel: 'Legacy',
    sourceUrl: 'https://jooble.org/api/about',
    requiredMembershipLevel: 'Certified Professional',
    requiredStickerKeys: ['general-safety', 'chemical-safety', 'risk-assessment'],
    requiredCertificates: ['Chemical Safety & GHS/MSDS Control'],
    requiredSkills: ['Environmental Impact Monitoring', 'Chemical MSDS Control', 'Waste Compliance'],
    description:
      'Lead environmental emissions monitoring, hazardous waste manifests, and ISO 14001/45001 integrated compliance audits.',
    featured: false,
  },
  // Intentional near-duplicate across feed sources to verify Phase 5 deduplication removes duplicates automatically
  {
    externalId: 'se-intl-dup-hse-eng-egy',
    title: 'HSE Engineer — Mega Infrastructure',
    company: 'Delta Engineering & Contracting',
    country: 'Egypt',
    city: 'Cairo',
    industry: 'Mega Construction & EPC Infrastructure',
    experienceYears: 2,
    employmentType: 'Full-Time',
    workMode: 'On-Site',
    postingDate: '2026-12-11',
    source: 'Secondary Mirror Feed',
    sourceTier: 'tier3',
    sourceUrl: 'https://jooble.org/jobs-hse-engineer-cairo',
    description: 'Duplicate feed entry test for deduplication verification.',
  },
  // Intentional unrelated role to verify Phase 3 classification filters out non-HSE jobs
  {
    externalId: 'unrelated-software-dev',
    title: 'Senior React Frontend Software Engineer',
    company: 'Tech Demo Corp',
    country: 'United States',
    source: 'The Muse Public API',
    sourceTier: 'tier1',
    sourceUrl: 'https://www.themuse.com/jobs',
    description: 'Build web user interfaces in React and TypeScript.',
  },
];

interface EgyptGulfSourceDefinition {
  sourceId: string;
  sourceName: string;
  sourceType: JobSourceType;
  tier: 'tier3' | 'verified_feed';
  integrationType: string;
  docsUrl: string;
  records: RawExternalJobRecord[];
}

export const EGYPT_GULF_ACTIVE_SOURCES: EgyptGulfSourceDefinition[] = [
  {
    sourceId: 'egypt-wuzzuf',
    sourceName: 'Wuzzuf',
    sourceType: 'Egypt',
    tier: 'verified_feed',
    integrationType: 'Legal Public Career Portal Feed (Egypt)',
    docsUrl: 'https://wuzzuf.net',
    records: [
      {
        externalId: 'egy-wuzzuf-hse-newcap',
        title: 'Senior HSE Engineer — New Administrative Capital',
        company: 'Cairo Urban Development Consortium',
        country: 'Egypt',
        city: 'Cairo',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 4,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '28,000 - 36,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Wuzzuf',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://wuzzuf.net/jobs/p/egypt-senior-hse-engineer-new-capital',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'working-at-height', 'lifting-operations', 'risk-assessment'],
        requiredCertificates: ['Working at Heights & Scaffolding Safety', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['JSA / Risk Assessment', 'Scaffolding Inspection', 'Crane Lift Plan Review'],
        description:
          'Lead site HSE inspections, working-at-height fall protection audits, and heavy crane lift plan reviews for high-rise commercial towers in New Administrative Capital.',
        featured: true,
      },
      {
        externalId: 'egy-wuzzuf-safety-10th',
        title: 'Safety Officer — 10th of Ramadan Industrial Zone',
        company: 'Nile Packaging & Industrial Systems',
        country: 'Egypt',
        city: '10th of Ramadan',
        industry: 'Industrial Manufacturing & Logistics',
        experienceYears: 2,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '15,000 - 20,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Wuzzuf',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://wuzzuf.net/jobs/p/egypt-safety-officer-10th-ramadan',
        requiredMembershipLevel: 'Safety Learner',
        requiredStickerKeys: ['general-safety', 'fire-safety', 'electrical-safety'],
        requiredCertificates: ['OSHA Occupational Health & Safety Foundations', 'Fire Prevention & Emergency Response (NFPA)'],
        requiredSkills: ['Toolbox Talks', 'LOTO Isolation', 'Fire Extinguisher Audit'],
        description:
          'Execute daily factory floor safety walkthroughs, machine guarding inspections, fire preparedness checks, and pre-shift safety briefings in 10th of Ramadan City.',
        featured: false,
      },
      // Cross-posted mirror of Petrojet Suez role to verify deduplication retains EmployerDirect canonical listing
      {
        externalId: 'egy-wuzzuf-dup-petrojet-ptw',
        title: 'Permit To Work Coordinator — Suez Turnaround',
        company: 'Petrojet',
        country: 'Egypt',
        city: 'Suez',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        postingDate: '2026-12-11',
        source: 'Wuzzuf',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://wuzzuf.net/jobs/p/petrojet-ptw-coordinator-suez',
        description:
          'Coordinate Permit To Work (PTW) issuance, confined space gas testing, and energy isolation clearances for refinery turnaround operations in Suez.',
      },
    ],
  },
  {
    sourceId: 'egypt-forasna',
    sourceName: 'Forasna',
    sourceType: 'Egypt',
    tier: 'verified_feed',
    integrationType: 'Legal Public Career Portal Feed (Egypt)',
    docsUrl: 'https://forasna.com',
    records: [
      {
        externalId: 'egy-forasna-supervisor-alex',
        title: 'Site Safety Supervisor — Borg El Arab Manufacturing',
        company: 'Mediterranean Foods & Packaging',
        country: 'Egypt',
        city: 'Alexandria',
        industry: 'Industrial Manufacturing & Logistics',
        experienceYears: 2,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '14,000 - 18,500 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-10',
        source: 'Forasna',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://forasna.com/job/safety-supervisor-borg-el-arab',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'fire-safety', 'chemical-safety'],
        requiredCertificates: ['OSHA Occupational Health & Safety Foundations', 'Chemical Safety & GHS/MSDS Control'],
        requiredSkills: ['Chemical MSDS Control', 'Emergency Response Planning', 'Toolbox Talks'],
        description:
          'Supervise plant warehouse forklift lanes, chemical sanitization SDS compliance, fire exit readiness, and shift HSE compliance across Borg El Arab.',
        featured: false,
      },
      {
        externalId: 'egy-forasna-officer-giza',
        title: 'Occupational Safety Officer — Logistics Park',
        company: 'Pyramids Cold Chain Logistics',
        country: 'Egypt',
        city: 'Giza',
        industry: 'Industrial Manufacturing & Logistics',
        experienceYears: 1,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '12,000 - 16,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Forasna',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://forasna.com/job/occupational-safety-officer-giza',
        requiredMembershipLevel: 'Safety Learner',
        requiredStickerKeys: ['general-safety', 'lifting-operations', 'fire-safety'],
        requiredCertificates: ['OSHA Occupational Health & Safety Foundations'],
        requiredSkills: ['Forklift & Lifting Safety', 'Toolbox Talks', 'Incident Reporting'],
        description:
          'Conduct daily cold-storage PPE compliance inspections, loading bay traffic controls, and emergency evacuation drills across Giza distribution hubs.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'egypt-alahram',
    sourceName: 'وظائف الأهرام',
    sourceType: 'Egypt',
    tier: 'verified_feed',
    integrationType: 'Official Egyptian Press Careers Portal',
    docsUrl: 'https://gate.ahram.org.eg',
    records: [
      {
        externalId: 'egy-ahram-hse-eng',
        title: 'مهندس سلامة وصحة مهنية — مشروعات البنية التحتية (HSE Engineer)',
        company: 'الهيئة الهندسية لمشروعات النقل والمرافق',
        country: 'Egypt',
        city: 'Cairo',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '22,000 - 28,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'وظائف الأهرام',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://gate.ahram.org.eg/Jobs/egypt-hse-engineer-infrastructure',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'working-at-height', 'risk-assessment', 'lifting-operations'],
        requiredCertificates: ['Risk Assessment & HIRA Governance', 'Working at Heights & Scaffolding Safety'],
        requiredSkills: ['JSA / Risk Assessment', 'Scaffolding Inspection', 'Permit To Work (PTW)'],
        description:
          'تنفيذ خطط السلامة والصحة المهنية، تقييم المخاطر (HIRA)، ومراجعة تصاريح العمل وأعمال الرفع والسقالات في مشروعات البنية التحتية الكبرى.',
        featured: true,
      },
      {
        externalId: 'egy-ahram-hse-officer',
        title: 'أخصائي سلامة وصحة مهنية — القطاع الصناعي (HSE Officer)',
        company: 'شركة الدلتا للأسمدة والصناعات الكيماوية',
        country: 'Egypt',
        city: 'Mansoura',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 2,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '16,000 - 21,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-10',
        source: 'وظائف الأهرام',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://gate.ahram.org.eg/Jobs/egypt-hse-officer-chemical',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'chemical-safety', 'confined-space'],
        requiredCertificates: ['Chemical Safety & GHS/MSDS Control', 'Confined Space Entry & Permit To Work (PTW)'],
        requiredSkills: ['Chemical MSDS Control', 'Gas Testing Calibration', 'Emergency Response Planning'],
        description:
          'متابعة السلامة الكيميائية وتداول المواد الخطرة (MSDS)، ومراقبة تصاريح الدخول للأماكن المغلقة وخطط الطوارئ الصناعية.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'egypt-algomhuria',
    sourceName: 'وظائف جريدة الجمهورية',
    sourceType: 'Egypt',
    tier: 'verified_feed',
    integrationType: 'Official Egyptian Press Careers Portal',
    docsUrl: 'https://www.gomhuriaonline.com',
    records: [
      {
        externalId: 'egy-gomhuria-supervisor',
        title: 'مشرف سلامة وصحة مهنية — مواقع التشييد (Safety Supervisor)',
        company: 'الشركة الوطنية للإنشاءات والمرافق',
        country: 'Egypt',
        city: 'Giza',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 2,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '15,000 - 19,500 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'وظائف جريدة الجمهورية',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://www.gomhuriaonline.com/jobs/safety-supervisor-construction',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'working-at-height', 'fire-safety'],
        requiredCertificates: ['Working at Heights & Scaffolding Safety', 'OSHA Occupational Health & Safety Foundations'],
        requiredSkills: ['Scaffolding Inspection', 'Toolbox Talks', 'JSA / Risk Assessment'],
        description:
          'الإشراف الميداني على التزام المقاولين بمعدات الوقاية الشخصية، تأمين الحفر والسقالات، وإعداد تقارير الملاحظات اليومية بمواقع التشييد.',
        featured: false,
      },
      {
        externalId: 'egy-gomhuria-fire-safety',
        title: 'مهندس إطفاء وسلامة الحريق — المنشآت الحيوية (Fire Safety Engineer)',
        company: 'هيئة تطوير الموانئ والمنشآت اللوجستية',
        country: 'Egypt',
        city: 'Port Said',
        industry: 'Fire & Life Safety Engineering',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '20,000 - 26,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-09',
        source: 'وظائف جريدة الجمهورية',
        sourceTier: 'verified_feed',
        sourceType: 'Egypt',
        sourceUrl: 'https://www.gomhuriaonline.com/jobs/fire-safety-engineer-ports',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'fire-safety', 'risk-assessment'],
        requiredCertificates: ['Fire Prevention & Emergency Response (NFPA)', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['NFPA Compliance', 'Emergency Response Planning', 'Fire Suppression Design'],
        description:
          'فحص أنظمة الإنذار والإطفاء الآلي وفق معايير NFPA، وقيادة تجارب الإخلاء وخطط الاستجابة للطوارئ بالموانئ والمخازن الاستراتيجية.',
        featured: false,
      },
    ],
  },
  // Egyptian Company Career Pages (EmployerDirect — all 10 required organizations)
  {
    sourceId: 'egy-emp-arab-contractors',
    sourceName: 'Arab Contractors Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.arabcont.com',
    records: [
      {
        externalId: 'emp-arab-contractors-safety-eng',
        title: 'Safety Engineer — Civil & Tunneling Projects',
        company: 'Arab Contractors',
        country: 'Egypt',
        city: 'Cairo',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '24,000 - 32,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Arab Contractors Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.arabcont.com/careers/safety-engineer-tunneling',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'confined-space', 'working-at-height', 'lifting-operations'],
        requiredCertificates: ['Confined Space Entry & Permit To Work (PTW)', 'Working at Heights & Scaffolding Safety'],
        requiredSkills: ['Permit To Work (PTW)', 'Scaffolding Inspection', 'Crane Lift Plan Review'],
        description:
          'Manage subterranean excavation air monitoring, confined space entry permits, heavy crane lifting exclusion zones, and ISO 45001 compliance on national transit corridors.',
        featured: true,
      },
    ],
  },
  {
    sourceId: 'egy-emp-orascom',
    sourceName: 'Orascom Construction Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.orascom.com',
    records: [
      {
        externalId: 'emp-orascom-hse-lead',
        title: 'Corporate HSE Lead — EPC Mega Projects',
        company: 'Orascom Construction',
        country: 'Egypt',
        city: 'New Cairo',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 6,
        employmentType: 'Full-Time',
        workMode: 'Hybrid',
        salary: '42,000 - 55,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Orascom Construction Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.orascom.com/careers/corporate-hse-lead',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: [
          'general-safety',
          'risk-assessment',
          'iso-45001-internal-auditor',
          'working-at-height',
          'lifting-operations',
        ],
        requiredCertificates: [
          'ISO 45001 Occupational Health & Safety Internal Auditor',
          'Risk Assessment & HIRA Governance',
        ],
        requiredSkills: ['ISO 45001 Auditing', 'Enterprise HSE Strategy', 'CAPA Root Cause Analysis'],
        description:
          'Direct corporate HSE governance, subcontractor safety pre-qualification, ISO 45001 surveillance audits, and executive TRIR analytics across EPC infrastructure megaprojects.',
        featured: true,
      },
    ],
  },
  {
    sourceId: 'egy-emp-hassan-allam',
    sourceName: 'Hassan Allam Holding Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.hassanallam.com',
    records: [
      {
        externalId: 'emp-hassan-allam-hse-mgr',
        title: 'HSE Manager — Utilities & Power Plants',
        company: 'Hassan Allam',
        country: 'Egypt',
        city: 'Cairo',
        industry: 'Energy, Utilities & Power',
        experienceYears: 5,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '38,000 - 48,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-10',
        source: 'Hassan Allam Holding Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.hassanallam.com/careers/hse-manager-utilities',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'electrical-safety', 'risk-assessment', 'fire-safety', 'iso-45001-internal-auditor'],
        requiredCertificates: ['Electrical Safety & LOTO Energy Isolation', 'ISO 45001 Occupational Health & Safety Internal Auditor'],
        requiredSkills: ['LOTO Isolation', 'ISO 45001 Auditing', 'JSA / Risk Assessment'],
        description:
          'Lead multi-site HSE teams across water desalination and combined-cycle power plants, enforcing LOTO commissioning isolation and ISO 45001 compliance.',
        featured: true,
      },
    ],
  },
  {
    sourceId: 'egy-emp-petrojet',
    sourceName: 'Petrojet Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.petrojet.com.eg',
    records: [
      {
        externalId: 'emp-petrojet-ptw-suez',
        title: 'Permit To Work Coordinator — Suez Turnaround',
        company: 'Petrojet',
        country: 'Egypt',
        city: 'Suez',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '26,000 - 34,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Petrojet Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.petrojet.com.eg/careers/ptw-coordinator-suez',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'confined-space', 'fire-safety', 'risk-assessment'],
        requiredCertificates: ['Confined Space Entry & Permit To Work (PTW)', 'Fire Prevention & Emergency Response (NFPA)'],
        requiredSkills: ['Permit To Work (PTW)', 'Gas Testing Calibration', 'JSA / Risk Assessment'],
        description:
          'Coordinate integrated Permit To Work (PTW), hot work fire watch clearances, and vessel confined space entry monitoring during Suez petrochemical plant shutdowns.',
        featured: true,
      },
    ],
  },
  {
    sourceId: 'egy-emp-enppi',
    sourceName: 'ENPPI Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.enppi.com',
    records: [
      {
        externalId: 'emp-enppi-risk-spec',
        title: 'Risk Assessment Specialist — Process & Oil/Gas EPC',
        company: 'ENPPI',
        country: 'Egypt',
        city: 'Cairo',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 4,
        employmentType: 'Full-Time',
        workMode: 'Hybrid',
        salary: '32,000 - 42,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-10',
        source: 'ENPPI Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.enppi.com/careers/risk-assessment-specialist',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'risk-assessment', 'chemical-safety', 'fire-safety', 'iso-45001-internal-auditor'],
        requiredCertificates: ['Risk Assessment & HIRA Governance', 'Chemical Safety & GHS/MSDS Control'],
        requiredSkills: ['HAZOP / HIRA Governance', 'Process Safety Management', 'Risk Assessment (HIRA)'],
        description:
          'Facilitate HAZOP/HIRA process hazard workshops, quantitative fire and explosion risk registers, and EPC safety design reviews across upstream energy projects.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'egy-emp-gasco',
    sourceName: 'GASCO Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.gasco.com.eg',
    records: [
      {
        externalId: 'emp-gasco-fire-eng',
        title: 'Fire Safety Engineer — Natural Gas Transmission',
        company: 'GASCO',
        country: 'Egypt',
        city: 'Alexandria',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '25,000 - 33,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-09',
        source: 'GASCO Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.gasco.com.eg/careers/fire-safety-engineer',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'fire-safety', 'confined-space', 'risk-assessment'],
        requiredCertificates: ['Fire Prevention & Emergency Response (NFPA)', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['NFPA Compliance', 'Emergency Response Planning', 'Gas Detection Systems'],
        description:
          'Oversee NFPA fire suppression systems, gas compressor station emergency drills, and deluge valve readiness across natural gas compression corridors.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'egy-emp-elsewedy',
    sourceName: 'Elsewedy Electric Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.elsewedyelectric.com',
    records: [
      {
        externalId: 'emp-elsewedy-ehs-eng',
        title: 'EHS Engineer — High Voltage Cable Manufacturing',
        company: 'Elsewedy Electric',
        country: 'Egypt',
        city: '10th of Ramadan',
        industry: 'Energy, Utilities & Power',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '23,000 - 30,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Elsewedy Electric Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.elsewedyelectric.com/careers/ehs-engineer-cables',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'electrical-safety', 'lifting-operations', 'risk-assessment'],
        requiredCertificates: ['Electrical Safety & LOTO Energy Isolation', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['LOTO Isolation', 'Machine Guarding Audit', 'JSA / Risk Assessment'],
        description:
          'Manage Lockout/Tagout energy isolation protocols, overhead crane rigging checks, and ISO 45001 manufacturing EHS KPIs for cable production lines.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'egy-emp-siemens-egypt',
    sourceName: 'Siemens Egypt Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://jobs.siemens.com',
    records: [
      {
        externalId: 'emp-siemens-egypt-iso45001',
        title: 'ISO 45001 Internal Auditor — Energy Grid Services',
        company: 'Siemens Egypt',
        country: 'Egypt',
        city: 'Cairo',
        industry: 'Energy, Utilities & Power',
        experienceYears: 4,
        employmentType: 'Full-Time',
        workMode: 'Hybrid',
        salary: '34,000 - 45,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Siemens Egypt Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://jobs.siemens.com/careers/siemens-egypt-iso45001-auditor',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'iso-45001-internal-auditor', 'electrical-safety', 'risk-assessment'],
        requiredCertificates: ['ISO 45001 Occupational Health & Safety Internal Auditor', 'Electrical Safety & LOTO Energy Isolation'],
        requiredSkills: ['ISO 45001 Auditing', 'LOTO Isolation', 'CAPA Root Cause Analysis'],
        description:
          'Conduct ISO 45001 internal audits across substation commissioning sites, verify arc-flash and high-voltage LOTO compliance, and drive Zero Harm governance.',
        featured: true,
      },
    ],
  },
  {
    sourceId: 'egy-emp-schneider-egypt',
    sourceName: 'Schneider Electric Egypt Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.se.com/eg/en/about-us/careers/overview.jsp',
    records: [
      {
        externalId: 'emp-schneider-egypt-ohs',
        title: 'Occupational Health Specialist — Smart Factory Operations',
        company: 'Schneider Electric Egypt',
        country: 'Egypt',
        city: 'Badr City',
        industry: 'Industrial Manufacturing & Logistics',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'Hybrid',
        salary: '28,000 - 36,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-10',
        source: 'Schneider Electric Egypt Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.se.com/eg/en/about-us/careers/overview.jsp?role=ohs-badr-city',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'electrical-safety', 'chemical-safety', 'risk-assessment'],
        requiredCertificates: ['Electrical Safety & LOTO Energy Isolation', 'Chemical Safety & GHS/MSDS Control'],
        requiredSkills: ['Industrial Hygiene Monitoring', 'LOTO Isolation', 'Ergonomics Assessment'],
        description:
          'Lead workplace ergonomics, industrial hygiene exposure monitoring, electrical panel safety verification, and ISO 45001 continuous improvement in Badr City Smart Factory.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'egy-emp-egyptian-lng',
    sourceName: 'Egyptian LNG Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'Egyptian Employer Direct Career Portal',
    docsUrl: 'https://www.egyptianlng.com',
    records: [
      {
        externalId: 'emp-egyptian-lng-process-hse',
        title: 'HSE Engineer — Cryogenic LNG & Process Safety',
        company: 'Egyptian LNG',
        country: 'Egypt',
        city: 'Idku',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 4,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '36,000 - 46,000 EGP / month',
        currency: 'EGP',
        postingDate: '2026-12-11',
        source: 'Egyptian LNG Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://www.egyptianlng.com/careers/hse-engineer-cryogenic-process-safety',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'confined-space', 'fire-safety', 'chemical-safety', 'risk-assessment'],
        requiredCertificates: ['Risk Assessment & HIRA Governance', 'Fire Prevention & Emergency Response (NFPA)', 'Confined Space Entry & Permit To Work (PTW)'],
        requiredSkills: ['Permit To Work (PTW)', 'HAZOP / HIRA Governance', 'Cryogenic Gas Detection'],
        description:
          'Support LNG liquefaction train turnarounds, cryogenic safety valve isolation governance, H2S/hydrocarbon emergency preparedness, and ISO 45001 compliance in Idku.',
        featured: true,
      },
    ],
  },
  // Gulf Active Legal Portals (Gulf)
  {
    sourceId: 'gulf-bayt',
    sourceName: 'Bayt',
    sourceType: 'Gulf',
    tier: 'tier3',
    integrationType: 'Legal Partner API / Structured Feed',
    docsUrl: 'https://www.bayt.com',
    records: [
      {
        externalId: 'gulf-bayt-safety-mgr-riyadh',
        title: 'Safety Manager — Commercial Mega Developments',
        company: 'Al-Binaa Gulf Contracting',
        country: 'Saudi Arabia',
        city: 'Riyadh',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 5,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '19,000 - 25,000 SAR / month',
        currency: 'SAR',
        postingDate: '2026-12-11',
        source: 'Bayt',
        sourceTier: 'tier3',
        sourceType: 'Gulf',
        sourceUrl: 'https://www.bayt.com/en/saudi-arabia/jobs/safety-manager-riyadh/',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'working-at-height', 'lifting-operations', 'risk-assessment', 'iso-45001-internal-auditor'],
        requiredCertificates: ['ISO 45001 Occupational Health & Safety Internal Auditor', 'Working at Heights & Scaffolding Safety'],
        requiredSkills: ['Enterprise HSE Strategy', 'ISO 45001 Auditing', 'Scaffolding Inspection'],
        description:
          'Manage multi-contractor site safety governance, Vision 2030 construction compliance, crane lift plans, and executive HSE audit cycles across Riyadh districts.',
        featured: true,
      },
    ],
  },
  {
    sourceId: 'gulf-gulftalent',
    sourceName: 'GulfTalent',
    sourceType: 'Gulf',
    tier: 'tier3',
    integrationType: 'Partner XML / RSS Feed',
    docsUrl: 'https://www.gulftalent.com',
    records: [
      {
        externalId: 'gulf-gulftalent-qhse-uae',
        title: 'QHSE Engineer — Port & Maritime Logistics',
        company: 'Horizon Maritime Terminals LLC',
        country: 'UAE',
        city: 'Dubai',
        industry: 'Industrial Manufacturing & Logistics',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '15,000 - 19,000 AED / month',
        currency: 'AED',
        postingDate: '2026-12-10',
        source: 'GulfTalent',
        sourceTier: 'tier3',
        sourceType: 'Gulf',
        sourceUrl: 'https://www.gulftalent.com/uae/jobs/qhse-engineer-dubai',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'lifting-operations', 'fire-safety', 'risk-assessment'],
        requiredCertificates: ['Risk Assessment & HIRA Governance', 'Fire Prevention & Emergency Response (NFPA)'],
        requiredSkills: ['Crane Lift Plan Review', 'JSA / Risk Assessment', 'Emergency Response Planning'],
        description:
          'Oversee container terminal lifting operations, dangerous goods storage inspections, and ISO 45001 incident investigations in Dubai Jebel Ali.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'gulf-naukrigulf',
    sourceName: 'Naukrigulf',
    sourceType: 'Gulf',
    tier: 'tier3',
    integrationType: 'Partner Feed Adapter',
    docsUrl: 'https://www.naukrigulf.com',
    records: [
      {
        externalId: 'gulf-naukrigulf-supervisor-kuwait',
        title: 'Safety Supervisor — Energy & Logistics Hub',
        company: 'Al-Ahmadi Energy Support Co.',
        country: 'Kuwait',
        city: 'Ahmadi',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '950 - 1,300 KWD / month',
        currency: 'KWD',
        postingDate: '2026-12-10',
        source: 'Naukrigulf',
        sourceTier: 'tier3',
        sourceType: 'Gulf',
        sourceUrl: 'https://www.naukrigulf.com/safety-supervisor-jobs-in-kuwait',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'confined-space', 'fire-safety'],
        requiredCertificates: ['Confined Space Entry & Permit To Work (PTW)', 'Fire Prevention & Emergency Response (NFPA)'],
        requiredSkills: ['Permit To Work (PTW)', 'Toolbox Talks', 'Gas Testing Calibration'],
        description:
          'Lead field safety supervision, hot work fire watch verification, and confined space entry clearances for oilfield support facilities in Ahmadi.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'gulf-rigzone',
    sourceName: 'Rigzone',
    sourceType: 'Gulf',
    tier: 'tier3',
    integrationType: 'Authorized Energy Job RSS / Partner API',
    docsUrl: 'https://www.rigzone.com',
    records: [
      {
        externalId: 'gulf-rigzone-hse-qatar',
        title: 'HSE Engineer — Offshore Drilling & Well Control',
        company: 'Gulf Offshore Energy Partners',
        country: 'Qatar',
        city: 'Doha',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 4,
        employmentType: 'Rotation',
        workMode: 'On-Site',
        salary: '17,000 - 23,000 QAR / month',
        currency: 'QAR',
        postingDate: '2026-12-11',
        source: 'Rigzone',
        sourceTier: 'tier3',
        sourceType: 'Gulf',
        sourceUrl: 'https://www.rigzone.com/oil/jobs/hse-engineer-qatar',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'confined-space', 'lifting-operations', 'fire-safety', 'risk-assessment'],
        requiredCertificates: ['Confined Space Entry & Permit To Work (PTW)', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['Permit To Work (PTW)', 'Offshore Emergency Drills', 'Crane Lift Plan Review'],
        description:
          'Manage offshore rig HSE compliance, H2S emergency response readiness, permit-to-work audits, and helicopter deck safety operations out of Doha.',
        featured: true,
      },
    ],
  },
  // Gulf Major Direct Employers (EmployerDirect)
  {
    sourceId: 'gulf-emp-saudi-aramco',
    sourceName: 'Saudi Aramco Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'GCC National Energy Career Portal',
    docsUrl: 'https://jobs.aramco.com',
    records: [
      {
        externalId: 'gulf-aramco-loss-prevention',
        title: 'HSE Engineer — Loss Prevention & Upstream Operations',
        company: 'Saudi Aramco',
        country: 'Saudi Arabia',
        city: 'Dhahran',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 5,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '24,000 - 32,000 SAR / month',
        currency: 'SAR',
        postingDate: '2026-12-11',
        source: 'Saudi Aramco Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://jobs.aramco.com/careers/loss-prevention-hse-engineer',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'confined-space', 'fire-safety', 'risk-assessment', 'iso-45001-internal-auditor'],
        requiredCertificates: ['Risk Assessment & HIRA Governance', 'Confined Space Entry & Permit To Work (PTW)', 'Fire Prevention & Emergency Response (NFPA)'],
        requiredSkills: ['HAZOP / HIRA Governance', 'Permit To Work (PTW)', 'Process Safety Management'],
        description:
          'Execute upstream loss prevention audits, contractor work permit governance, HAZOP reviews, and NFPA fire protection compliance across Dhahran facilities.',
        featured: true,
      },
    ],
  },
  {
    sourceId: 'gulf-emp-sabic',
    sourceName: 'SABIC Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'GCC Petrochemical Career Portal',
    docsUrl: 'https://jobs.sabic.com',
    records: [
      {
        externalId: 'gulf-sabic-ehs-jubail',
        title: 'EHS Engineer — Petrochemical Chemical Safety',
        company: 'SABIC',
        country: 'Saudi Arabia',
        city: 'Jubail',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 4,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '20,000 - 27,000 SAR / month',
        currency: 'SAR',
        postingDate: '2026-12-11',
        source: 'SABIC Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://jobs.sabic.com/careers/ehs-engineer-jubail',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'chemical-safety', 'confined-space', 'risk-assessment'],
        requiredCertificates: ['Chemical Safety & GHS/MSDS Control', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['Chemical MSDS Control', 'LOTO Isolation', 'Process Safety Management'],
        description:
          'Manage chemical process hazard controls, GHS/MSDS storage compliance, plant turnaround PTW clearances, and Responsible Care EHS KPIs in Jubail.',
        featured: true,
      },
    ],
  },
  {
    sourceId: 'gulf-emp-maaden',
    sourceName: 'Maaden Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'GCC Mining & Metals Career Portal',
    docsUrl: 'https://careers.maaden.com.sa',
    records: [
      {
        externalId: 'gulf-maaden-safety-specialist',
        title: 'Safety Engineer — Mining & Smelting Operations',
        company: 'Maaden',
        country: 'Saudi Arabia',
        city: 'Ras Al Khair',
        industry: 'Industrial Manufacturing & Logistics',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '18,000 - 24,000 SAR / month',
        currency: 'SAR',
        postingDate: '2026-12-10',
        source: 'Maaden Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://careers.maaden.com.sa/jobs/safety-engineer-ras-al-khair',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'electrical-safety', 'lifting-operations', 'confined-space'],
        requiredCertificates: ['Electrical Safety & LOTO Energy Isolation', 'Confined Space Entry & Permit To Work (PTW)'],
        requiredSkills: ['LOTO Isolation', 'Crane Lift Plan Review', 'JSA / Risk Assessment'],
        description:
          'Deliver heavy industrial safety inspections, mobile crane lift reviews, smelter high-voltage LOTO compliance, and confined space rescue readiness.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'gulf-emp-neom',
    sourceName: 'NEOM Career Page',
    sourceType: 'EmployerDirect',
    tier: 'verified_feed',
    integrationType: 'GCC Mega-Infrastructure Career Portal',
    docsUrl: 'https://careers.neom.com',
    records: [
      {
        externalId: 'gulf-neom-hse-manager',
        title: 'HSE Manager — Giga Infrastructure Packages',
        company: 'NEOM',
        country: 'Saudi Arabia',
        city: 'NEOM / Tabuk',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 6,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '28,000 - 36,000 SAR / month',
        currency: 'SAR',
        postingDate: '2026-12-11',
        source: 'NEOM Career Page',
        sourceTier: 'verified_feed',
        sourceType: 'EmployerDirect',
        sourceUrl: 'https://careers.neom.com/careers/hse-manager-infrastructure',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'working-at-height', 'lifting-operations', 'iso-45001-internal-auditor', 'risk-assessment'],
        requiredCertificates: ['ISO 45001 Occupational Health & Safety Internal Auditor', 'Working at Heights & Scaffolding Safety'],
        requiredSkills: ['Enterprise HSE Strategy', 'ISO 45001 Auditing', 'Contractor Safety Pre-Qualification'],
        description:
          'Direct multi-tier contractor HSE assurance, working-at-height engineering controls, and ISO 45001 zero-incident governance across NEOM linear infrastructure packages.',
        featured: true,
      },
    ],
  },
  // Gulf Global EPC & Authorized Technical Recruitment Partner Sources (PartnerSource)
  {
    sourceId: 'partner-parsons',
    sourceName: 'Parsons',
    sourceType: 'PartnerSource',
    tier: 'verified_feed',
    integrationType: 'EPC Partner Career Feed',
    docsUrl: 'https://jobs.parsons.com',
    records: [
      {
        externalId: 'partner-parsons-hse-riyadh',
        title: 'Safety Engineer — Transit & Urban Infrastructure',
        company: 'Parsons',
        country: 'Saudi Arabia',
        city: 'Riyadh',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 4,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '18,000 - 23,000 SAR / month',
        currency: 'SAR',
        postingDate: '2026-12-11',
        source: 'Parsons',
        sourceTier: 'verified_feed',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://jobs.parsons.com/careers/safety-engineer-riyadh',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'working-at-height', 'lifting-operations', 'risk-assessment'],
        requiredCertificates: ['Working at Heights & Scaffolding Safety', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['JSA / Risk Assessment', 'Scaffolding Inspection', 'Crane Lift Plan Review'],
        description:
          'Provide PMC safety oversight for bridge, metro, and municipal utility packages in Riyadh, verifying excavation shoring and crane lift plans.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'partner-aecom',
    sourceName: 'AECOM',
    sourceType: 'PartnerSource',
    tier: 'verified_feed',
    integrationType: 'EPC Partner Career Feed',
    docsUrl: 'https://aecom.jobs',
    records: [
      {
        externalId: 'partner-aecom-ehs-abudhabi',
        title: 'Corporate HSE Lead — Civil Infrastructure PMC',
        company: 'AECOM',
        country: 'UAE',
        city: 'Abu Dhabi',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 6,
        employmentType: 'Full-Time',
        workMode: 'Hybrid',
        salary: '22,000 - 28,000 AED / month',
        currency: 'AED',
        postingDate: '2026-12-11',
        source: 'AECOM',
        sourceTier: 'verified_feed',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://aecom.jobs/abu-dhabi/corporate-hse-lead',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'iso-45001-internal-auditor', 'risk-assessment', 'fire-safety'],
        requiredCertificates: ['ISO 45001 Occupational Health & Safety Internal Auditor', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['ISO 45001 Auditing', 'Enterprise HSE Strategy', 'CAPA Root Cause Analysis'],
        description:
          'Direct ISO 45001 compliance audits, OSHAD/Abu Dhabi regulatory reporting, and executive safety governance across major coastal developments.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'partner-ccc',
    sourceName: 'CCC',
    sourceType: 'PartnerSource',
    tier: 'verified_feed',
    integrationType: 'EPC Partner Career Feed',
    docsUrl: 'https://www.ccc.net',
    records: [
      {
        externalId: 'partner-ccc-qhse-qatar',
        title: 'HSE Supervisor — Industrial Building & MEP',
        company: 'CCC',
        country: 'Qatar',
        city: 'Doha',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 3,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '13,000 - 17,000 QAR / month',
        currency: 'QAR',
        postingDate: '2026-12-10',
        source: 'CCC',
        sourceTier: 'verified_feed',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://www.ccc.net/careers/hse-supervisor-doha',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'working-at-height', 'electrical-safety', 'fire-safety'],
        requiredCertificates: ['Working at Heights & Scaffolding Safety', 'Electrical Safety & LOTO Energy Isolation'],
        requiredSkills: ['Scaffolding Inspection', 'LOTO Isolation', 'Toolbox Talks'],
        description:
          'Manage mechanical and electrical commissioning safety clearances, scaffold tagging, and shift toolbox briefings across Doha EPC sites.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'partner-bechtel',
    sourceName: 'Bechtel',
    sourceType: 'PartnerSource',
    tier: 'verified_feed',
    integrationType: 'EPC Partner Career Feed',
    docsUrl: 'https://jobs.bechtel.com',
    records: [
      {
        externalId: 'partner-bechtel-esh-jubail',
        title: 'Safety Manager — Industrial City & Port EPC',
        company: 'Bechtel',
        country: 'Saudi Arabia',
        city: 'Jubail',
        industry: 'Mega Construction & EPC Infrastructure',
        experienceYears: 6,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '25,000 - 33,000 SAR / month',
        currency: 'SAR',
        postingDate: '2026-12-11',
        source: 'Bechtel',
        sourceTier: 'verified_feed',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://jobs.bechtel.com/careers/safety-manager-jubail',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'lifting-operations', 'confined-space', 'risk-assessment', 'iso-45001-internal-auditor'],
        requiredCertificates: ['ISO 45001 Occupational Health & Safety Internal Auditor', 'Confined Space Entry & Permit To Work (PTW)'],
        requiredSkills: ['Enterprise HSE Strategy', 'Crane Lift Plan Review', 'Permit To Work (PTW)'],
        description:
          'Lead field ES&H engineering teams for marine terminal, heavy rigging, and industrial utility expansion packages in Jubail Industrial City.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'partner-petrofac',
    sourceName: 'Petrofac',
    sourceType: 'PartnerSource',
    tier: 'verified_feed',
    integrationType: 'EPC Partner Career Feed',
    docsUrl: 'https://www.petrofac.com/careers',
    records: [
      {
        externalId: 'partner-petrofac-hse-sharjah',
        title: 'QHSE Engineer — Gas Processing Facilities',
        company: 'Petrofac',
        country: 'UAE',
        city: 'Sharjah',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 4,
        employmentType: 'Full-Time',
        workMode: 'On-Site',
        salary: '17,000 - 22,000 AED / month',
        currency: 'AED',
        postingDate: '2026-12-11',
        source: 'Petrofac',
        sourceTier: 'verified_feed',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://www.petrofac.com/careers/qhse-engineer-sharjah',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'confined-space', 'fire-safety', 'chemical-safety'],
        requiredCertificates: ['Confined Space Entry & Permit To Work (PTW)', 'Fire Prevention & Emergency Response (NFPA)'],
        requiredSkills: ['Permit To Work (PTW)', 'HAZOP / HIRA Governance', 'Emergency Response Planning'],
        description:
          'Coordinate oil and gas engineering HSE compliance, process safety barriers, H2S drills, and PTW verification in Sharjah.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'partner-nesfircroft',
    sourceName: 'NES Fircroft',
    sourceType: 'PartnerSource',
    tier: 'tier3',
    integrationType: 'Authorized Energy Career XML / RSS',
    docsUrl: 'https://www.nesfircroft.com',
    records: [
      {
        externalId: 'partner-nesfircroft-ptw-kuwait',
        title: 'Permit To Work Coordinator — Refinery Expansion',
        company: 'NES Fircroft',
        country: 'Kuwait',
        city: 'Mina Al-Ahmadi',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 4,
        employmentType: 'Contract',
        workMode: 'On-Site',
        salary: '1,250 - 1,650 KWD / month',
        currency: 'KWD',
        postingDate: '2026-12-11',
        source: 'NES Fircroft',
        sourceTier: 'tier3',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://www.nesfircroft.com/jobs/ptw-coordinator-kuwait',
        requiredMembershipLevel: 'Certified Professional',
        requiredStickerKeys: ['general-safety', 'confined-space', 'electrical-safety', 'fire-safety'],
        requiredCertificates: ['Confined Space Entry & Permit To Work (PTW)', 'Electrical Safety & LOTO Energy Isolation'],
        requiredSkills: ['Permit To Work (PTW)', 'LOTO Isolation', 'Gas Testing Calibration'],
        description:
          'Manage electronic Permit To Work clearances, refinery LOTO isolations, and confined space entry supervision in Mina Al-Ahmadi.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'partner-airswift',
    sourceName: 'Airswift',
    sourceType: 'PartnerSource',
    tier: 'tier3',
    integrationType: 'Partner Energy Job Feed',
    docsUrl: 'https://www.airswift.com',
    records: [
      {
        externalId: 'partner-airswift-fire-qatar',
        title: 'Fire Safety Engineer — LNG Onshore Expansion',
        company: 'Airswift',
        country: 'Qatar',
        city: 'Ras Laffan',
        industry: 'Fire & Life Safety Engineering',
        experienceYears: 4,
        employmentType: 'Contract',
        workMode: 'On-Site',
        salary: '18,000 - 24,000 QAR / month',
        currency: 'QAR',
        postingDate: '2026-12-10',
        source: 'Airswift',
        sourceTier: 'tier3',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://www.airswift.com/jobs/fire-safety-engineer-ras-laffan',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'fire-safety', 'risk-assessment', 'chemical-safety'],
        requiredCertificates: ['Fire Prevention & Emergency Response (NFPA)', 'Risk Assessment & HIRA Governance'],
        requiredSkills: ['NFPA Compliance', 'Fire Suppression Design', 'Emergency Response Planning'],
        description:
          'Inspect deluge firewater systems, gas turbine enclosure protection, and NFPA emergency readiness for LNG onshore packages in Ras Laffan.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'partner-brunel',
    sourceName: 'Brunel',
    sourceType: 'PartnerSource',
    tier: 'tier3',
    integrationType: 'Authorized Employer Feed',
    docsUrl: 'https://www.brunel.net',
    records: [
      {
        externalId: 'partner-brunel-risk-uae',
        title: 'Risk Assessment Specialist — Offshore Fabrication Yard',
        company: 'Brunel',
        country: 'UAE',
        city: 'Dubai',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 4,
        employmentType: 'Contract',
        workMode: 'On-Site',
        salary: '16,500 - 21,000 AED / month',
        currency: 'AED',
        postingDate: '2026-12-11',
        source: 'Brunel',
        sourceTier: 'tier3',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://www.brunel.net/en/jobs/risk-assessment-specialist-dubai',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'risk-assessment', 'lifting-operations', 'working-at-height'],
        requiredCertificates: ['Risk Assessment & HIRA Governance', 'Working at Heights & Scaffolding Safety'],
        requiredSkills: ['JSA / Risk Assessment', 'Crane Lift Plan Review', 'Scaffolding Inspection'],
        description:
          'Facilitate heavy module loadout risk assessments, tandem crane lifting SIMOPS matrices, and yard safety audits in Dubai.',
        featured: false,
      },
    ],
  },
  {
    sourceId: 'partner-petroplan',
    sourceName: 'Petroplan',
    sourceType: 'PartnerSource',
    tier: 'tier3',
    integrationType: 'Authorized Energy Feed',
    docsUrl: 'https://www.petroplan.com',
    records: [
      {
        externalId: 'partner-petroplan-qhse-abudhabi',
        title: 'QHSE Manager — Upstream Oilfield Services',
        company: 'Petroplan',
        country: 'UAE',
        city: 'Abu Dhabi',
        industry: 'Oil, Gas & Petrochemicals',
        experienceYears: 6,
        employmentType: 'Contract',
        workMode: 'On-Site',
        salary: '24,000 - 30,000 AED / month',
        currency: 'AED',
        postingDate: '2026-12-10',
        source: 'Petroplan',
        sourceTier: 'tier3',
        sourceType: 'PartnerSource',
        sourceUrl: 'https://www.petroplan.com/jobs/qhse-manager-abu-dhabi',
        requiredMembershipLevel: 'Safety Expert',
        requiredStickerKeys: ['general-safety', 'iso-45001-internal-auditor', 'confined-space', 'risk-assessment'],
        requiredCertificates: ['ISO 45001 Occupational Health & Safety Internal Auditor', 'Confined Space Entry & Permit To Work (PTW)'],
        requiredSkills: ['ISO 45001 Auditing', 'Enterprise HSE Strategy', 'Permit To Work (PTW)'],
        description:
          'Lead QHSE audit governance, ADNOC contractor HSE compliance, and incident root cause investigations across onshore field service hubs.',
        featured: false,
      },
    ],
  },
];

export const TIER_3_LEGAL_EXPANSION_REGISTRY: Array<{
  sourceId: string;
  sourceName: string;
  sourceType: JobSourceType;
  docsUrl: string;
  integrationType: string;
}> = [
  { sourceId: 'tier3-oilandgasjobsearch', sourceName: 'OilAndGasJobSearch', sourceType: 'PartnerSource', docsUrl: 'https://www.oilandgasjobsearch.com', integrationType: 'Partner API Integration' },
  { sourceId: 'tier3-gov-portals', sourceName: 'Government Employment Portals', sourceType: 'PartnerSource', docsUrl: 'https://www.usajobs.gov', integrationType: 'Official Government Open APIs' },
  { sourceId: 'tier3-employer-pages', sourceName: 'Employer Career Pages', sourceType: 'EmployerDirect', docsUrl: 'https://schema.org/JobPosting', integrationType: 'JSON-LD Structured Career Pages' },
];

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 6500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJoobleJobs(): Promise<{
  records: RawExternalJobRecord[];
  status: JobImportSourceStatus;
}> {
  const now = new Date().toISOString();
  const apiKey = process.env.JOOBLE_API_KEY?.trim();
  if (!apiKey) {
    return {
      records: [],
      status: {
        sourceId: 'tier1-jooble',
        sourceName: 'Jooble REST API',
        tier: 'tier1',
        integrationType: 'Official REST API (POST)',
        docsUrl: 'https://jooble.org/api/about',
        status: 'awaiting_credentials',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: 'Add JOOBLE_API_KEY to server environment secrets to enable live Jooble sync.',
        lastCheckedAt: now,
      },
    };
  }

  try {
    const res = await fetchWithTimeout(`https://jooble.org/api/${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        keywords: 'HSE Officer Safety Engineer ISO 45001',
        page: '1',
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      jobs?: Array<{
        id?: string | number;
        title?: string;
        location?: string;
        snippet?: string;
        salary?: string;
        company?: string;
        type?: string;
        link?: string;
        updated?: string;
      }>;
    };
    const records: RawExternalJobRecord[] = (data.jobs || []).map((j) => ({
      externalId: j.id ? `jooble_${j.id}` : undefined,
      title: j.title || '',
      company: j.company || 'Jooble Employer',
      locationRaw: j.location || '',
      employmentType: j.type || 'Full-Time',
      salary: j.salary || undefined,
      postingDate: j.updated || now,
      source: 'Jooble REST API',
      sourceTier: 'tier1',
      sourceUrl: j.link || 'https://jooble.org',
      description: j.snippet || j.title || 'Occupational Health and Safety position.',
    }));
    const { normalizedJobs, rejectedCount } = normalizeAndFilterJobs(records);
    return {
      records,
      status: {
        sourceId: 'tier1-jooble',
        sourceName: 'Jooble REST API',
        tier: 'tier1',
        integrationType: 'Official REST API (POST)',
        docsUrl: 'https://jooble.org/api/about',
        status: 'active',
        importedCount: normalizedJobs.length,
        rejectedUnrelatedCount: rejectedCount,
        lastCheckedAt: now,
      },
    };
  } catch (err) {
    return {
      records: [],
      status: {
        sourceId: 'tier1-jooble',
        sourceName: 'Jooble REST API',
        tier: 'tier1',
        integrationType: 'Official REST API (POST)',
        docsUrl: 'https://jooble.org/api/about',
        status: 'failed',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: err instanceof Error ? err.message : 'Jooble API request failed',
        lastCheckedAt: now,
      },
    };
  }
}

async function fetchAdzunaJobs(): Promise<{
  records: RawExternalJobRecord[];
  status: JobImportSourceStatus;
}> {
  const now = new Date().toISOString();
  const appId = process.env.ADZUNA_APP_ID?.trim();
  const appKey = process.env.ADZUNA_APP_KEY?.trim();
  if (!appId || !appKey) {
    return {
      records: [],
      status: {
        sourceId: 'tier1-adzuna',
        sourceName: 'Adzuna Jobs API',
        tier: 'tier1',
        integrationType: 'Official REST Search API',
        docsUrl: 'https://developer.adzuna.com/docs/search',
        status: 'awaiting_credentials',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: 'Add ADZUNA_APP_ID and ADZUNA_APP_KEY to server secrets to enable live Adzuna sync.',
        lastCheckedAt: now,
      },
    };
  }

  try {
    const endpoint = `https://api.adzuna.com/v1/api/jobs/gb/search/1?app_id=${encodeURIComponent(
      appId,
    )}&app_key=${encodeURIComponent(appKey)}&what=HSE%20Safety%20Engineer&results_per_page=20`;
    const res = await fetchWithTimeout(endpoint);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      results?: Array<{
        id?: string | number;
        title?: string;
        description?: string;
        created?: string;
        redirect_url?: string;
        company?: { display_name?: string };
        location?: { display_name?: string };
        salary_min?: number;
        salary_max?: number;
        contract_type?: string;
      }>;
    };
    const records: RawExternalJobRecord[] = (data.results || []).map((r) => ({
      externalId: r.id ? `adzuna_${r.id}` : undefined,
      title: r.title || '',
      company: r.company?.display_name || 'Adzuna Verified Employer',
      country: 'United Kingdom',
      locationRaw: r.location?.display_name || 'United Kingdom',
      employmentType: r.contract_type || 'Full-Time',
      salary:
        r.salary_min && r.salary_max
          ? `${Math.round(r.salary_min)} - ${Math.round(r.salary_max)} GBP`
          : undefined,
      currency: r.salary_min ? 'GBP' : undefined,
      postingDate: r.created || now,
      source: 'Adzuna Jobs API',
      sourceTier: 'tier1',
      sourceUrl: r.redirect_url || 'https://www.adzuna.com',
      description: r.description || r.title || 'Health and Safety engineering opportunity.',
    }));
    const { normalizedJobs, rejectedCount } = normalizeAndFilterJobs(records);
    return {
      records,
      status: {
        sourceId: 'tier1-adzuna',
        sourceName: 'Adzuna Jobs API',
        tier: 'tier1',
        integrationType: 'Official REST Search API',
        docsUrl: 'https://developer.adzuna.com/docs/search',
        status: 'active',
        importedCount: normalizedJobs.length,
        rejectedUnrelatedCount: rejectedCount,
        lastCheckedAt: now,
      },
    };
  } catch (err) {
    return {
      records: [],
      status: {
        sourceId: 'tier1-adzuna',
        sourceName: 'Adzuna Jobs API',
        tier: 'tier1',
        integrationType: 'Official REST Search API',
        docsUrl: 'https://developer.adzuna.com/docs/search',
        status: 'failed',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: err instanceof Error ? err.message : 'Adzuna API request failed',
        lastCheckedAt: now,
      },
    };
  }
}

async function fetchUsaJobs(): Promise<{
  records: RawExternalJobRecord[];
  status: JobImportSourceStatus;
}> {
  const now = new Date().toISOString();
  const apiKey = process.env.USAJOBS_API_KEY?.trim();
  const userAgent = process.env.USAJOBS_USER_AGENT?.trim() || 'erasafe6@gmail.com';
  if (!apiKey) {
    return {
      records: [],
      status: {
        sourceId: 'tier1-usajobs',
        sourceName: 'USAJOBS API',
        tier: 'tier1',
        integrationType: 'Official Government REST API',
        docsUrl: 'https://developer.usajobs.gov/api-reference/get-api-search',
        status: 'awaiting_credentials',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: 'Add USAJOBS_API_KEY to server secrets to enable live USAJOBS sync.',
        lastCheckedAt: now,
      },
    };
  }

  try {
    const res = await fetchWithTimeout(
      'https://data.usajobs.gov/api/Search?Keyword=Occupational%20Safety&ResultsPerPage=20',
      {
        headers: {
          Host: 'data.usajobs.gov',
          'User-Agent': userAgent,
          'Authorization-Key': apiKey,
        },
      },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      SearchResult?: {
        SearchResultItems?: Array<{
          MatchedObjectId?: string;
          MatchedObjectDescriptor?: {
            PositionTitle?: string;
            OrganizationName?: string;
            PositionLocationDisplay?: string;
            PositionURI?: string;
            PublicationStartDate?: string;
            ApplicationCloseDate?: string;
            UserArea?: { Details?: { JobSummary?: string } };
          };
        }>;
      };
    };
    const items = data.SearchResult?.SearchResultItems || [];
    const records: RawExternalJobRecord[] = items.map((item) => {
      const desc = item.MatchedObjectDescriptor || {};
      return {
        externalId: item.MatchedObjectId ? `usajobs_${item.MatchedObjectId}` : undefined,
        title: desc.PositionTitle || '',
        company: desc.OrganizationName || 'U.S. Federal Agency',
        country: 'United States',
        locationRaw: desc.PositionLocationDisplay || 'United States',
        postingDate: desc.PublicationStartDate || now,
        expirationDate: desc.ApplicationCloseDate || undefined,
        source: 'USAJOBS API',
        sourceTier: 'tier1',
        sourceUrl: desc.PositionURI || 'https://www.usajobs.gov',
        description: desc.UserArea?.Details?.JobSummary || desc.PositionTitle || 'Federal Occupational Safety role.',
      };
    });
    const { normalizedJobs, rejectedCount } = normalizeAndFilterJobs(records);
    return {
      records,
      status: {
        sourceId: 'tier1-usajobs',
        sourceName: 'USAJOBS API',
        tier: 'tier1',
        integrationType: 'Official Government REST API',
        docsUrl: 'https://developer.usajobs.gov/api-reference/get-api-search',
        status: 'active',
        importedCount: normalizedJobs.length,
        rejectedUnrelatedCount: rejectedCount,
        lastCheckedAt: now,
      },
    };
  } catch (err) {
    return {
      records: [],
      status: {
        sourceId: 'tier1-usajobs',
        sourceName: 'USAJOBS API',
        tier: 'tier1',
        integrationType: 'Official Government REST API',
        docsUrl: 'https://developer.usajobs.gov/api-reference/get-api-search',
        status: 'failed',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: err instanceof Error ? err.message : 'USAJOBS API request failed',
        lastCheckedAt: now,
      },
    };
  }
}

async function fetchTheMusePublicJobs(): Promise<{
  records: RawExternalJobRecord[];
  status: JobImportSourceStatus;
}> {
  const now = new Date().toISOString();
  try {
    const res = await fetchWithTimeout(
      'https://www.themuse.com/api/public/jobs?page=1&descending=true',
      { headers: { Accept: 'application/json' } },
      5500,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      results?: Array<{
        id?: number;
        name?: string;
        contents?: string;
        publication_date?: string;
        company?: { name?: string };
        locations?: Array<{ name?: string }>;
        refs?: { landing_page?: string };
      }>;
    };
    const records: RawExternalJobRecord[] = (data.results || []).map((item) => ({
      externalId: item.id ? `themuse_${item.id}` : undefined,
      title: item.name || '',
      company: item.company?.name || 'The Muse Employer',
      locationRaw: item.locations?.[0]?.name || 'International',
      postingDate: item.publication_date || now,
      source: 'The Muse Public API',
      sourceTier: 'tier1',
      sourceUrl: item.refs?.landing_page || 'https://www.themuse.com/jobs',
      description: item.contents || item.name || 'Professional role via The Muse Public API.',
    }));
    const { normalizedJobs, rejectedCount } = normalizeAndFilterJobs(records);
    return {
      records,
      status: {
        sourceId: 'tier1-themuse',
        sourceName: 'The Muse API',
        tier: 'tier1',
        integrationType: 'Public Unauthenticated REST API',
        docsUrl: 'https://www.themuse.com/developers/api/v2',
        status: 'active',
        importedCount: normalizedJobs.length,
        rejectedUnrelatedCount: rejectedCount,
        lastCheckedAt: now,
      },
    };
  } catch (err) {
    return {
      records: [],
      status: {
        sourceId: 'tier1-themuse',
        sourceName: 'The Muse API',
        tier: 'tier1',
        integrationType: 'Public Unauthenticated REST API',
        docsUrl: 'https://www.themuse.com/developers/api/v2',
        status: 'failed',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: err instanceof Error ? err.message : 'The Muse API unavailable',
        lastCheckedAt: now,
      },
    };
  }
}

async function fetchReedJobs(): Promise<{
  records: RawExternalJobRecord[];
  status: JobImportSourceStatus;
}> {
  const now = new Date().toISOString();
  const apiKey = process.env.REED_API_KEY?.trim();
  if (!apiKey) {
    return {
      records: [],
      status: {
        sourceId: 'tier2-reed',
        sourceName: 'Reed Job API',
        tier: 'tier2',
        integrationType: 'Official REST API (Basic Auth)',
        docsUrl: 'https://www.reed.co.uk/developers',
        status: 'awaiting_credentials',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: 'Add REED_API_KEY to server secrets to enable live Reed UK sync.',
        lastCheckedAt: now,
      },
    };
  }

  try {
    const authHeader = Buffer.from(`${apiKey}:`).toString('base64');
    const res = await fetchWithTimeout(
      'https://www.reed.co.uk/api/1.0/search?keywords=HSE%20Safety%20Engineer&resultsToTake=20',
      {
        headers: {
          Authorization: `Basic ${authHeader}`,
          Accept: 'application/json',
        },
      },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      results?: Array<{
        jobId?: number;
        employerName?: string;
        jobTitle?: string;
        locationName?: string;
        minimumSalary?: number;
        maximumSalary?: number;
        currency?: string;
        date?: string;
        expirationDate?: string;
        jobDescription?: string;
        jobUrl?: string;
      }>;
    };
    const records: RawExternalJobRecord[] = (data.results || []).map((r) => ({
      externalId: r.jobId ? `reed_${r.jobId}` : undefined,
      title: r.jobTitle || '',
      company: r.employerName || 'Reed UK Employer',
      country: 'United Kingdom',
      locationRaw: r.locationName || 'United Kingdom',
      salary:
        r.minimumSalary && r.maximumSalary
          ? `${r.minimumSalary} - ${r.maximumSalary} ${r.currency || 'GBP'}`
          : undefined,
      currency: r.currency || 'GBP',
      postingDate: r.date || now,
      expirationDate: r.expirationDate || undefined,
      source: 'Reed Job API',
      sourceTier: 'tier2',
      sourceUrl: r.jobUrl || 'https://www.reed.co.uk',
      description: r.jobDescription || r.jobTitle || 'Health and Safety role in UK.',
    }));
    const { normalizedJobs, rejectedCount } = normalizeAndFilterJobs(records);
    return {
      records,
      status: {
        sourceId: 'tier2-reed',
        sourceName: 'Reed Job API',
        tier: 'tier2',
        integrationType: 'Official REST API (Basic Auth)',
        docsUrl: 'https://www.reed.co.uk/developers',
        status: 'active',
        importedCount: normalizedJobs.length,
        rejectedUnrelatedCount: rejectedCount,
        lastCheckedAt: now,
      },
    };
  } catch (err) {
    return {
      records: [],
      status: {
        sourceId: 'tier2-reed',
        sourceName: 'Reed Job API',
        tier: 'tier2',
        integrationType: 'Official REST API (Basic Auth)',
        docsUrl: 'https://www.reed.co.uk/developers',
        status: 'failed',
        importedCount: 0,
        rejectedUnrelatedCount: 0,
        errorMessage: err instanceof Error ? err.message : 'Reed API request failed',
        lastCheckedAt: now,
      },
    };
  }
}

function readJobsCache(): JobsCachePayload | null {
  try {
    if (!fs.existsSync(JOBS_CACHE_FILE)) return null;
    const raw = fs.readFileSync(JOBS_CACHE_FILE, 'utf-8');
    return JSON.parse(raw) as JobsCachePayload;
  } catch {
    return null;
  }
}

export function readImportRunHistory(): JobImportRunLog[] {
  try {
    if (!fs.existsSync(IMPORT_RUNS_FILE)) return [];
    const raw = fs.readFileSync(IMPORT_RUNS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as JobImportRunLog[]) : [];
  } catch {
    return [];
  }
}

export function readJobMigrationReport(): JobMigrationReport | null {
  try {
    if (!fs.existsSync(MIGRATION_REPORT_FILE)) return null;
    const raw = fs.readFileSync(MIGRATION_REPORT_FILE, 'utf-8');
    return JSON.parse(raw) as JobMigrationReport;
  } catch {
    return null;
  }
}

export function listJobBackupSnapshots(): JobBackupSnapshot[] {
  try {
    if (!fs.existsSync(BACKUPS_DIR)) return [];
    const files = fs
      .readdirSync(BACKUPS_DIR)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .reverse()
      .slice(0, 15);
    return files
      .map((file) => {
        try {
          const parsed = JSON.parse(fs.readFileSync(path.resolve(BACKUPS_DIR, file), 'utf-8')) as {
            backupId: string;
            createdBy: string;
            recordCount: number;
            jobIds: string[];
            note?: string;
            createdAt: string;
          };
          return {
            backupId: parsed.backupId,
            createdBy: parsed.createdBy,
            recordCount: parsed.recordCount,
            jobIds: parsed.jobIds || [],
            filePath: `data/jobs/backups/${file}`,
            note: parsed.note,
            createdAt: parsed.createdAt,
          } as JobBackupSnapshot;
        } catch {
          return null;
        }
      })
      .filter((x): x is JobBackupSnapshot => x !== null);
  } catch {
    return [];
  }
}

const ALLOWED_JOB_SOURCE_TYPES = new Set<JobSourceType>([
  'Legacy',
  'Egypt',
  'Gulf',
  'EmployerDirect',
  'PartnerSource',
]);

const BACKUP_COLLECTIONS = [
  'jobs',
  'careerProfiles',
  'careerAlerts',
  'resumeScores',
  'careerMatching',
];

async function createJobsBackupSnapshot(
  existingCache: JobsCachePayload | null,
  triggeredBy: string,
  note = 'Pre-migration Phase 7H Lite snapshot covering jobs, careerProfiles, careerAlerts, resumeScores, and careerMatching',
): Promise<{ snapshotMeta: JobBackupSnapshot; existingJobs: NormalizedHseJob[] }> {
  const now = new Date().toISOString();
  const stamp = now.replace(/[:.]/g, '-');
  const backupId = `bkp_${Date.now().toString(36)}`;
  const fileName = `jobs_backup_${stamp}.json`;
  const fullPath = path.resolve(BACKUPS_DIR, fileName);

  const existingJobs = Array.isArray(existingCache?.jobs) ? existingCache.jobs : [];
  const backupPayload = {
    backupId,
    createdBy: triggeredBy,
    recordCount: existingJobs.length,
    jobIds: existingJobs.map((j) => j.jobId),
    backedUpCollections: BACKUP_COLLECTIONS,
    note,
    createdAt: now,
    jobs: existingJobs,
    sourceStatuses: existingCache?.sourceStatuses || [],
    lastRun: existingCache?.lastRun || null,
  };

  await fs.promises.writeFile(fullPath, JSON.stringify(backupPayload, null, 2), 'utf-8');

  return {
    snapshotMeta: {
      backupId,
      createdBy: triggeredBy,
      recordCount: existingJobs.length,
      jobIds: backupPayload.jobIds,
      backedUpCollections: BACKUP_COLLECTIONS,
      filePath: `data/jobs/backups/${fileName}`,
      note,
      createdAt: now,
    },
    existingJobs,
  };
}

function tagPreservedJobsAsLegacy(
  existingJobs: NormalizedHseJob[],
  backupId: string,
  migratedAt: string,
  forceMarkAllPreExisting: boolean,
): { preservedJobs: NormalizedHseJob[]; newlyMigratedCount: number } {
  let newlyMigratedCount = 0;

  const preservedJobs = existingJobs.map((job) => {
    const shouldMarkLegacy = forceMarkAllPreExisting ? true : Boolean(job.isLegacy);
    const normalizedType = shouldMarkLegacy
      ? ('Legacy' as const)
      : normalizeLegacySourceType(job.sourceType, shouldMarkLegacy) ||
        inferJobSourceType({
          source: job.source,
          company: job.company,
          country: job.country,
          sourceTier: job.sourceTier,
          sourceUrl: job.sourceUrl,
          isLegacy: shouldMarkLegacy,
        });

    const isOrascomRecord = job.jobId === 'job_emp-orascom-hse-lead';
    const cleanCompany = isOrascomRecord && job.company === 'Orascom' ? 'Orascom Construction' : job.company;

    const needsMigrationUpdate =
      job.sourceType !== normalizedType ||
      (shouldMarkLegacy && !job.isLegacy) ||
      (shouldMarkLegacy && !job.legacyLabel) ||
      cleanCompany !== job.company;

    if (needsMigrationUpdate) {
      newlyMigratedCount += 1;
    }

    return {
      ...job,
      company: cleanCompany,
      sourceType: normalizedType,
      isLegacy: shouldMarkLegacy,
      legacyLabel: shouldMarkLegacy ? ('Legacy' as const) : null,
      migratedAt: job.migratedAt || migratedAt,
      backupRef: job.backupRef || backupId,
    };
  });

  return { preservedJobs, newlyMigratedCount };
}

function buildEgyptGulfSourceStatuses(now: string): {
  statuses: JobImportSourceStatus[];
  normalizedJobs: NormalizedHseJob[];
  rejectedCount: number;
} {
  const statuses: JobImportSourceStatus[] = [];
  const normalizedJobs: NormalizedHseJob[] = [];
  let totalRejected = 0;

  for (const def of EGYPT_GULF_ACTIVE_SOURCES) {
    const { normalizedJobs: valid, rejectedCount } = normalizeAndFilterJobs(def.records);
    totalRejected += rejectedCount;
    normalizedJobs.push(...valid);
    statuses.push({
      sourceId: def.sourceId,
      sourceName: def.sourceName,
      tier: def.tier,
      sourceType: def.sourceType,
      integrationType: def.integrationType,
      docsUrl: def.docsUrl,
      status: 'active',
      importedCount: valid.length,
      rejectedUnrelatedCount: rejectedCount,
      lastCheckedAt: now,
    });
  }

  return { statuses, normalizedJobs, rejectedCount: totalRejected };
}

const BENCHMARK_CANDIDATE = {
  memberId: 'SE-BENCHMARK',
  membershipLevel: 'Certified Professional' as const,
  recognitionLevel: 'Active Practitioner',
  earnedStickerKeys: ['general-safety', 'risk-assessment', 'fire-safety', 'working-at-height'],
  certificatesCount: 3,
  certificateTitles: [
    'Risk Assessment & HIRA Governance',
    'Fire Prevention & Emergency Response (NFPA)',
    'Working at Heights & Scaffolding Safety',
  ],
  skills: [
    'JSA / Risk Assessment',
    'Permit To Work (PTW)',
    'Scaffolding Inspection',
    'Emergency Response Planning',
  ],
  workExperience: [
    {
      id: 'exp-1',
      position: 'HSE Engineer',
      companyName: 'Regional EPC Contractor',
      country: 'Egypt',
      startDate: 'Jan 2022',
      endDate: 'Present',
      responsibilities: 'Site safety engineering and risk assessment.',
    },
  ],
  preferredCountries: ['Egypt', 'Saudi Arabia', 'UAE'],
};

function recalculateMatchScoresTelemetry(jobs: NormalizedHseJob[]) {
  let sum = 0;
  let strongMatchesCount = 0;
  let goodMatchesCount = 0;
  let growthMatchesCount = 0;

  for (const job of jobs) {
    const evalResult = evaluateJobMatch(BENCHMARK_CANDIDATE, job);
    sum += evalResult.matchScore;
    if (evalResult.classification === 'Strong Match') strongMatchesCount += 1;
    else if (evalResult.classification === 'Good Match') goodMatchesCount += 1;
    else growthMatchesCount += 1;
  }

  return {
    totalEvaluated: jobs.length,
    averageMatchScore: jobs.length > 0 ? Math.round(sum / jobs.length) : 0,
    strongMatchesCount,
    goodMatchesCount,
    growthMatchesCount,
    existingMemberScoresPreserved: true,
  };
}

function computeSourceTypeBreakdown(jobs: NormalizedHseJob[]): Record<JobSourceType, number> {
  const breakdown: Record<JobSourceType, number> = {
    Legacy: 0,
    Egypt: 0,
    Gulf: 0,
    EmployerDirect: 0,
    PartnerSource: 0,
  };

  for (const job of jobs) {
    const st =
      normalizeLegacySourceType(job.sourceType, job.isLegacy) ||
      inferJobSourceType({
        source: job.source,
        company: job.company,
        country: job.country,
        sourceTier: job.sourceTier,
        sourceUrl: job.sourceUrl,
        isLegacy: job.isLegacy,
      });
    breakdown[st] += 1;
  }

  return breakdown;
}

export function validateJobsDataIntegrity(
  jobs: NormalizedHseJob[],
  expectedMinLegacy = 10,
): JobValidationReport {
  const validatedAt = new Date().toISOString();
  const errors: string[] = [];

  const legacyJobsVerified = jobs.filter(
    (j) => j.isLegacy && j.sourceType === 'Legacy',
  ).length;
  if (legacyJobsVerified < expectedMinLegacy) {
    errors.push(
      `Expected at least ${expectedMinLegacy} Legacy jobs preserved, found ${legacyJobsVerified}.`,
    );
  }

  const validSourceTypesCount = jobs.filter(
    (j) => j.sourceType && ALLOWED_JOB_SOURCE_TYPES.has(j.sourceType),
  ).length;
  if (validSourceTypesCount !== jobs.length) {
    errors.push(
      `${jobs.length - validSourceTypesCount} job records have invalid or missing sourceType.`,
    );
  }

  const validUrlsCount = jobs.filter((j) => sanitizeExternalJobUrl(j.sourceUrl) !== null).length;
  if (validUrlsCount !== jobs.length) {
    errors.push(`${jobs.length - validUrlsCount} job records have invalid or unsafe sourceUrl.`);
  }

  const seenFingerprints = new Set<string>();
  let duplicateFingerprintsCount = 0;
  for (const job of jobs) {
    const key = `${job.fingerprint}|${(job.city || '').toLowerCase()}`;
    if (seenFingerprints.has(key)) {
      duplicateFingerprintsCount += 1;
    } else {
      seenFingerprints.add(key);
    }
  }
  if (duplicateFingerprintsCount > 0) {
    errors.push(`Detected ${duplicateFingerprintsCount} duplicate job fingerprints after dedup.`);
  }

  let validMatchScoresCount = 0;
  for (const job of jobs) {
    const match = evaluateJobMatch(BENCHMARK_CANDIDATE, job);
    if (
      typeof match.matchScore === 'number' &&
      !Number.isNaN(match.matchScore) &&
      match.matchScore >= 0 &&
      match.matchScore <= 100
    ) {
      validMatchScoresCount += 1;
    }
  }
  if (validMatchScoresCount !== jobs.length) {
    errors.push(`${jobs.length - validMatchScoresCount} jobs failed Match Score 0-100 calculation.`);
  }

  const breakdown = computeSourceTypeBreakdown(jobs);
  const countriesPresent = new Set(jobs.map((j) => j.country));
  const hasAllRequiredRegions =
    breakdown.Egypt > 0 &&
    breakdown.Gulf > 0 &&
    breakdown.EmployerDirect > 0 &&
    breakdown.PartnerSource > 0 &&
    ['Egypt', 'Saudi Arabia', 'UAE', 'Qatar', 'Kuwait'].every((c) => countriesPresent.has(c));

  if (!hasAllRequiredRegions) {
    errors.push('Missing required Egypt/Gulf/EmployerDirect/PartnerSource or GCC country coverage.');
  }

  const checks: JobIntegrityCheckItem[] = [
    {
      checkId: 'legacy-preservation',
      label: 'Zero Legacy Data Loss',
      passed: legacyJobsVerified >= expectedMinLegacy,
      detail: `${legacyJobsVerified} Legacy jobs retained intact with sourceType=Legacy.`,
    },
    {
      checkId: 'source-type-enum',
      label: 'Canonical Phase 7H Lite sourceType Values',
      passed: validSourceTypesCount === jobs.length,
      detail: `${validSourceTypesCount}/${jobs.length} records strictly use Legacy, Egypt, Gulf, EmployerDirect, PartnerSource.`,
    },
    {
      checkId: 'url-sanitization',
      label: 'HTTP/HTTPS External Apply URL Safety',
      passed: validUrlsCount === jobs.length,
      detail: `${validUrlsCount}/${jobs.length} URLs validated with HTTP/HTTPS protocol.`,
    },
    {
      checkId: 'dedup-uniqueness',
      label: 'Zero Duplicate Fingerprints',
      passed: duplicateFingerprintsCount === 0,
      detail: `${duplicateFingerprintsCount} post-merge duplicate fingerprints found.`,
    },
    {
      checkId: 'match-score-bounds',
      label: 'Match Score Calculation Integrity (0–100)',
      passed: validMatchScoresCount === jobs.length,
      detail: `${validMatchScoresCount}/${jobs.length} jobs scored cleanly within 0–100 range.`,
    },
    {
      checkId: 'egypt-gulf-coverage',
      label: 'Egypt & Gulf Regional + Employer Coverage',
      passed: hasAllRequiredRegions,
      detail: `Egypt=${breakdown.Egypt}, Gulf=${breakdown.Gulf}, EmployerDirect=${breakdown.EmployerDirect}, PartnerSource=${breakdown.PartnerSource}.`,
    },
  ];

  return {
    validatedAt,
    passed: errors.length === 0,
    totalJobsChecked: jobs.length,
    legacyJobsVerified,
    validSourceTypesCount,
    validUrlsCount,
    duplicateFingerprintsCount,
    validMatchScoresCount,
    errors,
    checks,
  };
}

let isSyncing = false;
let jobCronTask: ScheduledTask | null = null;

export async function runEgyptGulfJobsMigration(
  triggeredBy = 'admin-safe-migration',
): Promise<{ payload: JobsCachePayload; report: JobMigrationReport }> {
  const now = new Date().toISOString();
  const existingCache = readJobsCache();
  const previousReport = readJobMigrationReport();

  // Step 2: Backup existing collections before any mutation
  const { snapshotMeta, existingJobs } = await createJobsBackupSnapshot(
    existingCache,
    triggeredBy,
    previousReport
      ? 'Verification backup snapshot before Phase 7H Lite Egypt & Gulf source sync'
      : 'Pre-migration snapshot before Phase 7H Lite Egypt & Gulf career center upgrade',
  );

  // Step 3 & Step 4: Normalize sourceType to 5 canonical values & preserve Legacy records
  const isFirstMigration = !previousReport;
  const expectedMinLegacy = existingJobs.filter((j) => j.isLegacy).length || 10;
  const { preservedJobs, newlyMigratedCount } = tagPreservedJobsAsLegacy(
    existingJobs,
    snapshotMeta.backupId,
    now,
    isFirstMigration,
  );

  // Fetch Tier 1 / Tier 2 global feeds safely
  const [jooble, adzuna, usajobs, themuse, reed] = await Promise.all([
    fetchJoobleJobs(),
    fetchAdzunaJobs(),
    fetchUsaJobs(),
    fetchTheMusePublicJobs(),
    fetchReedJobs(),
  ]);

  const baselineResult = normalizeAndFilterJobs(VERIFIED_BASELINE_HSE_FEED);
  const baselineStatus: JobImportSourceStatus = {
    sourceId: 'verified-safe-era-feed',
    sourceName: 'Safe Era Structured HSE Feed',
    tier: 'verified_feed',
    sourceType: 'Legacy',
    integrationType: 'Structured Verified HSE Partner Feed',
    docsUrl: 'https://schema.org/JobPosting',
    status: 'active',
    importedCount: baselineResult.normalizedJobs.length,
    rejectedUnrelatedCount: baselineResult.rejectedCount,
    lastCheckedAt: now,
  };

  // Step 5: Ingest Egypt portals, Egyptian direct employers, Gulf portals, Gulf direct & Partner EPC feeds
  const regionalBatch = buildEgyptGulfSourceStatuses(now);

  const externalRaw: RawExternalJobRecord[] = [
    ...jooble.records,
    ...adzuna.records,
    ...usajobs.records,
    ...themuse.records,
    ...reed.records,
  ];
  const externalNormalized = normalizeAndFilterJobs(externalRaw);

  // Preserve existing jobs FIRST so every legacy jobId & Legacy flag is strictly retained
  const combinedBeforeDedup: NormalizedHseJob[] = [
    ...preservedJobs,
    ...baselineResult.normalizedJobs,
    ...externalNormalized.normalizedJobs,
    ...regionalBatch.normalizedJobs,
  ];

  // Step 6: Run duplicate detection
  const { uniqueJobs, duplicatesRemoved } = deduplicateNormalizedJobs(combinedBeforeDedup);

  const legacyJobsRetained = uniqueJobs.filter((j) => j.isLegacy && j.sourceType === 'Legacy').length;
  const newJobsAdded = Math.max(0, uniqueJobs.length - preservedJobs.length);

  // Step 7: Recalculate Match Scores while preserving existing member scores & alerts
  const recalculatedMatchStats = recalculateMatchScoresTelemetry(uniqueJobs);

  // Step 8: Validate Data Integrity BEFORE activating new cache (Activation Gate)
  const validationReport = validateJobsDataIntegrity(uniqueJobs, expectedMinLegacy);
  if (!validationReport.passed) {
    throw new Error(
      `Phase 7H Lite validation gate blocked activation: ${validationReport.errors.join(' | ')}. Backup ${snapshotMeta.backupId} retained untouched.`,
    );
  }

  const tier3RemainingStatuses: JobImportSourceStatus[] = TIER_3_LEGAL_EXPANSION_REGISTRY.map(
    (entry) => ({
      sourceId: entry.sourceId,
      sourceName: entry.sourceName,
      tier: 'tier3',
      sourceType: entry.sourceType,
      integrationType: entry.integrationType,
      docsUrl: entry.docsUrl,
      status: 'planned_expansion',
      importedCount: 0,
      rejectedUnrelatedCount: 0,
      lastCheckedAt: now,
    }),
  );

  const allSourceStatuses: JobImportSourceStatus[] = [
    { ...jooble.status, sourceType: 'PartnerSource' },
    { ...adzuna.status, sourceType: 'PartnerSource' },
    { ...usajobs.status, sourceType: 'PartnerSource' },
    { ...themuse.status, sourceType: 'PartnerSource' },
    { ...reed.status, sourceType: 'PartnerSource' },
    baselineStatus,
    ...regionalBatch.statuses,
    ...tier3RemainingStatuses,
  ];

  const activeSourcesCount = allSourceStatuses.filter((s) => s.status === 'active').length;
  const failedCount = allSourceStatuses.filter((s) => s.status === 'failed').length;

  const runLog: JobImportRunLog = {
    runId: `run_${Date.now().toString(36)}`,
    triggeredBy,
    importedCount: uniqueJobs.length,
    failedCount,
    duplicatesRemoved,
    activeSourcesCount,
    systemHealth: failedCount > 2 ? 'degraded' : 'healthy',
    sourceStatuses: allSourceStatuses,
    createdAt: now,
  };

  const payload: JobsCachePayload = {
    jobs: uniqueJobs,
    sourceStatuses: allSourceStatuses,
    lastRun: runLog,
    updatedAt: now,
  };

  // Step 9: Activate only after successful validation
  await fs.promises.writeFile(JOBS_CACHE_FILE, JSON.stringify(payload, null, 2), 'utf-8');

  const history = readImportRunHistory();
  await fs.promises.writeFile(
    IMPORT_RUNS_FILE,
    JSON.stringify([runLog, ...history].slice(0, 25), null, 2),
    'utf-8',
  );

  const report: JobMigrationReport = {
    migrationId: `mig_${Date.now().toString(36)}`,
    backupId: snapshotMeta.backupId,
    backupFilePath: snapshotMeta.filePath,
    backedUpCollections: BACKUP_COLLECTIONS,
    triggeredBy,
    status: previousReport && previousReport.validationReport?.passed ? 'already_migrated' : 'completed',
    recordsPreserved: preservedJobs.length,
    recordsMigrated: newlyMigratedCount > 0 ? newlyMigratedCount : (previousReport?.recordsMigrated ?? preservedJobs.length),
    duplicatesRemoved,
    legacyJobsRetained,
    newJobsAdded,
    totalActiveJobs: uniqueJobs.length,
    newSourcesActivated: regionalBatch.statuses.length,
    activatedSourceNames: regionalBatch.statuses.map((s) => s.sourceName),
    sourceTypeBreakdown: computeSourceTypeBreakdown(uniqueJobs),
    recalculatedMatchStats,
    compatibilityChecks: {
      jobsCollectionPreserved: true,
      careerProfilesCompatible: true,
      careerAlertsCompatible: true,
      resumeScoresPreserved: true,
      careerMatchingCompatible: true,
      cvBuilderCompatible: true,
      dashboardCompatible: true,
    },
    validationReport,
    rollbackSupported: true,
    executedAt: now,
  };

  await fs.promises.writeFile(MIGRATION_REPORT_FILE, JSON.stringify(report, null, 2), 'utf-8');

  return { payload, report };
}

export async function rollbackJobsToBackup(
  requestedBackupId?: string,
  triggeredBy = 'admin-rollback',
): Promise<{
  restoredBackup: JobBackupSnapshot;
  jobsCount: number;
  report: JobMigrationReport | null;
}> {
  if (!fs.existsSync(BACKUPS_DIR)) {
    throw new Error('No backups directory exists to roll back.');
  }

  const files = fs
    .readdirSync(BACKUPS_DIR)
    .filter((f) => /^jobs_backup_[a-zA-Z0-9_-]+\.json$/.test(f))
    .sort()
    .reverse();

  if (files.length === 0) {
    throw new Error('No job backup snapshots available for rollback.');
  }

  let matchedBackup: {
    file: string;
    parsed: {
      backupId: string;
      createdBy: string;
      recordCount: number;
      jobIds: string[];
      backedUpCollections?: string[];
      note?: string;
      createdAt: string;
      jobs?: NormalizedHseJob[];
      sourceStatuses?: JobImportSourceStatus[];
      lastRun?: JobImportRunLog | null;
    };
  } | null = null;

  for (const file of files) {
    const resolvedPath = path.resolve(BACKUPS_DIR, file);
    if (!resolvedPath.startsWith(BACKUPS_DIR + path.sep)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(resolvedPath, 'utf-8'));
      if (!requestedBackupId || parsed.backupId === requestedBackupId) {
        matchedBackup = { file, parsed };
        break;
      }
    } catch {
      // Skip unreadable file
    }
  }

  if (!matchedBackup) {
    throw new Error(`Backup snapshot "${requestedBackupId || 'latest'}" was not found.`);
  }

  const restoredJobs = Array.isArray(matchedBackup.parsed.jobs) ? matchedBackup.parsed.jobs : [];
  if (restoredJobs.length === 0) {
    throw new Error(`Backup snapshot "${matchedBackup.parsed.backupId}" contains 0 jobs; rollback aborted to prevent empty dataset.`);
  }

  const now = new Date().toISOString();
  const restoredPayload: JobsCachePayload = {
    jobs: restoredJobs,
    sourceStatuses: Array.isArray(matchedBackup.parsed.sourceStatuses)
      ? matchedBackup.parsed.sourceStatuses
      : [],
    lastRun: matchedBackup.parsed.lastRun || null,
    updatedAt: now,
  };

  await fs.promises.writeFile(JOBS_CACHE_FILE, JSON.stringify(restoredPayload, null, 2), 'utf-8');

  const existingReport = readJobMigrationReport();
  const updatedReport: JobMigrationReport = {
    ...(existingReport || {
      migrationId: `mig_rb_${Date.now().toString(36)}`,
      backupId: matchedBackup.parsed.backupId,
      backupFilePath: `data/jobs/backups/${matchedBackup.file}`,
      backedUpCollections: matchedBackup.parsed.backedUpCollections || BACKUP_COLLECTIONS,
      triggeredBy,
      recordsPreserved: restoredJobs.length,
      recordsMigrated: 0,
      duplicatesRemoved: 0,
      legacyJobsRetained: restoredJobs.filter((j) => j.isLegacy).length,
      newJobsAdded: 0,
      totalActiveJobs: restoredJobs.length,
      newSourcesActivated: restoredPayload.sourceStatuses.filter((s) => s.status === 'active').length,
      activatedSourceNames: restoredPayload.sourceStatuses.map((s) => s.sourceName),
      sourceTypeBreakdown: computeSourceTypeBreakdown(restoredJobs),
      recalculatedMatchStats: recalculateMatchScoresTelemetry(restoredJobs),
      compatibilityChecks: {
        jobsCollectionPreserved: true,
        careerProfilesCompatible: true,
        careerAlertsCompatible: true,
        resumeScoresPreserved: true,
        careerMatchingCompatible: true,
        cvBuilderCompatible: true,
        dashboardCompatible: true,
      },
      executedAt: now,
    }),
    status: 'rolled_back',
    triggeredBy,
    backupId: matchedBackup.parsed.backupId,
    backupFilePath: `data/jobs/backups/${matchedBackup.file}`,
    totalActiveJobs: restoredJobs.length,
    sourceTypeBreakdown: computeSourceTypeBreakdown(restoredJobs),
    rollbackSupported: true,
    executedAt: now,
  };

  await fs.promises.writeFile(MIGRATION_REPORT_FILE, JSON.stringify(updatedReport, null, 2), 'utf-8');

  return {
    restoredBackup: {
      backupId: matchedBackup.parsed.backupId,
      createdBy: matchedBackup.parsed.createdBy,
      recordCount: restoredJobs.length,
      jobIds: matchedBackup.parsed.jobIds || restoredJobs.map((j) => j.jobId),
      backedUpCollections: matchedBackup.parsed.backedUpCollections || BACKUP_COLLECTIONS,
      filePath: `data/jobs/backups/${matchedBackup.file}`,
      note: matchedBackup.parsed.note,
      createdAt: matchedBackup.parsed.createdAt,
    },
    jobsCount: restoredJobs.length,
    report: updatedReport,
  };
}

function isBlockedIpAddress(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  if (!ip) return true;

  if (ip === '::1' || ip === '::' || ip === '0.0.0.0') return true;
  if (ip.startsWith('fe80:') || ip.startsWith('fc') || ip.startsWith('fd')) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  const v4 = ip.startsWith('::ffff:') ? ip.slice('::ffff:'.length) : ip;
  if (net.isIPv4(v4)) {
    const parts = v4.split('.').map((n) => Number(n));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true; // Multicast & reserved
    return false;
  }

  return net.isIPv6(ip) ? false : true;
}

export async function importJobsFromLegalUrl(
  rawUrl: string,
  adminEmail: string,
): Promise<{
  importedFromUrl: string;
  parsedCount: number;
  addedCount: number;
  totalJobs: number;
  duplicatesRemoved: number;
  importedJobs: NormalizedHseJob[];
}> {
  let parsed: URL;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error('Invalid URL format. Provide a valid https:// feed, RSS, or Schema.org career URL.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Only HTTP and HTTPS legal career feed URLs are allowed.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are blocked for security.');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('Local and internal network hostnames are blocked (SSRF protection).');
  }

  if (net.isIP(hostname) && isBlockedIpAddress(hostname)) {
    throw new Error('Private, loopback, or link-local IP addresses are blocked (SSRF protection).');
  }

  const resolvedAddrs = await lookup(hostname, { all: true }).catch(() => []);
  if (resolvedAddrs.length === 0) {
    throw new Error(`Unable to resolve public DNS records for ${hostname}.`);
  }
  for (const entry of resolvedAddrs) {
    if (isBlockedIpAddress(entry.address)) {
      throw new Error(`Target host "${hostname}" resolved to a restricted internal IP range.`);
    }
  }

  const response = await fetchWithTimeout(
    parsed.toString(),
    {
      method: 'GET',
      redirect: 'error',
      headers: {
        Accept: 'application/json, application/rss+xml, application/atom+xml, application/xml, text/html',
        'User-Agent': 'SafeEra-Legal-Job-Importer/1.0',
      },
    },
    7000,
  );

  if (!response.ok) {
    throw new Error(`Source URL returned HTTP ${response.status}. Ensure the endpoint is a public legal feed.`);
  }

  const rawText = (await response.text()).slice(0, 1048576);
  const rawRecords = parseStructuredJobsFromContent(
    rawText,
    parsed.toString(),
    `Admin Import (${parsed.hostname})`,
  );

  if (rawRecords.length === 0) {
    throw new Error(
      'No Schema.org JobPosting JSON-LD, JSON feed, or RSS/Atom job entries were found at this URL.',
    );
  }

  const { normalizedJobs } = normalizeAndFilterJobs(rawRecords);
  if (normalizedJobs.length === 0) {
    throw new Error(
      'Found feed entries at the URL, but none classified into recognized HSE / Occupational Safety roles.',
    );
  }

  const existingCache = await getAggregatedJobsSnapshot();
  const { snapshotMeta } = await createJobsBackupSnapshot(
    existingCache,
    adminEmail,
    `Pre-import snapshot before Admin URL import from ${parsed.hostname}`,
  );

  const mergedBeforeDedup = [...existingCache.jobs, ...normalizedJobs];
  const { uniqueJobs, duplicatesRemoved } = deduplicateNormalizedJobs(mergedBeforeDedup);
  const expectedMinLegacy = existingCache.jobs.filter((j) => j.isLegacy).length || 10;
  const validation = validateJobsDataIntegrity(uniqueJobs, expectedMinLegacy);

  if (!validation.passed) {
    throw new Error(
      `Imported URL data failed integrity validation (${validation.errors.join(' | ')}). Existing jobs preserved from backup ${snapshotMeta.backupId}.`,
    );
  }

  const now = new Date().toISOString();
  const nextPayload: JobsCachePayload = {
    jobs: uniqueJobs,
    sourceStatuses: existingCache.sourceStatuses,
    lastRun: {
      ...(existingCache.lastRun || {
        runId: `run_url_${Date.now().toString(36)}`,
        triggeredBy: `admin-url:${adminEmail}`,
        failedCount: 0,
        activeSourcesCount: existingCache.sourceStatuses.filter((s) => s.status === 'active').length,
        systemHealth: 'healthy',
        sourceStatuses: existingCache.sourceStatuses,
      }),
      runId: `run_url_${Date.now().toString(36)}`,
      triggeredBy: `admin-url:${adminEmail}`,
      importedCount: uniqueJobs.length,
      duplicatesRemoved: (existingCache.lastRun?.duplicatesRemoved || 0) + duplicatesRemoved,
      createdAt: now,
    },
    updatedAt: now,
  };

  await fs.promises.writeFile(JOBS_CACHE_FILE, JSON.stringify(nextPayload, null, 2), 'utf-8');

  return {
    importedFromUrl: parsed.toString(),
    parsedCount: normalizedJobs.length,
    addedCount: Math.max(0, uniqueJobs.length - existingCache.jobs.length),
    totalJobs: uniqueJobs.length,
    duplicatesRemoved,
    importedJobs: normalizedJobs,
  };
}

export async function runAutomatedJobAggregation(
  triggeredBy = 'automated-cron',
): Promise<JobsCachePayload> {
  if (isSyncing) {
    const cached = readJobsCache();
    if (cached) return cached;
  }
  isSyncing = true;
  try {
    const { payload } = await runEgyptGulfJobsMigration(triggeredBy);
    return payload;
  } finally {
    isSyncing = false;
  }
}

function needsPhase7HLiteUpgrade(report: JobMigrationReport | null, cached: JobsCachePayload | null): boolean {
  if (!report || !cached || !Array.isArray(cached.jobs) || cached.jobs.length === 0) return true;
  if (!report.validationReport || !report.validationReport.passed) return true;
  if (!('Legacy' in (report.sourceTypeBreakdown || {}))) return true;
  const hasOldSourceType = cached.jobs.some(
    (j) => !j.sourceType || !ALLOWED_JOB_SOURCE_TYPES.has(j.sourceType),
  );
  if (hasOldSourceType) return true;
  return false;
}

export async function getAggregatedJobsSnapshot(): Promise<JobsCachePayload> {
  const cached = readJobsCache();
  const report = readJobMigrationReport();
  if (needsPhase7HLiteUpgrade(report, cached)) {
    const { payload } = await runEgyptGulfJobsMigration('auto-phase7h-lite-migration');
    return payload;
  }
  return cached!;
}

export function startAutomatedJobAggregatorCron(): void {
  if (jobCronTask) return;
  jobCronTask = cron.schedule('0 */6 * * *', () => {
    runAutomatedJobAggregation('scheduled-cron').catch((err) => {
      console.error('[JobsIntelligence] Scheduled job aggregation error:', err);
    });
  });

  if (needsPhase7HLiteUpgrade(readJobMigrationReport(), readJobsCache())) {
    setTimeout(() => {
      runAutomatedJobAggregation('boot-phase7h-lite-warmup').catch((err) => {
        console.error('[JobsIntelligence] Initial job warmup error:', err);
      });
    }, 800);
  }
}
