/**
 * Safe Era Safety Sticker Asset Service (Phase 5A)
 * Maps safety stickers to static public assets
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
  "food-safety": "/stickers/food-safety.png",
  "iso-45001": "/stickers/iso-45001.png"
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
    id: "food-safety",
    key: "food-safety",
    name: "Food Safety",
    arabicName: "سلامة الغذاء ونظام HACCP",
    category: "Hygiene",
    assetPath: stickerAssets["food-safety"],
    code: "FSMS-01",
    color: "#16A34A",
  },
  {
    id: "iso-45001",
    key: "iso-45001",
    name: "ISO 45001 Internal Auditor",
    arabicName: "مراجع داخلي لنظام ISO 45001",
    category: "Auditing & Standards",
    assetPath: stickerAssets["iso-45001"],
    code: "ISO-45",
    color: "#475569",
  },
];

/**
 * Get path to sticker asset by key
 */
export function getStickerAsset(key: string): string {
  if (stickerAssets[key]) {
    return stickerAssets[key];
  }
  // Try clean key match
  const cleanKey = String(key || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  return stickerAssets[cleanKey] || "/stickers/general-safety.png";
}

/**
 * Get all available sticker keys
 */
export function getAllStickerKeys(): string[] {
  return Object.keys(stickerAssets);
}

/**
 * Get sticker metadata by key
 */
export function getStickerMeta(key: string): StickerMeta | undefined {
  return STICKER_CATALOG.find((s) => s.key === key || s.id === key);
}

/**
 * Check if a sticker key exists in registry
 */
export function isValidStickerKey(key: string): boolean {
  return Boolean(stickerAssets[key]);
}

export default {
  stickerAssets,
  STICKER_CATALOG,
  getStickerAsset,
  getAllStickerKeys,
  getStickerMeta,
  isValidStickerKey,
};
