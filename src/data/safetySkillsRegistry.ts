import {
  STICKER_CATALOG,
  normalizeEarnedStickerKeys,
  type StickerMeta,
} from '../services/stickerAssetService';

export type SkillCategoryCode =
  | 'GS'
  | 'FS'
  | 'WAH'
  | 'LO'
  | 'ES'
  | 'RA'
  | 'CSE'
  | 'CHM'
  | 'ISO';

export interface SafetySkillDefinition {
  id: string;
  key: string;
  code: string;
  categoryCode: SkillCategoryCode;
  categoryNameArabic: string;
  categoryNameEnglish: string;
  prefix: SkillCategoryCode;
  colorHex: string;
  accentHex: string;
  textColor: string;
  shape: 'circular';
  skillName: string;
  courseTitleArabic: string;
  courseTitleEnglish: string;
  assetPath: string;
  description: string;
  defaultStatus: 'TRAINED' | 'COMPLETED';
}

const PREFIX_MAP: Record<string, SkillCategoryCode> = {
  'general-safety': 'GS',
  'fire-safety': 'FS',
  'working-at-height': 'WAH',
  'lifting-operations': 'LO',
  'electrical-safety': 'ES',
  'risk-assessment': 'RA',
  'confined-space': 'CSE',
  'chemical-safety': 'CHM',
  'iso-45001-internal-auditor': 'ISO',
};

function mapStickerToDefinition(stk: StickerMeta): SafetySkillDefinition {
  const prefix = PREFIX_MAP[stk.key] || 'GS';
  return {
    id: stk.id,
    key: stk.key,
    code: stk.code,
    categoryCode: prefix,
    categoryNameArabic: stk.arabicName,
    categoryNameEnglish: stk.category,
    prefix,
    colorHex: stk.color,
    accentHex: '#C89B3C',
    textColor: '#FFFFFF',
    shape: 'circular',
    skillName: stk.name,
    courseTitleArabic: stk.arabicName,
    courseTitleEnglish: stk.name,
    assetPath: stk.assetPath,
    description: `${stk.name} (${stk.category}) accredited safety competency.`,
    defaultStatus: 'COMPLETED',
  };
}

/**
 * Approved Safety Skills Registry — strictly the 9 uploaded sticker assets only.
 */
export const SAFETY_SKILLS_REGISTRY: SafetySkillDefinition[] =
  STICKER_CATALOG.map(mapStickerToDefinition);

export { normalizeEarnedStickerKeys };
