import type { MemberLevelTitle, MembershipTierId } from '../types/platform';
import { normalizeEarnedStickerKeys } from './stickerAssetService';

export interface MembershipLevelDefinition {
  tierId: MembershipTierId;
  levelNumber: 1 | 2 | 3;
  title: MemberLevelTitle;
  badgeText: 'SAFETY LEARNER' | 'CERTIFIED PROFESSIONAL' | 'SAFETY EXPERT';
  tierBadge: string;
  icon: string;
  minStickers: number;
  maxStickers: number;
  rangeLabel: string;
  description: string;
  categoryLabel: string;
  arabicTitle: string;
  arabicRules: string;
  privileges: string[];
}

export const MEMBERSHIP_LEVEL_DEFINITIONS: MembershipLevelDefinition[] = [
  {
    tierId: 'safety_learner',
    levelNumber: 1,
    title: 'Safety Learner',
    badgeText: 'SAFETY LEARNER',
    tierBadge: 'Tier I — Foundational',
    icon: '🌱',
    minStickers: 0,
    maxStickers: 2,
    rangeLabel: '0–2 Stickers',
    description: 'Member of Safe Era Learning Community',
    categoryLabel: 'Level 1 — Safety Learner (0–2 Stickers)',
    arabicTitle: 'المستوى الأول · متعلم سلامة (Safety Learner)',
    arabicRules: 'الحصول على 0 إلى 2 استيكر مهارة معتمد (0–2 Earned Stickers).',
    privileges: [
      'الوصول إلى الكورسات والحلقات الصوتية المجانية',
      'الوصول إلى مركز المعرفة والتحليلات ومكتبة المواصفات العالمية',
      'متابعة التحديثات التنظيمية الفورية وتنبيهات السلامة',
    ],
  },
  {
    tierId: 'certified_professional',
    levelNumber: 2,
    title: 'Certified Professional',
    badgeText: 'CERTIFIED PROFESSIONAL',
    tierBadge: 'Tier II — Professional',
    icon: '⚡',
    minStickers: 3,
    maxStickers: 6,
    rangeLabel: '3–6 Stickers',
    description: 'Certified Professional Member',
    categoryLabel: 'Level 2 — Certified Professional (3–6 Stickers)',
    arabicTitle: 'المستوى الثاني · محترف معتمد (Certified Professional)',
    arabicRules: 'الحصول على 3 إلى 6 استيكرات مهارة معتمدة (3–6 Earned Stickers).',
    privileges: [
      'جميع امتيازات متعلم السلامة (Safety Learner)',
      'شارة العضوية المهنية الذهبية المعتمدة وملف التحقق الرقمي للشهادات',
      'أولوية الوصول للبرامج والتحديثات المهنية الجديدة والاعتراف بالمنصة',
    ],
  },
  {
    tierId: 'safety_expert',
    levelNumber: 3,
    title: 'Safety Expert',
    badgeText: 'SAFETY EXPERT',
    tierBadge: 'Tier III — Expert',
    icon: '🛡️',
    minStickers: 7,
    maxStickers: 9,
    rangeLabel: '7–9 Stickers',
    description: 'Advanced Professional Safety Member',
    categoryLabel: 'Level 3 — Safety Expert (7–9 Stickers)',
    arabicTitle: 'المستوى الثالث · خبير سلامة (Safety Expert)',
    arabicRules: 'الحصول على 7 إلى 9 استيكرات مهارة معتمدة (7–9 Earned Stickers).',
    privileges: [
      'جميع امتيازات المحترف المعتمد (Certified Professional)',
      'شارة خبير السلامة الحصرية باللونين الأسود والذهبي وحالة عضو مميز',
      'وصول مبكر للمزايا المتقدمة والاعتراف المهني داخل مجتمع الخبراء',
    ],
  },
];

export const MEMBERSHIP_LEVEL_BY_ID: Record<MembershipTierId, MembershipLevelDefinition> = {
  safety_learner: MEMBERSHIP_LEVEL_DEFINITIONS[0],
  certified_professional: MEMBERSHIP_LEVEL_DEFINITIONS[1],
  safety_expert: MEMBERSHIP_LEVEL_DEFINITIONS[2],
};

/**
 * Single Source of Truth for Safe Era Membership Level Calculation:
 *  - 0–2 Earned Stickers -> Safety Learner
 *  - 3–6 Earned Stickers -> Certified Professional
 *  - 7–9 Earned Stickers -> Safety Expert
 */
export function resolveMembershipLevelFromStickers(
  earnedStickersCount: number,
): MembershipLevelDefinition {
  const safeCount = Math.max(0, Math.min(9, Math.floor(Number(earnedStickersCount) || 0)));

  if (safeCount >= 7) {
    return MEMBERSHIP_LEVEL_DEFINITIONS[2];
  }
  if (safeCount >= 3) {
    return MEMBERSHIP_LEVEL_DEFINITIONS[1];
  }
  return MEMBERSHIP_LEVEL_DEFINITIONS[0];
}

export function resolveMembershipLevelFromKeys(
  earnedStickerKeys: unknown,
): MembershipLevelDefinition {
  const normalized = normalizeEarnedStickerKeys(earnedStickerKeys);
  return resolveMembershipLevelFromStickers(normalized.length);
}

export function getNextMembershipLevelInfo(earnedStickersCount: number): {
  current: MembershipLevelDefinition;
  next: MembershipLevelDefinition | null;
  stickersRemaining: number;
} {
  const safeCount = Math.max(0, Math.min(9, Math.floor(Number(earnedStickersCount) || 0)));
  const current = resolveMembershipLevelFromStickers(safeCount);
  const currentIndex = MEMBERSHIP_LEVEL_DEFINITIONS.findIndex(
    (lvl) => lvl.tierId === current.tierId,
  );
  const next =
    currentIndex >= 0 && currentIndex < MEMBERSHIP_LEVEL_DEFINITIONS.length - 1
      ? MEMBERSHIP_LEVEL_DEFINITIONS[currentIndex + 1]
      : null;

  return {
    current,
    next,
    stickersRemaining: next ? Math.max(0, next.minStickers - safeCount) : 0,
  };
}
