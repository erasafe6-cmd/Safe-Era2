import type { IssuedCredential } from '../types/platform';
import { normalizeEarnedStickerKeys } from './stickerAssetService';

export type ApprovedStickerKey =
  | 'general-safety'
  | 'fire-safety'
  | 'working-at-height'
  | 'lifting-operations'
  | 'electrical-safety'
  | 'risk-assessment'
  | 'confined-space'
  | 'chemical-safety'
  | 'iso-45001-internal-auditor';

export interface CourseStickerRule {
  stickerKey: ApprovedStickerKey;
  categoryLabel: string;
  keywords: string[];
}

/**
 * Explicit Course ID -> Sticker Key mapping for seeded Safe Era courses.
 * Never uses sequential assignment or registry index ordering.
 */
export const COURSE_ID_TO_STICKER_MAP: Record<string, ApprovedStickerKey> = {
  'fp-why-safety-complete': 'general-safety',
  'fp-1': 'general-safety',
  'fp-2': 'risk-assessment',
  'fp-3': 'working-at-height',
  'pp-1': 'electrical-safety',
  'pp-2': 'iso-45001-internal-auditor',
  'pp-3': 'confined-space',
  'ac-1': 'iso-45001-internal-auditor',
  'ac-2': 'fire-safety',
  'ac-3': 'chemical-safety',
};

/**
 * Direct Category Mapping Rules (9 Approved Categories Only).
 * Checked in order from most specific specialized hazard to general safety.
 */
export const DIRECT_CATEGORY_STICKER_MAPPINGS: CourseStickerRule[] = [
  {
    stickerKey: 'fire-safety',
    categoryLabel: 'Fire Safety',
    keywords: [
      'fire safety',
      'fire protection',
      'evacuation',
      'nfpa',
      'حرائق',
      'الحريق',
      'إخلاء',
      'الإخلاء',
      'lt',
      'fs-01',
    ],
  },
  {
    stickerKey: 'working-at-height',
    categoryLabel: 'Working At Height',
    keywords: [
      'working at height',
      'working at heights',
      'scaffolding',
      'fall protection',
      'المرتفعات',
      'السقالات',
      'سقالة',
      'p3',
      'wah-01',
    ],
  },
  {
    stickerKey: 'lifting-operations',
    categoryLabel: 'Lifting & Rigging',
    keywords: [
      'lifting',
      'rigging',
      'crane',
      'hoist',
      'slings',
      'الرفع',
      'التصبين',
      'الرافعات',
      'ونشات',
      'lo-01',
    ],
  },
  {
    stickerKey: 'electrical-safety',
    categoryLabel: 'Electrical Safety',
    keywords: [
      'electrical',
      'arc flash',
      'loto',
      'lockout',
      'tagout',
      'energy isolation',
      'كهرب',
      'الكهربائية',
      'عزل الطاقة',
      'b1',
      'es-01',
    ],
  },
  {
    stickerKey: 'risk-assessment',
    categoryLabel: 'Risk Assessment / HIRA',
    keywords: [
      'risk assessment',
      'hira',
      'jsa',
      'job safety analysis',
      'hazard analysis',
      'تحليل المخاطر',
      'تقييم المخاطر',
      'p2',
      'ra-01',
    ],
  },
  {
    stickerKey: 'confined-space',
    categoryLabel: 'Confined Space',
    keywords: [
      'confined space',
      'gas testing',
      'atmospheric',
      'الأماكن المغلقة',
      'أماكن مغلقة',
      'دخول آمن',
      'b3',
      'cse-01',
    ],
  },
  {
    stickerKey: 'chemical-safety',
    categoryLabel: 'Chemical Safety',
    keywords: [
      'chemical safety',
      'chemical risk',
      'hazmat',
      'coshh',
      'msds',
      'sds',
      'ghs',
      'كيميائية',
      'مواد خطرة',
      'cs',
      'chm-01',
    ],
  },
  {
    stickerKey: 'iso-45001-internal-auditor',
    categoryLabel: 'ISO 45001 Internal Auditor',
    keywords: [
      'iso 45001',
      'iso45001',
      'internal auditor',
      'root cause',
      'incident investigation',
      'osha 30',
      'آيزو 45001',
      'مراجع داخلي',
      'التحقيق الهندسي',
      'التحقيق في الحوادث',
      'b2',
      'fp',
      'iso-45',
    ],
  },
  {
    stickerKey: 'general-safety',
    categoryLabel: 'General Safety',
    keywords: [
      'general safety',
      'hse fundamentals',
      'safety culture',
      'occupational safety',
      'ppe',
      'السلامة العامة',
      'ثقافة السلامة',
      'أساسيات',
      'مقدمة شاملة في السلامة',
      'ws',
      'p1',
      'gs-01',
    ],
  },
];

export interface CourseMappingInput {
  itemId?: string | null;
  id?: string | null;
  title?: string | null;
  courseName?: string | null;
  itemTitle?: string | null;
  englishTitle?: string | null;
  courseEnglishTitle?: string | null;
  specialtyTitle?: string | null;
  standardRef?: string | null;
  credentialCode?: string | null;
  courseCategory?: string | null;
}

/**
 * Maps a course or certificate payload directly to an approved sticker key.
 * Returns null if no direct category match exists (never auto-assigns sequentially).
 */
export function mapCourseToStickerKey(
  input: CourseMappingInput | null | undefined,
): ApprovedStickerKey | null {
  if (!input) return null;

  const rawId = String(input.itemId || input.id || '').trim();
  if (rawId && COURSE_ID_TO_STICKER_MAP[rawId]) {
    return COURSE_ID_TO_STICKER_MAP[rawId];
  }

  const combinedText = [
    input.courseCategory,
    input.courseEnglishTitle,
    input.englishTitle,
    input.courseName,
    input.itemTitle,
    input.title,
    input.specialtyTitle,
    input.standardRef,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const codeToken = String(input.credentialCode || '').trim().toLowerCase();

  for (const rule of DIRECT_CATEGORY_STICKER_MAPPINGS) {
    for (const kw of rule.keywords) {
      if (kw.length <= 3) {
        if (codeToken === kw) return rule.stickerKey;
      } else if (combinedText.includes(kw)) {
        return rule.stickerKey;
      }
    }
  }

  return null;
}

export function mapCertificateToStickerKey(
  cert: CourseMappingInput | null | undefined,
): ApprovedStickerKey | null {
  return mapCourseToStickerKey(cert);
}

/**
 * Maps a list of issued credentials strictly via direct category mapping.
 * Deduplicates and normalizes to the 9 approved sticker keys only.
 */
export function mapCredentialsToEarnedStickerKeys(
  credentials: IssuedCredential[],
): ApprovedStickerKey[] {
  if (!Array.isArray(credentials) || credentials.length === 0) return [];
  const mapped: string[] = [];
  for (const cred of credentials) {
    const key = mapCourseToStickerKey({
      itemId: cred.itemId,
      id: cred.id,
      itemTitle: cred.itemTitle,
      courseEnglishTitle: cred.courseEnglishTitle,
      specialtyTitle: cred.specialtyTitle,
      credentialCode: cred.credentialCode,
    });
    if (key && !mapped.includes(key)) {
      mapped.push(key);
    }
  }
  return normalizeEarnedStickerKeys(mapped) as ApprovedStickerKey[];
}
