# Phase 7H Lite — Safe Era Egypt & Gulf HSE Career Center Upgrade Migration Plan

## 1. Pre-Migration Baseline Report (Current State)
Generated prior to executing Phase 7H Lite modifications:
- **Existing Active Cached Jobs (`data/jobs/jobs_cache.json`)**: `31` active normalized HSE jobs (`10` pre-upgrade `isLegacy: true` jobs + `21` Egypt/Gulf/Company Direct jobs), `0` deleted.
- **Pre-Upgrade `sourceType` Distribution**:
  - `Global API`: `10` (all flagged `isLegacy: true`, `legacyLabel: "Legacy"`)
  - `Egypt Source`: `8`
  - `Gulf Source`: `4`
  - `Employer Direct`: `9`
- **Existing Collections & Systems Preserved (Zero Breaking Changes)**:
  - `jobs`, `careerProfiles`, `careerAlerts`, `jobBackups`, `jobMigrations`, `jobImportRuns`
  - Deterministic engines: `careerMatchingService.ts`, `resumeScoreService.ts`, `jobMatchingService.ts`
  - Active routes: `/`, `/dashboard`, `/dashboard/certificates`, `/dashboard/progress`, `/dashboard/cv-builder`, `/career-profile`, `/careers`, `/talent`, `/employer`, `/jobs`, `/job/:jobId`, `/admin/jobs-monitor`, `/skill-passport`, `/verify`

---

## 2. Zero-Data-Loss & Reversibility Guarantees
1. **No Deletions / No Resets**: Existing `jobs`, `careerProfiles`, `careerAlerts`, `resumeScores`, and `careerMatching` data are never wiped, dropped, or overwritten destructively.
2. **Pre-Migration Atomic Backup**: Before updating any field or adding new sources, an immutable snapshot of `jobs_cache.json`, `import_runs.json`, and `migration_report.json` (plus Firestore collections `jobs`, `careerProfiles`, `careerAlerts` counts/manifests when triggered by Admin) is written to `data/jobs/backups/` and `/jobBackups/{backupId}`.
3. **Backward-Compatible Rules**: `firestore.rules` accepts both the Phase 7H Lite canonical `sourceType` values (`Legacy`, `Egypt`, `Gulf`, `EmployerDirect`, `PartnerSource`) and transitional legacy strings so no existing document reads or writes ever fail.

---

## 3. 9-Step Safe Migration Workflow
1. **Step 1 — Migration Plan & Pre-Migration Report**: Document pre-migration record counts, source inventory, and preserved systems (`MIGRATION_PLAN_PHASE_7H_LITE.md`).
2. **Step 2 — Backup Collections**: Create timestamped pre-migration backup snapshot of `jobs`, `careerProfiles`, `careerAlerts`, `resumeScores`, and `careerMatching` manifest in `data/jobs/backups/` and `/jobBackups/{backupId}`.
3. **Step 3 — Upgrade `sourceType` Schema**: Support `'Legacy' | 'Egypt' | 'Gulf' | 'EmployerDirect' | 'PartnerSource'`.
4. **Step 4 — Preserve & Mark Previously Imported Jobs as `Legacy`**: Tag baseline legacy jobs (`isLegacy: true`, `legacyLabel: "Legacy"`, `sourceType: "Legacy"`) and map existing Phase 7G regional sources cleanly (`Egypt Source -> Egypt`, `Gulf Source -> Gulf`, `Employer Direct -> EmployerDirect`).
5. **Step 5 — Import Egypt & Gulf Legal Sources**:
   - **Egypt Career Portals (`Egypt`)**: Wuzzuf, Forasna, وظائف الأهرام, وظائف جريدة الجمهورية.
   - **Egyptian Company Career Pages (`EmployerDirect`)**: Arab Contractors, Orascom Construction, Hassan Allam, Petrojet, ENPPI, GASCO, Elsewedy Electric, Siemens Egypt, Schneider Electric Egypt, **Egyptian LNG**.
   - **Gulf Career Portals (`Gulf`)**: Bayt, GulfTalent, Naukrigulf, Rigzone.
   - **Gulf Direct & EPC / Partner Sources (`EmployerDirect` & `PartnerSource`)**: Saudi Aramco, SABIC, Maaden, NEOM (`EmployerDirect`), plus Parsons, AECOM, CCC, Bechtel, Petrofac, NES Fircroft, Airswift, Brunel, Petroplan (`PartnerSource`).
   - **Legal Methods**: Official REST APIs, RSS/Atom feeds, Schema.org JSON-LD (`JobPosting`), Verified Company Career Pages, and SSRF-validated Admin Import URL (`/api/jobs/import-url`). Zero illegal scraping.
6. **Step 6 — Duplicate Detection**: Run `deduplicateNormalizedJobs()` retaining highest-quality canonical records and preserving `isLegacy` flags and original `jobId`s.
7. **Step 7 — Recalculate Match Scores**: Re-evaluate Match Scores via `evaluateJobMatch()` while keeping candidate `careerProfiles` & `resumeScores` untouched.
8. **Step 8 — Validate Data Integrity**: Run `validateJobsDataIntegrity()` verifying:
   - `legacyRetained >= baselineLegacyCount` (zero lost legacy jobs)
   - 100% of active jobs have valid `sourceType` (`Legacy`, `Egypt`, `Gulf`, `EmployerDirect`, `PartnerSource`)
   - 100% of active jobs have sanitized `https?://` `sourceUrl`
   - Zero duplicate normalized fingerprints
   - 100% Match Scores bounded within `0–100`
   - All preserved system checks (`careerProfiles`, `careerAlerts`, `resumeScores`, `careerMatching`, `cvBuilder`, `dashboard`) passing
9. **Step 9 — Activation Gate**: Activate updated catalog only when `validationReport.passed === true`. If validation fails, automatically restore the Step 2 backup snapshot (`rollbackJobsToBackup()`).

---

## 4. Rollback Plan
- **Automatic Rollback**: On any Step 8 validation failure, the server aborts activation and restores `jobs_cache.json` and `migration_report.json` from the pre-migration backup snapshot created in Step 2.
- **Manual Admin Rollback**: Verified Safe Era Admins can trigger `POST /api/jobs/rollback` (with optional `backupId`) from `/admin/jobs-monitor` at any time to restore any prior backup snapshot without losing backup audit logs.
