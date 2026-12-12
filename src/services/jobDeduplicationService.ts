import type { JobSourceTier, NormalizedHseJob } from '../types/platform';

export interface DeduplicationResult {
  uniqueJobs: NormalizedHseJob[];
  duplicatesRemoved: number;
}

const SOURCE_TIER_PRIORITY: Record<JobSourceTier, number> = {
  tier1: 4,
  tier2: 3,
  verified_feed: 2,
  tier3: 1,
};

function scoreJobRecordQuality(job: NormalizedHseJob): number {
  let score = 0;
  if (job.isLegacy) score += 25;
  if (job.sourceType === 'EmployerDirect') score += 12;
  score += (SOURCE_TIER_PRIORITY[job.sourceTier] || 1) * 15;
  score += Math.min(30, Math.round(job.description.length / 40));
  if (job.salary) score += 12;
  if (job.city) score += 5;
  if (job.featured) score += 8;
  score += Math.min(10, job.requiredSkills.length * 2);
  score += Math.min(10, job.requirements.length * 2);
  return score;
}

function normalizeUrlKey(url: string): string {
  try {
    const u = new URL(url);
    const params = new URLSearchParams(u.search);
    for (const key of Array.from(params.keys())) {
      if (key.toLowerCase().startsWith('utm_') || key.toLowerCase() === 'ref') {
        params.delete(key);
      }
    }
    const qs = params.toString();
    const cleanPath = u.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    return `${u.hostname.toLowerCase()}${cleanPath}${qs ? `?${qs.toLowerCase()}` : ''}`;
  } catch {
    return url.trim().toLowerCase();
  }
}

function mergeBestJob(existing: NormalizedHseJob, candidate: NormalizedHseJob): NormalizedHseJob {
  const existingScore = scoreJobRecordQuality(existing);
  const candidateScore = scoreJobRecordQuality(candidate);
  const primary = candidateScore > existingScore ? candidate : existing;
  const secondary = primary === candidate ? existing : candidate;
  const legacyRecord = existing.isLegacy ? existing : candidate.isLegacy ? candidate : null;

  return {
    ...primary,
    jobId: legacyRecord ? legacyRecord.jobId : primary.jobId,
    sourceType: legacyRecord
      ? 'Legacy'
      : primary.sourceType || secondary.sourceType,
    isLegacy: Boolean(existing.isLegacy || candidate.isLegacy),
    legacyLabel: legacyRecord ? 'Legacy' : (primary.legacyLabel ?? secondary.legacyLabel ?? null),
    migratedAt: legacyRecord?.migratedAt || existing.migratedAt || candidate.migratedAt || null,
    backupRef: legacyRecord?.backupRef || existing.backupRef || candidate.backupRef || null,
    city: primary.city || secondary.city,
    salary: primary.salary || secondary.salary || null,
    currency: primary.currency || secondary.currency || null,
    expirationDate: primary.expirationDate || secondary.expirationDate || null,
    featured: primary.featured || secondary.featured,
    requiredStickerKeys: Array.from(
      new Set([...primary.requiredStickerKeys, ...secondary.requiredStickerKeys]),
    ).slice(0, 9),
    requiredSkills: Array.from(
      new Set([...primary.requiredSkills, ...secondary.requiredSkills]),
    ).slice(0, 14),
    requiredCertificates: Array.from(
      new Set([...primary.requiredCertificates, ...secondary.requiredCertificates]),
    ).slice(0, 10),
  };
}

function areSamePostingWindow(dateA: string, dateB: string): boolean {
  const tsA = Date.parse(dateA);
  const tsB = Date.parse(dateB);
  if (Number.isNaN(tsA) || Number.isNaN(tsB)) return true;
  // Treat jobs posted within 14 days with matching Title + Company + Country + Location as duplicates
  return Math.abs(tsA - tsB) <= 14 * 86400 * 1000;
}

/**
 * Phase 5 — Job Deduplication Engine
 * Compares Title, Company, Country, Location (City), Posting Date, and Source URL.
 * Retains the highest quality version and returns duplicatesRemoved metrics.
 */
export function deduplicateNormalizedJobs(jobs: NormalizedHseJob[]): DeduplicationResult {
  const kept: NormalizedHseJob[] = [];
  const urlIndex = new Map<string, number>();
  const fingerprintIndex = new Map<string, number>();
  let duplicatesRemoved = 0;

  for (const job of jobs) {
    const urlKey = normalizeUrlKey(job.sourceUrl);
    const fpKey = `${job.fingerprint}|${(job.city || '').toLowerCase()}`;
    const broadFpKey = `${job.title.toLowerCase().trim()}|${job.company.toLowerCase().trim()}|${job.country.toLowerCase().trim()}`;

    let matchIdx: number | undefined;
    const idxByUrl = urlIndex.get(urlKey);
    if (idxByUrl !== undefined) {
      const existingByUrl = kept[idxByUrl];
      const sameCompany =
        existingByUrl.company.toLowerCase().trim() === job.company.toLowerCase().trim();
      const sameTitle =
        existingByUrl.title.toLowerCase().trim() === job.title.toLowerCase().trim();
      if (sameCompany || sameTitle) {
        matchIdx = idxByUrl;
      }
    }

    if (matchIdx === undefined) {
      const idxByFp = fingerprintIndex.get(fpKey) ?? fingerprintIndex.get(broadFpKey);
      if (idxByFp !== undefined && areSamePostingWindow(kept[idxByFp].postingDate, job.postingDate)) {
        matchIdx = idxByFp;
      }
    }

    if (matchIdx !== undefined) {
      kept[matchIdx] = mergeBestJob(kept[matchIdx], job);
      duplicatesRemoved += 1;
      continue;
    }

    const nextIdx = kept.length;
    kept.push(job);
    urlIndex.set(urlKey, nextIdx);
    fingerprintIndex.set(fpKey, nextIdx);
    fingerprintIndex.set(broadFpKey, nextIdx);
  }

  return {
    uniqueJobs: kept,
    duplicatesRemoved,
  };
}
