import crypto from 'crypto';
import type { RawRssNewsItem } from './rssService.ts';
import { incidentExistsByHash } from '../database/database.ts';

const HSE_KEYWORDS = [
  'accident',
  'explosion',
  'fire',
  'collapse',
  'injured',
  'injury',
  'injuries',
  'killed',
  'fatality',
  'fatal',
  'construction',
  'worker',
  'gas leak',
  'chemical leak',
  'chemical',
  'crane',
  'excavation',
  'trench',
  'safety',
  'health',
  'osha',
  'hazard',
  'incident',
  'scaffold',
  'fall',
  'confined space',
  'toxic',
  'exposure',
  'silica',
  'asbestos',
  'electrical',
  'arc flash',
  'lockout',
  'loto',
  'ppe',
  'respirator',
  'enforcement',
  'citation',
  'penalty',
  'fine',
  'prosecution',
  'standard',
  'regulation',
  'compliance',
  'inspection',
  'nfpa',
  'iso 45001',
  'niosh',
  'workplace',
  'manufacturing',
  'heat',
];

const HIGH_SIGNAL_INCIDENT_KEYWORDS = [
  'gas leak',
  'chemical leak',
  'crane',
  'excavation',
  'fatality',
  'osha',
  'niosh',
  'scaffold',
  'confined space',
  'arc flash',
  'lockout',
  'workplace',
  'industrial',
  'factory',
];

export function isIncident(news: { title?: string; content?: string; contentSnippet?: string }): boolean {
  const text = `${news.title || ''} ${news.content || news.contentSnippet || ''}`.toLowerCase();
  return HSE_KEYWORDS.some((keyword) => text.includes(keyword));
}

const ALLOWED_DOMAINS = new Set([
  'osha.gov',
  'cdc.gov',
  'dol.gov',
  'hse.gov.uk',
  'osha.europa.eu',
  'ccohs.ca',
  'csb.gov',
  'nfpa.org',
  'iso.org',
  'ilo.org',
  'bbc.co.uk',
  'bbc.com',
  'nytimes.com',
  'sky.com',
]);

export interface FilteredRssCandidate extends RawRssNewsItem {
  externalHash: string;
  keywordMatches: number;
}

export function computeIncidentHash(url: string, title: string): string {
  const normalized = `${url.trim().toLowerCase()}|${title.trim().toLowerCase()}`;
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 32);
}

function isAllowedHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    return Array.from(ALLOWED_DOMAINS).some(
      (domain) => host === domain || host.endsWith(`.${domain}`),
    );
  } catch {
    return false;
  }
}

export function filterAndDeduplicateRssItems(
  rawItems: RawRssNewsItem[],
  maxCandidates = 8,
): FilteredRssCandidate[] {
  const seenHashes = new Set<string>();
  const accepted: FilteredRssCandidate[] = [];

  for (const item of rawItems) {
    if (!isAllowedHost(item.link)) continue;

    const text = `${item.title} ${item.contentSnippet}`.toLowerCase();
    let keywordMatches = 0;
    for (const kw of HSE_KEYWORDS) {
      if (text.includes(kw)) keywordMatches += 1;
    }

    const hasHighSignal = HIGH_SIGNAL_INCIDENT_KEYWORDS.some((kw) => text.includes(kw));
    const passesNewsThreshold =
      item.authorityTier !== 'news' ? keywordMatches >= 1 : keywordMatches >= 2 || hasHighSignal;
    if (!passesNewsThreshold) continue;

    const externalHash = computeIncidentHash(item.link, item.title);
    if (seenHashes.has(externalHash) || incidentExistsByHash(externalHash)) {
      continue;
    }

    seenHashes.add(externalHash);
    accepted.push({
      ...item,
      externalHash,
      keywordMatches,
    });
  }

  accepted.sort((a, b) => b.keywordMatches - a.keywordMatches || b.publishedAt.localeCompare(a.publishedAt));
  return accepted.slice(0, maxCandidates);
}
