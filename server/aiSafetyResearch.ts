import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type {
  PublishTarget,
  PublishedContentItem,
  ResearchAnalyticsSummary,
  ResearchContentType,
  ResearchInputMethod,
  RootCauseCategory,
  SafetyCountry,
  SafetyIndustry,
  SafetyResearchRecord,
  SourceValidationTier,
} from '../src/types/platform.ts';
import { PUBLIC_BASE_URL, buildPublicUrl } from '../src/config/site.config.ts';
import { STANDARD_CATEGORIES } from '../src/data/standardsLibrary.ts';
import {
  enrichSafetyKnowledge,
  evaluateContentQuality,
} from '../src/services/safetyIntelligenceService.ts';
import { buildFacebookTeaserPayload } from '../src/services/contentTemplateService.ts';
import { publishContentItem, readContentTemplates } from './contentPublisher.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const RESEARCH_LIBRARY_FILE = path.resolve(DATA_DIR, 'research_library.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const ROOT_CAUSE_TAXONOMY: RootCauseCategory[] = [
  'Human Error',
  'Training Deficiency',
  'Poor Planning',
  'Equipment Failure',
  'Maintenance Failure',
  'Procedural Failure',
  'Communication Failure',
  'Management Failure',
  'Environmental Factors',
];

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function validateSourceCredibility(url?: string): {
  tier: SourceValidationTier;
  domain: string;
  score: number;
  notes: string;
} {
  if (!url || !url.trim()) {
    return {
      tier: 'Trusted',
      domain: 'safe-era-editorial-paste',
      score: 84,
      notes: 'Manual editorial submission subject to Safe Era admin review and non-graphic quality rules.',
    };
  }
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    const verifiedDomains = [
      'osha.gov',
      'hse.gov.uk',
      'cdc.gov',
      'osha.europa.eu',
      'iso.org',
      'nfpa.org',
      'csb.gov',
      'ilo.org',
      'who.int',
      'ccohs.ca',
      'msha.gov',
      'phmsa.dot.gov',
    ];
    if (verifiedDomains.some((d) => host === d || host.endsWith(`.${d}`)) || host.endsWith('.gov') || host.endsWith('.gov.uk')) {
      return {
        tier: 'Verified',
        domain: host,
        score: 97,
        notes: 'Official government occupational safety agency or accredited standards authority.',
      };
    }
    if (host.endsWith('.org') || host.endsWith('.edu') || host.includes('safe-era')) {
      return {
        tier: 'Trusted',
        domain: host,
        score: 88,
        notes: 'Accredited safety organization, academic repository, or Safe Era technical domain.',
      };
    }
    return {
      tier: 'Needs Review',
      domain: host,
      score: 72,
      notes: 'External publication domain requiring editorial cross-check prior to public feed broadcast.',
    };
  } catch {
    return {
      tier: 'Unverified',
      domain: 'invalid-url',
      score: 48,
      notes: 'Provided reference string is not a valid canonical URL.',
    };
  }
}

function mapRelatedStandards(text: string): Array<{ code: string; title: string; route: string }> {
  const lower = text.toLowerCase();
  const matched = STANDARD_CATEGORIES.filter(
    (s) =>
      lower.includes(s.shortCode.toLowerCase()) ||
      lower.includes(s.issuingBody.toLowerCase()) ||
      s.researchFocus
        .toLowerCase()
        .split(/[\s,/]+/)
        .some((kw) => kw.length >= 3 && lower.includes(kw)),
  );
  const selected = matched.length > 0 ? matched.slice(0, 3) : STANDARD_CATEGORIES.slice(0, 2);
  return selected.map((s) => ({
    code: s.shortCode,
    title: `${s.shortCode} — ${s.titleAr}`,
    route: '/#standards',
  }));
}

function buildSeededResearchLibrary(): SafetyResearchRecord[] {
  const now = new Date().toISOString();
  const seeds: Array<{
    researchId: string;
    inputMethod: ResearchInputMethod;
    contentType: ResearchContentType;
    sourceUrl: string;
    title: string;
    titleAr: string;
    summary: string;
    summaryAr: string;
    country: SafetyCountry;
    industry: SafetyIndustry;
    organization: string;
    rootCauseCategories: RootCauseCategory[];
    immediateCauses: string[];
    rootCauses: string[];
    lessonsLearned: string[];
    recommendedControls: string[];
  }> = [
    {
      researchId: 'res_hse_crane_wind_01',
      inputMethod: 'Investigation Report',
      contentType: 'Investigation Report',
      sourceUrl: 'https://www.hse.gov.uk/work-at-height/',
      title: 'Tower Crane Weather Vane & Slewing Brake Control Review in High-Wind Corridors',
      titleAr: 'مراجعة ضوابط مكابح دوران الأوناش البرجية في ممرات الرياح العالية',
      summary:
        'Technical investigation study examining out-of-service crane weathervaning procedures, wind-speed telemetry interlocks, and lifting plan hold points.',
      summaryAr:
        'دراسة فنية تبحث إجراءات ترك الونش حراً مع الرياح بعد انتهاء الوردية، وأجهزة قياس سرعة الرياح، ونقاط التوقف في خطط الرفع.',
      country: 'UAE',
      industry: 'Construction',
      organization: 'UK HSE / GCC Lift Technical Reference',
      rootCauseCategories: ['Equipment Failure', 'Procedural Failure', 'Maintenance Failure'],
      immediateCauses: [
        'Slewing brake left engaged or wind-speed warning threshold bypassed during shift handover',
      ],
      rootCauses: [
        'Absence of automated anemometer pre-shift calibration audit and weathervaning verification log',
      ],
      lessonsLearned: [
        'Leave tower cranes in free-slew out-of-service mode outside active lifting windows per OEM limits',
        'Pair anemometer telemetry with independent daily crane operator handover sign-off',
      ],
      recommendedControls: [
        'Calibrate mast-head wind sensors quarterly and verify audible cab alarms at 70% cutoff threshold',
        'Enforce Appointed Person critical lift stop-work authority when gust velocities exceed plan limits',
      ],
    },
    {
      researchId: 'res_osha_loto_energy_02',
      inputMethod: 'Standard Update',
      contentType: 'OSHA Update',
      sourceUrl: 'https://www.osha.gov/control-hazardous-energy',
      title: 'Hazardous Energy Isolation (LOTO) & Stored Pneumatic Pressure Control Analysis',
      titleAr: 'تحليل ضوابط عزل الطاقة الخطرة LOTO والطاقة الهوائية المخزنة',
      summary:
        'Regulatory research study analyzing machine servicing near-misses linked to residual pneumatic actuators and single-lock group isolation gaps.',
      summaryAr:
        'دراسة تنظيمية تحلل حوادث وشيكة أثناء صيانة خطوط الإنتاج بسبب الطاقة الهوائية المتبقية وثغرات أقفال المجموعة الواحدة.',
      country: 'Saudi Arabia',
      industry: 'Manufacturing',
      organization: 'US OSHA 1910.147 Technical Bulletin',
      rootCauseCategories: ['Procedural Failure', 'Training Deficiency', 'Communication Failure'],
      immediateCauses: [
        'Clearing material jam without bleeding downstream pneumatic accumulators and verifying zero energy',
      ],
      rootCauses: [
        'Missing machine-specific energy isolation placard and annual observed LOTO audit cycle',
      ],
      lessonsLearned: [
        'Every authorized technician entering a guarded zone must apply a personal lock on a group lockbox',
        'Zero-energy verification (Try-Step) must test both primary electrical and secondary stored energy',
      ],
      recommendedControls: [
        'Install lockable pressure-dump manifolds and transparent isolation schematics at every line entry',
        'Audit 100% of machine-specific LOTO procedures annually with observed field simulations',
      ],
    },
    {
      researchId: 'res_iso45001_contractor_03',
      inputMethod: 'Standard Update',
      contentType: 'ISO Update',
      sourceUrl: 'https://www.iso.org/standard/63787.html',
      title: 'ISO 45001 Contractor Pre-Qualification & Permit-to-Work Governance Framework',
      titleAr: 'إطار تأهيل المقاولين وحوكمة تصاريح العمل وفق معيار ISO 45001',
      summary:
        'Standards intelligence review detailing Clause 8.1.4 procurement controls, contractor competency verification, and joint daily site walkdowns.',
      summaryAr:
        'مراجعة معيارية تفصّل ضوابط البند 8.1.4 لتأهيل المقاولين والتحقق من الكفاءات الميدانية وجولات التفتيش المشتركة.',
      country: 'Egypt',
      industry: 'Oil & Gas',
      organization: 'ISO Technical Committee 283',
      rootCauseCategories: ['Management Failure', 'Poor Planning', 'Communication Failure'],
      immediateCauses: [
        'Sub-tier contractor crews mobilizing to live process areas prior to competency induction verification',
      ],
      rootCauses: [
        'Fragmented contractor pre-qualification scorecard without verified digital passport validation',
      ],
      lessonsLearned: [
        'Link site gate access and PTW issuance directly to verified worker safety training and stickers',
        'Conduct joint principal-contractor risk reviews before non-routine maintenance shutdowns',
      ],
      recommendedControls: [
        'Verify contractor Safe Era Helmet Passport & ISO 45001 compliance scores prior to mobilization',
        'Standardize bilingual toolbox talks and stop-work escalation across all subcontractor tiers',
      ],
    },
    {
      researchId: 'res_nfpa_warehouse_fire_04',
      inputMethod: 'Research Paper',
      contentType: 'NFPA Update',
      sourceUrl: 'https://www.nfpa.org/codes-and-standards',
      title: 'High-Bay Logistics Fire Readiness: Lithium MHE Charging & Egress Clearance Study',
      titleAr: 'جاهزية الحرائق في المستودعات اللوجستية: شحن بطاريات الليثيوم ومسارات الإخلاء',
      summary:
        'Technical research digest examining thermal runaway containment for electric forklifts and 18-inch sprinkler deflector clearance compliance.',
      summaryAr:
        'ملخص بحثي فني يتناول احتواء المخاطر الحرارية لمعدات المناولة الكهربائية والالتزام بمسافة الأمان أسفل مرشات الإطفاء.',
      country: 'Qatar',
      industry: 'Logistics',
      organization: 'NFPA Life Safety & Storage Committee',
      rootCauseCategories: ['Poor Planning', 'Environmental Factors', 'Maintenance Failure'],
      immediateCauses: [
        'Palletized packaging stored directly adjacent to MHE charging banks within high-piled racking zones',
      ],
      rootCauses: [
        'Warehouse layout expansion lacking fire compartmentation review and thermal detection upgrade',
      ],
      lessonsLearned: [
        'Segregate electric forklift charging bays in non-combustible zones with 3-meter perimeter clearance',
        'Enforce rigid 450mm clearance beneath all ESFR/standard sprinkler heads across seasonal peaks',
      ],
      recommendedControls: [
        'Deploy early-warning infrared thermal cameras in battery charging bays tied to facility fire panel',
        'Run quarterly unannounced multi-shift evacuation drills and weekly fire pump churn checks',
      ],
    },
  ];

  return seeds.map((s) => {
    const knowledge = enrichSafetyKnowledge({
      title: s.title,
      summary: s.summary,
      contentBody: s.summary,
      contentType: s.contentType as PublishedContentItem['contentType'],
      industry: s.industry,
      incidentType: 'Training & Awareness',
    });
    const standards = mapRelatedStandards(`${s.title} ${s.summary}`);
    const teaser = buildFacebookTeaserPayload({
      contentId: s.researchId,
      title: s.title,
      titleAr: s.titleAr,
      contentType: s.contentType as PublishedContentItem['contentType'],
      summary: s.summary,
      summaryAr: s.summaryAr,
      industry: s.industry,
      language: 'bilingual',
      externalUrl: '/research',
    });

    return {
      researchId: s.researchId,
      inputMethod: s.inputMethod,
      contentType: s.contentType,
      sourceUrl: s.sourceUrl,
      rawExcerpt: s.summary,
      extracted: {
        title: s.title,
        titleAr: s.titleAr,
        summary: s.summary,
        summaryAr: s.summaryAr,
        country: s.country,
        industry: s.industry,
        category: s.contentType,
        date: now.slice(0, 10),
        organization: s.organization,
      },
      analysis: {
        riskFactors: [`${s.industry} high-consequence hazard exposure`, 'Verification hold-point bypass'],
        contributingFactors: [
          'Shift handover communication variability',
          'Multi-contractor coordination complexity',
        ],
        immediateCauses: s.immediateCauses,
        rootCauses: s.rootCauses,
        systemFailures: ['Absence of digital pre-start verification gate'],
        controlFailures: ['Engineering interlock inspection cadence gap'],
        humanFactors: ['Time pressure during peak operational windows'],
        managementFactors: ['Audit close-out tracking consistency'],
        rootCauseCategories: s.rootCauseCategories,
      },
      lessonsEngine: {
        lessonsLearned: s.lessonsLearned,
        preventiveActions: s.recommendedControls,
        recommendedControls: s.recommendedControls,
        trainingRecommendations: [
          `Complete ${knowledge.linkedCourses[0]?.title || 'Safe Era Competency Training'}`,
        ],
        awarenessRecommendations: [
          'Deliver 15-minute bilingual crew toolbox briefing prior to task authorization',
        ],
        policyImprovements: [
          'Integrate digital PTW and verified helmet sticker validation into site entry workflows',
        ],
        managementRecommendations: [
          'Review leading hazard indicators weekly during leadership HSE walkdowns',
        ],
      },
      knowledgeEnrichment: {
        ...knowledge,
        relatedStandards: standards,
      },
      outputs: {
        executiveSummary: `${s.title}: ${s.summary} Key focus: ${s.lessonsLearned[0]}.`,
        professionalArticle: `${s.title}\n\n${s.summary}\n\nRoot Causes:\n- ${s.rootCauses.join('\n- ')}\n\nRecommended Controls:\n- ${s.recommendedControls.join('\n- ')}`,
        arabicArticle: `${s.titleAr}\n\n${s.summaryAr}\n\nالدروس المستفادة:\n- ${s.lessonsLearned.join('\n- ')}`,
        englishArticle: `${s.title}\n\n${s.summary}\n\nLessons Learned:\n- ${s.lessonsLearned.join('\n- ')}\n\nRecommended Controls:\n- ${s.recommendedControls.join('\n- ')}`,
        safetyAlertVersion: `SAFETY ADVISORY (${s.industry}): ${s.summary} Immediate Control: ${s.recommendedControls[0]}`,
        facebookTeaser: `${teaser.headline}\n${teaser.curiosityTrigger}\n${teaser.ctaLabel}: ${teaser.trackingUrl}`,
        linkedInPostVersion: `HSE Technical Insight: ${s.title}\n\n${s.summary}\n\nExplore Safe Era Research Library: ${buildPublicUrl('/research')}`,
        newsletterVersion: `This week in Safe Era Safety Research: ${s.title}. ${s.summary}`,
      },
      sourceValidation: validateSourceCredibility(s.sourceUrl),
      qualityCheck: {
        educationalOnly: true,
        nonGraphic: true,
        nonSensational: true,
        nonPolitical: true,
        score: 96,
      },
      facebookTeaserPreview: teaser,
      views: 42,
      createdAt: now,
      updatedAt: now,
    };
  });
}

export function readResearchLibrary(): SafetyResearchRecord[] {
  try {
    if (fs.existsSync(RESEARCH_LIBRARY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(RESEARCH_LIBRARY_FILE, 'utf-8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as SafetyResearchRecord[];
      }
    }
  } catch {
    // Seed fallback
  }
  const seeded = buildSeededResearchLibrary();
  fs.writeFileSync(RESEARCH_LIBRARY_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
  return seeded;
}

function saveResearchLibrary(records: SafetyResearchRecord[]): void {
  fs.writeFileSync(RESEARCH_LIBRARY_FILE, JSON.stringify(records, null, 2), 'utf-8');
}

export async function fetchExternalSafetyText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': `SafeEra-Research-Assistant/1.0 (+${PUBLIC_BASE_URL})`,
        Accept: 'text/html,application/xhtml+xml,application/xml,text/plain',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching source URL`);
    }
    const html = await res.text();
    const cleaned = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned.slice(0, 6000);
  } finally {
    clearTimeout(timer);
  }
}

export async function analyzeSafetyResearchInput(params: {
  inputMethod: ResearchInputMethod;
  contentType: ResearchContentType;
  sourceUrl?: string;
  pastedText?: string;
  titleHint?: string;
}): Promise<SafetyResearchRecord> {
  const cleanUrl = params.sourceUrl?.trim() || undefined;
  let sourceText = (params.pastedText || '').trim();
  let urlFetchNote = '';

  if (cleanUrl && sourceText.length < 80) {
    try {
      const fetched = await fetchExternalSafetyText(cleanUrl);
      if (fetched.length > 50) {
        sourceText = sourceText ? `${sourceText}\n\nExtracted Source Text:\n${fetched}` : fetched;
      }
    } catch (err) {
      urlFetchNote =
        err instanceof Error ? `Direct URL fetch note: ${err.message}` : 'Direct URL unavailable';
      if (!sourceText && !params.titleHint?.trim()) {
        throw new Error(
          `Could not fetch content from ${cleanUrl} (${urlFetchNote}). Please paste the article/report excerpt alongside the URL.`,
        );
      }
    }
  }

  if (!sourceText && !params.titleHint?.trim()) {
    throw new Error('Please provide a Source URL, PDF/article excerpt, or title to analyze.');
  }

  const ai = getGeminiClient();
  const researchId = `res_${Date.now().toString(36)}`;
  const now = new Date().toISOString();
  const sourceValidation = validateSourceCredibility(cleanUrl);

  const prompt = [
    'You are the Safe Era AI Safety Research Assistant.',
    'Analyze the following safety information strictly for educational HSE intelligence.',
    'POLICY RULES:',
    '- Educational purpose only. NO graphic descriptions, NO disturbing imagery language, NO sensationalism, NO political content.',
    '- Classify rootCauseCategories ONLY from this exact taxonomy:',
    ROOT_CAUSE_TAXONOMY.join(', '),
    '',
    `Input Method: ${params.inputMethod}`,
    `Content Type: ${params.contentType}`,
    cleanUrl ? `Source URL: ${cleanUrl}` : '',
    params.titleHint ? `Title Hint: ${params.titleHint}` : '',
    urlFetchNote ? urlFetchNote : '',
    '',
    'Source Content:',
    (sourceText || params.titleHint || '').slice(0, 5500),
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'Return complete structured JSON covering extracted metadata, 8 cause dimensions, root cause taxonomy classification, 7 lessons-learned outputs, and 8 multi-format educational outputs (Arabic + English).',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          titleAr: { type: Type.STRING },
          summary: { type: Type.STRING },
          summaryAr: { type: Type.STRING },
          country: { type: Type.STRING },
          industry: { type: Type.STRING },
          date: { type: Type.STRING },
          organization: { type: Type.STRING },
          riskFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
          contributingFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
          immediateCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
          rootCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
          systemFailures: { type: Type.ARRAY, items: { type: Type.STRING } },
          controlFailures: { type: Type.ARRAY, items: { type: Type.STRING } },
          humanFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
          managementFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
          rootCauseCategories: { type: Type.ARRAY, items: { type: Type.STRING } },
          lessonsLearned: { type: Type.ARRAY, items: { type: Type.STRING } },
          preventiveActions: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedControls: { type: Type.ARRAY, items: { type: Type.STRING } },
          trainingRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          awarenessRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          policyImprovements: { type: Type.ARRAY, items: { type: Type.STRING } },
          managementRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          executiveSummary: { type: Type.STRING },
          professionalArticle: { type: Type.STRING },
          arabicArticle: { type: Type.STRING },
          englishArticle: { type: Type.STRING },
          safetyAlertVersion: { type: Type.STRING },
          facebookTeaser: { type: Type.STRING },
          linkedInPostVersion: { type: Type.STRING },
          newsletterVersion: { type: Type.STRING },
        },
        required: [
          'title',
          'titleAr',
          'summary',
          'summaryAr',
          'country',
          'industry',
          'organization',
          'rootCauses',
          'rootCauseCategories',
          'lessonsLearned',
          'recommendedControls',
          'executiveSummary',
          'arabicArticle',
          'englishArticle',
          'facebookTeaser',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim()) as Record<string, unknown>;
  const str = (k: string, fb = '') =>
    typeof parsed[k] === 'string' && (parsed[k] as string).trim() ? (parsed[k] as string).trim() : fb;
  const arr = (k: string, fb: string[] = []) =>
    Array.isArray(parsed[k]) && (parsed[k] as unknown[]).length > 0
      ? (parsed[k] as unknown[]).map((x) => String(x).trim()).filter(Boolean)
      : fb;

  const validCountries: SafetyCountry[] = [
    'Egypt',
    'Saudi Arabia',
    'UAE',
    'Qatar',
    'Kuwait',
    'Bahrain',
    'Oman',
    'Global',
  ];
  const rawCountry = str('country', 'Global');
  const country: SafetyCountry = validCountries.includes(rawCountry as SafetyCountry)
    ? (rawCountry as SafetyCountry)
    : 'Global';

  const validIndustries: SafetyIndustry[] = [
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
  const rawIndustry = str('industry', 'Construction');
  const industry: SafetyIndustry = validIndustries.includes(rawIndustry as SafetyIndustry)
    ? (rawIndustry as SafetyIndustry)
    : 'Construction';

  const extractedTitle = str('title', params.titleHint || 'Safety Intelligence Research Analysis');
  const extractedSummary = str('summary', sourceText.slice(0, 220));
  const rawCategories = arr('rootCauseCategories', ['Procedural Failure']);
  const matchedTaxonomy = rawCategories.filter((c): c is RootCauseCategory =>
    ROOT_CAUSE_TAXONOMY.includes(c as RootCauseCategory),
  );
  const rootCauseCategories: RootCauseCategory[] =
    matchedTaxonomy.length > 0 ? matchedTaxonomy : ['Procedural Failure'];

  const knowledge = enrichSafetyKnowledge({
    title: extractedTitle,
    summary: extractedSummary,
    contentBody: `${extractedSummary} ${sourceText}`,
    contentType: params.contentType as PublishedContentItem['contentType'],
    industry,
    incidentType: 'Training & Awareness',
  });
  const relatedStandards = mapRelatedStandards(`${extractedTitle} ${sourceText}`);

  const teaser = buildFacebookTeaserPayload(
    {
      contentId: researchId,
      title: extractedTitle,
      titleAr: str('titleAr', extractedTitle),
      contentType: params.contentType as PublishedContentItem['contentType'],
      summary: str('facebookTeaser', extractedSummary),
      summaryAr: str('summaryAr', extractedSummary),
      industry,
      language: 'bilingual',
      externalUrl: `/news/${researchId}`,
    },
    { templates: readContentTemplates() },
  );

  const quality = evaluateContentQuality({
    title: extractedTitle,
    summary: extractedSummary,
    contentBody: str('englishArticle', extractedSummary),
  });

  const record: SafetyResearchRecord = {
    researchId,
    inputMethod: params.inputMethod,
    contentType: params.contentType,
    sourceUrl: cleanUrl,
    rawExcerpt: sourceText.slice(0, 800),
    extracted: {
      title: extractedTitle,
      titleAr: str('titleAr', extractedTitle),
      summary: extractedSummary,
      summaryAr: str('summaryAr', extractedSummary),
      country,
      industry,
      category: params.contentType,
      date: str('date', now.slice(0, 10)),
      organization: str('organization', sourceValidation.domain),
    },
    analysis: {
      riskFactors: arr('riskFactors', ['Operational hazard exposure']),
      contributingFactors: arr('contributingFactors', ['Procedural or coordination gap']),
      immediateCauses: arr('immediateCauses', ['Control barrier gap at point of work']),
      rootCauses: arr('rootCauses', ['Management system verification gap']),
      systemFailures: arr('systemFailures', ['Pre-task audit loop weakness']),
      controlFailures: arr('controlFailures', ['Physical or engineering barrier gap']),
      humanFactors: arr('humanFactors', ['Workload and communication clarity']),
      managementFactors: arr('managementFactors', ['Supervision and competence verification']),
      rootCauseCategories,
    },
    lessonsEngine: {
      lessonsLearned: arr('lessonsLearned', ['Verify preventive controls before work release']),
      preventiveActions: arr('preventiveActions', ['Mandate pre-shift inspection checklist']),
      recommendedControls: arr('recommendedControls', ['Enforce hierarchy of controls']),
      trainingRecommendations: arr('trainingRecommendations', [
        knowledge.linkedCourses[0]?.title || 'Safe Era HSE Competency Course',
      ]),
      awarenessRecommendations: arr('awarenessRecommendations', [
        'Run bilingual crew toolbox briefing on findings',
      ]),
      policyImprovements: arr('policyImprovements', ['Audit Permit-to-Work compliance']),
      managementRecommendations: arr('managementRecommendations', ['Track leading safety KPIs']),
    },
    knowledgeEnrichment: {
      ...knowledge,
      relatedStandards,
    },
    outputs: {
      executiveSummary: str('executiveSummary', extractedSummary),
      professionalArticle: str('professionalArticle', str('englishArticle', extractedSummary)),
      arabicArticle: str('arabicArticle', str('summaryAr', extractedSummary)),
      englishArticle: str('englishArticle', extractedSummary),
      safetyAlertVersion: str('safetyAlertVersion', extractedSummary),
      facebookTeaser: str('facebookTeaser', teaser.summary),
      linkedInPostVersion: str('linkedInPostVersion', extractedSummary),
      newsletterVersion: str('newsletterVersion', extractedSummary),
    },
    sourceValidation,
    qualityCheck: {
      educationalOnly: true,
      nonGraphic: quality.nonGraphicCompliant,
      nonSensational: true,
      nonPolitical: true,
      score: quality.qualityScore,
    },
    facebookTeaserPreview: teaser,
    views: 1,
    createdAt: now,
    updatedAt: now,
  };

  const library = readResearchLibrary();
  library.unshift(record);
  saveResearchLibrary(library);
  return record;
}

export async function askSafetyResearchCopilot(params: {
  researchId?: string;
  question: string;
}): Promise<{ answer: string; answerAr: string; referencedCourses: string[]; model: string }> {
  const ai = getGeminiClient();
  const library = readResearchLibrary();
  const record = params.researchId
    ? library.find((r) => r.researchId === params.researchId) || library[0]
    : library[0];

  const contextBlock = record
    ? [
        `Research Title: ${record.extracted.title}`,
        `Organization: ${record.extracted.organization}`,
        `Industry: ${record.extracted.industry} (${record.extracted.country})`,
        `Summary: ${record.extracted.summary}`,
        `Root Causes: ${record.analysis.rootCauses.join(' | ')}`,
        `Root Cause Categories: ${record.analysis.rootCauseCategories.join(', ')}`,
        `Lessons Learned: ${record.lessonsEngine.lessonsLearned.join(' | ')}`,
        `Recommended Controls: ${record.lessonsEngine.recommendedControls.join(' | ')}`,
        `Recommended Safe Era Courses: ${record.knowledgeEnrichment.linkedCourses.map((c) => c.title).join(' | ')}`,
        `Linked Stickers: ${record.knowledgeEnrichment.linkedStickers.map((s) => `${s.code} ${s.name}`).join(', ')}`,
      ].join('\n')
    : 'General Safe Era HSE Knowledge Base';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Admin Question: ${params.question}\n\nSafety Research Context:\n${contextBlock}`,
    config: {
      systemInstruction:
        'You are the Safe Era AI Safety Copilot. Answer the admin question concisely, grounded strictly in the provided safety research record and Safe Era training courses. Return JSON with English answer, Arabic answer, and referencedCourses.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: { type: Type.STRING },
          answerAr: { type: Type.STRING },
          referencedCourses: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['answer', 'answerAr', 'referencedCourses'],
      },
    },
  });

  const parsed = JSON.parse((response.text || '{}').trim()) as {
    answer?: string;
    answerAr?: string;
    referencedCourses?: string[];
  };

  return {
    answer:
      parsed.answer?.trim() ||
      `Based on ${record?.extracted.title || 'Safe Era analysis'}, primary controls focus on ${
        record?.lessonsEngine.recommendedControls[0] || 'Permit-to-Work and hazard verification'
      }.`,
    answerAr:
      parsed.answerAr?.trim() ||
      `بناءً على تحليل ${record?.extracted.titleAr || 'Safe Era'}، تركز الضوابط الأساسية على التحقق من تصاريح العمل وتطبيق التدريب المرتبط.`,
    referencedCourses:
      Array.isArray(parsed.referencedCourses) && parsed.referencedCourses.length > 0
        ? parsed.referencedCourses
        : record?.knowledgeEnrichment.linkedCourses.map((c) => c.title) || [],
    model: 'gemini-4-hydrogen',
  };
}

export async function publishResearchToContentCenter(
  researchId: string,
  publishTarget: PublishTarget,
  adminEmail: string,
) {
  const library = readResearchLibrary();
  const idx = library.findIndex((r) => r.researchId === researchId);
  if (idx === -1) {
    throw new Error('Research dossier not found.');
  }
  const rec = library[idx];

  const mappedContentType: PublishedContentItem['contentType'] =
    rec.contentType === 'ISO Update' ||
    rec.contentType === 'OSHA Update' ||
    rec.contentType === 'NFPA Update' ||
    rec.contentType === 'Standards Update'
      ? 'Standards Update'
      : rec.contentType === 'Safety Alert'
        ? 'Safety Alert'
        : rec.contentType === 'Investigation Report'
          ? 'Investigation Reports'
          : 'Safety Incident';

  const result = await publishContentItem(
    {
      title: rec.extracted.title,
      titleAr: rec.extracted.titleAr,
      contentType: mappedContentType,
      publishTarget,
      language: 'bilingual',
      summary: rec.extracted.summary,
      summaryAr: rec.extracted.summaryAr,
      contentBody: `${rec.outputs.englishArticle}\n\n---\n\n${rec.outputs.arabicArticle}`,
      contentBodyAr: rec.outputs.arabicArticle,
      bannerTheme: rec.contentType.includes('Alert') ? 'crimson' : 'emerald',
      externalUrl: rec.sourceUrl,
      status: 'published',
      facebookPosted: false,
      facebookPublishingMode: 'teaser',
      facebookTeaser: rec.facebookTeaserPreview,
      authorEmail: adminEmail,
      country: rec.extracted.country,
      industry: rec.extracted.industry,
      severity: rec.contentType.includes('Alert') ? 'Critical' : 'High',
      featured: false,
      reviewStatus: 'Approved',
      incidentDetails: {
        whatHappened: rec.extracted.summary,
        location: `${rec.extracted.country} · ${rec.extracted.organization}`,
        industry: rec.extracted.industry,
        incidentCategory: rec.contentType,
        incidentType: 'Training & Awareness',
        potentialCauses: rec.analysis.rootCauses,
        contributingFactors: rec.analysis.contributingFactors,
        lessonsLearned: rec.lessonsEngine.lessonsLearned,
        recommendedControls: rec.lessonsEngine.recommendedControls,
        relatedSafetyTopics: [
          ...rec.analysis.rootCauseCategories.slice(0, 3),
          rec.extracted.industry,
        ],
      },
      educationalLayer: {
        educationalSummary: rec.outputs.executiveSummary,
        rootCauseInsights: rec.analysis.rootCauses,
        preventiveActions: rec.lessonsEngine.preventiveActions,
        trainingRecommendations: rec.lessonsEngine.trainingRecommendations,
      },
      knowledgeEnrichment: rec.knowledgeEnrichment,
      generatedByAi: true,
    },
    adminEmail,
  );

  library[idx] = {
    ...rec,
    publishedContentId: result.item.contentId,
    updatedAt: new Date().toISOString(),
  };
  saveResearchLibrary(library);

  return { research: library[idx], published: result };
}

export function incrementResearchView(researchId: string): SafetyResearchRecord | null {
  const library = readResearchLibrary();
  const idx = library.findIndex((r) => r.researchId === researchId);
  if (idx === -1) return null;
  library[idx].views = (library[idx].views || 0) + 1;
  saveResearchLibrary(library);
  return library[idx];
}

export function getResearchAnalyticsSummary(): ResearchAnalyticsSummary {
  const library = readResearchLibrary();
  const rootMap = new Map<RootCauseCategory, number>();
  for (const cat of ROOT_CAUSE_TAXONOMY) {
    rootMap.set(cat, 0);
  }
  const typeMap = new Map<string, number>();
  const indMap = new Map<string, number>();
  const hazardList: string[] = [];

  let lessonsCount = 0;
  let coursesCount = 0;
  let usageCount = 0;

  for (const rec of library) {
    lessonsCount += rec.lessonsEngine.lessonsLearned.length;
    coursesCount += rec.knowledgeEnrichment.linkedCourses.length;
    usageCount += rec.views || 1;
    typeMap.set(rec.contentType, (typeMap.get(rec.contentType) || 0) + 1);
    indMap.set(rec.extracted.industry, (indMap.get(rec.extracted.industry) || 0) + 1);
    for (const rc of rec.analysis.rootCauseCategories) {
      rootMap.set(rc, (rootMap.get(rc) || 0) + 1);
    }
    hazardList.push(...rec.analysis.riskFactors.slice(0, 2));
  }

  return {
    articlesGenerated: library.filter((r) => Boolean(r.publishedContentId) || Boolean(r.outputs.englishArticle)).length,
    sourcesAnalyzed: library.length,
    lessonsLearnedGenerated: lessonsCount,
    coursesRecommended: coursesCount,
    researchLibraryUsage: usageCount,
    rootCauseDistribution: ROOT_CAUSE_TAXONOMY.map((category) => ({
      category,
      count: rootMap.get(category) || 0,
    })).sort((a, b) => b.count - a.count),
    mostCommonIncidentTypes: Array.from(typeMap.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count),
    mostCommonIndustries: Array.from(indMap.entries())
      .map(([industry, count]) => ({ industry, count }))
      .sort((a, b) => b.count - a.count),
    emergingHazards: Array.from(new Set(hazardList)).slice(0, 6),
    trendingRisks: Array.from(rootMap.entries())
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat]) => cat),
  };
}
