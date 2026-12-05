import type { CardVisualType, CourseStudyPack, StudyPackCard } from '../types/platform';

function wrapLinesRtl(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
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
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawVisualSchematic(
  ctx: CanvasRenderingContext2D,
  type: CardVisualType,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  // Frame backdrop
  ctx.fillStyle = '#0F1B30';
  ctx.strokeStyle = 'rgba(197, 155, 56, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();

  const cx = x + w / 2;
  const cy = y + h / 2 - 12;

  ctx.strokeStyle = '#E5C158';
  ctx.fillStyle = '#C59B38';
  ctx.lineWidth = 3;

  if (type === 'hierarchy') {
    const levels = ['الإزالة', 'الاستبدال', 'الهندسي', 'الإداري', 'PPE'];
    const colors = ['#064E3B', '#047857', '#0F766E', '#B45309', '#C59B38'];
    levels.forEach((lbl, idx) => {
      const lw = 110 + idx * 44;
      const ly = y + 70 + idx * 54;
      ctx.fillStyle = colors[idx];
      ctx.beginPath();
      ctx.roundRect(cx - lw / 2, ly, lw, 42, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 15px "IBM Plex Sans Arabic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, cx, ly + 26);
    });
  } else if (type === 'loto') {
    ctx.strokeStyle = '#C59B38';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy - 35, 52, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#E5C158';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - 70, cy - 12, 140, 120, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E5C158';
    ctx.font = '800 26px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LOTO', cx, cy + 56);
    ctx.fillStyle = '#10B981';
    ctx.font = '700 14px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('عزل · إغلاق · وسم · تحقق', cx, y + h - 48);
  } else if (type === 'fire') {
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 110);
    ctx.lineTo(cx - 110, cy + 75);
    ctx.lineTo(cx + 110, cy + 75);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
    ctx.fill();

    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 17px "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('حرارة · وقود · أكسجين', cx, cy + 20);
    ctx.fillStyle = '#10B981';
    ctx.font = '700 15px "IBM Plex Mono", monospace';
    ctx.fillText('NFPA · P.A.S.S', cx, y + h - 48);
  } else if (type === 'confined') {
    const gauges = [
      { label: 'O₂', val: '19.5–23.5%', color: '#10B981' },
      { label: 'LEL', val: '< 10%', color: '#F59E0B' },
      { label: 'H₂S / CO', val: '0 ppm', color: '#E5C158' },
    ];
    gauges.forEach((g, idx) => {
      const gy = y + 78 + idx * 82;
      ctx.fillStyle = '#17253D';
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 42, gy, w - 84, 64, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = g.color;
      ctx.font = '700 18px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(g.label, x + 64, gy + 38);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'right';
      ctx.fillText(g.val, x + w - 64, gy + 38);
    });
  } else if (type === 'heights') {
    // Scaffold frame & safety harness anchor line
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 95, cy - 85, 190, 170);
    ctx.beginPath();
    ctx.moveTo(cx - 95, cy - 25);
    ctx.lineTo(cx + 95, cy - 25);
    ctx.moveTo(cx - 95, cy + 35);
    ctx.lineTo(cx + 95, cy + 35);
    ctx.stroke();
    ctx.fillStyle = '#C59B38';
    ctx.beginPath();
    ctx.arc(cx, cy - 100, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 16px "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('حماية السقوط ≥ ١.٨ متر', cx, y + h - 48);
  } else {
    // Shield + Verified emblem for PTW, PPE, Chemical, Inspection, Emergency
    ctx.strokeStyle = '#C59B38';
    ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 110);
    ctx.lineTo(cx + 95, cy - 68);
    ctx.lineTo(cx + 80, cy + 45);
    ctx.lineTo(cx, cy + 108);
    ctx.lineTo(cx - 80, cy + 45);
    ctx.lineTo(cx - 95, cy - 68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const titles: Record<CardVisualType, string> = {
      hierarchy: 'هرم السيطرة',
      ptw: 'تصريح عمل PTW',
      loto: 'عزل الطاقة LOTO',
      heights: 'العمل على المرتفعات',
      fire: 'الوقاية من الحريق',
      ppe: 'مهمات الوقاية PPE',
      confined: 'الأماكن المغلقة',
      chemical: 'مواد خطرة SDS',
      inspection: 'الفحص والتدقيق',
      emergency: 'الطوارئ والإخلاء',
    };

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(titles[type] || 'معيار السلامة', cx, cy + 8);
    ctx.fillStyle = '#E5C158';
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.fillText('SAFE ERA VERIFIED GUIDE', cx, y + h - 48);
  }

  ctx.restore();
}

export async function renderStudyCardPng(
  card: StudyPackCard,
  courseTitle: string,
  internationalStandard: string,
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Rich navy architectural background
  const grad = ctx.createLinearGradient(0, 0, 1200, 800);
  grad.addColorStop(0, '#09111E');
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 800);

  // Gold perimeter border
  ctx.strokeStyle = '#C59B38';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 1152, 752);

  // Header strip
  ctx.fillStyle = '#111E33';
  ctx.fillRect(28, 28, 1144, 96);
  ctx.fillStyle = '#C59B38';
  ctx.fillRect(28, 122, 1144, 3);

  // Draw official logo if loaded
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.src = '/assets/aistudio/logo_b3db4c48.png';
    img.onload = () => {
      ctx.drawImage(img, 54, 42, 66, 66);
      resolve();
    };
    img.onerror = () => resolve();
  });

  ctx.fillStyle = '#E5C158';
  ctx.font = '700 18px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`SAFE ERA · CARD ${String(card.cardNumber).padStart(2, '0')}`, 136, 70);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 14px "IBM Plex Mono", monospace';
  ctx.fillText(card.standardRef || internationalStandard, 136, 98);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(card.partLabel, 1144, 70);
  ctx.fillStyle = '#10B981';
  ctx.font = '600 14px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('بطاقة مرجعية معتمدة وفق المواصفة الدولية', 1144, 98);

  // Left Visual Schematic Panel
  drawVisualSchematic(ctx, card.visualIconType, 56, 165, 390, 480);

  // Right Technical Content Zone (RTL)
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';

  // Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px "IBM Plex Sans Arabic", sans-serif';
  const titleLines = wrapLinesRtl(ctx, card.title, 650).slice(0, 2);
  let yCursor = 205;
  for (const line of titleLines) {
    ctx.fillText(line, 1136, yCursor);
    yCursor += 38;
  }

  // Golden Rule Highlight Box
  yCursor += 10;
  ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
  ctx.strokeStyle = '#C59B38';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(486, yCursor, 650, 108, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E5C158';
  ctx.font = '700 15px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('القاعدة القياسية الذهبية:', 1116, yCursor + 32);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 17px "IBM Plex Sans Arabic", sans-serif';
  const ruleLines = wrapLinesRtl(ctx, card.keyRule, 610).slice(0, 2);
  ruleLines.forEach((line, idx) => {
    ctx.fillText(line, 1116, yCursor + 62 + idx * 28);
  });

  // 3 Key Technical Bullet Points
  yCursor += 140;
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 18px "IBM Plex Sans Arabic", sans-serif';

  for (const point of card.bulletPoints.slice(0, 3)) {
    const pLines = wrapLinesRtl(ctx, `• ${point}`, 630).slice(0, 2);
    for (const pl of pLines) {
      ctx.fillText(pl, 1136, yCursor);
      yCursor += 30;
    }
    yCursor += 10;
  }

  // Footer Bar
  ctx.fillStyle = '#0A121F';
  ctx.fillRect(28, 692, 1144, 80);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 15px "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`الكورس: ${courseTitle.slice(0, 65)}`, 1144, 738);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#C59B38';
  ctx.font = '700 14px "IBM Plex Mono", monospace';
  ctx.fillText(internationalStandard, 56, 738);

  return canvas.toDataURL('image/png');
}

export function exportStudyPackPdf(studyPack: CourseStudyPack, holderName?: string) {
  const esc = (s: string) =>
    String(s || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>المادة العلمية - ${esc(studyPack.courseTitle)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap');
    body { font-family: 'IBM Plex Sans Arabic', Tahoma, sans-serif; color: #0F172A; margin: 28px; line-height: 1.7; }
    .cover { border: 2px solid #0F172A; border-top: 8px solid #C59B38; padding: 24px; border-radius: 10px; background: #F8FAFC; margin-bottom: 24px; }
    .brand { color: #064E3B; font-weight: 700; font-size: 14px; }
    h1 { margin: 8px 0; font-size: 24px; color: #0F172A; }
    .std { color: #B45309; font-weight: 700; font-size: 13px; }
    h2 { color: #064E3B; border-bottom: 2px solid #E2E8F0; padding-bottom: 6px; margin-top: 24px; font-size: 18px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border: 1px solid #CBD5E1; padding: 8px 10px; text-align: right; vertical-align: top; }
    th { background: #0F172A; color: #E5C158; }
    .chapter { border: 1px solid #CBD5E1; border-radius: 8px; padding: 14px; margin-top: 14px; page-break-inside: avoid; }
    ul { margin: 6px 0 0 0; padding-right: 18px; }
    @media print { body { margin: 14px; } }
  </style>
</head>
<body>
  <div class="cover">
    <div class="brand">منصة Safe Era — المادة العلمية المرجعية المعتمدة</div>
    <h1>${esc(studyPack.courseTitle)}</h1>
    <div class="std">المرجع العلمي القياسي: ${esc(studyPack.internationalStandard)}</div>
    ${holderName ? `<div style="margin-top:8px;font-size:13px;">نسخة معتمدة للمشترك: <strong>${esc(holderName)}</strong></div>` : ''}
    <p style="margin-top:12px;font-size:14px;">${esc(studyPack.executiveSummary)}</p>
  </div>

  <h2>الأهداف التدريبية</h2>
  <ul>
    ${studyPack.learningObjectives.map((obj) => `<li>${esc(obj)}</li>`).join('')}
  </ul>

  <h2>بنود المواصفة الدولية المرجعية</h2>
  <table>
    <thead>
      <tr>
        <th>رمز البند</th>
        <th>عنوان المتطلب</th>
        <th>خلاصة المتطلب القياسي</th>
        <th>التطبيق الميداني</th>
      </tr>
    </thead>
    <tbody>
      ${studyPack.standardClauses
        .map(
          (c) => `
        <tr>
          <td><strong>${esc(c.clauseCode)}</strong></td>
          <td>${esc(c.clauseTitle)}</td>
          <td>${esc(c.requirementSummary)}</td>
          <td>${esc(c.fieldApplication)}</td>
        </tr>`,
        )
        .join('')}
    </tbody>
  </table>

  <h2>الفصول العلمية التفصيلية وقوائم الفحص</h2>
  ${studyPack.chapters
    .map(
      (ch) => `
    <div class="chapter">
      <div class="std">الفصل ${ch.chapterNumber} · المرجع: ${esc(ch.standardReference)}</div>
      <h3 style="margin:4px 0 8px 0;">${esc(ch.title)}</h3>
      <p style="font-size:13.5px;">${esc(ch.technicalExplanation)}</p>
      <div style="font-size:13px;margin-top:8px;"><strong>الضوابط الهندسية والإدارية:</strong></div>
      <ul style="font-size:13px;">${ch.engineeringControls.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
      <div style="font-size:13px;margin-top:8px;"><strong>قائمة الفحص الميداني:</strong></div>
      <ul style="font-size:13px;">${ch.inspectionChecklist.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    </div>`,
    )
    .join('')}

  <h2>ملخص البطاقات المصورة (${studyPack.flashcards.length} بطاقات)</h2>
  <table>
    <thead>
      <tr><th>#</th><th>الجزء</th><th>العنوان</th><th>المرجع</th><th>القاعدة الذهبية</th></tr>
    </thead>
    <tbody>
      ${studyPack.flashcards
        .map(
          (fc) => `
        <tr>
          <td>${fc.cardNumber}</td>
          <td>${esc(fc.partLabel)}</td>
          <td>${esc(fc.title)}</td>
          <td>${esc(fc.standardRef)}</td>
          <td>${esc(fc.keyRule)}</td>
        </tr>`,
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.srcdoc = html;
  document.body.appendChild(iframe);

  iframe.onload = () => {
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 2500);
    }, 350);
  };
}
