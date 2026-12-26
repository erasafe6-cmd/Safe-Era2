import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { stripNonLatinText } from '../data/seedCatalog';
import type { User } from '../lib/firebase';
import type {
  IssuedCredential,
  MemberRecord,
  MemberStatus,
  MembershipCardData,
  MembershipTierId,
  QuizAttempt,
  UserProfile,
} from '../types/platform';
import { transliterateArabicNameToEnglish } from './credentialRenderer';
import { IDCARD_BACK_CONFIG, IDCARD_FRONT_CONFIG } from '../config/idcard.config';
import { buildMemberVerifyUrl, buildPublicDisplayUrl } from '../config/site.config';
import {
  MEMBERSHIP_LEVEL_BY_ID,
  resolveMembershipLevelFromStickers,
} from '../services/membershipLevelService';
import { mapCredentialsToEarnedStickerKeys } from '../services/courseStickerMapping';

const LOGO_SRC = '/assets/aistudio/logo_b3db4c48.png';
const USER_PHOTO_KEY = 'safe_era_user_photo';

export interface ResolveMembershipInput {
  user?: User | null;
  userProfile?: UserProfile | null;
  memberRecord?: Partial<MemberRecord> | null;
  credentials?: IssuedCredential[];
  attempts?: QuizAttempt[];
  overrideEnglishName?: string;
  overridePhotoUrl?: string | null;
  overrideTier?: MembershipTierId;
  overrideMemberId?: string;
  overrideEarnedStickerCount?: number;
}

export interface MembershipTierMeta {
  id: MembershipTierId;
  levelNumber: 1 | 2 | 3;
  label: 'Safety Learner' | 'Certified Professional' | 'Safety Expert';
  badgeText: 'SAFETY LEARNER' | 'CERTIFIED PROFESSIONAL' | 'SAFETY EXPERT';
  arabicTitle: string;
  description: string;
  categoryLabel: string;
  arabicRules: string;
  privileges: string[];
}

export const MEMBERSHIP_TIER_META: Record<MembershipTierId, MembershipTierMeta> = {
  safety_learner: {
    id: MEMBERSHIP_LEVEL_BY_ID.safety_learner.tierId,
    levelNumber: MEMBERSHIP_LEVEL_BY_ID.safety_learner.levelNumber,
    label: MEMBERSHIP_LEVEL_BY_ID.safety_learner.title,
    badgeText: MEMBERSHIP_LEVEL_BY_ID.safety_learner.badgeText,
    arabicTitle: MEMBERSHIP_LEVEL_BY_ID.safety_learner.arabicTitle,
    description: MEMBERSHIP_LEVEL_BY_ID.safety_learner.description,
    categoryLabel: MEMBERSHIP_LEVEL_BY_ID.safety_learner.categoryLabel,
    arabicRules: MEMBERSHIP_LEVEL_BY_ID.safety_learner.arabicRules,
    privileges: MEMBERSHIP_LEVEL_BY_ID.safety_learner.privileges,
  },
  certified_professional: {
    id: MEMBERSHIP_LEVEL_BY_ID.certified_professional.tierId,
    levelNumber: MEMBERSHIP_LEVEL_BY_ID.certified_professional.levelNumber,
    label: MEMBERSHIP_LEVEL_BY_ID.certified_professional.title,
    badgeText: MEMBERSHIP_LEVEL_BY_ID.certified_professional.badgeText,
    arabicTitle: MEMBERSHIP_LEVEL_BY_ID.certified_professional.arabicTitle,
    description: MEMBERSHIP_LEVEL_BY_ID.certified_professional.description,
    categoryLabel: MEMBERSHIP_LEVEL_BY_ID.certified_professional.categoryLabel,
    arabicRules: MEMBERSHIP_LEVEL_BY_ID.certified_professional.arabicRules,
    privileges: MEMBERSHIP_LEVEL_BY_ID.certified_professional.privileges,
  },
  safety_expert: {
    id: MEMBERSHIP_LEVEL_BY_ID.safety_expert.tierId,
    levelNumber: MEMBERSHIP_LEVEL_BY_ID.safety_expert.levelNumber,
    label: MEMBERSHIP_LEVEL_BY_ID.safety_expert.title,
    badgeText: MEMBERSHIP_LEVEL_BY_ID.safety_expert.badgeText,
    arabicTitle: MEMBERSHIP_LEVEL_BY_ID.safety_expert.arabicTitle,
    description: MEMBERSHIP_LEVEL_BY_ID.safety_expert.description,
    categoryLabel: MEMBERSHIP_LEVEL_BY_ID.safety_expert.categoryLabel,
    arabicRules: MEMBERSHIP_LEVEL_BY_ID.safety_expert.arabicRules,
    privileges: MEMBERSHIP_LEVEL_BY_ID.safety_expert.privileges,
  },
};

export const CARD_BACK_BENEFITS = [
  'Learning Resources Access',
  'Standards Library Access',
  'AI Safety Tools Access',
  'Safety Insights Center Access',
  'Community Updates Access',
];

function extractYearFromTimestamp(ts: unknown): number | null {
  if (!ts) return null;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().getFullYear();
  }
  if (typeof ts === 'string' || typeof ts === 'number') {
    const parsed = new Date(ts);
    if (!Number.isNaN(parsed.getTime())) return parsed.getFullYear();
  }
  return null;
}

function toMemberTitleCase(name: string): string {
  const cleaned = name.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Safe Era Member';
  if (cleaned === cleaned.toUpperCase() || cleaned === cleaned.toLowerCase()) {
    return cleaned
      .toLowerCase()
      .split(' ')
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
      .join(' ');
  }
  return cleaned;
}

export function resolveMembershipTier(
  credentials: IssuedCredential[] = [],
  _attempts: QuizAttempt[] = [],
  earnedStickerCountOverride?: number,
): {
  tierId: MembershipTierId;
  certificatesCount: number;
  pathwaysCount: number;
  earnedStickersCount: number;
} {
  const uniqueItemIds = new Set(credentials.map((c) => c.itemId || c.id));
  const certificatesCount = uniqueItemIds.size;
  const pathwaysCount = new Set(credentials.map((c) => c.category)).size;
  const earnedStickersCount =
    typeof earnedStickerCountOverride === 'number'
      ? Math.max(0, Math.min(9, Math.floor(earnedStickerCountOverride)))
      : mapCredentialsToEarnedStickerKeys(credentials).length;

  const unifiedLevel = resolveMembershipLevelFromStickers(earnedStickersCount);

  return {
    tierId: unifiedLevel.tierId,
    certificatesCount,
    pathwaysCount,
    earnedStickersCount,
  };
}

export function resolveMembershipCardData(input: ResolveMembershipInput): MembershipCardData {
  const credentials = input.credentials || [];
  const attempts = input.attempts || [];

  const tierInfo = resolveMembershipTier(
    credentials,
    attempts,
    input.overrideEarnedStickerCount,
  );
  const tierId: MembershipTierId = input.overrideTier || tierInfo.tierId;
  const meta = MEMBERSHIP_TIER_META[tierId];

  const storedEnglish =
    typeof localStorage !== 'undefined' ? localStorage.getItem('safe_era_english_name') || '' : '';
  const candidateEnglish = stripNonLatinText(
    (input.overrideEnglishName ?? input.userProfile?.englishName ?? storedEnglish ?? '').trim(),
  );

  const fallbackArabic =
    input.userProfile?.displayName ||
    input.user?.displayName ||
    input.user?.email?.split('@')[0] ||
    'Safe Era Member';

  const memberFullName = toMemberTitleCase(
    candidateEnglish.length >= 2
      ? candidateEnglish
      : transliterateArabicNameToEnglish(fallbackArabic),
  );

  const deterministicFromUid = input.user?.uid
    ? (() => {
        const cleanUid = String(input.user.uid).trim().replace(/[^a-zA-Z0-9]/g, '');
        if (!cleanUid) return '';
        let hash = 0;
        for (let i = 0; i < cleanUid.length; i++) {
          hash = (hash << 5) - hash + cleanUid.charCodeAt(i);
          hash |= 0;
        }
        return `SE-${String(100000 + (Math.abs(hash) % 900000))}`;
      })()
    : '';

  const storedStudentCode =
    input.user && typeof localStorage !== 'undefined'
      ? localStorage.getItem('safe_era_student_code') || ''
      : '';
  const rawCode = (
    input.userProfile?.studentCode ||
    credentials[0]?.studentCode ||
    storedStudentCode ||
    input.user?.uid?.slice(0, 3) ||
    ''
  )
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6);

  const paddedCode = rawCode ? rawCode.padStart(6, '0') : '';
  const memberId =
    input.overrideMemberId ||
    input.memberRecord?.memberId ||
    input.userProfile?.memberId ||
    deterministicFromUid ||
    (paddedCode ? `SE-${paddedCode}` : '');

  const earliestCredYear = credentials
    .map((c) => extractYearFromTimestamp(c.createdAt))
    .filter((y): y is number => y !== null)
    .sort((a, b) => a - b)[0];

  const profileYear = extractYearFromTimestamp(input.userProfile?.createdAt);
  const authYear = extractYearFromTimestamp(input.user?.metadata?.creationTime);
  const memberSinceYear = String(
    Math.min(
      ...[profileYear, authYear, earliestCredYear, new Date().getFullYear()].filter(
        (y): y is number => typeof y === 'number' && y >= 2020,
      ),
    ),
  );

  const issueDateEnglish = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const storedPhoto =
    typeof localStorage !== 'undefined' ? localStorage.getItem(USER_PHOTO_KEY) : null;
  const credPhoto = credentials.find((c) => Boolean(c.userPhotoUrl))?.userPhotoUrl || null;
  const resolvedPhotoCandidate =
    input.overridePhotoUrl !== undefined
      ? input.overridePhotoUrl
      : input.memberRecord?.profilePhoto ||
        input.memberRecord?.photoUrl ||
        input.userProfile?.photoUrl ||
        credPhoto ||
        storedPhoto ||
        input.user?.photoURL ||
        null;
  const photoUrl = resolvedPhotoCandidate ? String(resolvedPhotoCandidate).trim() || null : null;

  const status: MemberStatus = input.memberRecord?.status || 'Active';
  const verificationStatus =
    status === 'Suspended'
      ? 'Suspended / Restricted'
      : status === 'Inactive'
        ? 'Inactive'
        : 'Active / Verified';

  const verifyUrl = buildMemberVerifyUrl(memberId);
  const serialCodePart = memberId.replace(/^SE-/i, '') || paddedCode || '000000';
  const serialNumber = `SN-${memberSinceYear}-${serialCodePart}`;

  return {
    memberFullName,
    memberId,
    memberSinceYear,
    issueDateEnglish,
    status,
    verificationStatus,
    tierId,
    tierLabel: meta.label,
    tierBadgeText: meta.badgeText,
    tierDescription: meta.description,
    tierCategoryLabel: meta.categoryLabel,
    verifyUrl,
    serialNumber,
    photoUrl,
    certificatesCount: tierInfo.certificatesCount,
    pathwaysCount: tierInfo.pathwaysCount,
    earnedStickersCount: tierInfo.earnedStickersCount,
    memberBenefits: CARD_BACK_BENEFITS,
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCardBackgroundAndWatermark(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  logoImg: HTMLImageElement | null,
) {
  // 1. Ivory White Archival Card Surface (#FCFBF7)
  const bg = ctx.createRadialGradient(w / 2, h / 2, 120, w / 2, h / 2, w * 0.62);
  bg.addColorStop(0, '#FDFCF8');
  bg.addColorStop(0.65, '#FCFBF7');
  bg.addColorStop(1, '#F5F0E3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 2. Very Subtle Engineering Line Art (3%–4.5% opacity ONLY)
  ctx.save();
  ctx.strokeStyle = 'rgba(11, 93, 75, 0.042)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left tower crane outline
  const lx = 112;
  const baseY = h - 135;
  ctx.strokeRect(lx, 240, 34, baseY - 240);
  for (let y = 252; y < baseY - 24; y += 38) {
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(lx + 34, y + 38);
    ctx.moveTo(lx + 34, y);
    ctx.lineTo(lx, y + 38);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(lx - 65, 240);
  ctx.lineTo(lx + 260, 240);
  ctx.lineTo(lx + 260, 222);
  ctx.lineTo(lx + 17, 200);
  ctx.lineTo(lx - 65, 240);
  ctx.moveTo(lx + 17, 168);
  ctx.lineTo(lx - 52, 240);
  ctx.moveTo(lx + 17, 168);
  ctx.lineTo(lx + 204, 232);
  ctx.moveTo(lx + 210, 240);
  ctx.lineTo(lx + 210, 355);
  ctx.stroke();

  // Right industrial steel bays + safety helmet outline
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.048)';
  const rx = w - 330;
  for (let c = 0; c <= 3; c++) {
    ctx.beginPath();
    ctx.moveTo(rx + c * 62, 270);
    ctx.lineTo(rx + c * 62, h - 135);
    ctx.stroke();
  }
  for (let r = 0; r <= 4; r++) {
    ctx.beginPath();
    ctx.moveTo(rx, 270 + r * 110);
    ctx.lineTo(rx + 186, 270 + r * 110);
    ctx.stroke();
  }

  // Subtle hard-hat outline
  ctx.strokeStyle = 'rgba(11, 93, 75, 0.042)';
  ctx.beginPath();
  ctx.arc(w - 236, 212, 58, Math.PI, 0, false);
  ctx.ellipse(w - 236, 216, 74, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 3. Centered Safe Era Watermark Emblem (4% opacity)
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.042;
    const wm = 470;
    ctx.drawImage(logoImg, (w - wm) / 2, (h - wm) / 2 + 12, wm, wm);
    ctx.restore();
  }

  // 4. Double Institutional Borders: Dark Green (#0B5D4B) + Gold (#C89B3C)
  ctx.strokeStyle = '#0B5D4B';
  ctx.lineWidth = 10;
  ctx.strokeRect(32, 32, w - 64, h - 64);

  ctx.strokeStyle = '#0B5D4B';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 46, w - 92, h - 92);

  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 3.2;
  ctx.strokeRect(56, 56, w - 112, h - 112);

  // Corner ornaments
  const inset = 68;
  const arm = 30;
  const corners: Array<[number, number, number, number]> = [
    [inset, inset, 1, 1],
    [w - inset, inset, -1, 1],
    [inset, h - inset, 1, -1],
    [w - inset, h - inset, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.strokeStyle = '#0B5D4B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * arm);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * arm, cy);
    ctx.stroke();

    ctx.fillStyle = '#C89B3C';
    ctx.beginPath();
    ctx.arc(cx + sx * 8, cy + sy * 8, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCompactGoldSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  ctx.shadowColor = 'rgba(17, 24, 39, 0.16)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  const points = 28;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points;
    const r = i % 2 === 0 ? radius : radius * 0.9;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  grad.addColorStop(0, '#F3DF99');
  grad.addColorStop(0.5, '#C89B3C');
  grad.addColorStop(1, '#8C661A');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#8C661A';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.77, 0, Math.PI * 2);
  ctx.fillStyle = '#0B5D4B';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#F3DF99';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = '#E6C66A';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = `700 ${Math.round(radius * 0.25)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('SAFE ERA', cx, cy - radius * 0.11);
  ctx.fillStyle = '#111827';
  ctx.font = `700 ${Math.round(radius * 0.2)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('VERIFIED', cx, cy + radius * 0.14);

  ctx.restore();
}

function wrapMemberLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawMembershipBadgeCanvas(
  ctx: CanvasRenderingContext2D,
  tierId: MembershipTierId,
  badgeText: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);

  if (tierId === 'safety_learner') {
    // Level 1: Dark Green
    ctx.fillStyle = '#0B5D4B';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#C89B3C';
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
  } else if (tierId === 'certified_professional') {
    // Level 2: Metallic Gold
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#E8CA74');
    g.addColorStop(0.5, '#C89B3C');
    g.addColorStop(1, '#DFB85A');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#0B5D4B';
    ctx.stroke();
    ctx.fillStyle = '#111827';
  } else {
    // Level 3: Black & Gold
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#C89B3C';
    ctx.stroke();
    ctx.fillStyle = '#F3DF99';
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(badgeText, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

export async function renderMembershipCardFrontCanvas(
  data: MembershipCardData,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness rejections
    }
  }

  // Exact CR80 landscape ratio (85.6mm x 54mm) at ~508 DPI: 1712 x 1080
  const w = 1712;
  const h = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const [logoImg, qrDataUrl, userPhoto] = await Promise.all([
    loadImage(LOGO_SRC),
    QRCode.toDataURL(data.verifyUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B5D4B', light: '#FCFBF7' },
    }).catch(() => ''),
    data.photoUrl ? loadImage(data.photoUrl) : Promise.resolve(null),
  ]);
  const qrImg = qrDataUrl ? await loadImage(qrDataUrl) : null;

  drawCardBackgroundAndWatermark(ctx, w, h, logoImg);

  // --- SLIM PREMIUM HEADER ---
  if (logoImg) {
    ctx.drawImage(logoImg, 96, 86, 86, 86);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('S A F E   E R A', 200, 126);

  ctx.fillStyle = '#111827';
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OCCUPATIONAL SAFETY & HEALTH ACADEMY', 200, 154);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PROFESSIONAL MEMBERSHIP CARD', w - 96, 125);

  ctx.fillStyle = '#C89B3C';
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('A SAFER TOMORROW TOGETHER', w - 96, 153);

  // Slim gold rule below header
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(96, 192);
  ctx.lineTo(w - 96, 192);
  ctx.stroke();

  // --- LEFT SECTION: Gold-Framed Photo + Dynamic Membership Badge ---
  const photoX = 104;
  const photoY = 236;
  const photoW = 292;
  const photoH = 348;

  // Outer gold portrait frame + ivory mat
  ctx.fillStyle = '#FCFBF7';
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(photoX - 8, photoY - 8, photoW + 16, photoH + 16, 16);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(photoX, photoY, photoW, photoH, 12);
  ctx.fillStyle = '#EEF2F0';
  ctx.fill();
  ctx.clip();

  if (userPhoto) {
    const imgRatio = userPhoto.width / userPhoto.height;
    const boxRatio = photoW / photoH;
    let dw = photoW;
    let dh = photoH;
    let dx = photoX;
    let dy = photoY;
    if (imgRatio > boxRatio) {
      dh = photoH;
      dw = photoH * imgRatio;
      dx = photoX - (dw - photoW) / 2;
    } else {
      dw = photoW;
      dh = photoW / imgRatio;
      dy = photoY - (dh - photoH) / 2;
    }
    ctx.drawImage(userPhoto, dx, dy, dw, dh);
  } else {
    // Understated executive monogram silhouette when photo not uploaded yet
    ctx.fillStyle = 'rgba(11, 93, 75, 0.08)';
    ctx.fillRect(photoX, photoY, photoW, photoH);
    ctx.fillStyle = 'rgba(11, 93, 75, 0.35)';
    ctx.beginPath();
    ctx.arc(photoX + photoW / 2, photoY + 118, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(photoX + photoW / 2, photoY + 292, 92, Math.PI, 0, false);
    ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = '#0B5D4B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(photoX, photoY, photoW, photoH, 12);
  ctx.stroke();

  // Dynamic Membership Level Badge directly below photo
  drawMembershipBadgeCanvas(
    ctx,
    data.tierId,
    data.tierBadgeText,
    photoX - 8,
    photoY + photoH + 28,
    photoW + 16,
    58,
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = '#4B5563';
  ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    data.tierCategoryLabel.toUpperCase(),
    photoX + photoW / 2,
    photoY + photoH + 114,
  );

  // --- CENTER SECTION: Main Focus (Member Full Name LARGEST + Metadata) ---
  const centerX = 458;
  const centerMaxW = 738;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OFFICIAL ACADEMY MEMBER', centerX, 266);

  // Member Full Name — LARGEST text element on card
  let nameSize = 62;
  let nameLines: string[] = [];
  while (nameSize >= 38) {
    ctx.font = `700 ${nameSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
    nameLines = wrapMemberLines(ctx, data.memberFullName, centerMaxW, 2);
    if (nameLines.every((l) => ctx.measureText(l).width <= centerMaxW)) break;
    nameSize -= 4;
  }

  ctx.fillStyle = '#111827';
  let nameBottomY = 336;
  nameLines.forEach((line, idx) => {
    const yy = 336 + idx * (nameSize + 10);
    ctx.fillText(line, centerX, yy);
    nameBottomY = yy;
  });

  // Crisp gold accent line beneath Member Full Name
  const underlineY = nameBottomY + 24;
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(centerX, underlineY);
  ctx.lineTo(centerX + 540, underlineY);
  ctx.stroke();

  // Tabular Executive Membership Details (Zero course info)
  const metaStartY = underlineY + 56;
  const col1X = centerX;
  const col2X = centerX + 382;

  // Row 1 Left: Membership Level
  ctx.fillStyle = '#6B7280';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEMBERSHIP LEVEL', col1X, metaStartY);
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(data.tierLabel, col1X, metaStartY + 36);
  ctx.fillStyle = '#4B5563';
  ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(data.tierDescription, col1X, metaStartY + 62);

  // Row 1 Right: Member ID
  ctx.fillStyle = '#6B7280';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEMBER ID', col2X, metaStartY);
  ctx.fillStyle = '#111827';
  ctx.font = '700 30px "IBM Plex Mono", monospace';
  ctx.fillText(data.memberId, col2X, metaStartY + 38);

  // Hairline horizontal rule
  const row2Y = metaStartY + 114;
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(col1X, row2Y - 26);
  ctx.lineTo(centerX + centerMaxW - 24, row2Y - 26);
  ctx.stroke();

  // Row 2 Left: Member Since
  ctx.fillStyle = '#6B7280';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEMBER SINCE', col1X, row2Y + 8);
  ctx.fillStyle = '#111827';
  ctx.font = '700 28px "IBM Plex Mono", monospace';
  ctx.fillText(data.memberSinceYear, col1X, row2Y + 46);

  // Row 2 Right: Membership Status
  ctx.fillStyle = '#6B7280';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEMBERSHIP STATUS', col2X, row2Y + 8);
  ctx.fillStyle = '#047857';
  ctx.beginPath();
  ctx.arc(col2X + 10, row2Y + 37, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Status: ${data.status}`, col2X + 28, row2Y + 46);

  // Subtle executive note above footer
  ctx.fillStyle = '#6B7280';
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText(`SERIAL NO: ${data.serialNumber}  ·  ISSUE: ${data.issueDateEnglish.toUpperCase()}`, col1X, 854);

  // --- RIGHT SECTION: Verification Area ---
  const panelX = 1236;
  const panelY = 236;
  const panelW = 376;
  const panelH = 626;

  ctx.fillStyle = 'rgba(11, 93, 75, 0.032)';
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 16);
  ctx.fill();
  ctx.stroke();

  const panelCx = panelX + panelW / 2;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SAFE ERA VERIFIED', panelCx, panelY + 44);

  // QR Frame
  const qrSize = 210;
  const qrX = panelCx - qrSize / 2;
  const qrY = panelY + 68;
  ctx.fillStyle = '#FCFBF7';
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20, 12);
  ctx.fill();
  ctx.stroke();
  if (qrImg) {
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  }

  ctx.fillStyle = '#111827';
  ctx.font = '700 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Verification Status: Active', panelCx, qrY + qrSize + 42);

  // Small Gold Certification Seal
  drawCompactGoldSeal(ctx, panelCx, qrY + qrSize + 132, 62);

  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 13px "IBM Plex Mono", monospace';
  ctx.fillText(buildPublicDisplayUrl(`/member/${data.memberId}`), panelCx, panelY + panelH - 28);

  // --- BOTTOM FOOTER ---
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, h - 144);
  ctx.lineTo(w - 96, h - 144);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    'S A F E R   P E O P L E   •   S T R O N G E R   B U S I N E S S E S   •   B R I G H T E R   T O M O R R O W S',
    w / 2,
    h - 98,
  );

  return canvas;
}

export async function renderMembershipCardBackCanvas(
  data: MembershipCardData,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness rejections
    }
  }

  const w = 1712;
  const h = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const [logoImg, qrDataUrl] = await Promise.all([
    loadImage(LOGO_SRC),
    QRCode.toDataURL(data.verifyUrl, {
      width: 380,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B5D4B', light: '#FCFBF7' },
    }).catch(() => ''),
  ]);
  const qrImg = qrDataUrl ? await loadImage(qrDataUrl) : null;

  drawCardBackgroundAndWatermark(ctx, w, h, logoImg);

  // --- SLIM BACK HEADER ---
  if (logoImg) {
    ctx.drawImage(logoImg, 96, 86, 78, 78);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('S A F E   E R A', 190, 122);
  ctx.fillStyle = '#111827';
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OCCUPATIONAL SAFETY & HEALTH ACADEMY', 190, 148);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEMBER VERIFICATION', w - 96, 124);
  ctx.fillStyle = '#C89B3C';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OFFICIAL ACADEMY CREDENTIAL REVERSE', w - 96, 150);

  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(96, 184);
  ctx.lineTo(w - 96, 184);
  ctx.stroke();

  // --- OFFICIAL VERIFICATION STATEMENT ---
  ctx.textAlign = 'center';
  ctx.fillStyle = '#374151';
  ctx.font = '600 19px "Plus Jakarta Sans", sans-serif';
  const statement =
    'This card certifies that the holder is an active member of Safe Era Occupational Safety & Health Academy. Membership status can be verified instantly using the QR code or verification portal.';
  const statementLines = wrapMemberLines(ctx, statement, 1380, 2);
  statementLines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, 232 + idx * 30);
  });

  // --- 3-COLUMN BODY: LARGE QR (LEFT) | MEMBER INFO (CENTER) | MEMBER BENEFITS (RIGHT) ---
  // Column 1: Large Professional QR Code & Verification Seal
  const qrBoxX = 104;
  const qrBoxY = 306;
  const qrBoxW = 390;
  const qrBoxH = 516;

  ctx.fillStyle = 'rgba(11, 93, 75, 0.032)';
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxW, qrBoxH, 16);
  ctx.fill();
  ctx.stroke();

  const qrSize = 272;
  const qrX = qrBoxX + (qrBoxW - qrSize) / 2;
  const qrY = qrBoxY + 34;

  ctx.fillStyle = '#FCFBF7';
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20, 12);
  ctx.fill();
  ctx.stroke();

  if (qrImg) {
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  }

  const qrCx = qrBoxX + qrBoxW / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 15px "IBM Plex Mono", monospace';
  ctx.fillText(buildPublicDisplayUrl(`/member/${data.memberId}`), qrCx, qrY + qrSize + 44);

  drawCompactGoldSeal(ctx, qrCx, qrBoxY + qrBoxH - 72, 50);

  // Column 2: Member Information Block
  const infoX = 532;
  const infoW = 540;
  const infoY = 306;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.strokeStyle = 'rgba(11, 93, 75, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(infoX, infoY, infoW, 516, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEMBER INFORMATION', infoX + 32, infoY + 46);

  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(infoX + 32, infoY + 64);
  ctx.lineTo(infoX + infoW - 32, infoY + 64);
  ctx.stroke();

  const infoRows: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: 'Member ID', value: data.memberId, accent: true },
    { label: 'Membership Level', value: data.tierLabel },
    { label: 'Issue Date', value: data.issueDateEnglish },
    { label: 'Verification Status', value: data.verificationStatus, accent: true },
    { label: 'Membership Category', value: data.tierCategoryLabel },
  ];

  infoRows.forEach((row, idx) => {
    const ry = infoY + 114 + idx * 78;
    ctx.fillStyle = '#6B7280';
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(row.label.toUpperCase(), infoX + 32, ry);

    ctx.fillStyle = row.accent ? '#0B5D4B' : '#111827';
    ctx.font =
      row.label === 'Member ID'
        ? '700 24px "IBM Plex Mono", monospace'
        : '700 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(row.value, infoX + 32, ry + 30);

    if (idx < infoRows.length - 1) {
      ctx.strokeStyle = 'rgba(200, 155, 60, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(infoX + 32, ry + 48);
      ctx.lineTo(infoX + infoW - 32, ry + 48);
      ctx.stroke();
    }
  });

  // Column 3: Member Benefits Section
  const benX = 1106;
  const benW = 504;
  const benY = 306;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.strokeStyle = 'rgba(11, 93, 75, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(benX, benY, benW, 516, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '800 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEMBER BENEFITS & ACCESS', benX + 32, benY + 46);

  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(benX + 32, benY + 64);
  ctx.lineTo(benX + benW - 32, benY + 64);
  ctx.stroke();

  data.memberBenefits.forEach((benefit, idx) => {
    const by = benY + 124 + idx * 68;
    // Crisp dark green checkmark icon
    ctx.fillStyle = '#0B5D4B';
    ctx.beginPath();
    ctx.arc(benX + 46, by - 7, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FCFBF7';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(benX + 40, by - 7);
    ctx.lineTo(benX + 45, by - 2);
    ctx.lineTo(benX + 53, by - 12);
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(benefit, benX + 74, by);
  });

  // Dynamic Badge Summary inside Benefits box bottom
  drawMembershipBadgeCanvas(
    ctx,
    data.tierId,
    data.tierBadgeText,
    benX + 32,
    benY + 438,
    benW - 64,
    50,
  );

  // --- SECURITY FEATURES STRIP ---
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4B5563';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillText(
    `SERIAL NUMBER: ${data.serialNumber}   •   UNIQUE QR VERIFICATION   •   SAFE ERA WATERMARK & SEAL   •   STATUS: ACTIVE`,
    w / 2,
    876,
  );

  // --- MATCHING FOOTER ---
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, h - 144);
  ctx.lineTo(w - 96, h - 144);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    'S A F E R   P E O P L E   •   S T R O N G E R   B U S I N E S S E S   •   B R I G H T E R   T O M O R R O W S',
    w / 2,
    h - 98,
  );

  return canvas;
}

export async function renderMembershipCardFrontPng(data: MembershipCardData): Promise<string> {
  const canvas = await renderIdCardFrontCanvasFromConfig({
    member_name: data.memberFullName,
    member_id: data.memberId,
    member_since: data.memberSinceYear,
    membership_level: data.tierLabel,
    status: data.status,
    photo_url: data.photoUrl,
  });
  return canvas.toDataURL('image/png', 1.0);
}

export async function renderMembershipCardBackPng(data: MembershipCardData): Promise<string> {
  const canvas = await renderIdCardBackCanvasFromConfig({
    member_id: data.memberId,
    membership_level: data.tierLabel,
    issue_date: data.issueDateEnglish,
    status: data.status,
  });
  return canvas.toDataURL('image/png', 1.0);
}

function triggerDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

export async function downloadMembershipFrontPng(data: MembershipCardData) {
  const dataUrl = await renderMembershipCardFrontPng(data);
  if (!dataUrl) return;
  triggerDownload(dataUrl, `SafeEra-Membership-Front-${data.memberId}.png`);
}

export async function downloadMembershipBackPng(data: MembershipCardData) {
  const dataUrl = await renderMembershipCardBackPng(data);
  if (!dataUrl) return;
  triggerDownload(dataUrl, `SafeEra-Membership-Back-${data.memberId}.png`);
}

export async function downloadMembershipCardPdf(data: MembershipCardData) {
  await downloadCustomIdCardFrontAndBackPdf(
    {
      member_name: data.memberFullName,
      member_id: data.memberId,
      member_since: data.memberSinceYear,
      membership_level: data.tierLabel,
      status: data.status,
      photo_url: data.photoUrl,
    },
    {
      member_id: data.memberId,
      membership_level: data.tierLabel,
      issue_date: data.issueDateEnglish,
      status: data.status,
    },
  );
}

export interface DirectIdCardFrontInput {
  member_name: string;
  member_id: string;
  member_since: string;
  membership_level: string;
  status: string;
  photo_url?: string | null;
}

function parseIdCardCm(val: string): number {
  const trimmed = val.trim();
  if (trimmed.endsWith('mm')) return (parseFloat(trimmed) || 0) / 10;
  return parseFloat(trimmed.replace('cm', '')) || 0;
}

function parseIdCardPtTo508DpiPx(val: string): number {
  const pt = parseFloat(val.replace('pt', '').trim()) || 8;
  return pt * (508 / 72);
}

export async function renderIdCardFrontCanvasFromConfig(
  input: DirectIdCardFrontInput,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness rejections
    }
  }

  // 9cm x 6cm at 508 DPI (200px per cm -> 1800 x 1200)
  const fullW = 1800;
  const fullH = 1200;
  const cmX = (cm: number) => (cm / 9) * fullW;
  const cmY = (cm: number) => (cm / 6) * fullH;

  const canvas = document.createElement('canvas');
  canvas.width = fullW;
  canvas.height = fullH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const [bgImg, photoImg] = await Promise.all([
    loadImage(IDCARD_FRONT_CONFIG.background),
    input.photo_url ? loadImage(input.photo_url) : Promise.resolve(null),
  ]);

  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, fullW, fullH);
  } else {
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, fullW, fullH);
  }

  const f = IDCARD_FRONT_CONFIG.fields;

  // 1. PROFILE PHOTO — inside template gold portrait frame only (no placeholder if absent)
  if (photoImg) {
    const px = cmX(parseIdCardCm(f.photo.left));
    const py = cmY(parseIdCardCm(f.photo.top));
    const pw = cmX(parseIdCardCm(f.photo.width));
    const ph = cmY(parseIdCardCm(f.photo.height));
    const pr = cmX(parseIdCardCm(f.photo.radius));

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, pr);
    ctx.clip();

    const imgRatio = photoImg.width / photoImg.height;
    const boxRatio = pw / ph;
    let dw = pw;
    let dh = ph;
    let dx = px;
    let dy = py;
    if (imgRatio > boxRatio) {
      dh = ph;
      dw = ph * imgRatio;
      dx = px - (dw - pw) / 2;
    } else {
      dw = pw;
      dh = pw / imgRatio;
      dy = py - (dh - ph) / 2;
    }
    ctx.drawImage(photoImg, dx, dy, dw, dh);
    ctx.restore();
  }

  // 2. MEMBER NAME — centered vertically & horizontally INSIDE the gold bar (Dark Green, 700, 1 line)
  const memberNameDisplay = input.member_name.trim();
  const nameMaxW = cmX(parseIdCardCm(f.member_name.width));
  let namePx = parseIdCardPtTo508DpiPx(f.member_name.size);
  const minNamePx = parseIdCardPtTo508DpiPx(f.member_name.minSize);
  ctx.font = `${f.member_name.weight} ${namePx}px "Inter", "Plus Jakarta Sans", sans-serif`;
  while (ctx.measureText(memberNameDisplay).width > nameMaxW && namePx > minNamePx) {
    namePx -= 1.5;
    ctx.font = `${f.member_name.weight} ${namePx}px "Inter", "Plus Jakarta Sans", sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = f.member_name.color;
  ctx.fillText(
    memberNameDisplay,
    cmX(parseIdCardCm(f.member_name.centerX)),
    cmY(parseIdCardCm(f.member_name.centerY)),
  );

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // 3. MEMBER ID — to the right of "Member ID :"
  ctx.fillStyle = f.member_id.color;
  ctx.font = `${f.member_id.weight} ${parseIdCardPtTo508DpiPx(f.member_id.size)}px "Inter", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    input.member_id.trim(),
    cmX(parseIdCardCm(f.member_id.left)),
    cmY(parseIdCardCm(f.member_id.midY)),
  );

  // 4. MEMBER SINCE — to the right of "Member Since :"
  ctx.fillStyle = f.member_since.color;
  ctx.font = `${f.member_since.weight} ${parseIdCardPtTo508DpiPx(f.member_since.size)}px "Inter", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    input.member_since.trim(),
    cmX(parseIdCardCm(f.member_since.left)),
    cmY(parseIdCardCm(f.member_since.midY)),
  );

  // 5. STATUS — clean ivory mask over baked "Active", then dynamic status right of "Status :"
  ctx.fillStyle = f.status.maskColor;
  ctx.fillRect(
    cmX(parseIdCardCm(f.status.maskLeft)),
    cmY(parseIdCardCm(f.status.maskTop)),
    cmX(parseIdCardCm(f.status.maskWidth)),
    cmY(parseIdCardCm(f.status.maskHeight)),
  );
  const statusNormalized = input.status.trim().toLowerCase();
  ctx.fillStyle =
    statusNormalized === 'suspended'
      ? f.status.suspendedColor
      : statusNormalized === 'inactive'
        ? f.status.inactiveColor
        : f.status.activeColor;
  ctx.font = `${f.status.weight} ${parseIdCardPtTo508DpiPx(f.status.size)}px "Inter", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    input.status.trim(),
    cmX(parseIdCardCm(f.status.left)),
    cmY(parseIdCardCm(f.status.midY)),
  );

  // 6. MEMBERSHIP LEVEL BADGE — small badge in lower-right area above SAFE ERA VERIFIED
  const badgeText = (input.membership_level || 'Certified Professional').trim();
  const badgeFontPx = parseIdCardPtTo508DpiPx(f.membership_level.size);
  ctx.font = `${f.membership_level.weight} ${badgeFontPx}px "Inter", "Plus Jakarta Sans", sans-serif`;
  const textMetrics = ctx.measureText(badgeText);
  const padX = cmX(parseIdCardCm(f.membership_level.paddingX));
  const padY = cmY(parseIdCardCm(f.membership_level.paddingY));
  const maxBadgeW = cmX(parseIdCardCm(f.membership_level.maxWidth));
  const maxBadgeH = cmY(parseIdCardCm(f.membership_level.maxHeight));
  const badgeW = Math.min(maxBadgeW, textMetrics.width + padX * 2);
  const badgeH = Math.min(maxBadgeH, badgeFontPx * 1.1 + padY * 2);
  const badgeRightMargin = cmX(parseIdCardCm(f.membership_level.right));
  const badgeX = fullW - badgeRightMargin - badgeW;
  const badgeY = cmY(parseIdCardCm(f.membership_level.top));
  const badgeR = cmX(parseIdCardCm(f.membership_level.radius));

  const normalizedLevel = badgeText.toLowerCase();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeR);

  let badgeTextColor = '#FFFFFF';
  if (normalizedLevel.includes('expert')) {
    ctx.fillStyle = '#0B1120';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#C89B3C';
    ctx.stroke();
    badgeTextColor = '#F3DF99';
  } else if (normalizedLevel.includes('certified') || normalizedLevel.includes('professional')) {
    const grad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
    grad.addColorStop(0, '#E8CA74');
    grad.addColorStop(0.55, '#C89B3C');
    grad.addColorStop(1, '#DFB85A');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0B5D4B';
    ctx.stroke();
    badgeTextColor = '#0B2D28';
  } else {
    ctx.fillStyle = '#0B5D4B';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#C89B3C';
    ctx.stroke();
    badgeTextColor = '#FFFFFF';
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = badgeTextColor;
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1, badgeW - padX);
  ctx.restore();

  return canvas;
}

export async function downloadCustomIdCardFrontPng(input: DirectIdCardFrontInput) {
  const canvas = await renderIdCardFrontCanvasFromConfig(input);
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  if (!dataUrl) return;
  triggerDownload(dataUrl, `SafeEra-IDCard-Front-${input.member_id || 'member'}.png`);
}

export async function downloadCustomIdCardFrontPdf(input: DirectIdCardFrontInput) {
  const canvas = await renderIdCardFrontCanvasFromConfig(input);
  const imgData = canvas.toDataURL('image/jpeg', 0.98);
  if (!imgData) return;

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'cm',
    format: [9, 6],
    compress: true,
  });
  pdf.addImage(imgData, 'JPEG', 0, 0, 9, 6, undefined, 'FAST');
  pdf.save(`SafeEra-IDCard-Front-${input.member_id || 'member'}.pdf`);
}

export interface DirectIdCardBackInput {
  member_id: string;
  membership_level: string;
  issue_date: string;
  status: string;
}

export async function renderIdCardBackCanvasFromConfig(
  input: DirectIdCardBackInput,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness rejections
    }
  }

  // 9cm x 6cm at 508 DPI (200px per cm -> 1800 x 1200)
  const fullW = 1800;
  const fullH = 1200;
  const cmX = (cm: number) => (cm / 9) * fullW;
  const cmY = (cm: number) => (cm / 6) * fullH;

  const canvas = document.createElement('canvas');
  canvas.width = fullW;
  canvas.height = fullH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const qrUrl = buildMemberVerifyUrl(input.member_id);
  const [bgImg, qrDataUrl] = await Promise.all([
    loadImage(IDCARD_BACK_CONFIG.background),
    QRCode.toDataURL(qrUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0B2D28',
        light: '#F9F4ED',
      },
    }).catch(() => ''),
  ]);
  const qrImg = qrDataUrl ? await loadImage(qrDataUrl) : null;

  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, fullW, fullH);
  } else {
    ctx.fillStyle = '#F9F4ED';
    ctx.fillRect(0, 0, fullW, fullH);
  }

  const f = IDCARD_BACK_CONFIG.fields;

  // 1. Dynamic QR Code
  if (qrImg) {
    const qrSizePx = cmX(parseIdCardCm(f.qr.size));
    const qrX = cmX(parseIdCardCm(f.qr.centerX)) - qrSizePx / 2;
    const qrY = cmY(parseIdCardCm(f.qr.top));
    ctx.drawImage(qrImg, qrX, qrY, qrSizePx, qrSizePx);
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  // 2. Member ID suffix in verification area
  ctx.fillStyle = f.verify_member_id.color;
  ctx.font = `${f.verify_member_id.weight} ${parseIdCardPtTo508DpiPx(f.verify_member_id.size)}px "Inter", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    input.member_id.trim(),
    cmX(parseIdCardCm(f.verify_member_id.left)),
    cmY(parseIdCardCm(f.verify_member_id.midY)),
  );

  // 3. Member ID value
  ctx.fillStyle = f.member_id.color;
  ctx.font = `${f.member_id.weight} ${parseIdCardPtTo508DpiPx(f.member_id.size)}px "Inter", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    input.member_id.trim(),
    cmX(parseIdCardCm(f.member_id.left)),
    cmY(parseIdCardCm(f.member_id.midY)),
  );

  // 4. Membership Level badge
  const badgeText = (input.membership_level || 'Certified Professional').trim();
  const badgeFontPx = parseIdCardPtTo508DpiPx(f.membership_level.size);
  ctx.font = `${f.membership_level.weight} ${badgeFontPx}px "Inter", "Plus Jakarta Sans", sans-serif`;
  const textMetrics = ctx.measureText(badgeText);
  const padX = cmX(parseIdCardCm(f.membership_level.paddingX));
  const padY = cmY(parseIdCardCm(f.membership_level.paddingY));
  const maxBadgeW = cmX(parseIdCardCm(f.membership_level.maxWidth));
  const badgeW = Math.min(maxBadgeW, textMetrics.width + padX * 2);
  const badgeH = badgeFontPx * 1.15 + padY * 2;
  const badgeX = cmX(parseIdCardCm(f.membership_level.left));
  const badgeY = cmY(parseIdCardCm(f.membership_level.midY)) - badgeH / 2;
  const badgeR = cmX(parseIdCardCm(f.membership_level.radius));

  const normalizedLevel = badgeText.toLowerCase();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeR);

  let badgeTextColor = '#FFFFFF';
  if (normalizedLevel.includes('expert')) {
    ctx.fillStyle = '#0B1120';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#C89B3C';
    ctx.stroke();
    badgeTextColor = '#F3DF99';
  } else if (normalizedLevel.includes('certified') || normalizedLevel.includes('professional')) {
    const grad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
    grad.addColorStop(0, '#E8CA74');
    grad.addColorStop(0.55, '#C89B3C');
    grad.addColorStop(1, '#DFB85A');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0B5D4B';
    ctx.stroke();
    badgeTextColor = '#0B2D28';
  } else {
    ctx.fillStyle = '#0B5D4B';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#C89B3C';
    ctx.stroke();
    badgeTextColor = '#FFFFFF';
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = badgeTextColor;
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1, badgeW - padX);
  ctx.restore();

  // 5. Issue Date
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = f.issue_date.color;
  ctx.font = `${f.issue_date.weight} ${parseIdCardPtTo508DpiPx(f.issue_date.size)}px "Inter", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    input.issue_date.trim(),
    cmX(parseIdCardCm(f.issue_date.left)),
    cmY(parseIdCardCm(f.issue_date.midY)),
  );

  // 6. Status mask + colored text
  ctx.fillStyle = f.status.maskColor;
  ctx.fillRect(
    cmX(parseIdCardCm(f.status.maskLeft)),
    cmY(parseIdCardCm(f.status.maskTop)),
    cmX(parseIdCardCm(f.status.maskWidth)),
    cmY(parseIdCardCm(f.status.maskHeight)),
  );
  const statusNormalized = input.status.trim().toLowerCase();
  ctx.fillStyle =
    statusNormalized === 'suspended'
      ? f.status.suspendedColor
      : statusNormalized === 'inactive'
        ? f.status.inactiveColor
        : f.status.activeColor;
  ctx.font = `${f.status.weight} ${parseIdCardPtTo508DpiPx(f.status.size)}px "Inter", "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(
    input.status.trim(),
    cmX(parseIdCardCm(f.status.left)),
    cmY(parseIdCardCm(f.status.midY)),
  );

  return canvas;
}

export async function downloadCustomIdCardBackPng(input: DirectIdCardBackInput) {
  const canvas = await renderIdCardBackCanvasFromConfig(input);
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  if (!dataUrl) return;
  triggerDownload(dataUrl, `SafeEra-IDCard-Back-${input.member_id || 'member'}.png`);
}

export async function downloadCustomIdCardFrontAndBackPdf(
  frontInput: DirectIdCardFrontInput,
  backInput: DirectIdCardBackInput,
) {
  const [frontCanvas, backCanvas] = await Promise.all([
    renderIdCardFrontCanvasFromConfig(frontInput),
    renderIdCardBackCanvasFromConfig(backInput),
  ]);
  const frontImg = frontCanvas.toDataURL('image/jpeg', 0.98);
  const backImg = backCanvas.toDataURL('image/jpeg', 0.98);
  if (!frontImg || !backImg) return;

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'cm',
    format: [9, 6],
    compress: true,
  });
  pdf.addImage(frontImg, 'JPEG', 0, 0, 9, 6, undefined, 'FAST');
  pdf.addPage([9, 6], 'landscape');
  pdf.addImage(backImg, 'JPEG', 0, 0, 9, 6, undefined, 'FAST');
  pdf.save(`SafeEra-Membership-Card-${frontInput.member_id || 'member'}.pdf`);
}
