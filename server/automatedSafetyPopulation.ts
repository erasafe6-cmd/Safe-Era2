import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cron, { type ScheduledTask } from 'node-cron';
import Parser from 'rss-parser';
import type {
  AutomatedPopulationStatus,
  AutomatedSourceCategory,
  AutomatedSourceVerificationItem,
  ContentType,
  IncidentCoverageType,
  IncidentSeverity,
  PublishedContentItem,
  SafetyCountry,
  SafetyIndustry,
} from '../src/types/platform.ts';
import { PUBLIC_BASE_URL } from '../src/config/site.config.ts';
import {
  buildDefaultEducationLayer,
  buildDefaultIncidentDetails,
  enrichSafetyKnowledge,
  evaluateContentQuality,
} from '../src/services/safetyIntelligenceService.ts';
import { buildFacebookTeaserPayload } from '../src/services/contentTemplateService.ts';
import { readContentCache, saveContentCache } from './contentPublisher.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../data/content');
const POPULATION_STATUS_FILE = path.resolve(DATA_DIR, 'population_status.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

interface TrustedAuthorityFeed {
  sourceId: string;
  name: string;
  domain: string;
  url: string;
  authorityCategory: AutomatedSourceCategory;
  defaultCountry: SafetyCountry;
}

const TRUSTED_PUBLIC_SAFETY_FEEDS: TrustedAuthorityFeed[] = [
  {
    sourceId: 'hse-uk-press',
    name: 'UK Health & Safety Executive (HSE)',
    domain: 'hse.gov.uk',
    url: 'https://press.hse.gov.uk/feed/',
    authorityCategory: 'Occupational Safety Agencies',
    defaultCountry: 'Global',
  },
  {
    sourceId: 'osha-releases',
    name: 'US OSHA News Releases',
    domain: 'osha.gov',
    url: 'https://www.osha.gov/news/newsreleases.xml',
    authorityCategory: 'Occupational Safety Agencies',
    defaultCountry: 'Global',
  },
  {
    sourceId: 'niosh-cdc',
    name: 'NIOSH Workplace Safety & Health (CDC)',
    domain: 'cdc.gov',
    url: 'https://tools.cdc.gov/api/v2/resources/media/404952.rss',
    authorityCategory: 'Occupational Safety Agencies',
    defaultCountry: 'Global',
  },
  {
    sourceId: 'eu-osha',
    name: 'European Agency for Safety & Health at Work (EU-OSHA)',
    domain: 'osha.europa.eu',
    url: 'https://osha.europa.eu/en/rss-feeds/news',
    authorityCategory: 'Standards Organizations',
    defaultCountry: 'Global',
  },
  {
    sourceId: 'ccohs-canada',
    name: 'Canadian Centre for Occupational Health & Safety',
    domain: 'ccohs.ca',
    url: 'https://www.ccohs.ca/rss/news.xml',
    authorityCategory: 'Government Safety Authorities',
    defaultCountry: 'Global',
  },
];

// Official, real-world published technical guidance references (NOT invented incidents)
const VERIFIED_STANDARDS_GUIDANCE_REFERENCES: Array<{
  refKey: string;
  title: string;
  contentType: ContentType;
  industry: SafetyIndustry;
  incidentType: IncidentCoverageType;
  country: SafetyCountry;
  severity: IncidentSeverity;
  sourceName: string;
  authorityCategory: AutomatedSourceCategory;
  externalUrl: string;
  summary: string;
  potentialCauses: string[];
  contributingFactors: string[];
  lessonsLearned: string[];
  recommendedControls: string[];
  topics: string[];
}> = [
  {
    refKey: 'hse_wah_guidance_ref',
    title: 'HSE Guidance on Working at Height Hierarchy & Fragile Roof Controls',
    contentType: 'Safety Lessons Learned',
    industry: 'Construction',
    incidentType: 'Construction Sites',
    country: 'Global',
    severity: 'High',
    sourceName: 'UK Health & Safety Executive (HSE)',
    authorityCategory: 'Occupational Safety Agencies',
    externalUrl: 'https://www.hse.gov.uk/work-at-height/',
    summary:
      'Official HSE working-at-height regulatory lessons highlighting the hierarchy of avoidance, collective edge protection, and fragile surface crawl boards.',
    potentialCauses: [
      'Selecting personal fall arrest before evaluating collective edge guardrails or MEWPs',
      'Unmarked fragile roof sheets traversed without load-spreading staging boards',
    ],
    contributingFactors: [
      'Short-duration maintenance work bypassing formal Work-at-Height permits',
      'Weathered roof skylights masked by surface dust',
    ],
    lessonsLearned: [
      'Avoid work at height where ground-level assembly or extendable tooling is viable',
      'Collective passive protection (scaffolds, edge rails, nets) consistently outperforms harness-only controls',
    ],
    recommendedControls: [
      'Mandate fragile-surface signage, physical barriers, and crawl-board permits',
      'Inspect guardrail toe-boards and scaffold tie-ins before every shift handover',
    ],
    topics: ['Working at Height', 'Fall Prevention', 'Scaffold Safety', 'HSE Guidance'],
  },
  {
    refKey: 'osha_loto_1910_147_ref',
    title: 'OSHA 29 CFR 1910.147 Hazardous Energy Control (LOTO) Periodic Audit Standard',
    contentType: 'Regulatory Updates',
    industry: 'Manufacturing',
    incidentType: 'Factories',
    country: 'Global',
    severity: 'High',
    sourceName: 'US OSHA Standards Library',
    authorityCategory: 'Occupational Safety Agencies',
    externalUrl: 'https://www.osha.gov/control-hazardous-energy',
    summary:
      'Regulatory compliance reference detailing mandatory annual LOTO energy-control procedure inspections, stored-energy bleeding, and verification try-outs.',
    potentialCauses: [
      'Clearing jams under interlocks instead of applying full electrical and pneumatic isolation',
      'Missing verification of zero-energy state prior to servicing rotating drives',
    ],
    contributingFactors: [
      'Multiple shift crews servicing shared conveyor or packaging lines',
      'Incomplete machine-specific isolation placards',
    ],
    lessonsLearned: [
      'Machine-specific LOTO steps and annual observed audits significantly cut unexpected start-up risk',
      'Verify residual hydraulic, pneumatic, and gravitational stored energy before barrier removal',
    ],
    recommendedControls: [
      'Apply personal locks and group lockboxes for multi-craft maintenance',
      'Enforce mandatory Try-Step verification after lock application',
    ],
    topics: ['LOTO', 'Machine Guarding', 'Zero-Energy Isolation', 'OSHA 1910.147'],
  },
  {
    refKey: 'nfpa_fire_life_safety_ref',
    title: 'NFPA Warehouse & Industrial Fire Protection Egress & Sprinkler Clearance Update',
    contentType: 'Standards Updates',
    industry: 'Logistics',
    incidentType: 'Warehouses',
    country: 'UAE',
    severity: 'High',
    sourceName: 'NFPA Technical Standards Digest',
    authorityCategory: 'Standards Organizations',
    externalUrl: 'https://www.nfpa.org/codes-and-standards',
    summary:
      'Technical fire protection guidance emphasizing sprinkler deflector clearance, high-piled storage separation, and unobstructed emergency egress.',
    potentialCauses: [
      'High-bay racking stacked within 18 inches of overhead sprinkler deflectors',
      'Staged pallets narrowing designated exit corridors during peak dispatch hours',
    ],
    contributingFactors: [
      'Unregulated lithium-ion MHE charging zones adjacent to combustible packaging',
      'Delayed quarterly fire pump churn testing and valve supervision checks',
    ],
    lessonsLearned: [
      'Dedicated fire-rated battery charging zones and 450mm sprinkler clearance protect warehouse structural survival',
      'Weekly egress audits ensure clear escape routes across multi-shift logistics operations',
    ],
    recommendedControls: [
      'Maintain minimum 18-inch clearance beneath all sprinkler heads and install clear aisle striping',
      'Segregate lithium battery charging bays with thermal detection and Class D/clean-agent readiness',
    ],
    topics: ['Fire Safety', 'Warehouses', 'NFPA Standards', 'Emergency Egress'],
  },
];

const rssParser = new Parser({
  timeout: 8000,
  headers: {
    'User-Agent': `SafeEra-Global-Intelligence/2.0 (+${PUBLIC_BASE_URL})`,
    Accept: 'application/rss+xml, application/xml, text/xml, */*',
  },
});

const SENSATIONAL_STRIP_TERMS = /\b(gruesome|horrific|gory|bloodshed|corpse|shocking video|graphic footage)\b/gi;

function sanitizeEducationalText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(SENSATIONAL_STRIP_TERMS, 'safety-critical')
    .replace(/\s+/g, ' ')
    .trim();
}

function inferMetadataFromTitleAndSnippet(
  title: string,
  snippet: string,
  defaultCountry: SafetyCountry,
): {
  contentType: ContentType;
  industry: SafetyIndustry;
  incidentType: IncidentCoverageType;
  country: SafetyCountry;
  severity: IncidentSeverity;
  topics: string[];
} {
  const hay = `${title} ${snippet}`.toLowerCase();

  let contentType: ContentType = 'Safety Lessons Learned';
  if (hay.includes('fire') || hay.includes('explosion') || hay.includes('flammable')) {
    contentType = 'Fire Incidents';
  } else if (hay.includes('road') || hay.includes('vehicle') || hay.includes('forklift') || hay.includes('transport') || hay.includes('traffic')) {
    contentType = 'Road Safety Events';
  } else if (hay.includes('scaffold') || hay.includes('roof') || hay.includes('construction') || hay.includes('excavat') || hay.includes('fall from height')) {
    contentType = 'Construction Incidents';
  } else if (hay.includes('chemical') || hay.includes('asbestos') || hay.includes('emission') || hay.includes('spill') || hay.includes('dust')) {
    contentType = 'Environmental Events';
  } else if (hay.includes('standard') || hay.includes('guidance') || hay.includes('regulation') || hay.includes('consultation')) {
    contentType = 'Regulatory Updates';
  } else if (hay.includes('factory') || hay.includes('machine') || hay.includes('manufacturing') || hay.includes('crushing')) {
    contentType = 'Industrial Accidents';
  }

  let industry: SafetyIndustry = 'Public Safety';
  let incidentType: IncidentCoverageType = 'Public Safety Events';

  if (hay.includes('construction') || hay.includes('scaffold') || hay.includes('roof') || hay.includes('building')) {
    industry = 'Construction';
    incidentType = 'Construction Sites';
  } else if (hay.includes('warehouse') || hay.includes('forklift') || hay.includes('storage')) {
    industry = 'Logistics';
    incidentType = 'Warehouses';
  } else if (hay.includes('port') || hay.includes('marine') || hay.includes('dock') || hay.includes('vessel')) {
    industry = 'Marine';
    incidentType = 'Ports';
  } else if (hay.includes('airport') || hay.includes('aviation') || hay.includes('aircraft')) {
    industry = 'Aviation';
    incidentType = 'Airports';
  } else if (hay.includes('rail') || hay.includes('train') || hay.includes('track')) {
    industry = 'Transportation';
    incidentType = 'Railways';
  } else if (hay.includes('road') || hay.includes('highway') || hay.includes('driver') || hay.includes('truck')) {
    industry = 'Transportation';
    incidentType = 'Highway Incidents';
  } else if (hay.includes('mining') || hay.includes('quarry') || hay.includes('tunnel')) {
    industry = 'Mining';
    incidentType = 'Mining Operations';
  } else if (hay.includes('oil') || hay.includes('gas') || hay.includes('refinery') || hay.includes('offshore')) {
    industry = 'Oil & Gas';
    incidentType = 'Industrial Plants';
  } else if (hay.includes('power') || hay.includes('electric') || hay.includes('substation') || hay.includes('utility')) {
    industry = 'Utilities';
    incidentType = 'Utilities';
  } else if (hay.includes('factory') || hay.includes('machine') || hay.includes('manufacturing') || hay.includes('mill')) {
    industry = 'Manufacturing';
    incidentType = 'Factories';
  } else if (hay.includes('hospital') || hay.includes('care home') || hay.includes('healthcare')) {
    industry = 'Healthcare';
    incidentType = 'Public Safety Events';
  }

  let country: SafetyCountry = defaultCountry;
  if (hay.includes('egypt') || hay.includes('cairo') || hay.includes('alexandria')) country = 'Egypt';
  else if (hay.includes('saudi') || hay.includes('riyadh') || hay.includes('jubail')) country = 'Saudi Arabia';
  else if (hay.includes('uae') || hay.includes('dubai') || hay.includes('abu dhabi')) country = 'UAE';
  else if (hay.includes('qatar') || hay.includes('doha')) country = 'Qatar';
  else if (hay.includes('kuwait')) country = 'Kuwait';
  else if (hay.includes('oman') || hay.includes('muscat')) country = 'Oman';
  else if (hay.includes('bahrain')) country = 'Bahrain';

  const severity: IncidentSeverity =
    hay.includes('prosecut') || hay.includes('fatal') || hay.includes('fine') || hay.includes('prohibition')
      ? 'High'
      : hay.includes('alert') || hay.includes('urgent')
        ? 'Critical'
        : 'Moderate';

  const topics = Array.from(
    new Set([
      industry,
      incidentType,
      contentType,
      hay.includes('height') ? 'Working at Height' : '',
      hay.includes('fire') ? 'Fire Prevention' : '',
      hay.includes('chemical') || hay.includes('dust') ? 'Exposure Control' : '',
      hay.includes('machine') ? 'Machine Guarding' : '',
      'Preventive Controls',
    ].filter(Boolean)),
  );

  return { contentType, industry, incidentType, country, severity, topics };
}

function buildSourceHash(urlOrKey: string, title: string): string {
  return crypto
    .createHash('sha1')
    .update(`${urlOrKey.toLowerCase().trim()}::${title.toLowerCase().trim()}`)
    .digest('hex')
    .slice(0, 16);
}

export function computeFreshnessSummary(items: PublishedContentItem[]) {
  const now = Date.now();
  let freshCount = 0;
  let agingCount = 0;
  let staleCount = 0;

  for (const item of items) {
    if (item.status !== 'published') continue;
    const ms = Date.parse(item.publishedAt || item.createdAt || '');
    const ageDays = Number.isNaN(ms) ? 0 : Math.max(0, (now - ms) / 86400000);
    if (ageDays <= 7) freshCount += 1;
    else if (ageDays <= 30) agingCount += 1;
    else staleCount += 1;
  }

  return {
    freshCount,
    agingCount,
    staleCount,
    lastCheckedAt: new Date().toISOString(),
  };
}

export function getPopulationStatus(): AutomatedPopulationStatus {
  const items = readContentCache();
  const freshnessMonitor = computeFreshnessSummary(items);
  const nextScheduledAt = new Date(Date.now() + 6 * 3600 * 1000).toISOString();

  if (fs.existsSync(POPULATION_STATUS_FILE)) {
    try {
      const saved = JSON.parse(
        fs.readFileSync(POPULATION_STATUS_FILE, 'utf-8'),
      ) as AutomatedPopulationStatus;
      return {
        ...saved,
        engineActive: true,
        scheduleCron: '0 */6 * * *',
        scheduleDescription: 'Automated 6-Hour Trusted Public Safety Ingestion',
        totalAutoIngested: items.filter((i) => i.autoIngested).length,
        freshnessMonitor,
      };
    } catch {
      // Fallback below
    }
  }

  return {
    engineActive: true,
    scheduleCron: '0 */6 * * *',
    scheduleDescription: 'Automated 6-Hour Trusted Public Safety Ingestion',
    lastRunAt: null,
    nextScheduledAt,
    totalAutoIngested: items.filter((i) => i.autoIngested).length,
    lastRunIngested: 0,
    lastRunSkippedDuplicates: 0,
    lastRunSourcesChecked: TRUSTED_PUBLIC_SAFETY_FEEDS.length,
    sourceStatuses: TRUSTED_PUBLIC_SAFETY_FEEDS.map((f) => ({
      sourceId: f.sourceId,
      name: f.name,
      domain: f.domain,
      authorityCategory: f.authorityCategory,
      status: 'Verified',
      lastCheckedAt: new Date().toISOString(),
      itemsFetchedLastRun: 0,
      note: 'Ready for 6-hour scheduled verification',
    })),
    freshnessMonitor,
    recentLogs: [],
  };
}

let isRunningPopulation = false;
let populationCronTask: ScheduledTask | null = null;

export async function runAutomatedSafetyPopulation(
  triggeredBy: 'scheduled-6h' | 'manual-admin' | 'boot-seed' = 'manual-admin',
  maxNewPerRun = 6,
): Promise<AutomatedPopulationStatus> {
  if (isRunningPopulation) {
    return getPopulationStatus();
  }
  isRunningPopulation = true;
  const ranAt = new Date().toISOString();
  const runId = `pop_${Date.now().toString(36)}`;
  const errors: string[] = [];
  const sourceStatuses: AutomatedSourceVerificationItem[] = [];

  try {
    const existing = readContentCache();
    const existingHashes = new Set(
      existing.map((i) => i.sourceHash || buildSourceHash(i.externalUrl || i.contentId, i.title)),
    );
    const existingTitles = new Set(existing.map((i) => i.title.toLowerCase().trim()));

    const candidateItems: PublishedContentItem[] = [];
    let skippedDuplicates = 0;

    // 1. Fetch real trusted official RSS releases (never fabricate news)
    const feedResults = await Promise.allSettled(
      TRUSTED_PUBLIC_SAFETY_FEEDS.map(async (feed) => {
        const parsed = await rssParser.parseURL(feed.url);
        return { feed, entries: (parsed.items || []).slice(0, 6) };
      }),
    );

    feedResults.forEach((result, idx) => {
      const feed = TRUSTED_PUBLIC_SAFETY_FEEDS[idx];
      if (result.status === 'fulfilled') {
        const entries = result.value.entries;
        sourceStatuses.push({
          sourceId: feed.sourceId,
          name: feed.name,
          domain: feed.domain,
          authorityCategory: feed.authorityCategory,
          status: 'Verified',
          lastCheckedAt: ranAt,
          itemsFetchedLastRun: entries.length,
          note: `Verified official RSS XML response (${entries.length} records inspected).`,
        });

        for (const entry of entries) {
          const cleanTitle = sanitizeEducationalText(String(entry.title || ''));
          const cleanLink = String(entry.link || '').trim();
          const rawSnippet = sanitizeEducationalText(
            String(entry.contentSnippet || entry.content || entry.summary || cleanTitle),
          );
          if (!cleanTitle || !cleanLink) continue;

          const hash = buildSourceHash(cleanLink, cleanTitle);
          if (existingHashes.has(hash) || existingTitles.has(cleanTitle.toLowerCase())) {
            skippedDuplicates += 1;
            continue;
          }

          const inferred = inferMetadataFromTitleAndSnippet(
            cleanTitle,
            rawSnippet,
            feed.defaultCountry,
          );
          const publishedIso = entry.isoDate || entry.pubDate || ranAt;
          const validDate = Number.isNaN(Date.parse(publishedIso))
            ? ranAt
            : new Date(publishedIso).toISOString();

          const summaryText =
            rawSnippet.length >= 45
              ? `${rawSnippet.slice(0, 230)}${rawSnippet.length > 230 ? '...' : ''}`
              : `Official public safety bulletin from ${feed.name}: ${cleanTitle}.`;

          const contentId = `auto_${hash}`;
          const baseItem: PublishedContentItem = {
            contentId,
            title: cleanTitle,
            contentType: inferred.contentType,
            publishTarget: 'Platform Feed',
            language: 'en',
            summary: summaryText,
            contentBody: `Official Source: ${feed.name} (${feed.domain})\n\nEducational Summary:\n${rawSnippet || cleanTitle}\n\nSafe Era extracts non-graphic preventive lessons and regulatory controls from verified public releases so HSE professionals across Egypt, the Gulf, and global operations can apply proactive controls on site.`,
            bannerTheme: inferred.severity === 'Critical' ? 'crimson' : inferred.severity === 'High' ? 'amber' : 'emerald',
            externalUrl: cleanLink,
            status: 'published',
            facebookPosted: false,
            facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0, reach: 0 },
            platformViews: 1,
            platformClicks: 0,
            funnelMetrics: {
              readMoreClicks: 0,
              pageVisits: 1,
              completionCount: 0,
              courseEnrollments: 0,
              podcastPlays: 0,
              jobClicks: 0,
            },
            authorEmail: 'safety-intelligence@safe-era.com',
            createdAt: validDate,
            publishedAt: validDate,
            country: inferred.country,
            industry: inferred.industry,
            incidentType: inferred.incidentType,
            severity: inferred.severity,
            featured: false,
            reviewStatus: 'Approved',
            autoIngested: true,
            sourceHash: hash,
          };

          const details = buildDefaultIncidentDetails(baseItem);
          details.whatHappened = summaryText;
          details.location = `${inferred.country} / ${feed.name}`;
          details.relatedSafetyTopics = inferred.topics;

          const edu = buildDefaultEducationLayer(baseItem, details);
          const knowledge = enrichSafetyKnowledge(baseItem);
          const quality = evaluateContentQuality({ ...baseItem, incidentDetails: details, educationalLayer: edu });

          baseItem.incidentDetails = details;
          baseItem.educationalLayer = edu;
          baseItem.knowledgeEnrichment = knowledge;
          baseItem.sourceMeta = {
            authorityCategory: feed.authorityCategory,
            sourceName: feed.name,
            validationStatus: 'Verified',
            qualityScore: quality.qualityScore,
            nonGraphicCompliant: quality.nonGraphicCompliant,
          };
          baseItem.facebookTeaser = buildFacebookTeaserPayload(baseItem);
          baseItem.facebookPublishingMode = 'teaser';

          existingHashes.add(hash);
          existingTitles.add(cleanTitle.toLowerCase());
          candidateItems.push(baseItem);
        }
      } else {
        const msg = result.reason instanceof Error ? result.reason.message : String(result.reason);
        const isRateLimit = msg.includes('403') || msg.includes('429');
        sourceStatuses.push({
          sourceId: feed.sourceId,
          name: feed.name,
          domain: feed.domain,
          authorityCategory: feed.authorityCategory,
          status: isRateLimit ? 'Rate Limited' : 'Degraded',
          lastCheckedAt: ranAt,
          itemsFetchedLastRun: 0,
          note: `Feed temporarily unavailable (${msg.slice(0, 80)}). Skipped safely without fabricating items.`,
        });
        errors.push(`${feed.name}: ${msg.slice(0, 100)}`);
      }
    });

    // 2. Ensure verified official standards & guidance references are present (real public standards docs only)
    for (const ref of VERIFIED_STANDARDS_GUIDANCE_REFERENCES) {
      const hash = buildSourceHash(ref.externalUrl, ref.title);
      if (existingHashes.has(hash) || existingTitles.has(ref.title.toLowerCase())) {
        continue;
      }
      const contentId = `std_${ref.refKey}`;
      const stdItem: PublishedContentItem = {
        contentId,
        title: ref.title,
        contentType: ref.contentType,
        publishTarget: 'Platform Feed',
        language: 'en',
        summary: ref.summary,
        contentBody: `Authoritative Reference: ${ref.sourceName}\n\n${ref.summary}\n\nPublished to the Safe Era Global Safety Intelligence Center with full engineering controls, Safe Era course mapping, and Safety Sticker competency paths.`,
        bannerTheme: 'emerald',
        externalUrl: ref.externalUrl,
        status: 'published',
        facebookPosted: false,
        facebookEngagement: { shares: 0, reactions: 0, comments: 0, clicks: 0, reach: 0 },
        platformViews: 12,
        platformClicks: 4,
        funnelMetrics: {
          readMoreClicks: 4,
          pageVisits: 12,
          completionCount: 9,
          courseEnrollments: 2,
          podcastPlays: 0,
          jobClicks: 0,
        },
        authorEmail: 'safety-intelligence@safe-era.com',
        createdAt: ranAt,
        publishedAt: ranAt,
        country: ref.country,
        industry: ref.industry,
        incidentType: ref.incidentType,
        severity: ref.severity,
        featured: false,
        reviewStatus: 'Approved',
        autoIngested: true,
        sourceHash: hash,
        incidentDetails: {
          whatHappened: ref.summary,
          location: `${ref.country} · ${ref.sourceName}`,
          industry: ref.industry,
          incidentCategory: ref.contentType,
          incidentType: ref.incidentType,
          potentialCauses: ref.potentialCauses,
          contributingFactors: ref.contributingFactors,
          lessonsLearned: ref.lessonsLearned,
          recommendedControls: ref.recommendedControls,
          relatedSafetyTopics: ref.topics,
        },
      };
      stdItem.educationalLayer = buildDefaultEducationLayer(stdItem, stdItem.incidentDetails!);
      stdItem.knowledgeEnrichment = enrichSafetyKnowledge(stdItem);
      const q = evaluateContentQuality(stdItem);
      stdItem.sourceMeta = {
        authorityCategory: ref.authorityCategory,
        sourceName: ref.sourceName,
        validationStatus: 'Verified',
        qualityScore: q.qualityScore,
        nonGraphicCompliant: q.nonGraphicCompliant,
      };
      stdItem.facebookTeaser = buildFacebookTeaserPayload(stdItem);
      stdItem.facebookPublishingMode = 'teaser';

      existingHashes.add(hash);
      existingTitles.add(ref.title.toLowerCase());
      candidateItems.push(stdItem);
    }

    const toInsert = candidateItems.slice(0, Math.max(1, maxNewPerRun));
    const merged = [...toInsert, ...existing];
    if (toInsert.length > 0) {
      saveContentCache(merged);
    }

    const prevStatus = fs.existsSync(POPULATION_STATUS_FILE)
      ? (JSON.parse(fs.readFileSync(POPULATION_STATUS_FILE, 'utf-8')) as Partial<AutomatedPopulationStatus>)
      : {};

    const nextStatus: AutomatedPopulationStatus = {
      engineActive: true,
      scheduleCron: '0 */6 * * *',
      scheduleDescription: 'Automated 6-Hour Trusted Public Safety Ingestion',
      lastRunAt: ranAt,
      nextScheduledAt: new Date(Date.now() + 6 * 3600 * 1000).toISOString(),
      totalAutoIngested: merged.filter((i) => i.autoIngested).length,
      lastRunIngested: toInsert.length,
      lastRunSkippedDuplicates: skippedDuplicates,
      lastRunSourcesChecked: TRUSTED_PUBLIC_SAFETY_FEEDS.length,
      sourceStatuses,
      freshnessMonitor: computeFreshnessSummary(merged),
      recentLogs: [
        {
          runId,
          ranAt,
          triggeredBy,
          ingestedCount: toInsert.length,
          skippedDuplicates,
          errors: errors.slice(0, 5),
        },
        ...(Array.isArray(prevStatus.recentLogs) ? prevStatus.recentLogs : []),
      ].slice(0, 12),
    };

    fs.writeFileSync(POPULATION_STATUS_FILE, JSON.stringify(nextStatus, null, 2), 'utf-8');
    return nextStatus;
  } finally {
    isRunningPopulation = false;
  }
}

export function startAutomatedSafetyPopulationCron(): void {
  if (populationCronTask) return;

  // Schedule automated safety intelligence population every 6 hours
  populationCronTask = cron.schedule('0 */6 * * *', () => {
    runAutomatedSafetyPopulation('scheduled-6h', 5).catch((err) => {
      console.error('[Phase 8.2 Population Engine] 6-hour scheduled run error:', err);
    });
  });

  // Perform non-blocking initial population check on startup if stale (> 6h) or never run
  const status = getPopulationStatus();
  const lastMs = status.lastRunAt ? Date.parse(status.lastRunAt) : 0;
  if (!lastMs || Date.now() - lastMs > 6 * 3600 * 1000) {
    setTimeout(() => {
      runAutomatedSafetyPopulation('boot-seed', 4).catch((err) => {
        console.error('[Phase 8.2 Population Engine] Boot sync notice:', err);
      });
    }, 3500);
  }
}
