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
import { CERTIFICATE_CONFIG } from '../config/certificate.config';
import { buildCertificateVerifyUrl } from '../config/site.config';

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
  const day = String(date.getDate()).padStart(2, '0');
  const month = date.toLocaleDateString('en-US', { month: 'long' });
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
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
  const uidFallback = cred.userId
    ? cred.userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase()
    : '';
  const raw =
    cred.studentCode ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('safe_era_student_code') : '') ||
    uidFallback ||
    'USR';
  return raw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'USR';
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
  const serialNumber = serialDigits || `SE-${year}-${compositeCode}`;
  const certificateId = serialDigits || `SE-${year}-OSH-${compositeCode}`;
  const verifyUrl = buildCertificateVerifyUrl(certificateId);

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

export interface DirectCertificateInput {
  student_name: string;
  course_name: string;
  training_hours: string | number;
  assessment_score: string | number;
  certificate_level: string;
  certificate_id: string;
  serial_number: string;
  issue_date: string;
}

async function generateCanvasFromDirectData(
  input: DirectCertificateInput,
  scale = 1,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {}
  }

  const fullW = CERTIFICATE_CONFIG.size.pixelWidth; // 2720
  const fullH = CERTIFICATE_CONFIG.size.pixelHeight; // 1536
  const scaleFrom1120 = fullW / 1120;
  const pctX = (pct: number) => (pct / 100) * fullW;
  const pctY = (pct: number) => (pct / 100) * fullH;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(fullW * scale);
  canvas.height = Math.round(fullH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(scale, scale);

  const verifyUrl = buildCertificateVerifyUrl(input.certificate_id);
  const [bgImg, qrDataUrl] = await Promise.all([
    loadImage(CERTIFICATE_CONFIG.background),
    QRCode.toDataURL(verifyUrl, {
      width: 420,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0A2A1F',
        light: '#FFFFFF',
      },
    }).catch(() => ''),
  ]);

  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, fullW, fullH);
  } else {
    ctx.fillStyle = '#FCFBF7';
    ctx.fillRect(0, 0, fullW, fullH);
  }

  const qrImg = qrDataUrl ? await loadImage(qrDataUrl) : null;
  const f = CERTIFICATE_CONFIG.fields;

  ctx.textBaseline = 'top';

  const drawCenteredField = (
    text: string,
    leftPct: number,
    topPct: number,
    widthPct: number,
    fontFamily: string,
    fontPx: number,
    weight: number,
    color: string,
  ) => {
    const cx = pctX(leftPct + widthPct / 2);
    const y = pctY(topPct);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = `${weight} ${fontPx}px ${fontFamily}`;
    ctx.fillText(text, cx, y);
  };

  // 1. Student Name (Auto-shrink to fit 68% width)
  const studentDisplay = input.student_name.trim().toUpperCase();
  const studentMaxW = pctX(f.student_name.widthPct);
  let studentPx = f.student_name.sizePxAt1120 * scaleFrom1120;
  ctx.font = `${f.student_name.weight} ${studentPx}px "Playfair Display", Georgia, serif`;
  while (ctx.measureText(studentDisplay).width > studentMaxW && studentPx > 36) {
    studentPx -= 2;
    ctx.font = `${f.student_name.weight} ${studentPx}px "Playfair Display", Georgia, serif`;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = f.student_name.color;
  ctx.fillText(
    studentDisplay,
    pctX(f.student_name.leftPct + f.student_name.widthPct / 2),
    pctY(f.student_name.topPct),
  );

  // 2. Course Name (Wrapped neatly up to 2 lines within 66% width)
  const courseMaxW = pctX(f.course_name.widthPct);
  let coursePx = f.course_name.sizePxAt1120 * scaleFrom1120;
  ctx.font = `${f.course_name.weight} ${coursePx}px "Playfair Display", Georgia, serif`;
  let courseLines = wrapTextLines(ctx, input.course_name.trim(), courseMaxW, 2);
  while (courseLines.length > 2 && coursePx > 26) {
    coursePx -= 2;
    ctx.font = `${f.course_name.weight} ${coursePx}px "Playfair Display", Georgia, serif`;
    courseLines = wrapTextLines(ctx, input.course_name.trim(), courseMaxW, 2);
  }
  const courseCx = pctX(f.course_name.leftPct + f.course_name.widthPct / 2);
  const courseTopY = pctY(f.course_name.topPct);
  ctx.textAlign = 'center';
  ctx.fillStyle = f.course_name.color;
  courseLines.forEach((line, idx) => {
    ctx.fillText(line, courseCx, courseTopY + idx * (coursePx * 1.2));
  });

  // 3. Training Hours (Dynamic value only)
  const rawHours = String(input.training_hours).trim();
  const hoursDisplay = /^\d+(\.\d+)?$/.test(rawHours)
    ? `${rawHours} ${Number(rawHours) === 1 ? 'Hour' : 'Hours'}`
    : rawHours;
  drawCenteredField(
    hoursDisplay,
    f.training_hours.leftPct,
    f.training_hours.topPct,
    f.training_hours.widthPct,
    '"Inter", sans-serif',
    f.training_hours.sizePxAt1120 * scaleFrom1120,
    f.training_hours.weight,
    f.training_hours.color,
  );

  // 4. Assessment Score (Dynamic value only)
  drawCenteredField(
    String(input.assessment_score).trim(),
    f.assessment_score.leftPct,
    f.assessment_score.topPct,
    f.assessment_score.widthPct,
    '"Inter", sans-serif',
    f.assessment_score.sizePxAt1120 * scaleFrom1120,
    f.assessment_score.weight,
    f.assessment_score.color,
  );

  // 5. Certificate Level (Dynamic value only)
  drawCenteredField(
    input.certificate_level.trim(),
    f.certificate_level.leftPct,
    f.certificate_level.topPct,
    f.certificate_level.widthPct,
    '"Inter", sans-serif',
    f.certificate_level.sizePxAt1120 * scaleFrom1120,
    f.certificate_level.weight,
    f.certificate_level.color,
  );

  // 6-8. Verification Values Only (Labels are baked on template)
  const drawLeftField = (
    text: string,
    leftPct: number,
    topPct: number,
    widthPct: number,
    fontFamily: string,
    fontPx: number,
    weight: number,
    color: string,
  ) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    let size = fontPx;
    const maxW = pctX(widthPct);
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    while (ctx.measureText(text).width > maxW && size > 16) {
      size -= 1;
      ctx.font = `${weight} ${size}px ${fontFamily}`;
    }
    ctx.fillText(text, pctX(leftPct), pctY(topPct));
  };

  drawLeftField(
    input.certificate_id,
    f.certificate_id.leftPct,
    f.certificate_id.topPct,
    f.certificate_id.widthPct,
    '"JetBrains Mono", monospace',
    f.certificate_id.sizePxAt1120 * scaleFrom1120,
    f.certificate_id.weight,
    f.certificate_id.color,
  );

  drawLeftField(
    input.serial_number,
    f.serial_number.leftPct,
    f.serial_number.topPct,
    f.serial_number.widthPct,
    '"JetBrains Mono", monospace',
    f.serial_number.sizePxAt1120 * scaleFrom1120,
    f.serial_number.weight,
    f.serial_number.color,
  );

  drawLeftField(
    input.issue_date,
    f.issue_date.leftPct,
    f.issue_date.topPct,
    f.issue_date.widthPct,
    '"Inter", sans-serif',
    f.issue_date.sizePxAt1120 * scaleFrom1120,
    f.issue_date.weight,
    f.issue_date.color,
  );

  // 9. QR Code inside template's gold frame
  if (qrImg) {
    const qrX = pctX(f.qr.leftPct);
    const qrY = pctY(f.qr.topPct);
    const qrW = pctX(f.qr.widthPct);
    const qrH = pctY(f.qr.heightPct);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX, qrY, qrW, qrH);
    ctx.drawImage(qrImg, qrX, qrY, qrW, qrH);
  }

  return canvas;
}

async function generateCertificateCanvas(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
): Promise<{ canvas: HTMLCanvasElement; resolved: ResolvedCertificateData }> {
  const resolved = resolveCertificateData(cred, options);
  const scale = options?.scale ?? 1;
  const canvas = await generateCanvasFromDirectData(
    {
      student_name: resolved.studentEnglishName,
      course_name: resolved.courseEnglishTitle,
      training_hours: resolved.trainingHoursLabel,
      assessment_score: resolved.assessmentScoreLabel,
      certificate_level: resolved.certificateLevel,
      certificate_id: resolved.certificateId,
      serial_number: resolved.serialNumber,
      issue_date: resolved.issueDateEnglish,
    },
    scale,
  );
  return { canvas, resolved };
}

export async function renderCertificatePng(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
): Promise<string> {
  const { canvas } = await generateCertificateCanvas(cred, {
    ...options,
    scale: options?.scale ?? 0.5,
  });
  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadCertificatePng(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
) {
  const { canvas, resolved } = await generateCertificateCanvas(cred, {
    ...options,
    scale: 1,
  });
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  if (!dataUrl) return;
  dataUrlDownload(dataUrl, `SafeEra-Certificate-${resolved.compositeCode}.png`);
}

export async function downloadCertificatePdf(
  cred: IssuedCredential,
  options?: CertificateRenderOptions,
) {
  const { canvas, resolved } = await generateCertificateCanvas(cred, {
    ...options,
    scale: 1,
  });
  const imgData = canvas.toDataURL('image/jpeg', 0.98);
  if (!imgData) return;

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [297, 167.72],
    compress: true,
  });
  pdf.addImage(imgData, 'JPEG', 0, 0, 297, 167.72, undefined, 'FAST');
  pdf.save(`SafeEra-Certificate-${resolved.compositeCode}.pdf`);
}

export async function downloadCustomCertificatePng(input: DirectCertificateInput) {
  const canvas = await generateCanvasFromDirectData(input, 1);
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  if (!dataUrl) return;
  dataUrlDownload(dataUrl, `SafeEra-Certificate-${input.certificate_id}.png`);
}

export async function downloadCustomCertificatePdf(input: DirectCertificateInput) {
  const canvas = await generateCanvasFromDirectData(input, 1);
  const imgData = canvas.toDataURL('image/jpeg', 0.98);
  if (!imgData) return;

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [297, 167.72],
    compress: true,
  });
  pdf.addImage(imgData, 'JPEG', 0, 0, 297, 167.72, undefined, 'FAST');
  pdf.save(`SafeEra-Certificate-${input.certificate_id}.pdf`);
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
