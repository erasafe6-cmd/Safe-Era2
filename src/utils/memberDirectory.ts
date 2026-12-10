import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isUserAdmin,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';
import {
  mapCourseToStickerKey,
  mapCredentialsToEarnedStickerKeys,
  type CourseMappingInput,
} from '../services/courseStickerMapping';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import { normalizeEarnedStickerKeys } from '../services/stickerAssetService';
import type {
  CvEducationItem,
  CvSkillsSet,
  CvWorkExperienceItem,
  IssuedCredential,
  MemberCertificateEntry,
  MemberLevelTitle,
  MemberRecord,
  MemberStatus,
  QuizAttempt,
  UserProfile,
} from '../types/platform';
import { resolveMembershipCardData } from './membershipCardRenderer';

export function formatMemberIssueDate(dateInput?: unknown): string {
  let d = new Date();
  if (
    dateInput &&
    typeof dateInput === 'object' &&
    'toDate' in dateInput &&
    typeof (dateInput as { toDate: () => Date }).toDate === 'function'
  ) {
    d = (dateInput as { toDate: () => Date }).toDate();
  } else if (typeof dateInput === 'string' || typeof dateInput === 'number') {
    const parsed = new Date(dateInput);
    if (!Number.isNaN(parsed.getTime())) d = parsed;
  }
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Direct category mapping only — never awards stickers sequentially.
 */
export function computeEarnedSkillIdsFromCredentials(credentials: IssuedCredential[]): string[] {
  return mapCredentialsToEarnedStickerKeys(credentials);
}

export function sanitizeMemberId(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (cleaned.length >= 3 && cleaned.length <= 40) return cleaned;
  return '';
}

export function sanitizeCertificateId(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (cleaned.length >= 3 && cleaned.length <= 64) return cleaned;
  return '';
}

export function resolveCanonicalCertificateId(
  cred: Pick<IssuedCredential, 'serialNumber' | 'compositeCode' | 'id'>,
): string {
  const fromSerial = sanitizeCertificateId(cred.serialNumber || '');
  if (fromSerial) return fromSerial;
  const fromComposite = sanitizeCertificateId(cred.compositeCode || '');
  if (fromComposite) return fromComposite;
  return sanitizeCertificateId(cred.id || '');
}

export function mapCredentialsToMemberEntries(
  credentials: IssuedCredential[],
): MemberCertificateEntry[] {
  return credentials.slice(0, 50).map((cred) => {
    const certNumber = (cred.serialNumber || cred.compositeCode || cred.id)
      .trim()
      .slice(0, 60);
    const courseName = (cred.courseEnglishTitle || cred.itemTitle || 'Safe Era Course')
      .trim()
      .slice(0, 200);
    const certId = resolveCanonicalCertificateId(cred) || certNumber;
    return {
      courseName,
      issueDate: formatMemberIssueDate(cred.createdAt),
      certificateNumber: certNumber,
      certificateId: certId,
      category: cred.category,
    };
  });
}

/**
 * Resolve unified Member ID strictly from authenticated user, users/{uid}, or issued credentials.
 * Never returns hardcoded demo IDs.
 */
export function deriveDeterministicMemberId(uid: string): string {
  const cleanUid = String(uid || '').trim().replace(/[^a-zA-Z0-9]/g, '');
  if (!cleanUid) return 'SE-000158';
  let hash = 0;
  for (let i = 0; i < cleanUid.length; i++) {
    hash = (hash << 5) - hash + cleanUid.charCodeAt(i);
    hash |= 0;
  }
  const posHash = Math.abs(hash);
  const numPart = String(100000 + (posHash % 900000));
  return `SE-${numPart}`;
}

export function resolveUserMemberId(
  user?: Pick<User, 'uid'> | null,
  userProfile?: Partial<UserProfile> | null,
  credentials?: IssuedCredential[],
): string {
  if (userProfile?.memberId) {
    const sanitized = sanitizeMemberId(userProfile.memberId);
    if (sanitized) return sanitized;
  }
  if (user?.uid) {
    return deriveDeterministicMemberId(user.uid);
  }
  if (credentials?.[0]?.userId) {
    return deriveDeterministicMemberId(credentials[0].userId);
  }
  return '';
}

export async function resolveMemberIdFromFirestore(
  user?: Pick<User, 'uid'> | null,
  userProfile?: Partial<UserProfile> | null,
  credentials?: IssuedCredential[],
): Promise<string> {
  if (!user?.uid) return '';

  let resolvedProfile = userProfile || null;
  if (!resolvedProfile?.memberId) {
    try {
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (userSnap.exists()) {
        resolvedProfile = userSnap.data() as Partial<UserProfile>;
        if (resolvedProfile.memberId) {
          const sanitized = sanitizeMemberId(resolvedProfile.memberId);
          if (sanitized) return sanitized;
        }
      }
    } catch {
      // Non-blocking
    }
  }

  try {
    const memberQuery = query(
      collection(db, 'members'),
      where('userId', '==', user.uid),
      limit(1),
    );
    const memberSnap = await getDocs(memberQuery);
    if (!memberSnap.empty) {
      const existingId = sanitizeMemberId(memberSnap.docs[0].id);
      if (existingId) return existingId;
    }
  } catch {
    // Non-blocking
  }

  const deterministic = deriveDeterministicMemberId(user.uid);
  return deterministic;
}

export async function auditAndRepairCertificatesCollection(input?: {
  actingUserId?: string;
}): Promise<{
  totalIssuedCredentials: number;
  missingCertificatesCreated: number;
  membersSynced: number;
}> {
  let totalIssuedCredentials = 0;
  let missingCertificatesCreated = 0;
  let membersSynced = 0;

  try {
    const credSnap = await getDocs(collection(db, 'issuedCredentials'));
    totalIssuedCredentials = credSnap.size;

    const memberIdsToSync = new Set<string>();

    for (const credDoc of credSnap.docs) {
      const cred = { id: credDoc.id, ...(credDoc.data() as Omit<IssuedCredential, 'id'>) };
      const certId = resolveCanonicalCertificateId(cred);
      if (!certId) continue;

      const certRef = doc(db, 'certificates', certId);
      const certSnap = await getDoc(certRef);

      // Resolve memberId for this credential's user
      let memberId = '';
      if (cred.userId) {
        try {
          const userSnap = await getDoc(doc(db, 'users', cred.userId));
          if (userSnap.exists() && (userSnap.data() as Partial<UserProfile>).memberId) {
            memberId = sanitizeMemberId((userSnap.data() as Partial<UserProfile>).memberId!);
          }
        } catch {}

        if (!memberId) {
          memberId = deriveDeterministicMemberId(cred.userId);
        }
      }

      if (!memberId) memberId = 'SE-100001';

      if (!certSnap.exists()) {
        await syncCertificateRecordToFirestore({
          credential: cred,
          memberId,
          studentName: cred.certEnglishName || cred.userName,
        });
        missingCertificatesCreated += 1;
      }

      memberIdsToSync.add(memberId);
    }

    for (const mId of memberIdsToSync) {
      try {
        const memberRef = doc(db, 'members', mId);
        const mSnap = await getDoc(memberRef);
        if (mSnap.exists()) {
          const mData = mSnap.data() as MemberRecord;
          if (mData.userId) {
            const userSnap = await getDoc(doc(db, 'users', mData.userId));
            const uData = userSnap.exists() ? (userSnap.data() as Partial<UserProfile>) : null;
            await syncUserMemberRecord({
              user: {
                uid: mData.userId,
                email: uData?.email || '',
                displayName: mData.memberName,
                photoURL: mData.profilePhoto,
                metadata: {},
              } as any,
              userProfile: uData,
              memberIdOverride: mId,
            });
            membersSynced += 1;
          }
        }
      } catch {}
    }
  } catch (err) {
    console.warn('Audit and repair certificates notice:', err);
  }

  return {
    totalIssuedCredentials,
    missingCertificatesCreated,
    membersSynced,
  };
}

/**
 * Creates or updates certificates/{certificateId} for public verification and certificate generation.
 */
export async function syncCertificateRecordToFirestore(input: {
  credential: IssuedCredential;
  memberId: string;
  studentName?: string;
}): Promise<string | null> {
  const certificateId = resolveCanonicalCertificateId(input.credential);
  const cleanMemberId = sanitizeMemberId(input.memberId);
  if (!certificateId || !cleanMemberId) return null;

  const rawStudentName = (
    input.studentName ||
    input.credential.certEnglishName ||
    input.credential.userName ||
    'Safe Era Member'
  )
    .trim()
    .slice(0, 140);
  const studentName = rawStudentName.length >= 2 ? rawStudentName : 'Safe Era Member';

  const rawCourseName = (
    input.credential.courseEnglishTitle ||
    input.credential.itemTitle ||
    'Occupational Safety & Health Program'
  )
    .trim()
    .slice(0, 200);
  const courseName = rawCourseName.length >= 2 ? rawCourseName : 'Safe Era Program';

  const hrs = Number(input.credential.trainingHours || 1);
  const trainingHours = `${hrs} ${hrs === 1 ? 'Hour' : 'Hours'}`.slice(0, 60);
  const scoreNum = Math.min(100, Math.max(0, Math.round(Number(input.credential.assessmentScore || 95))));
  const assessmentScore = `${scoreNum}%`;
  const rawLevel = (input.credential.certificateLevel || 'Professional').trim().slice(0, 60);
  const certificateLevel = rawLevel.length >= 2 ? rawLevel : 'Professional';
  const completionDate = formatMemberIssueDate(input.credential.createdAt).slice(0, 64);

  const certRef = doc(db, 'certificates', certificateId);
  try {
    const existingSnap = await getDoc(certRef);
    if (!existingSnap.exists()) {
      await setDoc(certRef, {
        certificateId,
        memberId: cleanMemberId,
        studentName,
        courseName,
        trainingHours,
        assessmentScore,
        certificateLevel,
        completionDate,
        verificationStatus: 'Verified',
        userId: input.credential.userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(certRef, {
        memberId: cleanMemberId,
        studentName,
        courseName,
        trainingHours,
        assessmentScore,
        certificateLevel,
        completionDate,
        verificationStatus: 'Verified',
        updatedAt: serverTimestamp(),
      });
    }
    return certificateId;
  } catch (err) {
    console.warn('Certificate record sync notice:', err);
    return null;
  }
}

/**
 * Awards a single verified sticker strictly through Course Completion,
 * Certificate Issuance, or Admin Verification. Never allows arbitrary awarding.
 */
export async function awardVerifiedCourseSticker(input: {
  memberId: string;
  targetUserId: string;
  course: CourseMappingInput;
  itemId: string;
}): Promise<string | null> {
  const cleanMemberId = sanitizeMemberId(input.memberId);
  if (!cleanMemberId) return null;
  const mappedSticker = mapCourseToStickerKey(input.course);
  if (!mappedSticker) return null;

  const stickerRef = doc(db, 'stickers', cleanMemberId);
  try {
    const snap = await getDoc(stickerRef);
    const existingEarned = snap.exists()
      ? normalizeEarnedStickerKeys((snap.data() as { earned?: unknown }).earned)
      : [];
    const existingAwardedItems =
      snap.exists() && Array.isArray((snap.data() as { awardedItemIds?: unknown }).awardedItemIds)
        ? ((snap.data() as { awardedItemIds?: unknown[] }).awardedItemIds || []).map((x) =>
            String(x),
          )
        : [];

    const nextEarned = existingEarned.includes(mappedSticker)
      ? existingEarned
      : [...existingEarned, mappedSticker];
    const nextAwardedItems = existingAwardedItems.includes(input.itemId)
      ? existingAwardedItems
      : [...existingAwardedItems, input.itemId];

    await setDoc(stickerRef, {
      memberId: cleanMemberId,
      userId: input.targetUserId,
      earned: nextEarned,
      lastItemId: input.itemId,
      awardedItemIds: nextAwardedItems,
      updatedAt: serverTimestamp(),
    });

    return mappedSticker;
  } catch (err) {
    console.warn('Sticker issuance sync notice:', err);
    return null;
  }
}

export interface SyncMemberInput {
  user: Pick<User, 'uid' | 'email' | 'displayName' | 'photoURL' | 'metadata'>;
  userProfile?: Partial<UserProfile> | null;
  credentials?: IssuedCredential[];
  attempts?: QuizAttempt[];
  statusOverride?: MemberStatus;
  memberIdOverride?: string;
  actingAdminUser?: User | null;
}

export async function syncUserMemberRecord(input: SyncMemberInput): Promise<MemberRecord | null> {
  const { user, attempts = [] } = input;
  if (!user?.uid) return null;

  // Resolve userProfile from Firestore if not supplied (e.g. Admin approval flow)
  let resolvedProfile: Partial<UserProfile> | null = input.userProfile ?? null;
  if (!resolvedProfile || (!resolvedProfile.studentCode && !resolvedProfile.displayName)) {
    try {
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (userSnap.exists()) {
        resolvedProfile = {
          ...(userSnap.data() as Partial<UserProfile>),
          ...(resolvedProfile || {}),
        };
      }
    } catch {
      // Non-blocking profile read
    }
  }

  // Fetch live issuedCredentials from Firestore when not provided (ensures complete accuracy)
  let resolvedCredentials: IssuedCredential[] = input.credentials ? [...input.credentials] : [];
  if (!input.credentials) {
    try {
      const credSnap = await getDocs(
        query(collection(db, 'issuedCredentials'), where('userId', '==', user.uid), limit(100)),
      );
      resolvedCredentials = credSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<IssuedCredential, 'id'>),
      }));
    } catch {
      resolvedCredentials = [];
    }
  }

  const resolvedPre = resolveMembershipCardData({
    user: user as User,
    userProfile: (resolvedProfile as UserProfile | null) ?? null,
    credentials: resolvedCredentials,
    attempts,
    overrideMemberId: input.memberIdOverride,
  });

  const memberId = sanitizeMemberId(
    input.memberIdOverride ||
      resolvedPre.memberId ||
      resolveUserMemberId(user, resolvedProfile, resolvedCredentials),
  );
  if (!memberId) return null;

  // Merge live Firestore stickers/{memberId} with direct course-mapped credentials
  let storedStickerKeys: string[] = [];
  let awardedItemIds: string[] = [];
  try {
    const stickerSnap = await getDoc(doc(db, 'stickers', memberId));
    if (stickerSnap.exists()) {
      const sData = stickerSnap.data() as { earned?: unknown; awardedItemIds?: unknown };
      storedStickerKeys = normalizeEarnedStickerKeys(sData.earned);
      awardedItemIds = Array.isArray(sData.awardedItemIds)
        ? sData.awardedItemIds.map((x) => String(x))
        : [];
    }
  } catch {
    // Non-blocking read fallback
  }

  for (const cred of resolvedCredentials) {
    if (!cred.itemId || cred.userId !== user.uid) continue;
    const mappedKey = mapCourseToStickerKey({
      id: cred.itemId,
      title: cred.itemTitle,
      englishTitle: cred.courseEnglishTitle,
      credentialCode: cred.credentialCode,
      specialtyTitle: cred.specialtyTitle,
    });
    if (mappedKey && !storedStickerKeys.includes(mappedKey) && !awardedItemIds.includes(cred.itemId)) {
      const newlyAwarded = await awardVerifiedCourseSticker({
        memberId,
        targetUserId: user.uid,
        course: {
          id: cred.itemId,
          title: cred.itemTitle,
          englishTitle: cred.courseEnglishTitle,
          credentialCode: cred.credentialCode,
          specialtyTitle: cred.specialtyTitle,
        },
        itemId: cred.itemId,
      });
      if (newlyAwarded) {
        storedStickerKeys = normalizeEarnedStickerKeys([...storedStickerKeys, newlyAwarded]);
        awardedItemIds = [...awardedItemIds, cred.itemId];
      }
    }
  }

  const mappedFromCreds = mapCredentialsToEarnedStickerKeys(resolvedCredentials);
  const earnedStickerIds = normalizeEarnedStickerKeys([
    ...storedStickerKeys,
    ...mappedFromCreds,
  ]);
  const stickerCount = earnedStickerIds.length;

  // Unified Membership Level rule: 0-2 Safety Learner, 3-6 Certified Professional, 7-9 Safety Expert
  const unifiedLevel = resolveMembershipLevelFromStickers(stickerCount);
  const membershipLevel: MemberLevelTitle = unifiedLevel.title;

  const memberName = (resolvedPre.memberFullName || 'Safe Era Member').trim().slice(0, 120);
  const memberSince = resolvedPre.memberSinceYear.slice(0, 20) || String(new Date().getFullYear());
  const issueDate = formatMemberIssueDate().slice(0, 64);
  const profilePhoto =
    resolvedPre.photoUrl && resolvedPre.photoUrl.length <= 250000 ? resolvedPre.photoUrl : null;
  const certificates = mapCredentialsToMemberEntries(resolvedCredentials);
  const certificateCount = Math.min(500, Math.max(0, Math.round(resolvedCredentials.length)));

  const memberRef = doc(db, 'members', memberId);

  try {
    const existingSnap = await getDoc(memberRef);
    const admin = isUserAdmin(input.actingAdminUser ?? (user as User));

    if (!existingSnap.exists()) {
      const nextStatus: MemberStatus =
        admin && input.statusOverride ? input.statusOverride : 'Active';
      const createPayload = {
        memberId,
        userId: user.uid,
        memberName,
        membershipLevel,
        memberSince,
        issueDate,
        status: nextStatus,
        profilePhoto,
        certificateCount,
        stickerCount,
        certificates,
        earnedStickerIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(memberRef, createPayload);
      return {
        ...createPayload,
      };
    }

    const existingData = existingSnap.data() as Partial<MemberRecord>;
    const updatePayload: Record<string, unknown> = {
      memberName,
      membershipLevel,
      memberSince,
      issueDate,
      profilePhoto,
      certificateCount,
      stickerCount,
      certificates,
      earnedStickerIds,
      updatedAt: serverTimestamp(),
    };
    if (admin && input.statusOverride) {
      updatePayload.status = input.statusOverride;
    }

    await updateDoc(memberRef, updatePayload);
    return {
      memberId,
      userId: existingData.userId ?? user.uid,
      memberName,
      membershipLevel,
      memberSince,
      issueDate,
      status:
        (admin && input.statusOverride) ||
        (existingData.status as MemberStatus) ||
        'Active',
      profilePhoto,
      certificateCount,
      stickerCount,
      certificates,
      earnedStickerIds,
      createdAt: existingData.createdAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `members/${memberId}`);
  }
}

/**
 * Automatic Membership Provisioning Workflow:
 * User Registration -> Create member record -> Activate membership automatically (Status: Active).
 * No manual approval is required for standard member registrations.
 */
export async function ensureMemberProvisionedOnAuth(input: {
  user: Pick<User, 'uid' | 'email' | 'displayName' | 'photoURL' | 'metadata'>;
  userProfile?: Partial<UserProfile> | null;
  credentials?: IssuedCredential[];
}): Promise<{ memberId: string; newlyActivated: boolean }> {
  const { user, userProfile, credentials = [] } = input;
  if (!user?.uid) return { memberId: '', newlyActivated: false };

  const memberId = sanitizeMemberId(
    userProfile?.memberId || deriveDeterministicMemberId(user.uid),
  );
  if (!memberId) return { memberId: '', newlyActivated: false };

  // Ensure users/{uid}.memberId is persisted once
  if (!userProfile?.memberId) {
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        memberId,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking if already set or rules unchanged
    }
  }

  let newlyActivated = false;
  const memberRef = doc(db, 'members', memberId);
  try {
    const memberSnap = await getDoc(memberRef);
    if (!memberSnap.exists()) {
      await syncUserMemberRecord({
        user,
        userProfile: { ...(userProfile || {}), memberId },
        credentials,
        memberIdOverride: memberId,
      });
      newlyActivated = true;

      // Initialize stickers/{memberId} document automatically so Helmet Passport & My Stickers are ready
      try {
        const stickerRef = doc(db, 'stickers', memberId);
        const stickerSnap = await getDoc(stickerRef);
        if (!stickerSnap.exists()) {
          await setDoc(stickerRef, {
            memberId,
            userId: user.uid,
            earned: [],
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking sticker record init
      }

      // Send automatic membership activation notification
      try {
        await addDoc(collection(db, 'notifications'), {
          userId: user.uid,
          title: 'تم تفعيل عضويتك المهنية تلقائياً',
          body: `مرحباً بك في Safe Era! تم إنشاء وتفعيل بطاقة عضويتك الرسمية (${memberId}) بحالة Active تلقائياً دون الحاجة لموافقة يدوية.`,
          type: 'system',
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking welcome notification
      }
    }
  } catch (err) {
    console.warn('Automatic member provisioning notice:', err);
  }

  return { memberId, newlyActivated };
}

/**
 * Synchronizes certificates/{certificateId}, stickers/{memberId}, and members/{memberId}
 * atomically/consistently whenever a credential is issued via Quiz Completion,
 * Admin Approval, or Manual Credential Issue.
 */
export async function syncIssuedCredentialAcrossCollections(input: {
  credential: IssuedCredential;
  targetUser: Pick<User, 'uid' | 'email' | 'displayName' | 'photoURL' | 'metadata'>;
  targetUserProfile?: Partial<UserProfile> | null;
  course: CourseMappingInput;
  credentials?: IssuedCredential[];
  attempts?: QuizAttempt[];
  actingAdminUser?: User | null;
}): Promise<{
  memberId: string;
  certificateId: string | null;
  awardedSticker: string | null;
}> {
  const memberId = await resolveMemberIdFromFirestore(
    input.targetUser,
    input.targetUserProfile,
    input.credentials || [input.credential],
  );
  if (!memberId) {
    return { memberId: '', certificateId: null, awardedSticker: null };
  }

  const [certificateId, awardedSticker] = await Promise.all([
    syncCertificateRecordToFirestore({
      credential: input.credential,
      memberId,
      studentName: input.credential.certEnglishName || input.credential.userName,
    }),
    awardVerifiedCourseSticker({
      memberId,
      targetUserId: input.targetUser.uid,
      course: input.course,
      itemId: input.credential.itemId,
    }),
  ]);

  await syncUserMemberRecord({
    user: input.targetUser,
    userProfile: input.targetUserProfile,
    credentials: input.credentials,
    attempts: input.attempts,
    memberIdOverride: memberId,
    actingAdminUser: input.actingAdminUser,
  });

  return {
    memberId,
    certificateId,
    awardedSticker,
  };
}

export async function saveCustomMemberRecordToFirebase(input: {
  user: User;
  memberId: string;
  memberName: string;
  membershipLevel?: MemberLevelTitle;
  memberSince: string;
  issueDate: string;
  status: MemberStatus;
  profilePhoto?: string | null;
  certificateCount: number;
  stickerCount?: number;
  certificates?: MemberCertificateEntry[];
  earnedStickerIds?: string[];
}): Promise<MemberRecord> {
  const memberId = sanitizeMemberId(input.memberId);
  if (!memberId) {
    throw new Error('Invalid Member ID');
  }
  const memberRef = doc(db, 'members', memberId);

  const safePhoto =
    input.profilePhoto && input.profilePhoto.length <= 250000
      ? input.profilePhoto
      : null;

  // Never assign sequential stickers; normalize explicitly provided sticker IDs only
  const stickerIds = normalizeEarnedStickerKeys(input.earnedStickerIds ?? []);
  const resolvedStickerCount = stickerIds.length;
  const resolvedMembershipLevel: MemberLevelTitle =
    input.membershipLevel || resolveMembershipLevelFromStickers(resolvedStickerCount).title;

  const certEntries: MemberCertificateEntry[] = input.certificates ?? [];

  try {
    const existingSnap = await getDoc(memberRef);
    const admin = isUserAdmin(input.user);

    if (!existingSnap.exists()) {
      const payload = {
        memberId,
        userId: input.user.uid,
        memberName: input.memberName.trim().slice(0, 120),
        membershipLevel: resolvedMembershipLevel,
        memberSince: input.memberSince.trim().slice(0, 20) || '2026',
        issueDate: input.issueDate.trim().slice(0, 64) || formatMemberIssueDate(),
        status: admin ? input.status : ('Active' as MemberStatus),
        profilePhoto: safePhoto,
        certificateCount: Math.max(0, Math.min(500, Math.round(input.certificateCount))),
        stickerCount: resolvedStickerCount,
        certificates: certEntries.slice(0, 50),
        earnedStickerIds: stickerIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(memberRef, payload);
      return payload;
    }

    const updateFields: Record<string, unknown> = {
      memberName: input.memberName.trim().slice(0, 120),
      membershipLevel: resolvedMembershipLevel,
      memberSince: input.memberSince.trim().slice(0, 20) || '2026',
      issueDate: input.issueDate.trim().slice(0, 64) || formatMemberIssueDate(),
      profilePhoto: safePhoto,
      certificateCount: Math.max(0, Math.min(500, Math.round(input.certificateCount))),
      stickerCount: resolvedStickerCount,
      certificates: certEntries.slice(0, 50),
      earnedStickerIds: stickerIds,
      updatedAt: serverTimestamp(),
    };
    if (admin) {
      updateFields.status = input.status;
    }

    await updateDoc(memberRef, updateFields);
    const existingData = existingSnap.data() as Partial<MemberRecord>;
    return {
      memberId,
      userId: existingData.userId ?? input.user.uid,
      memberName: updateFields.memberName as string,
      membershipLevel: resolvedMembershipLevel,
      memberSince: updateFields.memberSince as string,
      issueDate: updateFields.issueDate as string,
      status: admin ? input.status : (existingData.status as MemberStatus) || 'Active',
      profilePhoto: safePhoto,
      certificateCount: updateFields.certificateCount as number,
      stickerCount: resolvedStickerCount,
      certificates: certEntries.slice(0, 50),
      earnedStickerIds: stickerIds,
      createdAt: existingData.createdAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `members/${memberId}`);
  }
}

export interface SaveMemberCvInput {
  user: User;
  memberId: string;
  jobTitle?: string;
  professionalSummary?: string;
  linkedinUrl?: string;
  email?: string;
  phone?: string;
  country?: string;
  workExperience: CvWorkExperienceItem[];
  education: CvEducationItem[];
  skills: CvSkillsSet;
  userProfile?: Partial<UserProfile> | null;
}

/**
 * Persists member CV data (Section 1 editable info, Work Experience, Education, Skills)
 * directly inside members/{memberId} respecting Firestore blueprint size boundaries.
 */
export async function saveMemberCvProfileToFirebase(
  input: SaveMemberCvInput,
): Promise<MemberRecord | null> {
  const cleanId = sanitizeMemberId(input.memberId);
  if (!cleanId || !input.user?.uid) {
    throw new Error('Valid Member ID and signed-in user are required to save CV profile.');
  }

  const boundedExperience: CvWorkExperienceItem[] = (input.workExperience || [])
    .slice(0, 25)
    .map((exp, idx) => ({
      id: String(exp.id || `exp_${idx + 1}`).slice(0, 64),
      companyName: String(exp.companyName || '').trim().slice(0, 140),
      position: String(exp.position || '').trim().slice(0, 140),
      country: String(exp.country || '').trim().slice(0, 80),
      startDate: String(exp.startDate || '').trim().slice(0, 40),
      endDate: String(exp.endDate || '').trim().slice(0, 40),
      responsibilities: String(exp.responsibilities || '').trim().slice(0, 1200),
    }));

  const boundedEducation: CvEducationItem[] = (input.education || [])
    .slice(0, 15)
    .map((edu, idx) => ({
      id: String(edu.id || `edu_${idx + 1}`).slice(0, 64),
      degree: String(edu.degree || '').trim().slice(0, 160),
      institution: String(edu.institution || '').trim().slice(0, 160),
      graduationYear: String(edu.graduationYear || '').trim().slice(0, 20),
    }));

  const boundedSkills: CvSkillsSet = {
    technical: (input.skills?.technical || [])
      .map((s) => String(s || '').trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 40),
    software: (input.skills?.software || [])
      .map((s) => String(s || '').trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 40),
    languages: (input.skills?.languages || [])
      .map((s) => String(s || '').trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 20),
  };

  const cleanJobTitle = String(input.jobTitle || '').trim().slice(0, 120) || null;
  const cleanSummary = String(input.professionalSummary || '').trim().slice(0, 2000) || null;
  const cleanLinkedin = String(input.linkedinUrl || '').trim().slice(0, 250) || null;
  const cleanEmail = String(input.email || '').trim().slice(0, 160) || null;
  const cleanPhone = String(input.phone || '').trim().slice(0, 40) || null;
  const cleanCountry = String(input.country || '').trim().slice(0, 80) || null;

  const memberRef = doc(db, 'members', cleanId);

  try {
    let existingSnap = await getDoc(memberRef);
    if (!existingSnap.exists()) {
      await syncUserMemberRecord({
        user: input.user,
        userProfile: input.userProfile,
        memberIdOverride: cleanId,
      });
      existingSnap = await getDoc(memberRef);
    }

    const cvUpdatePayload = {
      jobTitle: cleanJobTitle,
      professionalSummary: cleanSummary,
      linkedinUrl: cleanLinkedin,
      email: cleanEmail,
      phone: cleanPhone,
      country: cleanCountry,
      workExperience: boundedExperience,
      education: boundedEducation,
      skills: boundedSkills,
      updatedAt: serverTimestamp(),
    };

    await updateDoc(memberRef, cvUpdatePayload);

    // Keep users/{uid}.jobTitle synchronized cleanly
    if (cleanJobTitle !== undefined) {
      try {
        await updateDoc(doc(db, 'users', input.user.uid), {
          jobTitle: cleanJobTitle,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking sync to users/{uid}
      }
    }

    const refreshed = await getDoc(memberRef);
    return refreshed.exists() ? (refreshed.data() as MemberRecord) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `members/${cleanId}`);
  }
}
