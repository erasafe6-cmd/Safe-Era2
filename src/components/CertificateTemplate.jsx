import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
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

  // Target certificate values with clean fallbacks
  const certificateId = certificate?.certificateId || certificate?.id || 'SE-2026-OSH-7742';
  const studentName = certificate?.studentName || certificate?.student_name || 'Mohamed Ali Zain Alabedin';
  const courseName = certificate?.courseName || certificate?.course_name || 'Introduction to Occupational Safety & Health';
  const trainingHours = certificate?.trainingHours || certificate?.training_hours || '12 Hours';
  const assessmentScore = certificate?.assessmentScore || certificate?.assessment_score || '95%';
  const certificateLevel = certificate?.certificateLevel || certificate?.certificate_level || 'Professional';
  const serialNumber = certificate?.serialNumber || certificate?.serial_number || `SE-2026-${certificate?.memberId?.replace(/[^0-9]/g, '') || 'SAMPLE'}`;
  const completionDate = certificate?.completionDate || certificate?.completion_date || certificate?.issueDate || '07 December 2026';
  const verificationStatus = certificate?.verificationStatus || certificate?.status || 'Verified';

  // Format training hours number if string has "Hours"
  const hoursDisplay = String(trainingHours).replace(/hours?/i, '').trim();

  // QR Code URL pointing to Certificate Verification Page
  const qrTargetUrl = `https://safe-era.com/certificate/${encodeURIComponent(certificateId)}`;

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

  // Responsive container scale observer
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

  // Status badge styling
  const statusLower = String(verificationStatus).toLowerCase();
  const isVerified = statusLower === 'verified' || statusLower === 'active';
  const isRevoked = statusLower === 'revoked';
  const isExpired = statusLower === 'expired';

  const statusClass = isRevoked ? 'revoked' : isExpired ? 'expired' : 'verified';
  const statusLabel = isRevoked ? 'Revoked' : isExpired ? 'Expired' : 'Verified';

  // Dynamic font scaling for long student names
  const studentFontSize = (() => {
    const len = studentName.length;
    if (len <= 22) return '1.85rem';
    if (len <= 32) return '1.55rem';
    if (len <= 42) return '1.35rem';
    return '1.15rem';
  })();

  // Dynamic font scaling for course name
  const courseFontSize = (() => {
    const len = courseName.length;
    if (len <= 45) return '1.35rem';
    if (len <= 75) return '1.15rem';
    return '1.0rem';
  })();

  return (
    <div
      ref={containerRef}
      className="cert-scale-wrapper"
      style={{
        width: 1120 * effectiveScale,
        height: 632.7 * effectiveScale,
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
        {/* Floating Verification Status Badge on Top Right */}
        <div className="cert-corner-badge">
          <span className={`cert-status-pill ${statusClass}`}>
            <span>{isRevoked ? '⛔' : isExpired ? '⏳' : '✓'}</span>
            <span>{statusLabel}</span>
          </span>
        </div>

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
        <div className="cert-field-training-hours" title={`${trainingHours} Hours`}>
          {hoursDisplay || '12'}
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

        {/* 8. Completion Date */}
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
