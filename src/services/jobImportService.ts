import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, serverTimestamp } from '../lib/firebase';
import { deduplicateNormalizedJobs } from './jobDeduplicationService';
import {
  inferJobSourceType,
  normalizeAndFilterJobs,
  normalizeLegacySourceType,
} from './jobNormalizationService';
import type {
  CareerAlertRecord,
  JobBackupSnapshot,
  JobImportRunLog,
  JobImportSourceStatus,
  JobMigrationReport,
  JobSourceType,
  JobValidationReport,
  NormalizedHseJob,
  RawExternalJobRecord,
} from '../types/platform';

export interface AggregatedJobsPayload {
  jobs: NormalizedHseJob[];
  sourceStatuses: JobImportSourceStatus[];
  lastRun: JobImportRunLog | null;
  migrationReport?: JobMigrationReport | null;
  validationReport?: JobValidationReport | null;
  duplicatesRemoved: number;
  totalEmployers: number;
  jobsBySourceType: Array<{ sourceType: JobSourceType; count: number }>;
  jobsByCountry: Array<{ country: string; count: number }>;
  jobsByCategory: Array<{ category: string; count: number }>;
  jobsByCompany: Array<{ company: string; count: number }>;
  topEmployers: Array<{ company: string; count: number }>;
}

/**
 * Fetches normalized, deduplicated jobs from the automated backend intelligence pipeline
 * and merges with persisted Firestore `jobs/{jobId}` records non-destructively.
 */
export async function fetchAggregatedHseJobs(): Promise<AggregatedJobsPayload> {
  const [serverRes, firestoreJobsSnap] = await Promise.all([
    fetch('/api/jobs/aggregated')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    getDocs(query(collection(db, 'jobs'), where('status', '==', 'active'), limit(120))).catch(
      () => null,
    ),
  ]);

  const firestoreJobs: NormalizedHseJob[] = firestoreJobsSnap
    ? firestoreJobsSnap.docs.map((d) => {
        const data = d.data() as NormalizedHseJob;
        const resolvedType =
          normalizeLegacySourceType(data.sourceType, data.isLegacy) ||
          inferJobSourceType({
            source: data.source,
            company: data.company,
            country: data.country,
            sourceTier: data.sourceTier,
            sourceUrl: data.sourceUrl,
            isLegacy: data.isLegacy,
          });
        return {
          ...data,
          sourceType: resolvedType,
        };
      })
    : [];

  const serverJobs: NormalizedHseJob[] = Array.isArray(serverRes?.jobs) ? serverRes.jobs : [];

  const { uniqueJobs, duplicatesRemoved } = deduplicateNormalizedJobs([
    ...firestoreJobs,
    ...serverJobs,
  ]);

  const countryMap = new Map<string, number>();
  const catMap = new Map<string, number>();
  const empMap = new Map<string, number>();
  const sourceTypeMap = new Map<JobSourceType, number>();

  for (const job of uniqueJobs) {
    countryMap.set(job.country, (countryMap.get(job.country) || 0) + 1);
    catMap.set(job.roleCategory, (catMap.get(job.roleCategory) || 0) + 1);
    empMap.set(job.company, (empMap.get(job.company) || 0) + 1);
    const st: JobSourceType =
      normalizeLegacySourceType(job.sourceType, job.isLegacy) ||
      inferJobSourceType({
        source: job.source,
        company: job.company,
        country: job.country,
        sourceTier: job.sourceTier,
        sourceUrl: job.sourceUrl,
        isLegacy: job.isLegacy,
      });
    sourceTypeMap.set(st, (sourceTypeMap.get(st) || 0) + 1);
  }

  const sortedCompanies = Array.from(empMap.entries())
    .map(([company, count]) => ({ company, count }))
    .sort((a, b) => b.count - a.count);

  return {
    jobs: uniqueJobs.sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return String(b.postingDate || '').localeCompare(String(a.postingDate || ''));
    }),
    sourceStatuses: Array.isArray(serverRes?.sourceStatuses) ? serverRes.sourceStatuses : [],
    lastRun: (serverRes?.lastRun as JobImportRunLog) || null,
    migrationReport: (serverRes?.migrationReport as JobMigrationReport) || null,
    validationReport: (serverRes?.validationReport as JobValidationReport) || null,
    duplicatesRemoved:
      Math.max(Number(serverRes?.lastRun?.duplicatesRemoved || 0), duplicatesRemoved),
    totalEmployers: empMap.size,
    jobsBySourceType: Array.from(sourceTypeMap.entries())
      .map(([sourceType, count]) => ({ sourceType, count }))
      .sort((a, b) => b.count - a.count),
    jobsByCountry: Array.from(countryMap.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count),
    jobsByCategory: Array.from(catMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    jobsByCompany: sortedCompanies,
    topEmployers: sortedCompanies.slice(0, 10),
  };
}

/**
 * Normalizes and deduplicates raw external records directly on demand.
 */
export function runNormalizationAndDedupPipeline(rawRecords: RawExternalJobRecord[]) {
  const { normalizedJobs, rejectedCount } = normalizeAndFilterJobs(rawRecords);
  const { uniqueJobs, duplicatesRemoved } = deduplicateNormalizedJobs(normalizedJobs);
  return {
    uniqueJobs,
    rejectedCount,
    duplicatesRemoved,
  };
}

async function persistJobsNonDestructivelyToFirestore(params: {
  jobs: NormalizedHseJob[];
  sourceStatuses: JobImportSourceStatus[];
  lastRun: JobImportRunLog | null;
  report?: JobMigrationReport | null;
  adminEmail: string;
}) {
  // 1. Read existing jobs first so we preserve existing createdAt timestamps & back up existing records
  const existingSnap = await getDocs(query(collection(db, 'jobs'), limit(200)));
  const existingMap = new Map<string, NormalizedHseJob>();
  existingSnap.docs.forEach((d) => {
    existingMap.set(d.id, d.data() as NormalizedHseJob);
  });

  // 2. Persist immutable backup snapshot when a migration report is present
  if (params.report) {
    const existingList = Array.from(existingMap.values());
    const backupId = params.report.backupId || `bkp_${Date.now().toString(36)}`;
    await setDoc(doc(db, 'jobBackups', backupId), {
      backupId,
      createdBy: params.adminEmail,
      recordCount: existingList.length,
      jobIds: existingList.map((j) => j.jobId).slice(0, 500),
      backedUpCollections: (
        params.report.backedUpCollections || [
          'jobs',
          'careerProfiles',
          'careerAlerts',
          'resumeScores',
          'careerMatching',
        ]
      ).slice(0, 10),
      snapshotJson: JSON.stringify(existingList).slice(0, 380000),
      note: 'Phase 7H Lite non-destructive pre-migration Firestore jobs backup snapshot',
      createdAt: serverTimestamp(),
    });
  }

  // 3. Upsert jobs preserving existing documents & createdAt
  const batch = writeBatch(db);
  for (const job of params.jobs.slice(0, 80)) {
    const ref = doc(db, 'jobs', job.jobId);
    const existing = existingMap.get(job.jobId);
    const sourceType: JobSourceType =
      normalizeLegacySourceType(job.sourceType, existing?.isLegacy || job.isLegacy) ||
      inferJobSourceType({
        source: job.source,
        company: job.company,
        country: job.country,
        sourceTier: job.sourceTier,
        sourceUrl: job.sourceUrl,
        isLegacy: existing?.isLegacy || job.isLegacy,
      });

    const basePayload = {
      jobId: job.jobId,
      title: job.title,
      roleCategory: job.roleCategory,
      company: job.company,
      country: job.country,
      city: job.city || null,
      industry: job.industry,
      experienceYears: Math.max(0, Math.round(job.experienceYears)),
      experienceLabel: job.experienceLabel || null,
      employmentType: job.employmentType,
      workMode: job.workMode,
      salary: job.salary || null,
      currency: job.currency || null,
      postingDate: job.postingDate,
      expirationDate: job.expirationDate || null,
      source: job.source,
      sourceTier: job.sourceTier,
      sourceType,
      sourceUrl: job.sourceUrl,
      requiredMembershipLevel: job.requiredMembershipLevel,
      requiredStickerKeys: job.requiredStickerKeys.slice(0, 9),
      requiredCertificates: job.requiredCertificates.slice(0, 20),
      requiredSkills: job.requiredSkills.slice(0, 30),
      requirements: job.requirements.slice(0, 20),
      description: job.description,
      fingerprint: job.fingerprint,
      featured: Boolean(job.featured),
      status: 'active',
      isLegacy: Boolean(existing ? existing.isLegacy || job.isLegacy : job.isLegacy),
      legacyLabel: (existing?.isLegacy || job.isLegacy) ? 'Legacy' : null,
      migratedAt: existing?.migratedAt || job.migratedAt || null,
      backupRef: existing?.backupRef || job.backupRef || null,
      updatedAt: serverTimestamp(),
    };

    if (existing) {
      batch.update(ref, basePayload);
    } else {
      batch.set(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
  }

  if (params.lastRun) {
    const runRef = doc(db, 'jobImportRuns', params.lastRun.runId);
    batch.set(runRef, {
      runId: params.lastRun.runId,
      triggeredBy: params.adminEmail,
      importedCount: params.lastRun.importedCount,
      failedCount: params.lastRun.failedCount,
      duplicatesRemoved: params.lastRun.duplicatesRemoved,
      activeSourcesCount: params.lastRun.activeSourcesCount,
      systemHealth: params.lastRun.systemHealth,
      sourceStatuses: params.sourceStatuses.slice(0, 40),
      createdAt: serverTimestamp(),
    });
  }

  if (params.report) {
    const migRef = doc(db, 'jobMigrations', params.report.migrationId);
    batch.set(migRef, {
      migrationId: params.report.migrationId,
      backupId: params.report.backupId,
      triggeredBy: params.adminEmail,
      recordsPreserved: params.report.recordsPreserved,
      recordsMigrated: params.report.recordsMigrated,
      duplicatesRemoved: params.report.duplicatesRemoved,
      legacyJobsRetained: params.report.legacyJobsRetained,
      newJobsAdded: params.report.newJobsAdded ?? 0,
      totalActiveJobs: params.report.totalActiveJobs ?? params.jobs.length,
      newSourcesActivated: params.report.newSourcesActivated,
      sourceTypeBreakdown: params.report.sourceTypeBreakdown,
      activatedSourceNames: params.report.activatedSourceNames.slice(0, 60),
      backedUpCollections: (
        params.report.backedUpCollections || [
          'jobs',
          'careerProfiles',
          'careerAlerts',
          'resumeScores',
          'careerMatching',
        ]
      ).slice(0, 10),
      compatibilityChecks: params.report.compatibilityChecks,
      recalculatedMatchStats: params.report.recalculatedMatchStats,
      validationReport: params.report.validationReport || null,
      rollbackSupported: params.report.rollbackSupported ?? true,
      executedAt: params.report.executedAt,
      createdAt: serverTimestamp(),
    });
  }

  await batch.commit();
}

/**
 * Triggers an automated backend job sync across Official Tier 1, Tier 2, Egypt, Gulf & Employer Direct APIs
 * and (when called by verified Admin) merges normalized jobs & run telemetry into Firestore without deleting existing records.
 */
export async function triggerAutomatedJobSync(syncToFirestore = true): Promise<AggregatedJobsPayload> {
  const currentUser = auth.currentUser;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch('/api/jobs/sync', {
    method: 'POST',
    headers,
    body: JSON.stringify({ manual: true }),
  });
  const payload = (await res.json()) as AggregatedJobsPayload & { error?: string };
  if (!res.ok) {
    throw new Error(payload?.error || 'Failed to execute automated HSE job sync.');
  }

  if (syncToFirestore && currentUser?.emailVerified && payload.jobs.length > 0) {
    try {
      await persistJobsNonDestructivelyToFirestore({
        jobs: payload.jobs,
        sourceStatuses: payload.sourceStatuses || [],
        lastRun: payload.lastRun || null,
        report: payload.migrationReport || null,
        adminEmail: currentUser.email || 'admin',
      });
    } catch (err) {
      // Non-blocking: server cache still holds live jobs even if Firestore quota/non-admin prevents write
      console.warn('Firestore jobs sync notice:', err);
    }
  }

  return payload;
}

/**
 * Runs or re-verifies the 7-step non-destructive Egypt & Gulf job migration via backend + Firestore audit trail.
 */
export async function triggerEgyptGulfMigration(): Promise<{
  report: JobMigrationReport;
  jobs: NormalizedHseJob[];
  sourceStatuses: JobImportSourceStatus[];
}> {
  const currentUser = auth.currentUser;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch('/api/jobs/migrate', {
    method: 'POST',
    headers,
    body: JSON.stringify({ verify: true }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    report: JobMigrationReport;
    jobs: NormalizedHseJob[];
    sourceStatuses: JobImportSourceStatus[];
    lastRun: JobImportRunLog | null;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data?.error || 'Failed to execute non-destructive job migration.');
  }

  if (currentUser?.emailVerified && data.jobs.length > 0) {
    try {
      await persistJobsNonDestructivelyToFirestore({
        jobs: data.jobs,
        sourceStatuses: data.sourceStatuses || [],
        lastRun: data.lastRun || null,
        report: data.report,
        adminEmail: currentUser.email || 'admin',
      });
    } catch (err) {
      console.warn('Firestore migration persistence notice:', err);
    }
  }

  return {
    report: data.report,
    jobs: data.jobs,
    sourceStatuses: data.sourceStatuses,
  };
}

/**
 * Rolls back aggregated jobs to a specified (or latest) backup snapshot (Admin only).
 */
export async function triggerJobsRollback(backupId?: string): Promise<{
  restoredBackup: JobBackupSnapshot;
  jobsCount: number;
  report: JobMigrationReport | null;
}> {
  const currentUser = auth.currentUser;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch('/api/jobs/rollback', {
    method: 'POST',
    headers,
    body: JSON.stringify(backupId ? { backupId } : {}),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    restoredBackup: JobBackupSnapshot;
    jobsCount: number;
    report: JobMigrationReport | null;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data?.error || 'Failed to restore job backup snapshot.');
  }
  return {
    restoredBackup: data.restoredBackup,
    jobsCount: data.jobsCount,
    report: data.report,
  };
}

/**
 * Imports structured Schema.org JobPosting / JSON / RSS jobs from a legal URL (Admin only, SSRF-protected).
 */
export async function triggerAdminUrlJobImport(url: string): Promise<{
  importedFromUrl: string;
  parsedCount: number;
  addedCount: number;
  totalJobs: number;
  duplicatesRemoved: number;
}> {
  const currentUser = auth.currentUser;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (currentUser) {
    const token = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch('/api/jobs/import-url', {
    method: 'POST',
    headers,
    body: JSON.stringify({ url }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    importedFromUrl: string;
    parsedCount: number;
    addedCount: number;
    totalJobs: number;
    duplicatesRemoved: number;
  };
  if (!res.ok || !data.ok) {
    throw new Error(data?.error || 'Failed to import HSE jobs from URL.');
  }
  return {
    importedFromUrl: data.importedFromUrl,
    parsedCount: data.parsedCount,
    addedCount: data.addedCount,
    totalJobs: data.totalJobs,
    duplicatesRemoved: data.duplicatesRemoved,
  };
}

/**
 * Persists top triggered Career Alerts for the authenticated member (deduped by alertId).
 */
export async function syncMemberCareerAlerts(alerts: CareerAlertRecord[]): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified || alerts.length === 0) return;

  for (const alert of alerts.slice(0, 5)) {
    if (alert.userId !== currentUser.uid) continue;
    try {
      await setDoc(
        doc(db, 'careerAlerts', alert.alertId),
        {
          alertId: alert.alertId,
          userId: alert.userId,
          memberId: alert.memberId,
          jobId: alert.jobId,
          jobTitle: alert.jobTitle.slice(0, 180),
          company: alert.company.slice(0, 140),
          country: alert.country.slice(0, 80),
          alertType: alert.alertType,
          triggerReason: alert.triggerReason.slice(0, 240),
          matchScore: Math.max(0, Math.min(100, Math.round(alert.matchScore))),
          read: Boolean(alert.read),
          emailDigestSent: Boolean(alert.emailDigestSent),
          telegramQueued: Boolean(alert.telegramQueued),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } catch {
      // Ignore individual duplicate/permission conflict silently
    }
  }
}
