import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CERTIFICATE_CONFIG } from '../config/certificate.config';

interface CertificateData {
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
}

export function CertificateEngine({ data, scale = 1 }: CertificateEngineProps) {
  const [qrUrl, setQrUrl] = useState<string>('');

  const verifyUrl = `https://verify.safe-era.com/${encodeURIComponent(data.certificate_id)}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verifyUrl, {
      width: 240,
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

  const cfg = CERTIFICATE_CONFIG.fields;

  return (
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
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left',
        flexShrink: 0,
      }}
      className="shadow-2xl select-none bg-white"
    >
      {/* 1. Student Name */}
      <div
        style={{
          position: 'absolute',
          left: cfg.student_name.left,
          top: cfg.student_name.top,
          width: cfg.student_name.width,
          textAlign: 'center',
          fontFamily: `'Playfair Display', Georgia, serif`,
          fontSize: cfg.student_name.size,
          fontWeight: cfg.student_name.weight,
          color: cfg.student_name.color,
          textTransform: cfg.student_name.uppercase ? 'uppercase' : 'none',
          letterSpacing: '1px',
          transform: 'translateX(-50%)',
        }}
      >
        {data.student_name}
      </div>

      {/* 2. Course Name */}
      <div
        style={{
          position: 'absolute',
          left: cfg.course_name.left,
          top: cfg.course_name.top,
          width: cfg.course_name.width,
          textAlign: 'center',
          fontFamily: `'Playfair Display', Georgia, serif`,
          fontSize: cfg.course_name.size,
          fontWeight: cfg.course_name.weight,
          color: cfg.course_name.color,
          transform: 'translateX(-50%)',
          lineHeight: 1.25,
        }}
      >
        {data.course_name}
      </div>

      {/* 3. Training Hours */}
      <div
        style={{
          position: 'absolute',
          left: cfg.training_hours.left,
          top: cfg.training_hours.top,
          width: cfg.training_hours.width,
          textAlign: 'center',
          transform: 'translateX(-50%)',
        }}
      >
        <div
          style={{
            fontFamily: `'Inter', sans-serif`,
            fontSize: cfg.training_hours.size,
            fontWeight: cfg.training_hours.weight,
            color: cfg.training_hours.color,
          }}
        >
          {String(data.training_hours).replace(/\D/g, '')}
        </div>
        <div
          style={{
            fontFamily: `'Inter', sans-serif`,
            fontSize: '7pt',
            fontWeight: 700,
            color: '#8A6D1B',
            letterSpacing: '1px',
            marginTop: '2px',
          }}
        >
          {cfg.training_hours.label}
        </div>
      </div>

      {/* 4. Assessment Score */}
      <div
        style={{
          position: 'absolute',
          left: cfg.assessment_score.left,
          top: cfg.assessment_score.top,
          width: cfg.assessment_score.width,
          textAlign: 'center',
          transform: 'translateX(-50%)',
        }}
      >
        <div
          style={{
            fontFamily: `'Inter', sans-serif`,
            fontSize: cfg.assessment_score.size,
            fontWeight: cfg.assessment_score.weight,
            color: cfg.assessment_score.color,
          }}
        >
          {data.assessment_score}
        </div>
        <div
          style={{
            fontFamily: `'Inter', sans-serif`,
            fontSize: '7pt',
            fontWeight: 700,
            color: '#8A6D1B',
            letterSpacing: '0.5px',
            marginTop: '2px',
          }}
        >
          {cfg.assessment_score.label}
        </div>
      </div>

      {/* 5. Certificate Level */}
      <div
        style={{
          position: 'absolute',
          left: cfg.certificate_level.left,
          top: cfg.certificate_level.top,
          width: cfg.certificate_level.width,
          textAlign: 'center',
          transform: 'translateX(-50%)',
        }}
      >
        <div
          style={{
            fontFamily: `'Playfair Display', serif`,
            fontSize: cfg.certificate_level.size,
            fontWeight: cfg.certificate_level.weight,
            color: cfg.certificate_level.color,
          }}
        >
          {data.certificate_level}
        </div>
        <div
          style={{
            fontFamily: `'Inter', sans-serif`,
            fontSize: '7pt',
            fontWeight: 700,
            color: '#8A6D1B',
            letterSpacing: '0.5px',
            marginTop: '2px',
          }}
        >
          {cfg.certificate_level.label}
        </div>
      </div>

      {/* 6. Verify Block */}
      <div
        style={{
          position: 'absolute',
          left: cfg.verify_block.left,
          top: cfg.verify_block.top,
          width: cfg.verify_block.width,
          textAlign: 'left',
          fontFamily: `'Inter', sans-serif`,
          fontSize: cfg.verify_block.size,
          color: cfg.verify_block.color,
          lineHeight: 1.6,
        }}
      >
        <div style={{ fontWeight: 500 }}>Certificate ID</div>
        <div style={{ fontWeight: 700, fontSize: '8pt' }}>{data.certificate_id}</div>
        <div style={{ fontWeight: 500, marginTop: '2px' }}>Serial Number</div>
        <div style={{ fontWeight: 700, fontSize: '8pt' }}>{data.serial_number}</div>
        <div style={{ fontWeight: 500, marginTop: '2px' }}>Issue Date</div>
        <div style={{ fontWeight: 700, fontSize: '8pt' }}>{data.issue_date}</div>
      </div>

      {/* 7. QR Code */}
      <div
        style={{
          position: 'absolute',
          left: cfg.qr.left,
          top: cfg.qr.top,
          width: cfg.qr.width,
          height: cfg.qr.height,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <a
          href={verifyUrl}
          target="_blank"
          rel="noreferrer"
          className="block bg-white p-0.5 rounded shadow-xs"
          style={{ width: cfg.qr.width, height: cfg.qr.height }}
        >
          {qrUrl ? (
            <img src={qrUrl} alt="Verification QR" className="w-full h-full object-contain block" />
          ) : (
            <div className="w-full h-full bg-slate-100" />
          )}
        </a>
        <div
          style={{
            fontFamily: `'Inter', sans-serif`,
            fontSize: '6pt',
            color: '#5A5A5A',
            textAlign: 'center',
            marginTop: '3px',
            whiteSpace: 'nowrap',
          }}
        >
          Verify Certificate / verify.safe-era.com
        </div>
      </div>
    </div>
  );
}
