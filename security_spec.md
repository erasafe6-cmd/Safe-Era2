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
