import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Database,
  ExternalLink,
  Globe,
  Layers,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { isUserAdmin, type User } from '../lib/firebase';
import {
  triggerAdminUrlJobImport,
  triggerAutomatedJobSync,
  triggerEgyptGulfMigration,
  triggerJobsRollback,
} from '../services/jobImportService';
import type {
  JobBackupSnapshot,
  JobImportRunLog,
  JobImportSourceStatus,
  JobMigrationReport,
  JobValidationReport,
} from '../types/platform';

interface AdminJobsMonitorPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

interface MonitorStats {
  importedJobs: number;
  failedImports: number;
  activeSources: number;
  duplicatesRemoved: number;
  legacyJobsRetained?: number;
  jobsBySourceType?: Array<{ sourceType: string; count: number }>;
  jobsByCountry: Array<{ country: string; count: number }>;
  jobsByCategory: Array<{ category: string; count: number }>;
  topEmployers: Array<{ company: string; count: number }>;
  systemHealth: 'healthy' | 'degraded' | 'error';
}

export default function AdminJobsMonitorPage({ user, onNavigate }: AdminJobsMonitorPageProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [migrating, setMigrating] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [stats, setStats] = useState<MonitorStats>({
    importedJobs: 0,
    failedImports: 0,
    activeSources: 0,
    duplicatesRemoved: 0,
    legacyJobsRetained: 0,
    jobsBySourceType: [],
    jobsByCountry: [],
    jobsByCategory: [],
    topEmployers: [],
    systemHealth: 'healthy',
  });
  const [sourceStatuses, setSourceStatuses] = useState<JobImportSourceStatus[]>([]);
  const [history, setHistory] = useState<JobImportRunLog[]>([]);
  const [migrationReport, setMigrationReport] = useState<JobMigrationReport | null>(null);
  const [backups, setBackups] = useState<JobBackupSnapshot[]>([]);
  const [rollbackBackupId, setRollbackBackupId] = useState<string>('');
  const [rollbackLoading, setRollbackLoading] = useState<boolean>(false);
  const [importUrlInput, setImportUrlInput] = useState<string>('');
  const [importingUrl, setImportingUrl] = useState<boolean>(false);

  const adminMode = isUserAdmin(user);

  async function handleRunRollback() {
    setSyncFeedback(null);
    setRollbackLoading(true);
    try {
      const res = await triggerJobsRollback(rollbackBackupId || undefined);
      await loadMonitorData();
      setSyncFeedback({
        type: 'success',
        text: `Successfully rolled back jobs to backup ${res.restoredBackup.backupId} (${res.jobsCount} jobs restored).`,
      });
    } catch (err) {
      setSyncFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Rollback failed.',
      });
    } finally {
      setRollbackLoading(false);
    }
  }

  async function handleAdminUrlImport(e: React.FormEvent) {
    e.preventDefault();
    setSyncFeedback(null);
    if (!importUrlInput.trim()) return;
    setImportingUrl(true);
    try {
      const res = await triggerAdminUrlJobImport(importUrlInput.trim());
      await loadMonitorData();
      setImportUrlInput('');
      setSyncFeedback({
        type: 'success',
        text: `Successfully imported ${res.addedCount} new jobs from feed URL (${res.parsedCount} parsed, ${res.totalJobs} total active).`,
      });
    } catch (err) {
      setSyncFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'URL job import failed.',
      });
    } finally {
      setImportingUrl(false);
    }
  }

  async function loadMonitorData() {
    setLoading(true);
    try {
      const res = await fetch('/api/jobs/monitor');
      const data = (await res.json()) as {
        ok?: boolean;
        stats?: MonitorStats;
        sourceStatuses?: JobImportSourceStatus[];
        history?: JobImportRunLog[];
        migrationReport?: JobMigrationReport | null;
        backups?: JobBackupSnapshot[];
      };
      if (data.ok && data.stats) {
        setStats(data.stats);
        setSourceStatuses(Array.isArray(data.sourceStatuses) ? data.sourceStatuses : []);
        setHistory(Array.isArray(data.history) ? data.history : []);
        setMigrationReport(data.migrationReport || null);
        setBackups(Array.isArray(data.backups) ? data.backups : []);
      }
    } catch (err) {
      console.warn('Jobs monitor load notice:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMonitorData();
  }, []);

  async function handleRunManualSync() {
    setSyncFeedback(null);
    if (!adminMode) {
      setSyncFeedback({
        type: 'error',
        text: 'Sign in with verified Safe Era Admin account to trigger manual API synchronization.',
      });
      return;
    }

    setSyncing(true);
    try {
      const result = await triggerAutomatedJobSync(true);
      await loadMonitorData();
      setSyncFeedback({
        type: 'success',
        text: `Automated sync finished: ${result.jobs.length} unique HSE jobs normalized (${result.duplicatesRemoved} duplicates removed).`,
      });
    } catch (err) {
      setSyncFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to run manual sync.',
      });
    } finally {
      setSyncing(false);
    }
  }

  async function handleRunSafeMigration() {
    setSyncFeedback(null);
    if (!adminMode) {
      setSyncFeedback({
        type: 'error',
        text: 'Sign in with verified Safe Era Admin account to run or verify non-destructive migration.',
      });
      return;
    }

    setMigrating(true);
    try {
      const res = await triggerEgyptGulfMigration();
      await loadMonitorData();
      setSyncFeedback({
        type: 'success',
        text: `Non-destructive migration verified: ${res.report.recordsPreserved} records preserved, ${res.report.legacyJobsRetained} Legacy jobs retained, ${res.report.newSourcesActivated} Egypt/Gulf sources active.`,
      });
    } catch (err) {
      setSyncFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to execute migration check.',
      });
    } finally {
      setMigrating(false);
    }
  }

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/jobs')}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Back to HSE Jobs Board"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-sm font-extrabold text-white">
                Admin HSE Jobs Intelligence Monitor
              </div>
              <div className="text-[11px] text-slate-400">
                Automated Official API Ingestion · Deduplication &amp; Classification Health
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/jobs')}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              View Jobs Board
            </button>
            <button
              type="button"
              data-testid="run-job-sync-btn"
              disabled={syncing}
              onClick={() => void handleRunManualSync()}
              className="px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing Official Sources...' : 'Run Job Sync Now'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        {syncFeedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
              syncFeedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
            }`}
          >
            {syncFeedback.text}
          </div>
        )}

        {/* Phase 10 Top KPI Strip */}
        <section
          data-testid="jobs-monitor-kpis"
          className="grid grid-cols-2 md:grid-cols-5 gap-4"
        >
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Imported Jobs</div>
            <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
              {stats.importedJobs}
            </div>
          </div>

          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Failed Imports</div>
            <div className="text-2xl font-extrabold font-mono text-rose-400 tabular-nums">
              {stats.failedImports}
            </div>
          </div>

          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Active Sources</div>
            <div className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums">
              {stats.activeSources}
            </div>
          </div>

          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Duplicate Jobs Removed</div>
            <div className="text-2xl font-extrabold font-mono text-amber-300 tabular-nums">
              {stats.duplicatesRemoved}
            </div>
          </div>

          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1 col-span-2 md:col-span-1">
            <div className="text-[11px] text-slate-400">System Health</div>
            <div className="text-base font-extrabold text-emerald-400 flex items-center gap-1.5 pt-1 uppercase">
              <Activity className="w-4 h-4" />
              <span>{stats.systemHealth}</span>
            </div>
          </div>
        </section>

        {/* Non-Destructive Migration Safety & Egypt/Gulf Expansion Report */}
        {migrationReport && (
          <section
            data-testid="migration-report-section"
            className="rounded-xl bg-[#0F172A] border border-emerald-500/30 p-5 space-y-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Migration Safety &amp; Egypt / Gulf Expansion Report</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Zero-data-loss migration audit · Backup{' '}
                  <span className="font-mono text-emerald-300">{migrationReport.backupId}</span> ·{' '}
                  {backups.length} backup snapshot{backups.length === 1 ? '' : 's'} retained
                </p>
              </div>
              <button
                type="button"
                data-testid="run-safe-migration-btn"
                disabled={migrating}
                onClick={() => void handleRunSafeMigration()}
                className="px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-60 text-xs font-bold text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${migrating ? 'animate-spin' : ''}`} />
                <span>{migrating ? 'Verifying Migration...' : 'Re-Verify Safe Migration'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Records Preserved</div>
                <div className="text-xl font-extrabold font-mono text-white tabular-nums mt-0.5">
                  {migrationReport.recordsPreserved}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Records Migrated</div>
                <div className="text-xl font-extrabold font-mono text-sky-300 tabular-nums mt-0.5">
                  {migrationReport.recordsMigrated}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Duplicates Removed</div>
                <div className="text-xl font-extrabold font-mono text-amber-300 tabular-nums mt-0.5">
                  {migrationReport.duplicatesRemoved}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3">
                <div className="text-[11px] text-slate-400">Legacy Jobs Retained</div>
                <div className="text-xl font-extrabold font-mono text-emerald-300 tabular-nums mt-0.5">
                  {migrationReport.legacyJobsRetained}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-slate-400">New Sources Activated</div>
                <div className="text-xl font-extrabold font-mono text-emerald-400 tabular-nums mt-0.5">
                  {migrationReport.newSourcesActivated}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4 space-y-3">
                <div className="font-extrabold text-white uppercase tracking-wider text-[11px]">
                  Source Type Distribution &amp; Match Recalculation
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(migrationReport.sourceTypeBreakdown || {}).map(([st, count]) => (
                    <div
                      key={st}
                      className="flex items-center justify-between border-b border-slate-800/80 pb-1"
                    >
                      <span className="text-slate-300">{st}</span>
                      <span className="font-mono font-bold text-white tabular-nums">{count}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    Evaluated:{' '}
                    <strong className="font-mono text-white tabular-nums">
                      {migrationReport.recalculatedMatchStats.totalEvaluated}
                    </strong>
                  </span>
                  <span>
                    Avg Match:{' '}
                    <strong className="font-mono text-emerald-300 tabular-nums">
                      {migrationReport.recalculatedMatchStats.averageMatchScore}%
                    </strong>
                  </span>
                  <span>
                    Strong Matches:{' '}
                    <strong className="font-mono text-amber-300 tabular-nums">
                      {migrationReport.recalculatedMatchStats.strongMatchesCount}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-4 space-y-2.5">
                <div className="font-extrabold text-white uppercase tracking-wider text-[11px]">
                  Preserved Production Data &amp; Schema Compatibility
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  {(
                    [
                      ['jobs Collection', migrationReport.compatibilityChecks.jobsCollectionPreserved],
                      ['careerProfiles', migrationReport.compatibilityChecks.careerProfilesCompatible],
                      ['careerAlerts', migrationReport.compatibilityChecks.careerAlertsCompatible],
                      ['resumeScores', migrationReport.compatibilityChecks.resumeScoresPreserved],
                      ['careerMatching', migrationReport.compatibilityChecks.careerMatchingCompatible],
                      ['cvBuilder & dashboard', migrationReport.compatibilityChecks.cvBuilderCompatible && migrationReport.compatibilityChecks.dashboardCompatible],
                    ] as Array<[string, boolean]>
                  ).map(([label, ok]) => (
                    <div key={label} className="flex items-center gap-1.5 text-slate-200">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${ok ? 'text-emerald-400' : 'text-amber-400'}`}
                      />
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Validation Report, Rollback & Admin URL Import Section */}
        {migrationReport && migrationReport.validationReport && (
          <section
            data-testid="validation-report-section"
            className="rounded-xl bg-[#0F172A] border border-sky-500/30 p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>Job Data Integrity &amp; Validation Report</span>
              </div>
              <span
                className={`px-2.5 py-1 rounded text-xs font-mono font-bold ${
                  migrationReport.validationReport.passed
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                }`}
              >
                {migrationReport.validationReport.passed ? 'PASSED' : 'FAILED'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {migrationReport.validationReport.checks.map((chk) => (
                <div
                  key={chk.checkId}
                  className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-white">
                    <span>{chk.label}</span>
                    {chk.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">{chk.detail}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Rollback & Admin URL Import Controls */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-amber-400" />
                <span>Zero-Data-Loss Backup Rollback</span>
              </h2>
              <p className="text-xs text-slate-400">
                Restore jobs collection and migration state from an immutable backup snapshot.
              </p>
            </div>

            <div className="space-y-3">
              <select
                aria-label="Select backup snapshot for rollback"
                value={rollbackBackupId}
                onChange={(e) => setRollbackBackupId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
              >
                <option value="">Latest Backup Snapshot ({backups[0]?.backupId || 'Default'})</option>
                {backups.map((b) => (
                  <option key={b.backupId} value={b.backupId}>
                    {b.backupId} ({b.recordCount} records, {String(b.createdAt || '').slice(0, 19)})
                  </option>
                ))}
              </select>

              <button
                type="button"
                data-testid="rollback-jobs-btn"
                disabled={rollbackLoading}
                onClick={() => void handleRunRollback()}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-bold text-amber-300 flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${rollbackLoading ? 'animate-spin' : ''}`} />
                <span>{rollbackLoading ? 'Restoring Backup Snapshot...' : 'Rollback Jobs To Backup'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>Admin Legal Feed URL Import</span>
              </h2>
              <p className="text-xs text-slate-400">
                Import structured JobPosting JSON-LD or RSS/Atom feeds from an authorized URL (SSRF-protected).
              </p>
            </div>

            <form data-testid="admin-import-url-form" onSubmit={handleAdminUrlImport} className="space-y-3">
              <input
                type="url"
                required
                aria-label="Legal career feed URL"
                value={importUrlInput}
                onChange={(e) => setImportUrlInput(e.target.value)}
                placeholder="https://example.com/careers/feed.xml or JSON"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />

              <button
                type="submit"
                disabled={importingUrl}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${importingUrl ? 'animate-spin' : ''}`} />
                <span>{importingUrl ? 'Parsing Feed URL...' : 'Import Jobs From Legal URL'}</span>
              </button>
            </form>
          </div>
        </section>

        {/* Breakdown: Jobs By Country, Jobs By Category, Top Employers */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div
            data-testid="monitor-jobs-by-country"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3"
          >
            <h2 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>Jobs By Country</span>
            </h2>
            <div className="space-y-2">
              {stats.jobsByCountry.map((row) => (
                <div
                  key={row.country}
                  className="flex items-center justify-between text-xs border-b border-slate-800/70 pb-1.5"
                >
                  <span className="text-slate-300">{row.country}</span>
                  <span className="font-mono font-bold text-white tabular-nums">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            data-testid="monitor-jobs-by-category"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3"
          >
            <h2 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              <span>Jobs By Category</span>
            </h2>
            <div className="space-y-2">
              {stats.jobsByCategory.map((row) => (
                <div
                  key={row.category}
                  className="flex items-center justify-between text-xs border-b border-slate-800/70 pb-1.5"
                >
                  <span className="text-slate-300 truncate pr-2">{row.category}</span>
                  <span className="font-mono font-bold text-emerald-300 tabular-nums shrink-0">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            data-testid="monitor-top-employers"
            className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3"
          >
            <h2 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-4 h-4 text-sky-400" />
              <span>Top Employers</span>
            </h2>
            <div className="space-y-2">
              {stats.topEmployers.map((row) => (
                <div
                  key={row.company}
                  className="flex items-center justify-between text-xs border-b border-slate-800/70 pb-1.5"
                >
                  <span className="text-slate-300 truncate pr-2">{row.company}</span>
                  <span className="font-mono font-bold text-amber-300 tabular-nums shrink-0">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Official Legal Job Sources Matrix (Tier 1, Tier 2, Tier 3) */}
        <section
          data-testid="monitor-sources-matrix"
          className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Legal Job Sources Registry (Official APIs &amp; Feeds Only)</span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Zero illegal scraping. Tier 1 &amp; Tier 2 connect via authorized REST APIs; Tier 3 tracks partner API &amp; structured XML/RSS readiness.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading source telemetry...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-2 pr-3 font-semibold">Source</th>
                    <th className="py-2 pr-3 font-semibold">Source Type</th>
                    <th className="py-2 pr-3 font-semibold">Tier</th>
                    <th className="py-2 pr-3 font-semibold">Legal Method</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 pr-3 font-semibold text-right">Imported</th>
                    <th className="py-2 pr-3 font-semibold text-right">Filtered Out</th>
                    <th className="py-2 font-semibold text-right">Docs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {sourceStatuses.map((src) => {
                    const statusBadge =
                      src.status === 'active'
                        ? 'text-emerald-300'
                        : src.status === 'awaiting_credentials'
                          ? 'text-amber-300'
                          : src.status === 'failed'
                            ? 'text-rose-400'
                            : 'text-slate-400';

                    return (
                      <tr key={src.sourceId} className="hover:bg-slate-900/50">
                        <td className="py-2.5 pr-3 font-bold text-white">{src.sourceName}</td>
                        <td className="py-2.5 pr-3 text-amber-300 font-semibold whitespace-nowrap">
                          {src.sourceType || 'Global API'}
                        </td>
                        <td className="py-2.5 pr-3 font-mono uppercase text-[11px] text-sky-300">
                          {src.tier}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300">{src.integrationType}</td>
                        <td className={`py-2.5 pr-3 font-bold ${statusBadge}`}>
                          <span className="inline-flex items-center gap-1">
                            {src.status === 'active' && <CheckCircle2 className="w-3.5 h-3.5" />}
                            {src.status === 'failed' && <AlertTriangle className="w-3.5 h-3.5" />}
                            {src.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-white">
                          {src.importedCount}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-400">
                          {src.rejectedUnrelatedCount}
                        </td>
                        <td className="py-2.5 text-right">
                          <a
                            href={src.docsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                          >
                            <span>Portal</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Sync Runs History */}
        <section className="rounded-xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
          <h2 className="text-xs font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>Automated Import Execution History</span>
          </h2>
          {history.length === 0 ? (
            <div className="text-xs text-slate-400">No historical sync runs recorded yet.</div>
          ) : (
            <div className="space-y-2">
              {history.slice(0, 8).map((run) => (
                <div
                  key={run.runId}
                  className="rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-emerald-300 font-bold">{run.runId}</span>
                    <span className="text-slate-400">by {run.triggeredBy}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[11px]">
                    <span className="text-white">{run.importedCount} imported</span>
                    <span className="text-amber-300">{run.duplicatesRemoved} dupes removed</span>
                    <span className="text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {String(run.createdAt || '').slice(0, 19).replace('T', ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
