import type { IssuedCredential } from '../types/platform';

const LOGO_SRC = '/assets/aistudio/logo_b3db4c48.png';
const USER_PHOTO_KEY = 'safe_era_user_photo';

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

function drawQrMatrix(
  ctx: CanvasRenderingContext2D,
  seed: string,
  x: number,
  y: number,
  size: number,
  fg: string,
) {
  const cells = 9;
  const cellSize = size / cells;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - 4, y - 4, size + 8, size + 8);
  ctx.fillStyle = fg;

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const isCorner =
        (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
      const bit = ((hash >>> ((r * cells + c) % 28)) ^ (r * 7 + c * 13)) & 1;
      if (isCorner || bit === 1) {
        ctx.fillRect(x + c * cellSize, y + r * cellSize, cellSize - 1, cellSize - 1);
      }
    }
  }
}

function formatArabicDate(cred: IssuedCredential): string {
  const created = cred.createdAt as { toDate?: () => Date } | undefined;
  const date = created?.toDate ? created.toDate() : new Date();
  return date.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function dataUrlDownload(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

function normalizeShortStudentCode(cred: IssuedCredential): string {
  const raw =
    cred.studentCode ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem('safe_era_student_code') : '') ||
    '821';
  return raw.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || '821';
}

function normalizeCompositeCode(cred: IssuedCredential): string {
  const sCode = normalizeShortStudentCode(cred);
  const cCode = (cred.credentialCode || 'SE').replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
  if (cred.compositeCode && /^[A-Z0-9]{2,3}-[A-Z0-9]{2,3}$/.test(cred.compositeCode)) {
    return cred.compositeCode;
  }
  return `${cCode}-${sCode}`;
}

export async function renderCertificatePng(cred: IssuedCredential): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 990;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#FCFDFD';
  ctx.fillRect(0, 0, 1400, 990);

  // Outer institutional frame
  ctx.strokeStyle = '#064E3B';
  ctx.lineWidth = 14;
  ctx.strokeRect(28, 28, 1344, 934);

  // Inner gold hairline
  ctx.strokeStyle = '#C59B38';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 48, 1304, 894);

  // Top dark header band
  ctx.fillStyle = '#14171A';
  ctx.fillRect(48, 48, 1304, 150);

  const logo = await loadImage(LOGO_SRC);
  if (logo) {
    ctx.drawImage(logo, 90, 62, 125, 125);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('منصة Safe Era للسلامة والصحة المهنية', 1290, 114);
  ctx.fillStyle = '#D4AF37';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SAFE ERA OCCUPATIONAL SAFETY & HEALTH ACADEMY · A SAFER TOMORROW TOGETHER', 1290, 155);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#064E3B';
  ctx.font = 'bold 46px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('شهادة إتمام واعتماد مهني', 700, 290);

  ctx.fillStyle = '#475569';
  ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('تشهد منصة Safe Era بأن المتدرب / المهندس:', 700, 360);

  const studentCode = normalizeShortStudentCode(cred);
  const compositeCode = normalizeCompositeCode(cred);
  const englishName = (cred.certEnglishName || '').trim();

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 50px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.userName, 700, 435);

  if (englishName) {
    ctx.fillStyle = '#064E3B';
    ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(englishName.toUpperCase(), 700, 475);
  }

  ctx.strokeStyle = '#C59B38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(380, englishName ? 495 : 465);
  ctx.lineTo(1020, englishName ? 495 : 465);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('قد أتم بنجاح البرنامج التدريبي واجتاز التقييم التطبيقي في:', 700, englishName ? 545 : 530);

  ctx.fillStyle = '#064E3B';
  ctx.font = 'bold 32px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.itemTitle, 700, englishName ? 600 : 590);

  ctx.fillStyle = '#334155';
  ctx.font = '600 21px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    `التخصص: ${cred.specialtyTitle}  ·  كود الشهادة: ${compositeCode}  ·  كود المشترك: ${studentCode}`,
    700,
    englishName ? 655 : 645,
  );

  const dateStr = formatArabicDate(cred);
  drawQrMatrix(ctx, compositeCode, 110, 745, 110, '#111827');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText(`Code: ${compositeCode}`, 110, 882);
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillText(`Serial: ${cred.serialNumber}`, 110, 905);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(`تاريخ الإصدار: ${dateStr}`, 1280, 795);
  ctx.fillStyle = '#064E3B';
  ctx.font = '600 20px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('الاعتماد الأكاديمي والمهني — Safe Era Egypt & Arab World', 1280, 840);
  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('LEARN · DEVELOP · LEAD · STAY SAFE', 1280, 880);

  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadCertificatePng(cred: IssuedCredential) {
  const dataUrl = await renderCertificatePng(cred);
  if (!dataUrl) return;
  const compositeCode = normalizeCompositeCode(cred);
  dataUrlDownload(dataUrl, `SafeEra-Certificate-${compositeCode}.png`);
}

export async function renderIdCardPng(cred: IssuedCredential): Promise<string> {
  const photoSrc =
    cred.userPhotoUrl ||
    (typeof localStorage !== 'undefined' ? localStorage.getItem(USER_PHOTO_KEY) : null);

  if (!photoSrc) {
    return '';
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1012;
  canvas.height = 638;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 1012, 638);

  // Top dark Safe Era banner
  ctx.fillStyle = '#14171A';
  ctx.fillRect(0, 0, 1012, 155);

  // Emerald bottom strip
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(0, 562, 1012, 76);

  // Gold hairline accent
  ctx.fillStyle = '#C59B38';
  ctx.fillRect(0, 155, 1012, 6);

  const [logo, userPhoto] = await Promise.all([loadImage(LOGO_SRC), loadImage(photoSrc)]);
  if (logo) {
    ctx.drawImage(logo, 36, 16, 122, 122);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('كارنيه تدريب واعتماد — Safe Era', 964, 68);
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OCCUPATIONAL SAFETY & HEALTH TRAINING ID CARD', 964, 114);

  const studentCode = normalizeShortStudentCode(cred);
  const compositeCode = normalizeCompositeCode(cred);
  const englishName = (cred.certEnglishName || '').trim();

  // Personal Photo Frame on the right side (inside RTL card)
  const photoX = 768;
  const photoY = 192;
  const photoW = 196;
  const photoH = 232;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(photoX, photoY, photoW, photoH, 14);
  ctx.fillStyle = '#F1F5F9';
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
  }
  ctx.restore();
  ctx.strokeStyle = '#C59B38';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(photoX, photoY, photoW, photoH, 14);
  ctx.stroke();

  // Details column aligned next to portrait (right-aligned at x=740)
  const detailRight = 736;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('اسم المتدرب / Trainee Name', detailRight, 214);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 31px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.userName, detailRight, 254);

  if (englishName) {
    ctx.fillStyle = '#064E3B';
    ctx.font = 'bold 19px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(englishName.toUpperCase(), detailRight, 286);
  }

  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('البرنامج التدريبي / Course Enrolled', detailRight, englishName ? 328 : 316);

  ctx.fillStyle = '#064E3B';
  ctx.font = 'bold 22px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.itemTitle.slice(0, 44), detailRight, englishName ? 364 : 352);

  ctx.fillStyle = '#334155';
  ctx.font = '500 17px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.specialtyTitle, detailRight, englishName ? 398 : 386);

  // Short Codes row
  ctx.fillStyle = '#111827';
  ctx.font = '700 20px "IBM Plex Mono", monospace';
  ctx.fillText(`CERT: ${compositeCode}   |   ID: ${studentCode}`, detailRight, 468);
  ctx.fillStyle = '#64748B';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillText(`SN: ${cred.serialNumber}`, detailRight, 496);

  // QR on left
  drawQrMatrix(ctx, compositeCode, 48, 210, 175, '#064E3B');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText(compositeCode, 135, 415);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`تاريخ الاعتماد: ${formatArabicDate(cred)}`, 964, 608);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SAFE ERA · A SAFER TOMORROW TOGETHER', 48, 608);

  return canvas.toDataURL('image/png', 1.0);
}

export async function downloadIdCardPng(cred: IssuedCredential) {
  const dataUrl = await renderIdCardPng(cred);
  if (!dataUrl) return false;
  const compositeCode = normalizeCompositeCode(cred);
  dataUrlDownload(dataUrl, `SafeEra-IDCard-${compositeCode}.png`);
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
