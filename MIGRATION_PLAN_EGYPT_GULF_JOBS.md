# Safe Era Automated HSE Jobs Intelligence Platform — Non-Destructive Egypt & Gulf Migration Plan

## 1. Safety Mandate & Zero-Data-Loss Guarantees
This migration upgrades the Safe Era Automated HSE Jobs Intelligence Platform with dedicated **Egypt Focus Sources**, **Gulf Sources**, and **Egyptian Employer Direct Career Pages** while strictly preserving all existing production collections and user state.

**Absolute Guarantees:**
- **DO NOT DELETE** any existing Firestore documents, jobs, user records, or local cache archives.
- **DO NOT RESET** counters, match baselines, resume scores, or historical import telemetry.
- **DO NOT OVERWRITE** user-owned Career Profiles, Resume Scores, Open To Work settings, CV Builder entries, or Career Alerts.

---

## 2. Database Compatibility Matrix
All existing collections, schemas, and routes remain 100% backward-compatible:

| Collection / Module | Compatibility Guarantee | Migration Action |
|---|---|---|
| `jobs/{jobId}` | Preserves all existing fields (`jobId`, `title`, `roleCategory`, `company`, `country`, `sourceTier`, `sourceUrl`, `fingerprint`, `status`, timestamps) | Additive optional fields only: `sourceType`, `isLegacy`, `legacyLabel`, `migratedAt`, `backupRef`, `recalculatedAt` |
| `careerProfiles/{memberId}` | Untouched (`openToWork`, `visibilityMode`, `resumeScore`, `careerReadinessScore`, `targetRole`, PII protection) | Read-only compatibility preserved |
| `careerAlerts/{alertId}` | Preserved with `{ merge: true }`; existing alerts & scores retained | Additive alerts evaluated for new Egypt/Gulf roles |
| `resumeScoreService.ts` | Deterministic 5-category ATS engine untouched | Compatible with `/career-profile` & `/jobs` |
| `careerMatchingService.ts` | Career Ladder & Skill Gap engine untouched | Compatible with `/careers` & `/talent` |
| `cvBuilder` (`/dashboard/cv-builder`) | Work experience, education, skills intact | Used seamlessly by recalculated Job Match Scores |
| `dashboard` (`/dashboard`) | Member dashboard, certificates, stickers intact | Zero route or schema changes |
| `jobBackups/{backupId}` *(New Additive)* | Admin-only immutable backup snapshots | Stores pre-migration job snapshot metadata |
| `jobMigrations/{migrationId}` *(New Additive)* | Admin-only migration audit log | Stores Migration Report counters & verification status |

---

## 3. Step-by-Step Migration Process

### Step 1 — Backup Existing `jobs` Collection
- Read all pre-migration jobs from `data/jobs/jobs_cache.json` (and persisted Firestore `jobs` docs when run by verified Admin).
- Write an immutable timestamped backup snapshot to `data/jobs/backups/jobs_backup_<timestamp>.json` (and Firestore `jobBackups/{backupId}` on Admin sync) before any mutation occurs.

### Step 2 — Add `sourceType` Classification Field
Introduce the additive `sourceType` field with the four exact classifications:
- `'Global API'` (Jooble, Adzuna, USAJOBS, The Muse, Reed)
- `'Egypt Source'` (Wuzzuf, Forasna, وظائف الأهرام, وظائف جريدة الجمهورية, Egypt regional feeds)
- `'Gulf Source'` (Bayt, GulfTalent, Naukrigulf, Rigzone Gulf, GCC partner feeds)
- `'Employer Direct'` (Direct official corporate career portals: Arab Contractors, Orascom, Hassan Allam, Petrojet, ENPPI, GASCO, Elsewedy Electric, Siemens Egypt, Schneider Electric Egypt)

### Step 3 — Mark Old Imported Jobs as `Legacy`
- Every pre-existing job record present prior to this migration is preserved verbatim, assigned its inferred `sourceType`, and marked:
  - `isLegacy: true`
  - `legacyLabel: 'Legacy'`
  - `migratedAt: <ISO timestamp>`
- Existing `jobId` keys and `sourceUrl` links are preserved so no `/job/:jobId` URL or `careerAlerts` reference breaks.

### Step 4 — Activate Official Egypt & Gulf Legal Sources
Register and activate legal structured career feeds (official APIs, public portals, structured feeds — zero illegal scraping):
- **Egypt Focus Sources (`Egypt Source`)**:
  - Wuzzuf (`https://wuzzuf.net`)
  - Forasna (`https://forasna.com`)
  - وظائف الأهرام (`https://gate.ahram.org.eg`)
  - وظائف جريدة الجمهورية (`https://www.gomhuriaonline.com`)
- **Egyptian Company Career Pages (`Employer Direct`)**:
  - Arab Contractors (`https://www.arabcont.com`)
  - Orascom (`https://www.orascom.com`)
  - Hassan Allam (`https://www.hassanallam.com`)
  - Petrojet (`https://www.petrojet.com.eg`)
  - ENPPI (`https://www.enppi.com`)
  - GASCO (`https://www.gasco.com.eg`)
  - Elsewedy Electric (`https://www.elsewedyelectric.com`)
  - Siemens Egypt (`https://www.siemens.com/eg/en.html`)
  - Schneider Electric Egypt (`https://www.se.com/eg/en/`)
- **Gulf Sources (`Gulf Source`)**:
  - Bayt (`https://www.bayt.com`)
  - GulfTalent (`https://www.gulftalent.com`)
  - Naukrigulf (`https://www.naukrigulf.com`)
  - Rigzone (`https://www.rigzone.com`)

### Step 5 — Run Duplicate Detection
- Execute `deduplicateNormalizedJobs()` with legacy jobs placed ahead in merge priority so existing `jobId` keys, `isLegacy` flags, and `legacyLabel` markers are preserved when enriched with higher-detail or salary fields from newly ingested feeds.
- Track exact `duplicatesRemoved` telemetry.

### Step 6 — Recalculate Match Scores
- Execute `evaluateJobMatch()` across all preserved legacy jobs and newly ingested Egypt, Gulf, and Global jobs while keeping existing Match Score snapshots intact in `careerAlerts` and `jobApplications`.
- Expose recalculated average/top match diagnostics in the Migration Report without altering any member's stored Resume Score or Career Profile.

### Step 7 — Preserve Analytics & Generate Migration Report
- Preserve historical `import_runs.json` logs and append a verified migration audit entry.
- Produce `JobMigrationReport` tracking:
  - `recordsPreserved`
  - `recordsMigrated`
  - `duplicatesRemoved`
  - `legacyJobsRetained`
  - `newSourcesActivated`
  - `sourceTypeCounts` (`Global API`, `Egypt Source`, `Gulf Source`, `Employer Direct`)
  - `backupId` & `compatibilityChecks`
- Surface the Migration Report directly in `/admin/jobs-monitor` and return it via `/api/jobs/migration-report`.

---

## 4. Security & Firestore Rules Checklist
- Update `firebase-blueprint.json` with additive optional fields (`sourceType`, `isLegacy`, `legacyLabel`, `migratedAt`, `backupRef`) on `NormalizedHseJob` and add `JobBackupSnapshot` (`/jobBackups/{backupId}`) and `JobMigrationRecord` (`/jobMigrations/{migrationId}`).
- Update `firestore.rules` so both legacy `jobs` documents (without `sourceType`) and migrated documents (with `sourceType` / `isLegacy`) validate cleanly; keep `/jobBackups` and `/jobMigrations` strictly `isAdmin()` read/write.
- Run `npx eslint firestore.rules` and deploy via `fax.DeployRules`.
