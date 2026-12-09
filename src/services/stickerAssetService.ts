/**
 * Safe Era Safety Sticker Asset Service
 * 9 Approved Safety Stickers Only
 */

export const stickerAssets: Record<string, string> = {
  "general-safety": "/stickers/general-safety.png",
  "fire-safety": "/stickers/fire-safety.png",
  "working-at-height": "/stickers/working-at-height.png",
  "lifting-operations": "/stickers/lifting-operations.png",
  "electrical-safety": "/stickers/electrical-safety.png",
  "risk-assessment": "/stickers/risk-assessment.png",
  "confined-space": "/stickers/confined-space.png",
  "chemical-safety": "/stickers/chemical-safety.png",
  "iso-45001-internal-auditor": "/stickers/iso-45001-internal-auditor.png",
  "iso-45001": "/stickers/iso-45001-internal-auditor.png"
};

export interface StickerMeta {
  id: string;
  key: string;
  name: string;
  arabicName: string;
  category: string;
  assetPath: string;
  code: string;
  color: string;
}

export const STICKER_CATALOG: StickerMeta[] = [
  {
    id: "general-safety",
    key: "general-safety",
    name: "General Safety",
    arabicName: "السلامة العامة الميدانية",
    category: "Core HSE",
    assetPath: stickerAssets["general-safety"],
    code: "GS-01",
    color: "#0B5D4B",
  },
  {
    id: "fire-safety",
    key: "fire-safety",
    name: "Fire Safety",
    arabicName: "مكافحة الحرائق والإخلاء",
    category: "Emergency",
    assetPath: stickerAssets["fire-safety"],
    code: "FS-01",
    color: "#DC2626",
  },
  {
    id: "working-at-height",
    key: "working-at-height",
    name: "Working At Height",
    arabicName: "العمل على المرتفعات والسقالات",
    category: "High Risk",
    assetPath: stickerAssets["working-at-height"],
    code: "WAH-01",
    color: "#EA580C",
  },
  {
    id: "lifting-operations",
    key: "lifting-operations",
    name: "Lifting Operations",
    arabicName: "عمليات الرفع والتصبين",
    category: "Heavy Operations",
    assetPath: stickerAssets["lifting-operations"],
    code: "LO-01",
    color: "#0284C7",
  },
  {
    id: "electrical-safety",
    key: "electrical-safety",
    name: "Electrical Safety",
    arabicName: "السلامة الكهربائية وقفل الطاقة LOTO",
    category: "Technical",
    assetPath: stickerAssets["electrical-safety"],
    code: "ES-01",
    color: "#EAB308",
  },
  {
    id: "risk-assessment",
    key: "risk-assessment",
    name: "Risk Assessment",
    arabicName: "تقييم وتحليل المخاطر HIRA",
    category: "Management",
    assetPath: stickerAssets["risk-assessment"],
    code: "RA-01",
    color: "#18181B",
  },
  {
    id: "confined-space",
    key: "confined-space",
    name: "Confined Space",
    arabicName: "الأماكن المغلقة والدخول الآمن",
    category: "High Risk",
    assetPath: stickerAssets["confined-space"],
    code: "CSE-01",
    color: "#6C3494",
  },
  {
    id: "chemical-safety",
    key: "chemical-safety",
    name: "Chemical Safety",
    arabicName: "السلامة الكيميائية وMSDS",
    category: "Hazardous Materials",
    assetPath: stickerAssets["chemical-safety"],
    code: "CHM-01",
    color: "#0D9488",
  },
  {
    id: "iso-45001-internal-auditor",
    key: "iso-45001-internal-auditor",
    name: "ISO 45001 Internal Auditor",
    arabicName: "مراجع داخلي لنظام ISO 45001",
    category: "Auditing & Standards",
    assetPath: stickerAssets["iso-45001-internal-auditor"],
    code: "ISO-45",
    color: "#475569",
  },
];

const APPROVED_KEY_SET = new Set(STICKER_CATALOG.map((s) => s.key));

/**
 * Normalize an array of earned sticker keys to the 9 approved keys only
 */
export function normalizeEarnedStickerKeys(keys: unknown): string[] {
  if (!Array.isArray(keys)) return [];
  const normalized: string[] = [];
  for (const raw of keys) {
    const key = raw === "iso-45001" ? "iso-45001-internal-auditor" : String(raw || "").trim();
    if (APPROVED_KEY_SET.has(key) && !normalized.includes(key)) {
      normalized.push(key);
    }
  }
  return normalized;
}

/**
 * Get path to sticker asset by key
 */
export function getStickerAsset(key: string): string {
  if (stickerAssets[key]) {
    return stickerAssets[key];
  }
  const cleanKey = String(key || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  return stickerAssets[cleanKey] || "/stickers/general-safety.png";
}

/**
 * Get all available sticker keys
 */
export function getAllStickerKeys(): string[] {
  return STICKER_CATALOG.map((s) => s.key);
}

/**
 * Get sticker metadata by key
 */
export function getStickerMeta(key: string): StickerMeta | undefined {
  const normalized = key === "iso-45001" ? "iso-45001-internal-auditor" : key;
  return STICKER_CATALOG.find((s) => s.key === normalized || s.id === normalized);
}

/**
 * Check if a sticker key exists in registry
 */
export function isValidStickerKey(key: string): boolean {
  return Boolean(stickerAssets[key]);
}

export const HELMET_STICKER_POSITIONS: Record<
  string,
  { left: string; top: string; label: string }
> = {
  "iso-45001-internal-auditor": { left: "50%", top: "18.5%", label: "Upper Center" },
  "iso-45001": { left: "50%", top: "18.5%", label: "Upper Center" },
  "general-safety": { left: "50%", top: "37.5%", label: "Top Center" },
  "chemical-safety": { left: "50%", top: "57%", label: "Lower Center" },
  "lifting-operations": { left: "38%", top: "29%", label: "Top Left" },
  "fire-safety": { left: "62%", top: "29%", label: "Top Right" },
  "electrical-safety": { left: "34.5%", top: "47%", label: "Middle Left" },
  "working-at-height": { left: "65.5%", top: "47%", label: "Middle Right" },
  "confined-space": { left: "38%", top: "64.5%", label: "Bottom Left" },
  "risk-assessment": { left: "62%", top: "64.5%", label: "Bottom Right" },
};

export default {
  stickerAssets,
  STICKER_CATALOG,
  HELMET_STICKER_POSITIONS,
  normalizeEarnedStickerKeys,
  getStickerAsset,
  getAllStickerKeys,
  getStickerMeta,
  isValidStickerKey,
};
