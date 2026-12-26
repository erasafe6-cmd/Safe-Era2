import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { buildCertificateVerifyUrl } from '../config/site.config';
import '../styles/certificate.css';

export default function CertificateTemplate({
  certificate,
  scale,
  fitContainer = true,
  templateRef,
}) {
  const containerRef = useRef(null);
  const [autoScale, setAutoScale] = useState(1);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const hasCert = Boolean(certificate);
  const certificateId = certificate?.certificateId || certificate?.id || (hasCert ? '—' : 'SE-2026-OSH-7742');
  const studentName = certificate?.studentName || certificate?.student_name || (hasCert ? '—' : 'Mohamed Ali Zain Alabedin');
  const courseName = certificate?.courseName || certificate?.course_name || (hasCert ? '—' : 'Introduction to Occupational Safety & Health');
  const trainingHours = certificate?.trainingHours || certificate?.training_hours || (hasCert ? '—' : '12 Hours');
  const assessmentScore = certificate?.assessmentScore || certificate?.assessment_score || (hasCert ? '—' : '95%');
  const certificateLevel = certificate?.certificateLevel || certificate?.certificate_level || (hasCert ? '—' : 'Professional');
  const serialNumber =
    certificate?.serialNumber ||
    certificate?.serial_number ||
    `SE-2026-${String(certificate?.memberId || '').replace(/[^0-9]/g, '') || 'SAMPLE'}`;
  const completionDate =
    certificate?.completionDate ||
    certificate?.completion_date ||
    certificate?.issueDate ||
    (hasCert ? '—' : '07 December 2026');
  const verificationStatus = certificate?.verificationStatus || certificate?.status || (hasCert ? '' : 'Verified');

  const rawHours = String(trainingHours).trim();
  const hoursDisplay = /^\d+(\.\d+)?$/.test(rawHours)
    ? `${rawHours} ${Number(rawHours) === 1 ? 'Hour' : 'Hours'}`
    : rawHours;

  const qrTargetUrl = buildCertificateVerifyUrl(certificateId);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrTargetUrl, {
      width: 256,
      margin: 1,
      color: {
        dark: '#0A2A1F',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.warn('QR Code generation failed:', err);
      });

    return () => {
      active = false;
    };
  }, [qrTargetUrl]);

  useEffect(() => {
    if (!fitContainer || scale != null) return;
    const updateScale = () => {
      if (containerRef.current) {
        const parentW = containerRef.current.parentElement?.clientWidth || window.innerWidth;
        const targetW = 1120;
        const availableW = Math.max(320, parentW - 32);
        const nextScale = Math.min(1, availableW / targetW);
        setAutoScale(nextScale);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [fitContainer, scale]);

  const effectiveScale = scale ?? autoScale;

  const statusLower = String(verificationStatus).toLowerCase();
  const isRevoked = statusLower === 'revoked';
  const isExpired = statusLower === 'expired';
  const statusClass = isRevoked ? 'revoked' : 'expired';
  const statusLabel = isRevoked ? 'Revoked' : 'Expired';

  const studentFontSize = (() => {
    const len = studentName.length;
    if (len <= 24) return '1.8rem';
    if (len <= 32) return '1.5rem';
    if (len <= 42) return '1.25rem';
    return '1.05rem';
  })();

  const courseFontSize = (() => {
    const len = courseName.length;
    if (len <= 55) return '1.2rem';
    if (len <= 85) return '1.0rem';
    return '0.85rem';
  })();

  return (
    <div
      ref={containerRef}
      className="cert-scale-wrapper"
      style={{
        width: 1120 * effectiveScale,
        height: 632.47 * effectiveScale,
      }}
    >
      <div
        ref={templateRef}
        id="safe-era-certificate-sheet"
        dir="ltr"
        className="cert-canvas-sheet"
        style={{
          transform: `scale(${effectiveScale})`,
          transformOrigin: 'top left',
        }}
      >
        {/* Fixed Approved Safe Era Certificate Background */}
        <img
          src="/certificate-bg.png"
          alt=""
          aria-hidden="true"
          className="cert-bg-layer"
        />

        {/* Show corner stamp strictly if certificate is Revoked or Expired */}
        {(isRevoked || isExpired) && (
          <div className="cert-corner-badge">
            <span className={`cert-status-pill ${statusClass}`}>
              <span>{isRevoked ? '⛔' : '⏳'}</span>
              <span>{statusLabel}</span>
            </span>
          </div>
        )}

        {/* 1. Student Name */}
        <div
          className="cert-field-student-name"
          style={{ fontSize: studentFontSize }}
          title={studentName}
        >
          {studentName}
        </div>

        {/* 2. Course Name */}
        <div
          className="cert-field-course-name"
          style={{ fontSize: courseFontSize }}
          title={courseName}
        >
          {courseName}
        </div>

        {/* 3. Training Hours */}
        <div className="cert-field-training-hours" title={hoursDisplay}>
          {hoursDisplay || '—'}
        </div>

        {/* 4. Assessment Score */}
        <div className="cert-field-assessment-score" title={assessmentScore}>
          {assessmentScore}
        </div>

        {/* 5. Certificate Level */}
        <div className="cert-field-level" title={certificateLevel}>
          {certificateLevel}
        </div>

        {/* 6. Certificate ID */}
        <div className="cert-field-cert-id" title={certificateId}>
          {certificateId}
        </div>

        {/* 7. Serial Number */}
        <div className="cert-field-serial" title={serialNumber}>
          {serialNumber}
        </div>

        {/* 8. Issue Date */}
        <div className="cert-field-date" title={completionDate}>
          {completionDate}
        </div>

        {/* 9. QR Code */}
        <div className="cert-field-qr">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="Verify Certificate QR Code" />
          ) : (
            <div style={{ fontSize: '0.65rem', color: '#64748B' }}>QR</div>
          )}
        </div>
      </div>
    </div>
  );
}
