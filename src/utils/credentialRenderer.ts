import type { IssuedCredential } from '../types/platform';

const LOGO_SRC = '/assets/aistudio/logo_b3db4c48.png';

function loadLogoImage(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = LOGO_SRC;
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

function triggerDownload(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
}

export async function downloadCertificatePng(cred: IssuedCredential) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 990;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clean architectural ivory/white paper background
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

  const logo = await loadLogoImage();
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

  // Main certificate heading
  ctx.textAlign = 'center';
  ctx.fillStyle = '#064E3B';
  ctx.font = 'bold 46px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('شهادة إتمام واعتماد مهني', 700, 290);

  ctx.fillStyle = '#475569';
  ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('تشهد منصة Safe Era بأن المتدرب / المهندس:', 700, 360);

  // Student Unique Code & Composite Certificate Code
  const studentCode = cred.studentCode || 'SE-USR-94821';
  const compositeCode = cred.compositeCode || `${cred.credentialCode}-${studentCode}`;
  const englishName = (cred.certEnglishName || '').trim();

  // Holder Name (Arabic)
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 50px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.userName, 700, 435);

  // Holder Name (English - if provided)
  if (englishName) {
    ctx.fillStyle = '#064E3B';
    ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(englishName.toUpperCase(), 700, 475);
  }

  // Gold divider under name
  ctx.strokeStyle = '#C59B38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(380, englishName ? 495 : 465);
  ctx.lineTo(1020, englishName ? 495 : 465);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('قد أتم بنجاح البرنامج التدريبي واجتاز التقييم التطبيقي في:', 700, englishName ? 545 : 530);

  // Course/Podcast Title
  ctx.fillStyle = '#064E3B';
  ctx.font = 'bold 32px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.itemTitle, 700, englishName ? 600 : 590);

  ctx.fillStyle = '#334155';
  ctx.font = '600 21px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    `التخصص: ${cred.specialtyTitle}  ·  كود الشهادة: ${compositeCode}  ·  كود المتدرب: ${studentCode}`,
    700,
    englishName ? 655 : 645,
  );

  // Footer metadata & QR
  const dateStr = formatArabicDate(cred);
  drawQrMatrix(ctx, compositeCode, 110, 745, 110, '#111827');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = '600 16px "IBM Plex Mono", monospace';
  ctx.fillText(`Code: ${compositeCode}`, 110, 880);
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.fillText(`Serial: ${cred.serialNumber}`, 110, 902);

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

  triggerDownload(canvas, `SafeEra-Certificate-${compositeCode}.png`);
}

export async function downloadIdCardPng(cred: IssuedCredential) {
  const canvas = document.createElement('canvas');
  canvas.width = 1012;
  canvas.height = 638;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Card background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 1012, 638);

  // Top dark Safe Era banner
  ctx.fillStyle = '#14171A';
  ctx.fillRect(0, 0, 1012, 165);

  // Emerald bottom strip
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(0, 560, 1012, 78);

  // Gold hairline accent
  ctx.fillStyle = '#C59B38';
  ctx.fillRect(0, 165, 1012, 6);

  const logo = await loadLogoImage();
  if (logo) {
    ctx.drawImage(logo, 36, 18, 128, 128);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('كارنيه اعتماد مهني — Safe Era', 964, 72);
  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('OCCUPATIONAL SAFETY & HEALTH ACCREDITATION CARD', 964, 118);

  const studentCode = cred.studentCode || 'SE-USR-94821';
  const compositeCode = cred.compositeCode || `${cred.credentialCode}-${studentCode}`;
  const englishName = (cred.certEnglishName || '').trim();

  // Card body details
  ctx.fillStyle = '#64748B';
  ctx.font = '500 17px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('اسم المعتمد / Accredited Professional', 964, 218);

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 32px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.userName, 964, 258);

  if (englishName) {
    ctx.fillStyle = '#064E3B';
    ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(englishName.toUpperCase(), 964, 288);
  }

  ctx.fillStyle = '#64748B';
  ctx.font = '500 17px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('المسار / التخصص المعتمد', 964, englishName ? 336 : 326);

  ctx.fillStyle = '#064E3B';
  ctx.font = 'bold 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.specialtyTitle, 964, englishName ? 372 : 362);

  ctx.fillStyle = '#334155';
  ctx.font = '500 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.itemTitle.slice(0, 52), 964, englishName ? 408 : 398);

  // Serial & date
  ctx.fillStyle = '#111827';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText(`CODE: ${compositeCode}`, 964, englishName ? 472 : 462);
  ctx.font = '500 16px "IBM Plex Mono", monospace';
  ctx.fillText(`USR: ${studentCode}  |  SN: ${cred.serialNumber}`, 964, englishName ? 502 : 492);

  // QR on left
  drawQrMatrix(ctx, compositeCode, 52, 230, 175, '#064E3B');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText('VERIFIED HSE', 139, 438);

  // Footer text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`تاريخ الاعتماد: ${formatArabicDate(cred)}`, 964, 608);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SAFE ERA · A SAFER TOMORROW TOGETHER', 48, 608);

  triggerDownload(canvas, `SafeEra-IDCard-${compositeCode}.png`);
}

export async function downloadHelmetStickerPng(cred: IssuedCredential) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const studentCode = cred.studentCode || 'SE-USR-94821';
  const compositeCode = cred.compositeCode || `${cred.credentialCode}-${studentCode}`;
  const englishName = (cred.certEnglishName || '').trim();

  ctx.clearRect(0, 0, 900, 900);

  // Outer industrial sticker circle
  ctx.beginPath();
  ctx.arc(450, 450, 425, 0, Math.PI * 2);
  ctx.fillStyle = '#14171A';
  ctx.fill();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#C59B38';
  ctx.stroke();

  // Inner dark emerald safety ring
  ctx.beginPath();
  ctx.arc(450, 450, 385, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#065F46';
  ctx.stroke();

  const logo = await loadLogoImage();
  if (logo) {
    ctx.drawImage(logo, 325, 110, 250, 250);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SAFE ERA CERTIFIED', 450, 425);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('معتمد سلامة وصحة مهنية', 450, 485);

  // Gold ribbon bar
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(150, 520, 600, 86);
  ctx.strokeStyle = '#C59B38';
  ctx.lineWidth = 3;
  ctx.strokeRect(150, 520, 600, 86);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cred.specialtyTitle.slice(0, 34), 450, 574);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 26px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(englishName ? `${cred.userName} (${englishName.toUpperCase()})` : cred.userName, 450, 668);

  ctx.fillStyle = '#D4AF37';
  ctx.font = '600 20px "IBM Plex Mono", monospace';
  ctx.fillText(compositeCode, 450, 725);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HARD HAT SAFETY STICKER · STAY SAFE', 450, 780);

  triggerDownload(canvas, `SafeEra-HelmetSticker-${compositeCode}.png`);
}
