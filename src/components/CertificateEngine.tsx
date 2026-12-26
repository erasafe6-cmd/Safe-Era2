import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { CERTIFICATE_CONFIG } from '../config/certificate.config';
import { buildCertificateVerifyUrl } from '../config/site.config';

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

const SHEET_PX_W = 1120;
const SHEET_PX_H = 632.47;

function getAutoStudentFontSizePx(name: string): number {
  const len = name.trim().length;
  if (len <= 24) return 29;
  if (len <= 32) return 24;
  if (len <= 40) return 20;
  return 17;
}

function getAutoCourseFontSizePx(course: string): number {
  const len = course.trim().length;
  if (len <= 55) return 19;
  if (len <= 85) return 16;
  if (len <= 115) return 13.5;
  return 11.5;
}

export function CertificateEngine({
  data,
  scale,
  fitContainer = false,
}: CertificateEngineProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [autoScale, setAutoScale] = useState<number>(1);

  const verifyUrl = buildCertificateVerifyUrl(data.certificate_id);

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

  const studentFontPx = getAutoStudentFontSizePx(data.student_name);
  const courseFontPx = getAutoCourseFontSizePx(data.course_name);
  const rawHours = String(data.training_hours).trim();
  const trainingHoursDisplay = /^\d+(\.\d+)?$/.test(rawHours)
    ? `${rawHours} ${Number(rawHours) === 1 ? 'Hour' : 'Hours'}`
    : rawHours;
  const assessmentScoreDisplay = String(data.assessment_score).trim();

  const sheetElement = (
    <div
      id="safe-era-certificate-canvas-root"
      dir="ltr"
      style={{
        width: `${SHEET_PX_W}px`,
        height: `${SHEET_PX_H}px`,
        position: fitContainer ? 'absolute' : 'relative',
        left: fitContainer ? 0 : undefined,
        top: fitContainer ? 0 : undefined,
        overflow: 'hidden',
        backgroundImage: `url('${CERTIFICATE_CONFIG.background}')`,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundColor: '#FCFBF7',
        transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
        transformOrigin: 'top left',
        flexShrink: 0,
      }}
      className="certificate-ivory-sheet shadow-2xl select-none"
    >
      {/* Fixed Approved Template Background */}
      <img
        src={CERTIFICATE_CONFIG.background}
        alt=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* 1. Student Name */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.student_name.leftPct}%`,
          top: `${cfg.student_name.topPct}%`,
          width: `${cfg.student_name.widthPct}%`,
          fontFamily: `'${cfg.student_name.font}', Georgia, serif`,
          fontSize: `${studentFontPx}px`,
          fontWeight: cfg.student_name.weight,
          color: cfg.student_name.color,
          textAlign: cfg.student_name.align,
          textTransform: cfg.student_name.uppercase ? 'uppercase' : 'none',
          letterSpacing: '1px',
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          zIndex: 2,
        }}
      >
        {data.student_name}
      </div>

      {/* 2. Course Name */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.course_name.leftPct}%`,
          top: `${cfg.course_name.topPct}%`,
          width: `${cfg.course_name.widthPct}%`,
          fontFamily: `'${cfg.course_name.font}', Georgia, serif`,
          fontSize: `${courseFontPx}px`,
          fontWeight: cfg.course_name.weight,
          color: cfg.course_name.color,
          textAlign: cfg.course_name.align,
          lineHeight: 1.2,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
          zIndex: 2,
        }}
      >
        {data.course_name}
      </div>

      {/* 3. Training Hours (Dynamic Value Only) */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.training_hours.leftPct}%`,
          top: `${cfg.training_hours.topPct}%`,
          width: `${cfg.training_hours.widthPct}%`,
          fontFamily: `'Inter', sans-serif`,
          fontSize: `${cfg.training_hours.sizePxAt1120}px`,
          fontWeight: cfg.training_hours.weight,
          color: cfg.training_hours.color,
          textAlign: cfg.training_hours.align,
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
          zIndex: 2,
        }}
      >
        {trainingHoursDisplay}
      </div>

      {/* 4. Assessment Score (Dynamic Value Only) */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.assessment_score.leftPct}%`,
          top: `${cfg.assessment_score.topPct}%`,
          width: `${cfg.assessment_score.widthPct}%`,
          fontFamily: `'Inter', sans-serif`,
          fontSize: `${cfg.assessment_score.sizePxAt1120}px`,
          fontWeight: cfg.assessment_score.weight,
          color: cfg.assessment_score.color,
          textAlign: cfg.assessment_score.align,
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
          zIndex: 2,
        }}
      >
        {assessmentScoreDisplay}
      </div>

      {/* 5. Certificate Level (Dynamic Value Only) */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.certificate_level.leftPct}%`,
          top: `${cfg.certificate_level.topPct}%`,
          width: `${cfg.certificate_level.widthPct}%`,
          fontFamily: `'Inter', sans-serif`,
          fontSize: `${cfg.certificate_level.sizePxAt1120}px`,
          fontWeight: cfg.certificate_level.weight,
          color: cfg.certificate_level.color,
          textAlign: cfg.certificate_level.align,
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          zIndex: 2,
        }}
      >
        {data.certificate_level}
      </div>

      {/* 6. Certificate ID (Dynamic Value Only) */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.certificate_id.leftPct}%`,
          top: `${cfg.certificate_id.topPct}%`,
          width: `${cfg.certificate_id.widthPct}%`,
          fontFamily: `'JetBrains Mono', monospace`,
          fontSize: `${cfg.certificate_id.sizePxAt1120}px`,
          fontWeight: cfg.certificate_id.weight,
          color: cfg.certificate_id.color,
          textAlign: cfg.certificate_id.align,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          zIndex: 2,
        }}
      >
        {data.certificate_id}
      </div>

      {/* 7. Serial Number (Dynamic Value Only) */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.serial_number.leftPct}%`,
          top: `${cfg.serial_number.topPct}%`,
          width: `${cfg.serial_number.widthPct}%`,
          fontFamily: `'JetBrains Mono', monospace`,
          fontSize: `${cfg.serial_number.sizePxAt1120}px`,
          fontWeight: cfg.serial_number.weight,
          color: cfg.serial_number.color,
          textAlign: cfg.serial_number.align,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          zIndex: 2,
        }}
      >
        {data.serial_number}
      </div>

      {/* 8. Issue Date (Dynamic Value Only) */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.issue_date.leftPct}%`,
          top: `${cfg.issue_date.topPct}%`,
          width: `${cfg.issue_date.widthPct}%`,
          fontFamily: `'Inter', sans-serif`,
          fontSize: `${cfg.issue_date.sizePxAt1120}px`,
          fontWeight: cfg.issue_date.weight,
          color: cfg.issue_date.color,
          textAlign: cfg.issue_date.align,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          zIndex: 2,
        }}
      >
        {data.issue_date}
      </div>

      {/* 9. QR Code */}
      <div
        style={{
          position: 'absolute',
          left: `${cfg.qr.leftPct}%`,
          top: `${cfg.qr.topPct}%`,
          width: `${cfg.qr.widthPct}%`,
          height: `${cfg.qr.heightPct}%`,
          zIndex: 2,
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
        dir="ltr"
        className="w-full overflow-hidden flex justify-center"
        style={{ height: `${Math.round(SHEET_PX_H * effectiveScale)}px` }}
      >
        <div
          dir="ltr"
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
