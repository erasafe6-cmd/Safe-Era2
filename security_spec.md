# Safe Era Security Specification

## 1. Data Invariants
1. A user cannot assign themselves the `admin` role during profile creation or update; admin privileges belong strictly to verified `knightsacademy3@gmail.com` and `erasafe6@gmail.com`.
2. A user cannot approve or reject their own `paymentRequests` or forge `entitlements`.
3. A user cannot mint `issuedCredentials` unless `quizAttempts/{uid}_{itemId}.passed == true` AND `entitlements/{uid}_{itemId}` exists (or written by verified admin).
4. PII (`users/{uid}`) and personal records (`quizAttempts`, `paymentRequests`, `safetyDocuments`, `issuedCredentials`) can never be read or listed by other non-admin users.
5. All `createdAt` and `updatedAt` timestamps must match `request.time`.

## 2. Adversarial Payloads Covered by Rules
- Self-escalation: creating `users/{uid}` with `role: 'admin'`.
- Shadow field injection: adding `isApproved: true` to `paymentRequests`.
- Email spoofing: unverified token claiming `knightsacademy3@gmail.com` or `erasafe6@gmail.com`.
- Unpaid credential forgery: writing `issuedCredentials/{uid}_fp-1` without an `entitlements` doc.
- Unpassed credential forgery: writing `issuedCredentials/{uid}_fp-1` without `quizAttempts.passed == true`.
- Cross-user PII read: `get(/users/otherUid)`.
- Payment status bypass: updating own `paymentRequests` from `pending` to `approved`.
- Terminal state mutation: modifying an already `approved` `paymentRequest` as a non-admin.
- Oversized ID poisoning: 1KB document ID in any path.
- Client timestamp spoofing: setting `createdAt` to a past timestamp.
- Unbounded array injection: injecting > 30 elements in `wrongQuestionIds`.
- Blanket query scraping: listing all `paymentRequests` as a non-admin without `userId == request.auth.uid`.
- Private career profile exposure: reading or listing `careerProfiles/{memberId}` when `visibilityMode == 'private'` as another user.
- Verified-employer-only profile scraping: reading `visibilityMode == 'verified_employers_only'` without a verified employer record.
- Candidate PII leakage: storing `email` or `phone` inside `careerProfiles`, `jobApplications`, or `/talent` listings.
- Unverified job posting: creating `hseJobs` without a verified `employers/{uid}` record.
- Cross-applicant snooping: reading `jobApplications` or `contactRequests` belonging to a different applicant or employer.
- Unapproved contact bypass: creating `contactRequests` directly with `status: 'approved'` instead of `'pending'` candidate consent.
- Unauthorized job ingestion: creating or mutating `/jobs/{jobId}` or `/jobImportRuns/{runId}` as a non-admin user.
- Malicious external redirect URL: storing `javascript:` or non-HTTP/HTTPS `sourceUrl` in `/jobs/{jobId}`.
- Cross-user career alert snooping or spoofing: creating or reading `/careerAlerts/{alertId}` for another `userId`.
- Unauthorized migration or backup tampering: creating, modifying, or deleting `/jobBackups/{backupId}` or `/jobMigrations/{migrationId}` as a non-admin, or deleting immutable backup snapshots.
- Spoofed job sourceType injection: setting invalid `sourceType` values outside `'Legacy' | 'Egypt' | 'Gulf' | 'EmployerDirect' | 'PartnerSource'` (and transitional legacy values) in `/jobs/{jobId}`.
- SSRF via Admin Import URL (`/api/jobs/import-url`): unauthenticated request, non-admin caller, non-HTTP/HTTPS scheme, or private/loopback/link-local target IP (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `.local`/`.internal`) rejected before outbound fetch.
- Destructive job rollback bypass: `/api/jobs/rollback` requires verified admin credentials and validates requested backup file paths inside `data/jobs/backups/`.
