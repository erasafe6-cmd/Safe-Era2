import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { SAFETY_SKILLS_REGISTRY } from '../data/safetySkillsRegistry';
import {
  db,
  handleFirestoreError,
  isUserAdmin,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';
import type {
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

export function computeEarnedSkillIdsFromCredentials(credentials: IssuedCredential[]): string[] {
  if (credentials.length === 0) return [];
  const count = Math.min(
    SAFETY_SKILLS_REGISTRY.length,
    Math.max(3, credentials.length * 2),
  );
  return SAFETY_SKILLS_REGISTRY.slice(0, count).map((s) => s.id);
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
    const certId = (cred.compositeCode || cred.serialNumber || cred.id)
      .trim()
      .slice(0, 60);
    return {
      courseName,
      issueDate: formatMemberIssueDate(cred.createdAt),
      certificateNumber: certNumber,
      certificateId: certId,
      category: cred.category,
    };
  });
}

export function sanitizeMemberId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '');
  if (cleaned.length >= 3 && cleaned.length <= 40) return cleaned;
  return 'SE-000158';
}

export interface SyncMemberInput {
  user: User;
  userProfile?: UserProfile | null;
  credentials?: IssuedCredential[];
  attempts?: QuizAttempt[];
  statusOverride?: MemberStatus;
  memberIdOverride?: string;
}

export async function syncUserMemberRecord(input: SyncMemberInput): Promise<MemberRecord> {
  const { user, userProfile, credentials = [], attempts = [] } = input;
  const resolved = resolveMembershipCardData({
    user,
    userProfile,
    credentials,
    attempts,
    overrideMemberId: input.memberIdOverride,
  });

  const memberId = sanitizeMemberId(resolved.memberId);
  const memberName = (resolved.memberFullName || 'Safe Era Member').trim().slice(0, 120);
  const membershipLevel: MemberLevelTitle = resolved.tierLabel;
  const memberSince = resolved.memberSinceYear.slice(0, 20) || String(new Date().getFullYear());
  const issueDate = formatMemberIssueDate().slice(0, 64);
  const profilePhoto =
    resolved.photoUrl && resolved.photoUrl.length <= 250000 ? resolved.photoUrl : null;
  const certificates = mapCredentialsToMemberEntries(credentials);
  const earnedStickerIds = computeEarnedSkillIdsFromCredentials(credentials);
  const certificateCount = Math.min(500, Math.max(0, Math.round(credentials.length)));
  const stickerCount = Math.min(200, Math.max(0, earnedStickerIds.length));

  const memberRef = doc(db, 'members', memberId);

  try {
    const existingSnap = await getDoc(memberRef);
    const admin = isUserAdmin(user);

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
        photoUrl: profilePhoto,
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
      photoUrl: profilePhoto,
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

export async function saveCustomMemberRecordToFirebase(input: {
  user: User;
  memberId: string;
  memberName: string;
  membershipLevel: MemberLevelTitle;
  memberSince: string;
  issueDate: string;
  status: MemberStatus;
  profilePhoto?: string | null;
  certificateCount: number;
  stickerCount: number;
  certificates?: MemberCertificateEntry[];
  earnedStickerIds?: string[];
}): Promise<MemberRecord> {
  const memberId = sanitizeMemberId(input.memberId);
  const memberRef = doc(db, 'members', memberId);

  const safePhoto =
    input.profilePhoto && input.profilePhoto.length <= 250000
      ? input.profilePhoto
      : null;

  const stickerIds =
    input.earnedStickerIds ??
    SAFETY_SKILLS_REGISTRY.slice(
      0,
      Math.min(SAFETY_SKILLS_REGISTRY.length, Math.max(0, input.stickerCount)),
    ).map((s) => s.id);

  const certEntries: MemberCertificateEntry[] =
    input.certificates ?? [
      {
        courseName:
          'Comprehensive Introduction to Occupational Safety & Health (HSE Fundamentals)',
        issueDate: '06 December 2026',
        certificateNumber: 'SE-2026-FPWH-KQL9',
        certificateId: 'SE-2026-OSH-WS-S3H',
        category: 'free_podcast',
      },
    ];

  try {
    const existingSnap = await getDoc(memberRef);
    const admin = isUserAdmin(input.user);

    if (!existingSnap.exists()) {
      const payload = {
        memberId,
        userId: input.user.uid,
        memberName: input.memberName.trim().slice(0, 120),
        membershipLevel: input.membershipLevel,
        memberSince: input.memberSince.trim().slice(0, 20) || '2026',
        issueDate: input.issueDate.trim().slice(0, 64) || formatMemberIssueDate(),
        status: admin ? input.status : ('Active' as MemberStatus),
        profilePhoto: safePhoto,
        photoUrl: safePhoto,
        certificateCount: Math.max(0, Math.min(500, Math.round(input.certificateCount))),
        stickerCount: Math.max(0, Math.min(200, Math.round(input.stickerCount))),
        certificates: certEntries.slice(0, 50),
        earnedStickerIds: stickerIds.slice(0, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(memberRef, payload);
      return payload;
    }

    const updateFields: Record<string, unknown> = {
      memberName: input.memberName.trim().slice(0, 120),
      membershipLevel: input.membershipLevel,
      memberSince: input.memberSince.trim().slice(0, 20) || '2026',
      issueDate: input.issueDate.trim().slice(0, 64) || formatMemberIssueDate(),
      profilePhoto: safePhoto,
      photoUrl: safePhoto,
      certificateCount: Math.max(0, Math.min(500, Math.round(input.certificateCount))),
      stickerCount: Math.max(0, Math.min(200, Math.round(input.stickerCount))),
      certificates: certEntries.slice(0, 50),
      earnedStickerIds: stickerIds.slice(0, 40),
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
      membershipLevel: input.membershipLevel,
      memberSince: updateFields.memberSince as string,
      issueDate: updateFields.issueDate as string,
      status: admin ? input.status : (existingData.status as MemberStatus) || 'Active',
      profilePhoto: safePhoto,
      certificateCount: updateFields.certificateCount as number,
      stickerCount: updateFields.stickerCount as number,
      certificates: certEntries.slice(0, 50),
      earnedStickerIds: stickerIds.slice(0, 40),
      createdAt: existingData.createdAt,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `members/${memberId}`);
  }
}
