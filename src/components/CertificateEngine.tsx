import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { CERTIFICATE_CONFIG } from '../config/certificate.config';

export interface CertificateData {
  student_name: string;
  course_name: string;
  training_hours: string | number;
  assessment_score: string | number;
  certificate_level: string;
  certificate_id: string;
  serial_number: string;
  issue_date: string;
}

interface CertificateEngineProps {
  data: CertificateData;
  scale?: number;
  fitContainer?: boolean;
}

function getAutoStudentFontSizePt(name: string): string {
  const len = name.trim().length;
  if (len <= 24) return '24pt';
  if (len <= 32) return '20pt';
  if (len <= 40) return '17pt';
  return '14.5pt';
}

function getAutoCourseFontSizePt(course: string): string {
  const len = course.trim().length;
  if (len <= 55) return '14pt';
  if (len <= 80) return '12.5pt';
  if (len <= 105) return '11pt';
  return '9.5pt';
}

// 297mm at 96dpi = 1122.52px, 210mm at 96dpi = 793.7px
const MM_TO_PX = 96 / 25.4;
const SHEET_PX_W = 297 * MM_TO_PX;
const SHEET_PX_H = 210 * MM_TO_PX;

export function CertificateEngine({
  data,
  scale,
  fitContainer = false,
}: CertificateEngineProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [autoScale, setAutoScale] = useState<number>(1);

  const verifyUrl = `https://verify.safe-era.com/${encodeURIComponent(data.certificate_id)}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verifyUrl, {
      width: 300,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0A2A1F',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [verifyUrl]);

  useEffect(() => {
    if (!fitContainer || !wrapperRef.current) return;
    const el = wrapperRef.current;
    const update = () => {
      const availableW = el.clientWidth;
      if (availableW > 0) {
        setAutoScale(Math.min(1, availableW / SHEET_PX_W));
      }
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [fitContainer]);

  const effectiveScale = scale ?? (fitContainer ? autoScale : 1);
  const cfg = CERTIFICATE_CONFIG.fields;

  const studentFontSize = getAutoStudentFontSizePt(data.student_name);
  const courseFontSize = getAutoCourseFontSizePt(data.course_name);
  const trainingHoursDisplay = String(data.training_hours).trim().toUpperCase();
  const assessmentScoreDisplay = String(data.assessment_score).trim();

  const sheetElement = (
    <div
      id="safe-era-certificate-canvas-root"
      dir="ltr"
      style={{
        width: CERTIFICATE_CONFIG.size.width,
        height: CERTIFICATE_CONFIG.size.height,
        position: 'relative',
        overflow: 'hidden',
        backgroundImage: `url('${CERTIFICATE_CONFIG.background}')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundColor: '#FCFBF7',
        transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
        transformOrigin: 'top left',
        flexShrink: 0,
      }}
      className="certificate-ivory-sheet shadow-2xl select-none"
    >
      {/* 1. Title: CERTIFICATE OF COMPLETION */}
      <div
        style={{
          position: 'absolute',
          left: cfg.title.left,
          top: cfg.title.top,
          width: cfg.title.width,
          fontFamily: `'${cfg.title.font}', Georgia, serif`,
          fontSize: cfg.title.size,
          fontWeight: cfg.title.weight,
          color: cfg.title.color,
          textAlign: cfg.title.align,
          letterSpacing: cfg.title.letter,
          lineHeight: 1.15,
        }}
      >
        {cfg.title.text}
      </div>

      {/* 2. Subtitle: PROUDLY PRESENTED TO */}
      <div
        style={{
          position: 'absolute',
          left: cfg.subtitle.left,
          top: cfg.subtitle.top,
          width: cfg.subtitle.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.subtitle.size,
          fontWeight: cfg.subtitle.weight,
          color: cfg.subtitle.color,
          textAlign: cfg.subtitle.align,
          letterSpacing: cfg.subtitle.letter,
          lineHeight: 1.2,
        }}
      >
        {cfg.subtitle.text}
      </div>

      {/* 3. Student Name */}
      <div
        style={{
          position: 'absolute',
          left: cfg.student_name.left,
          top: cfg.student_name.top,
          width: cfg.student_name.width,
          fontFamily: `'${cfg.student_name.font}', Georgia, serif`,
          fontSize: studentFontSize,
          fontWeight: cfg.student_name.weight,
          color: cfg.student_name.color,
          textAlign: cfg.student_name.align,
          textTransform: cfg.student_name.uppercase ? 'uppercase' : 'none',
          letterSpacing: '1px',
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {data.student_name}
      </div>

      {/* 4. Line 1: FOR SUCCESSFULLY COMPLETING */}
      <div
        style={{
          position: 'absolute',
          left: cfg.line1.left,
          top: cfg.line1.top,
          width: cfg.line1.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.line1.size,
          fontWeight: cfg.line1.weight,
          color: cfg.line1.color,
          textAlign: cfg.line1.align,
          letterSpacing: '1.5px',
          lineHeight: 1.25,
        }}
      >
        {cfg.line1.text}
      </div>

      {/* 5. Course Name */}
      <div
        style={{
          position: 'absolute',
          left: cfg.course_name.left,
          top: cfg.course_name.top,
          width: cfg.course_name.width,
          fontFamily: `'${cfg.course_name.font}', Georgia, serif`,
          fontSize: courseFontSize,
          fontWeight: cfg.course_name.weight,
          color: cfg.course_name.color,
          textAlign: cfg.course_name.align,
          lineHeight: 1.25,
        }}
      >
        {data.course_name}
      </div>

      {/* 6. Line 2 */}
      <div
        style={{
          position: 'absolute',
          left: cfg.line2.left,
          top: cfg.line2.top,
          width: cfg.line2.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.line2.size,
          fontWeight: cfg.line2.weight,
          color: cfg.line2.color,
          textAlign: cfg.line2.align,
          lineHeight: 1.35,
        }}
      >
        {cfg.line2.text}
      </div>

      {/* 7. Training Hours Value & Label (12mm gap: 132mm -> 144mm) */}
      <div
        style={{
          position: 'absolute',
          left: cfg.training_hours_value.left,
          top: cfg.training_hours_value.top,
          width: cfg.training_hours_value.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.training_hours_value.size,
          fontWeight: cfg.training_hours_value.weight,
          color: cfg.training_hours_value.color,
          textAlign: cfg.training_hours_value.align,
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
        }}
      >
        {trainingHoursDisplay}
      </div>
      <div
        style={{
          position: 'absolute',
          left: cfg.training_hours_label.left,
          top: cfg.training_hours_label.top,
          width: cfg.training_hours_label.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.training_hours_label.size,
          fontWeight: cfg.training_hours_label.weight,
          color: cfg.training_hours_label.color,
          textAlign: cfg.training_hours_label.align,
          letterSpacing: '0.6px',
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
        }}
      >
        {cfg.training_hours_label.text}
      </div>

      {/* 8. Assessment Score Value & Label (12mm gap: 132mm -> 144mm) */}
      <div
        style={{
          position: 'absolute',
          left: cfg.assessment_score_value.left,
          top: cfg.assessment_score_value.top,
          width: cfg.assessment_score_value.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.assessment_score_value.size,
          fontWeight: cfg.assessment_score_value.weight,
          color: cfg.assessment_score_value.color,
          textAlign: cfg.assessment_score_value.align,
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
        }}
      >
        {assessmentScoreDisplay}
      </div>
      <div
        style={{
          position: 'absolute',
          left: cfg.assessment_score_label.left,
          top: cfg.assessment_score_label.top,
          width: cfg.assessment_score_label.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.assessment_score_label.size,
          fontWeight: cfg.assessment_score_label.weight,
          color: cfg.assessment_score_label.color,
          textAlign: cfg.assessment_score_label.align,
          letterSpacing: '0.6px',
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
        }}
      >
        {cfg.assessment_score_label.text}
      </div>

      {/* 9. Certificate Level Value & Label (12mm gap: 132mm -> 144mm) */}
      <div
        style={{
          position: 'absolute',
          left: cfg.certificate_level_value.left,
          top: cfg.certificate_level_value.top,
          width: cfg.certificate_level_value.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.certificate_level_value.size,
          fontWeight: cfg.certificate_level_value.weight,
          color: cfg.certificate_level_value.color,
          textAlign: cfg.certificate_level_value.align,
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
        }}
      >
        {data.certificate_level}
      </div>
      <div
        style={{
          position: 'absolute',
          left: cfg.certificate_level_label.left,
          top: cfg.certificate_level_label.top,
          width: cfg.certificate_level_label.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.certificate_level_label.size,
          fontWeight: cfg.certificate_level_label.weight,
          color: cfg.certificate_level_label.color,
          textAlign: cfg.certificate_level_label.align,
          letterSpacing: '0.6px',
          lineHeight: 1.2,
          whiteSpace: 'nowrap',
        }}
      >
        {cfg.certificate_level_label.text}
      </div>

      {/* 10. Verification Block: Certificate ID, Serial Number, Issue Date */}
      <div
        style={{
          position: 'absolute',
          left: cfg.certificate_id_label.left,
          top: cfg.certificate_id_label.top,
          width: cfg.certificate_id_label.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.certificate_id_label.size,
          fontWeight: cfg.certificate_id_label.weight,
          color: cfg.certificate_id_label.color,
          textAlign: cfg.certificate_id_label.align,
        }}
      >
        {cfg.certificate_id_label.text}
      </div>
      <div
        style={{
          position: 'absolute',
          left: cfg.certificate_id_value.left,
          top: cfg.certificate_id_value.top,
          width: cfg.certificate_id_value.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.certificate_id_value.size,
          fontWeight: cfg.certificate_id_value.weight,
          color: cfg.certificate_id_value.color,
          textAlign: cfg.certificate_id_value.align,
        }}
      >
        {data.certificate_id}
      </div>

      <div
        style={{
          position: 'absolute',
          left: cfg.serial_label.left,
          top: cfg.serial_label.top,
          width: cfg.serial_label.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.serial_label.size,
          fontWeight: cfg.serial_label.weight,
          color: cfg.serial_label.color,
          textAlign: cfg.serial_label.align,
        }}
      >
        {cfg.serial_label.text}
      </div>
      <div
        style={{
          position: 'absolute',
          left: cfg.serial_value.left,
          top: cfg.serial_value.top,
          width: cfg.serial_value.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.serial_value.size,
          fontWeight: cfg.serial_value.weight,
          color: cfg.serial_value.color,
          textAlign: cfg.serial_value.align,
        }}
      >
        {data.serial_number}
      </div>

      <div
        style={{
          position: 'absolute',
          left: cfg.issue_date_label.left,
          top: cfg.issue_date_label.top,
          width: cfg.issue_date_label.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.issue_date_label.size,
          fontWeight: cfg.issue_date_label.weight,
          color: cfg.issue_date_label.color,
          textAlign: cfg.issue_date_label.align,
        }}
      >
        {cfg.issue_date_label.text}
      </div>
      <div
        style={{
          position: 'absolute',
          left: cfg.issue_date_value.left,
          top: cfg.issue_date_value.top,
          width: cfg.issue_date_value.width,
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.issue_date_value.size,
          fontWeight: cfg.issue_date_value.weight,
          color: cfg.issue_date_value.color,
          textAlign: cfg.issue_date_value.align,
        }}
      >
        {data.issue_date}
      </div>

      {/* 11. QR Code */}
      <div
        style={{
          position: 'absolute',
          left: cfg.qr.left,
          top: cfg.qr.top,
          width: cfg.qr.width,
          height: cfg.qr.height,
        }}
      >
        <a
          href={verifyUrl}
          target="_blank"
          rel="noreferrer"
          title="Verify Certificate"
          className="block bg-white p-0.5 rounded shadow-xs w-full h-full"
        >
          {qrUrl ? (
            <img src={qrUrl} alt="Verification QR" className="w-full h-full object-contain block" />
          ) : (
            <div className="w-full h-full bg-slate-100" />
          )}
        </a>
      </div>
    </div>
  );

  if (fitContainer) {
    return (
      <div
        ref={wrapperRef}
        className="w-full overflow-hidden flex justify-center"
        style={{ height: `${Math.round(SHEET_PX_H * effectiveScale)}px` }}
      >
        <div
          style={{
            width: `${Math.round(SHEET_PX_W * effectiveScale)}px`,
            height: `${Math.round(SHEET_PX_H * effectiveScale)}px`,
            position: 'relative',
          }}
        >
          {sheetElement}
        </div>
      </div>
    );
  }

  return sheetElement;
}
