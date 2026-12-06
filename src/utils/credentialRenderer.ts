import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import {
  getEnglishCourseTitle,
  getEnglishLevelLabel,
  getTrainingHoursValue,
  SEED_CATALOG,
  stripNonLatinText,
  type CatalogItem,
} from '../data/seedCatalog';
import type { IssuedCredential } from '../types/platform';

const LOGO_SRC = '/assets/aistudio/logo_b3db4c48.png';
export const FOUNDER_SIGNATURE_STORAGE_KEY = 'safe_era_founder_signature_url';

export interface CertificateRenderOptions {
  catalogItem?: Partial<CatalogItem> | null;
  founderSignatureUrl?: string | null;
  assessmentScore?: number;
  scale?: number; // 1 = full 3508x2480 (300 DPI A4 landscape)
}

export interface ResolvedCertificateData {
  studentEnglishName: string;
  courseEnglishTitle: string;
  trainingHours: number;
  trainingHoursLabel: string;
  assessmentScore: number;
  assessmentScoreLabel: string;
  certificateLevel: string;
  certificateId: string;
  serialNumber: string;
  issueDateEnglish: string;
  verifyUrl: string;
  compositeCode: string;
  studentCode: string;
  founderSignatureUrl: string | null;
  founderName: string;
  founderTitle: string;
  academyName: string;
}

const ARABIC_TO_LATIN_MAP: Record<string, string> = {
  ا: 'a',
  أ: 'a',
  إ: 'i',
  آ: 'aa',
  ب: 'b',
  ت: 't',
  ث: 'th',
  ج: 'g',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'dh',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 'sh',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z',
  ع: 'a',
  غ: 'gh',
  ف: 'f',
  ق: 'k',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ة: 'a',
  و: 'o',
  ي: 'y',
  ى: 'a',
  ئ: 'e',
  ؤ: 'o',
  ء: '',
};

const COMMON_ARABIC_NAME_MAP: Record<string, string> = {
  محمد: 'Mohamed',
  أحمد: 'Ahmed',
  احمد: 'Ahmed',
  محمود: 'Mahmoud',
  زين: 'Zain',
  العابدين: 'Alabedin',
  خالد: 'Khaled',
  طارق: 'Tarek',
  كريم: 'Karim',
  سلمى: 'Salma',
  سلمي: 'Salma',
  عبد: 'Abdel',
  الرحمن: 'Rahman',
  المنصوري: 'Elmansoury',
  المنشاوي: 'Elmenshawy',
  الشناوي: 'Elshenawy',
  الدسوقي: 'Eldesouky',
  علي: 'Ali',
  حسن: 'Hassan',
  حسين: 'Hussein',
  يوسف: 'Youssef',
  مصطفى: 'Mostafa',
  مصطفي: 'Mostafa',
  ابراهيم: 'Ibrahim',
  إبراهيم: 'Ibrahim',
  عمر: 'Omar',
  عمرو: 'Amr',
  ياسر: 'Yasser',
  هشام: 'Hesham',
  سعيد: 'Saeed',
  فاطمة: 'Fatma',
  سارة: 'Sara',
  مريم: 'Mariam',
  نور: 'Nour',
};

export function transliterateArabicNameToEnglish(rawName: string): string {
  const cleaned = rawName
    .replace(/^(م\.|م\/|د\.|د\/|أ\.|أ\/)\s*/g, '')
    .trim();
  const latinOnly = stripNonLatinText(cleaned);
  if (latinOnly.length >= 3 && !/[\u0600-\u06FF]/.test(cleaned)) {
    return latinOnly;
  }

  const words = cleaned.split(/\s+/).filter(Boolean);
  const translatedWords = words.map((word) => {
    const cleanWord = word.replace(/[\u064B-\u065F.,/#!$%^&*;:{}=\-_`~()]/g, '');
    if (!cleanWord) return '';
    if (!/[\u0600-\u06FF]/.test(cleanWord)) return cleanWord;
    if (COMMON_ARABIC_NAME_MAP[cleanWord]) {
      return COMMON_ARABIC_NAME_MAP[cleanWord];
    }
    let out = '';
    for (const ch of cleanWord) {
      out += ARABIC_TO_LATIN_MAP[ch] ?? '';
    }
    if (!out) return '';
    return out.charAt(0).toUpperCase() + out.slice(1);
  });

  const joined = translatedWords.filter(Boolean).join(' ').trim();
  return joined || 'Certified HSE Professional';
}

function toTitleCaseName(name: string): string {
  const trimmed = name.replace(/\s+/g, ' ').trim();
  if (!trimmed) return 'Certified HSE Professional';
  // Preserve intentional mixed case, normalize ALL CAPS for refined editorial serif display
  if (trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .split(' ')
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
      .join(' ');
  }
  return trimmed;
}

function formatEnglishDate(cred: IssuedCredential): string {
  const created = cred.createdAt as { toDate?: () => Date } | undefined;
  const date = created?.toDate ? created.toDate() : new Date();
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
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

function dataUrlDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

export function normalizeShortStudentCode(cred: IssuedCredential): string {
  const raw =
    cred.studentCode ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('safe_era_student_code') : '') ||
    '821';
  return raw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || '821';
}

export function normalizeCompositeCode(cred: IssuedCredential): string {
  const sCode = normalizeShortStudentCode(cred);
  const cCode = (cred.credentialCode || 'SE').replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
  if (cred.compositeCode && /^[A-Z0-9]{2,3}-[A-Z0-9]{2,3}$/.test(cred.compositeCode)) {
    return cred.compositeCode;
  }
  return `${cCode}-${sCode}`;
}

export function resolveCertificateData(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
): ResolvedCertificateData {
  const matchedCatalog =
    options?.catalogItem || SEED_CATALOG.find((s) => s.id === cred.itemId) || null;
  const studentCode = normalizeShortStudentCode(cred);
  const compositeCode = normalizeCompositeCode(cred);

  const rawEnglish =
    (cred.certEnglishName || '').trim() ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('safe_era_english_name') || '' : '');

  const cleanEnglishCandidate = stripNonLatinText(rawEnglish);
  const studentEnglishName = toTitleCaseName(
    cleanEnglishCandidate.length >= 2
      ? cleanEnglishCandidate
      : transliterateArabicNameToEnglish(cred.userName || 'Safe Era Trainee'),
  );

  const storedCourseEnglish =
    cred.courseEnglishTitle && !/[\u0600-\u06FF]/.test(cred.courseEnglishTitle)
      ? cred.courseEnglishTitle.trim()
      : '';

  const courseEnglishTitle =
    storedCourseEnglish || getEnglishCourseTitle(matchedCatalog, cred.itemTitle);

  const trainingHours =
    typeof cred.trainingHours === 'number' && cred.trainingHours > 0
      ? cred.trainingHours
      : getTrainingHoursValue(matchedCatalog, cred.category);

  const trainingHoursLabel = `${trainingHours} ${trainingHours === 1 ? 'Hour' : 'Hours'}`;

  const rawScore =
    typeof cred.assessmentScore === 'number' && cred.assessmentScore > 0
      ? cred.assessmentScore
      : typeof options?.assessmentScore === 'number' && options.assessmentScore > 0
        ? options.assessmentScore
        : 95;
  const assessmentScore = Math.min(100, Math.max(80, Math.round(rawScore)));
  const assessmentScoreLabel = `${assessmentScore}%`;

  const storedLevel =
    cred.certificateLevel && !/[\u0600-\u06FF]/.test(cred.certificateLevel)
      ? cred.certificateLevel.trim()
      : '';
  const certificateLevel =
    storedLevel || getEnglishLevelLabel(matchedCatalog, cred.category);

  const year = (() => {
    const c = cred.createdAt as { toDate?: () => Date } | undefined;
    const d = c?.toDate ? c.toDate() : new Date();
    return d.getFullYear();
  })();

  const serialDigits = (cred.serialNumber || '').replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
  const serialNumber = serialDigits || `SE-${year}-000158`;
  const certificateId = `SE-${year}-OSH-${compositeCode}`;
  const verifyUrl = `https://verify.safe-era.com/?id=${encodeURIComponent(certificateId)}&sn=${encodeURIComponent(serialNumber)}`;

  const storedSignature =
    options?.founderSignatureUrl ||
    (typeof localStorage !== 'undefined'
      ? localStorage.getItem(FOUNDER_SIGNATURE_STORAGE_KEY)
      : null) ||
    null;

  return {
    studentEnglishName,
    courseEnglishTitle,
    trainingHours,
    trainingHoursLabel,
    assessmentScore,
    assessmentScoreLabel,
    certificateLevel,
    certificateId,
    serialNumber,
    issueDateEnglish: formatEnglishDate(cred),
    verifyUrl,
    compositeCode,
    studentCode,
    founderSignatureUrl: storedSignature,
    founderName: 'Mohamed Zain Alabedin',
    founderTitle: 'Founder & Lead HSE Instructor',
    academyName: 'Safe Era Occupational Safety & Health Academy',
  };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        // Keep appending into final line if needed, handled cleanly after loop
      }
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const merged = lines.slice(0, maxLines);
    return merged;
  }
  return lines;
}

function drawEngineeringLineArt(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(11, 93, 75, 0.042)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left subtle tower crane & steel framework blueprint outline
  const lx = 240;
  const baseY = h - 380;
  // Crane mast vertical lattice
  ctx.strokeRect(lx, 560, 68, baseY - 560);
  for (let y = 580; y < baseY - 30; y += 70) {
    ctx.beginPath();
    ctx.moveTo(lx, y);
    ctx.lineTo(lx + 68, y + 70);
    ctx.moveTo(lx + 68, y);
    ctx.lineTo(lx, y + 70);
    ctx.stroke();
  }
  // Crane jib + counter-jib + cable
  ctx.beginPath();
  ctx.moveTo(lx - 130, 560);
  ctx.lineTo(lx + 540, 560);
  ctx.lineTo(lx + 540, 518);
  ctx.lineTo(lx + 34, 480);
  ctx.lineTo(lx - 130, 560);
  // Tower apex
  ctx.moveTo(lx + 34, 410);
  ctx.lineTo(lx - 110, 560);
  ctx.moveTo(lx + 34, 410);
  ctx.lineTo(lx + 420, 548);
  // Hook cable
  ctx.moveTo(lx + 430, 560);
  ctx.lineTo(lx + 430, 810);
  ctx.arc(lx + 430, 828, 18, -Math.PI / 2, Math.PI, false);
  ctx.stroke();

  // Right subtle industrial structural frame & safety helmet line art
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.05)';
  const rx = w - 640;
  // Structural steel building bays
  for (let col = 0; col <= 3; col++) {
    ctx.beginPath();
    ctx.moveTo(rx + col * 115, 620);
    ctx.lineTo(rx + col * 115, h - 380);
    ctx.stroke();
  }
  for (let row = 0; row <= 5; row++) {
    ctx.beginPath();
    ctx.moveTo(rx, 620 + row * 180);
    ctx.lineTo(rx + 345, 620 + row * 180);
    ctx.stroke();
  }

  // Subtle safety hard-hat outline top-right architectural corner
  ctx.strokeStyle = 'rgba(11, 93, 75, 0.042)';
  ctx.beginPath();
  ctx.arc(w - 420, 480, 118, Math.PI, 0, false);
  ctx.moveTo(w - 558, 480);
  ctx.lineTo(w - 262, 480);
  ctx.ellipse(w - 410, 488, 148, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle industrial pressure vessel & piping outline lower-left
  ctx.beginPath();
  ctx.roundRect(lx + 120, baseY - 290, 110, 290, 55);
  ctx.moveTo(lx + 230, baseY - 210);
  ctx.lineTo(lx + 310, baseY - 210);
  ctx.lineTo(lx + 310, baseY - 90);
  ctx.stroke();

  ctx.restore();
}

function drawCornerOrnaments(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  const inset = 152;
  const len = 72;
  const innerLen = 42;
  const corners: Array<[number, number, number, number]> = [
    [inset, inset, 1, 1],
    [w - inset, inset, -1, 1],
    [inset, h - inset, 1, -1],
    [w - inset, h - inset, -1, -1],
  ];

  for (const [cx, cy, sx, sy] of corners) {
    ctx.strokeStyle = '#0B5D4B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * len);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * len, cy);
    ctx.stroke();

    ctx.strokeStyle = '#C89B3C';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + sx * 14, cy + sy * (innerLen + 14));
    ctx.lineTo(cx + sx * 14, cy + sy * 14);
    ctx.lineTo(cx + sx * (innerLen + 14), cy + sy * 14);
    ctx.stroke();

    // Small diamond accent
    ctx.fillStyle = '#C89B3C';
    ctx.beginPath();
    ctx.moveTo(cx + sx * 14, cy + sy * 5);
    ctx.lineTo(cx + sx * 21, cy + sy * 14);
    ctx.lineTo(cx + sx * 14, cy + sy * 23);
    ctx.lineTo(cx + sx * 7, cy + sy * 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCertificateMarginalTexts(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';

  // Top-Left
  ctx.textAlign = 'left';
  let y = 280;
  ['LEARN', 'DEVELOP', 'LEAD', 'STAY SAFE'].forEach((t) => {
    ctx.fillText(t, 185, y);
    y += 24;
  });

  // Top-Right
  ctx.textAlign = 'right';
  y = 280;
  ['PEOPLE', 'PROCESSES', 'SAFER', 'TOMORROWS'].forEach((t) => {
    ctx.fillText(t, w - 185, y);
    y += 24;
  });

  // Middle-Left
  ctx.textAlign = 'left';
  y = h / 2 - 30;
  ['SAFETY', 'BUILDS', 'BETTER', 'FUTURES'].forEach((t) => {
    ctx.fillText(t, 185, y);
    y += 24;
  });

  // Middle-Right
  ctx.textAlign = 'right';
  y = h / 2 - 30;
  ['KNOWLEDGE', 'CREATES', 'SAFER', 'WORKPLACES'].forEach((t) => {
    ctx.fillText(t, w - 185, y);
    y += 24;
  });

  // Bottom-Right
  ctx.textAlign = 'right';
  y = h - 340;
  ['A SAFER', 'TOMORROW', 'TOGETHER'].forEach((t) => {
    ctx.fillText(t, w - 185, y);
    y += 24;
  });

  ctx.restore();
}

function drawMetricIcon(
  ctx: CanvasRenderingContext2D,
  kind: 'hours' | 'score' | 'level',
  cx: number,
  cy: number,
) {
  ctx.save();
  ctx.strokeStyle = '#0B5D4B';
  ctx.fillStyle = '#C89B3C';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'hours') {
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 11);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + 9, cy + 5);
    ctx.stroke();
  } else if (kind === 'score') {
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy + 1);
    ctx.lineTo(cx - 2, cy + 8);
    ctx.lineTo(cx + 10, cy - 7);
    ctx.stroke();
  } else {
    // Shield emblem for Certificate Level
    ctx.beginPath();
    ctx.moveTo(cx, cy - 21);
    ctx.lineTo(cx + 17, cy - 14);
    ctx.lineTo(cx + 17, cy + 2);
    ctx.quadraticCurveTo(cx + 17, cy + 16, cx, cy + 22);
    ctx.quadraticCurveTo(cx - 17, cy + 16, cx - 17, cy + 2);
    ctx.lineTo(cx - 17, cy - 14);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawEmbossedGoldSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();

  // Soft shadow underneath embossed seal
  ctx.shadowColor = 'rgba(17, 24, 39, 0.18)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;

  // Scalloped metallic gold rosette edge
  const points = 36;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points;
    const r = i % 2 === 0 ? radius : radius * 0.91;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const goldGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  goldGrad.addColorStop(0, '#E8CA74');
  goldGrad.addColorStop(0.28, '#C89B3C');
  goldGrad.addColorStop(0.55, '#F3DF99');
  goldGrad.addColorStop(0.8, '#B88928');
  goldGrad.addColorStop(1, '#8C661A');
  ctx.fillStyle = goldGrad;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8C661A';
  ctx.stroke();

  // Inner recessed dark green ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
  ctx.fillStyle = '#0B5D4B';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#F3DF99';
  ctx.stroke();

  // Inner embossed gold medallion face
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.6, 0, Math.PI * 2);
  const innerGrad = ctx.createRadialGradient(
    cx - radius * 0.18,
    cy - radius * 0.18,
    radius * 0.08,
    cx,
    cy,
    radius * 0.62,
  );
  innerGrad.addColorStop(0, '#F7E7A9');
  innerGrad.addColorStop(0.55, '#C89B3C');
  innerGrad.addColorStop(1, '#9E7521');
  ctx.fillStyle = innerGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#FCFBF7';
  ctx.stroke();

  // Tiny laurel leaf arcs along inner gold ring
  ctx.fillStyle = '#F7E7A9';
  for (let side of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const a = Math.PI / 2 + side * (0.52 + i * 0.16);
      const lx = cx + Math.cos(a) * (radius * 0.69);
      const ly = cy + Math.sin(a) * (radius * 0.69);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + side * 0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Seal Typography
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OFFICIAL ACADEMY SEAL', cx, cy - radius * 0.69);

  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SAFE ERA', cx, cy - 16);

  ctx.fillStyle = '#111827';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CERTIFIED', cx, cy + 16);

  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 14px "IBM Plex Mono", monospace';
  ctx.fillText('★ HSE ★', cx, cy + 44);

  ctx.restore();
}

function drawDefaultCalligraphicSignature(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  baselineY: number,
) {
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const x0 = centerX - 150;
  const y0 = baselineY - 35;

  // Sweeping M + Zain calligraphic strokes
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 20);
  ctx.bezierCurveTo(x0 + 18, y0 - 52, x0 + 38, y0 - 44, x0 + 48, y0 + 14);
  ctx.bezierCurveTo(x0 + 62, y0 - 38, x0 + 86, y0 - 38, x0 + 96, y0 + 14);
  ctx.bezierCurveTo(x0 + 112, y0 - 22, x0 + 135, y0 + 26, x0 + 158, y0 + 4);
  ctx.bezierCurveTo(x0 + 178, y0 - 16, x0 + 198, y0 - 26, x0 + 216, y0 + 10);
  ctx.bezierCurveTo(x0 + 232, y0 + 22, x0 + 262, y0 - 14, x0 + 295, y0 - 6);
  ctx.stroke();

  // Signature flourish underline
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#0B5D4B';
  ctx.beginPath();
  ctx.moveTo(x0 + 26, y0 + 32);
  ctx.quadraticCurveTo(centerX + 10, y0 + 14, x0 + 275, y0 + 26);
  ctx.stroke();

  ctx.restore();
}

async function generateCertificateCanvas(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
): Promise<{ canvas: HTMLCanvasElement; resolved: ResolvedCertificateData }> {
  // Ensure web fonts (Playfair Display, Plus Jakarta Sans, IBM Plex Mono) are loaded before drawing
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly even if font loader rejects
    }
  }

  const resolved = resolveCertificateData(cred, options);

  // Native A4 Landscape at 300 DPI: 3508 x 2480 px (exact 297mm x 210mm)
  const fullW = 3508;
  const fullH = 2480;
  const scale = options?.scale ?? 1;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(fullW * scale);
  canvas.height = Math.round(fullH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { canvas, resolved };
  }

  ctx.scale(scale, scale);

  // 1. Ivory White Archival Paper Surface (#FCFBF7)
  const paperGrad = ctx.createRadialGradient(
    fullW / 2,
    fullH / 2,
    240,
    fullW / 2,
    fullH / 2,
    fullW * 0.62,
  );
  paperGrad.addColorStop(0, '#FDFCF8');
  paperGrad.addColorStop(0.65, '#FCFBF7');
  paperGrad.addColorStop(1, '#F6F2E7');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, fullW, fullH);

  // 2. Subtle Engineering Line-Art Background (3%-5% opacity)
  drawEngineeringLineArt(ctx, fullW, fullH);

  // Load logo, real scannable QR code, and optional uploaded founder signature in parallel
  const [logoImg, qrDataUrl, signatureImg] = await Promise.all([
    loadImage(LOGO_SRC),
    QRCode.toDataURL(resolved.verifyUrl, {
      width: 420,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0B5D4B',
        light: '#FCFBF7',
      },
    }).catch(() => ''),
    resolved.founderSignatureUrl ? loadImage(resolved.founderSignatureUrl) : Promise.resolve(null),
  ]);

  const qrImg = qrDataUrl ? await loadImage(qrDataUrl) : null;

  // 3. Subtle Safe Era Center Watermark Logo (4% opacity)
  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.042;
    const wmSize = 980;
    ctx.drawImage(logoImg, (fullW - wmSize) / 2, (fullH - wmSize) / 2 + 30, wmSize, wmSize);
    ctx.restore();
  }

  // 4. Double Institutional Border: Dark Green Outer (#0B5D4B) + Gold Inner (#C89B3C)
  ctx.strokeStyle = '#0B5D4B';
  ctx.lineWidth = 18;
  ctx.strokeRect(86, 86, fullW - 172, fullH - 172);

  ctx.strokeStyle = '#0B5D4B';
  ctx.lineWidth = 3;
  ctx.strokeRect(110, 110, fullW - 220, fullH - 220);

  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 6;
  ctx.strokeRect(130, 130, fullW - 260, fullH - 260);

  drawCornerOrnaments(ctx, fullW, fullH);
  drawCertificateMarginalTexts(ctx, fullW, fullH);

  const cx = fullW / 2;

  // 5. Top Center Header: Safe Era Logo + SAFE ERA + OCCUPATIONAL SAFETY & HEALTH ACADEMY + Tagline
  if (logoImg) {
    ctx.drawImage(logoImg, cx - 86, 174, 172, 172);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('S A F E   E R A', cx, 404);

  ctx.fillStyle = '#111827';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('O C C U P A T I O N A L   S A F E T Y   &   H E A L T H   A C A D E M Y', cx, 448);

  ctx.fillStyle = '#C89B3C';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('A   S A F E R   T O M O R R O W   T O G E T H E R', cx, 490);

  // Subtle gold hairline separator under top academy masthead
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 560, 526);
  ctx.lineTo(cx + 560, 526);
  ctx.stroke();

  // 6. Main Title: PROFESSIONAL CERTIFICATE / OF COMPLETION
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 84px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PROFESSIONAL CERTIFICATE', cx, 636);

  ctx.fillStyle = '#C89B3C';
  ctx.font = '700 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('O F   C O M P L E T I O N', cx, 696);

  // Gold accent flanking rules under main title
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 720, 728);
  ctx.lineTo(cx - 70, 728);
  ctx.moveTo(cx + 70, 728);
  ctx.lineTo(cx + 720, 728);
  ctx.stroke();

  ctx.fillStyle = '#0B5D4B';
  ctx.beginPath();
  ctx.moveTo(cx, 718);
  ctx.lineTo(cx + 12, 728);
  ctx.lineTo(cx, 738);
  ctx.lineTo(cx - 12, 728);
  ctx.closePath();
  ctx.fill();

  // 7. Recipient Section — Student Full Name is the LARGEST element in elegant serif
  ctx.fillStyle = '#4B5563';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('T H I S   C E R T I F I C A T E   I S   P R O U D L Y   P R E S E N T E D   T O', cx, 814);

  let nameFontSize = 136;
  ctx.fillStyle = '#111827';
  while (nameFontSize > 78) {
    ctx.font = `700 ${nameFontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
    if (ctx.measureText(resolved.studentEnglishName).width <= 2460) break;
    nameFontSize -= 6;
  }
  ctx.fillText(resolved.studentEnglishName, cx, 956);

  // Refined gold underline beneath recipient name
  const nameLineWidth = Math.min(1820, Math.max(920, ctx.measureText(resolved.studentEnglishName).width + 140));
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx - nameLineWidth / 2, 992);
  ctx.lineTo(cx + nameLineWidth / 2, 992);
  ctx.stroke();

  // 8. Course Section
  ctx.fillStyle = '#4B5563';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    'F O R   S U C C E S S F U L L Y   C O M P L E T I N G   T H E   P R O F E S S I O N A L   T R A I N I N G   P R O G R A M',
    cx,
    1078,
  );

  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 50px "Plus Jakarta Sans", sans-serif';
  const courseLines = wrapTextLines(ctx, resolved.courseEnglishTitle, 2480, 2);
  let courseBottomY = 1152;
  courseLines.forEach((line, idx) => {
    const yPos = 1152 + idx * 62;
    ctx.fillText(line, cx, yPos);
    courseBottomY = yPos;
  });

  // Compliance endorsement paragraph (English only)
  const bodyCopy =
    'AND DEMONSTRATING THE REQUIRED KNOWLEDGE, COMPETENCY, AND COMMITMENT TO WORKPLACE SAFETY STANDARDS ESTABLISHED BY SAFE ERA OCCUPATIONAL SAFETY & HEALTH ACADEMY.';
  ctx.fillStyle = '#374151';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  const bodyLines = wrapTextLines(ctx, bodyCopy, 2320, 2);
  const bodyStartY = courseBottomY + 62;
  bodyLines.forEach((line, idx) => {
    ctx.fillText(line, cx, bodyStartY + idx * 36);
  });

  // 9. Certificate Metrics Section (3 compact crisp indicators with vector icons)
  const metricsY = bodyStartY + bodyLines.length * 36 + 52;
  const metricsBoxW = 2160;
  const metricsBoxH = 136;
  const metricsLeft = cx - metricsBoxW / 2;

  ctx.fillStyle = 'rgba(11, 93, 75, 0.035)';
  ctx.beginPath();
  ctx.roundRect(metricsLeft, metricsY, metricsBoxW, metricsBoxH, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const metrics: Array<{
    kind: 'hours' | 'score' | 'level';
    label: string;
    value: string;
    colX: number;
  }> = [
    {
      kind: 'hours',
      label: 'TRAINING HOURS',
      value: resolved.trainingHoursLabel,
      colX: metricsLeft + metricsBoxW / 6,
    },
    {
      kind: 'score',
      label: 'ASSESSMENT SCORE',
      value: resolved.assessmentScoreLabel,
      colX: cx,
    },
    {
      kind: 'level',
      label: 'CERTIFICATE LEVEL',
      value: resolved.certificateLevel,
      colX: metricsLeft + (metricsBoxW * 5) / 6,
    },
  ];

  // Vertical hairline dividers between metrics
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(metricsLeft + metricsBoxW / 3, metricsY + 24);
  ctx.lineTo(metricsLeft + metricsBoxW / 3, metricsY + metricsBoxH - 24);
  ctx.moveTo(metricsLeft + (metricsBoxW * 2) / 3, metricsY + 24);
  ctx.lineTo(metricsLeft + (metricsBoxW * 2) / 3, metricsY + metricsBoxH - 24);
  ctx.stroke();

  for (const m of metrics) {
    drawMetricIcon(ctx, m.kind, m.colX - 188, metricsY + metricsBoxH / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#4B5563';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(m.label, m.colX - 142, metricsY + 52);
    ctx.fillStyle = '#111827';
    ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(m.value, m.colX - 142, metricsY + 98);
  }

  // 10. Bottom 3-Column Row: Verification (Left) | Embossed Gold Seal (Center) | Founder Signature (Right)
  const bottomBaselineY = 2120;

  // --- Bottom Left: QR Verification Block ---
  const qrSize = 214;
  const qrX = 250;
  const qrY = 1860;

  ctx.fillStyle = '#FCFBF7';
  ctx.strokeStyle = '#C89B3C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20, 10);
  ctx.fill();
  ctx.stroke();

  if (qrImg) {
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
  }

  const metaX = qrX + qrSize + 36;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CREDENTIAL VERIFICATION', metaX, qrY + 26);

  ctx.fillStyle = '#111827';
  ctx.font = '600 22px "IBM Plex Mono", monospace';
  ctx.fillText(`Certificate ID : ${resolved.certificateId}`, metaX, qrY + 72);
  ctx.fillText(`Serial Number  : ${resolved.serialNumber}`, metaX, qrY + 114);
  ctx.fillText(`Issue Date     : ${resolved.issueDateEnglish}`, metaX, qrY + 156);

  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Verify: verify.safe-era.com', metaX, qrY + 202);

  // --- Bottom Center: Embossed Gold Seal ---
  drawEmbossedGoldSeal(ctx, cx, 1986, 154);

  // --- Bottom Right: Dynamic Founder Signature Section ---
  const sigCenterX = fullW - 560;
  const sigBoxW = 420;
  const sigBoxH = 148;
  const sigLineY = 1978;

  if (signatureImg) {
    ctx.save();
    // Use multiply blend so scanned signatures on white paper merge seamlessly onto the Ivory background
    ctx.globalCompositeOperation = 'multiply';
    const ratio = Math.min(sigBoxW / signatureImg.width, sigBoxH / signatureImg.height);
    const drawW = signatureImg.width * ratio;
    const drawH = signatureImg.height * ratio;
    ctx.drawImage(
      signatureImg,
      sigCenterX - drawW / 2,
      sigLineY - drawH - 12,
      drawW,
      drawH,
    );
    ctx.restore();
  } else {
    drawDefaultCalligraphicSignature(ctx, sigCenterX, sigLineY - 14);
  }

  ctx.strokeStyle = '#0B5D4B';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(sigCenterX - 245, sigLineY);
  ctx.lineTo(sigCenterX + 245, sigLineY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#111827';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(resolved.founderName, sigCenterX, sigLineY + 46);

  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(resolved.founderTitle, sigCenterX, sigLineY + 84);

  ctx.fillStyle = '#4B5563';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(resolved.academyName, sigCenterX, sigLineY + 118);

  // 11. Footer Motto
  ctx.strokeStyle = 'rgba(200, 155, 60, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(250, bottomBaselineY + 104);
  ctx.lineTo(fullW - 250, bottomBaselineY + 104);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0B5D4B';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    'S A F E R   P E O P L E   •   S T R O N G E R   B U S I N E S S E S   •   B R I G H T E R   T O M O R R O W S',
    cx,
    bottomBaselineY + 156,
  );

  return { canvas, resolved };
}

export async function renderCertificatePng(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
): Promise<string> {
  const { canvas } = await generateCertificateCanvas(cred, {
    ...options,
    scale: options?.scale ?? 0.5, // crisp 1754x1240 for UI preview thumbnails; full 1.0 for 300 DPI export
  });
  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadCertificatePng(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
) {
  const { canvas, resolved } = await generateCertificateCanvas(cred, {
    ...options,
    scale: 1, // Full 3508x2480 300 DPI PNG export (LinkedIn-ready & Print-ready)
  });
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  if (!dataUrl) return;
  dataUrlDownload(dataUrl, `SafeEra-Certificate-${resolved.compositeCode}.png`);
}

export async function downloadCertificatePdf(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
) {
  // Generate 300 DPI A4 Landscape canvas (3508 x 2480 px = 297mm x 210mm)
  const { canvas, resolved } = await generateCertificateCanvas(cred, {
    ...options,
    scale: 1,
  });
  const imgData = canvas.toDataURL('image/jpeg', 0.98);
  if (!imgData) return;

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  pdf.addImage(imgData, 'JPEG', 0, 0, 297, 210, undefined, 'FAST');
  pdf.save(`SafeEra-Certificate-${resolved.compositeCode}.pdf`);
}

export async function renderIdCardPng(cred: IssuedCredential): Promise<string> {
  const { resolveMembershipCardData, renderMembershipCardFrontPng } = await import(
    './membershipCardRenderer'
  );
  const membershipData = resolveMembershipCardData({
    credentials: [cred],
    overrideEnglishName: cred.certEnglishName,
    overridePhotoUrl: cred.userPhotoUrl ?? undefined,
  });
  return renderMembershipCardFrontPng(membershipData);
}

export async function downloadIdCardPng(cred: IssuedCredential) {
  const { resolveMembershipCardData, downloadMembershipFrontPng } = await import(
    './membershipCardRenderer'
  );
  const membershipData = resolveMembershipCardData({
    credentials: [cred],
    overrideEnglishName: cred.certEnglishName,
    overridePhotoUrl: cred.userPhotoUrl ?? undefined,
  });
  await downloadMembershipFrontPng(membershipData);
  return true;
}

export async function renderHelmetStickerPng(cred: IssuedCredential): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const studentCode = normalizeShortStudentCode(cred);
  const compositeCode = normalizeCompositeCode(cred);
  const englishName = (cred.certEnglishName || '').trim();

  ctx.clearRect(0, 0, 900, 900);

  // Outer industrial circular sticker frame
  ctx.beginPath();
  ctx.arc(450, 450, 428, 0, Math.PI * 2);
  ctx.fillStyle = '#14171A';
  ctx.fill();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#C59B38';
  ctx.stroke();

  // Inner dark emerald safety ring
  ctx.beginPath();
  ctx.arc(450, 450, 388, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#065F46';
  ctx.stroke();

  const logo = await loadImage(LOGO_SRC);
  if (logo) {
    ctx.drawImage(logo, 345, 92, 210, 210);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SAFE ERA CERTIFIED', 450, 345);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(englishName ? `${cred.userName}` : cred.userName, 450, 405);

  if (englishName) {
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(englishName.toUpperCase(), 450, 442);
  }

  // Course banner inside circular sticker showing exact received course title
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(110, 476, 680, 105);
  ctx.strokeStyle = '#C59B38';
  ctx.lineWidth = 3;
  ctx.strokeRect(110, 476, 680, 105);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.itemTitle.slice(0, 42), 450, 524);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '600 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.specialtyTitle.slice(0, 36), 450, 560);

  // Short subscriber & certificate code prominently shown
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 34px "IBM Plex Mono", monospace';
  ctx.fillText(`${compositeCode}  ·  ${studentCode}`, 450, 650);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HARD HAT SAFETY STICKER · STAY SAFE', 450, 725);

  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadHelmetStickerPng(cred: IssuedCredential) {
  const dataUrl = await renderHelmetStickerPng(cred);
  if (!dataUrl) return;
  const compositeCode = normalizeCompositeCode(cred);
  dataUrlDownload(dataUrl, `SafeEra-HelmetSticker-${compositeCode}.png`);
}
