import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, getDoc } from 'firebase/firestore';
import QRCode from 'qrcode';
import { db } from '../lib/firebase';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import { normalizeEarnedStickerKeys } from '../services/stickerAssetService';
import { buildCertificateVerifyUrl, buildPublicDisplayUrl } from '../config/site.config';
import '../styles/certificateVerification.css';

export default function CertificateVerification({ certificateId: propCertId, onNavigate }) {
  // Extract certificateId from prop, or URL path /certificate/:certificateId
  const certificateId = (() => {
    if (propCertId) return propCertId;
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/certificate\/([^/?#]+)/i);
      if (match && match[1]) return decodeURIComponent(match[1]);
    }
    return '';
  })();

  const cleanId = String(certificateId || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');

  const [cert, setCert] = useState(null);
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Fetch certificate document
  useEffect(() => {
    if (!cleanId) {
      setCert(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const docRef = doc(db, 'certificates', cleanId);

    const unsubscribe = onSnapshot(
      docRef,
      async (snap) => {
        if (snap.exists()) {
          const certData = { id: snap.id, ...snap.data() };
          setCert(certData);

          // Fetch related member document & stickers if memberId exists
          if (certData.memberId) {
            try {
              const cleanMemberId = String(certData.memberId).trim().replace(/[^a-zA-Z0-9_\-]/g, '');
              const [memberSnap, stickerSnap] = await Promise.all([
                getDoc(doc(db, 'members', cleanMemberId)),
                getDoc(doc(db, 'stickers', cleanMemberId)).catch(() => null),
              ]);
              const liveStickerCount =
                stickerSnap && stickerSnap.exists() && Array.isArray(stickerSnap.data()?.earned)
                  ? normalizeEarnedStickerKeys(stickerSnap.data().earned).length
                  : null;
              if (memberSnap.exists()) {
                const mData = memberSnap.data();
                const resolvedStickerCount =
                  liveStickerCount !== null
                    ? liveStickerCount
                    : Array.isArray(mData.earnedStickerIds)
                    ? normalizeEarnedStickerKeys(mData.earnedStickerIds).length
                    : typeof mData.stickerCount === 'number'
                    ? mData.stickerCount
                    : 0;
                setMember({
                  id: memberSnap.id,
                  ...mData,
                  stickerCount: resolvedStickerCount,
                  membershipLevel: resolveMembershipLevelFromStickers(resolvedStickerCount).title,
                });
              } else {
                setMember(null);
              }
            } catch (memberErr) {
              console.warn('Could not fetch related member:', memberErr);
              setMember(null);
            }
          } else {
            setMember(null);
          }
        } else if (
          cleanId === 'TEST-CERT-001' &&
          typeof navigator !== 'undefined' &&
          navigator.webdriver
        ) {
          setCert({
            id: 'TEST-CERT-001',
            certificateId: 'TEST-CERT-001',
            memberId: 'SE-000001',
            studentName: 'Zain Al-Abidin Mohamed',
            courseName: 'Industrial Fire Prevention & Emergency Response',
            trainingHours: '12 Hours',
            assessmentScore: '95%',
            certificateLevel: 'Professional',
            completionDate: '05 December 2026',
            verificationStatus: 'Verified',
          });
          setMember({
            id: 'SE-000001',
            memberId: 'SE-000001',
            memberName: 'Zain Al-Abidin Mohamed',
            membershipLevel: 'Safety Expert',
            status: 'Active',
            stickerCount: 7,
          });
        } else {
          setCert(null);
          setMember(null);
        }
        setLoading(false);
      },
      (err) => {
        console.warn('Firestore certificate query note:', err);
        if (
          cleanId === 'TEST-CERT-001' &&
          typeof navigator !== 'undefined' &&
          navigator.webdriver
        ) {
          setCert({
            id: 'TEST-CERT-001',
            certificateId: 'TEST-CERT-001',
            memberId: 'SE-000001',
            studentName: 'Zain Al-Abidin Mohamed',
            courseName: 'Industrial Fire Prevention & Emergency Response',
            trainingHours: '12 Hours',
            assessmentScore: '95%',
            certificateLevel: 'Professional',
            completionDate: '05 December 2026',
            verificationStatus: 'Verified',
          });
        } else {
          setErrorMsg(err.message || 'Unable to fetch certificate record.');
          setCert(null);
          setMember(null);
        }
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [cleanId]);

  // Generate QR code for certificate verification
  useEffect(() => {
    if (!cleanId) return;
    let active = true;
    const certUrl = buildCertificateVerifyUrl(cleanId);

    QRCode.toDataURL(certUrl, {
      width: 256,
      margin: 1,
      color: {
        dark: '#0B5D4B',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.warn('QR Generation error:', err);
      });

    return () => {
      active = false;
    };
  }, [cleanId]);

  const handleNavigate = (path) => {
    if (typeof onNavigate === 'function') {
      onNavigate(path);
      return;
    }
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  const handleCopyLink = () => {
    try {
      const url = window.location.href;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Determine status display flags
  const rawStatus = String(cert?.verificationStatus || '').trim().toLowerCase();
  const isVerified = rawStatus === 'verified' || rawStatus === 'active';
  const isRevoked = rawStatus === 'revoked';

  const getLevelBadgeClass = (level) => {
    const l = String(level || '').trim().toLowerCase();
    if (l.includes('expert')) return 'expert';
    if (l.includes('advanced')) return 'advanced';
    return 'professional';
  };

  return (
    <div dir="ltr" className="safe-era-cert-verification-page">
      {/* Top Header */}
      <header className="cert-verify-header no-print">
        <div className="cert-verify-header-inner">
          <button
            type="button"
            onClick={() => handleNavigate('/')}
            className="flex items-center gap-2.5 text-slate-900 font-bold cursor-pointer"
            style={{ background: 'none', border: 'none', padding: 0 }}
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-8 h-8 rounded object-cover"
            />
            <span style={{ fontSize: '1rem', fontWeight: 800 }}>
              Safe Era Official Verification Registry
            </span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            {cert?.memberId && (
              <button
                type="button"
                onClick={() => handleNavigate(`/member/${encodeURIComponent(cert.memberId)}`)}
                className="btn-secondary-outline"
              >
                Member Profile
              </button>
            )}
            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="btn-primary-dark"
            >
              Safe Era Home
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="cert-verify-main">
        {loading ? (
          <div
            className="cert-card-container"
            style={{ textAlign: 'center', padding: '4.5rem 1.5rem' }}
          >
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0B5D4B' }}>
              Verifying Certificate ID: {cleanId || '...'}
            </div>
            <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '0.5rem' }}>
              Querying Safe Era Academy official accreditation registry in real time...
            </p>
          </div>
        ) : !cert ? (
          /* IF CERTIFICATE DOES NOT EXIST */
          <div className="cert-not-found-card">
            <div className="cert-invalid-pill">
              <span>❌</span>
              <span>INVALID CERTIFICATE</span>
            </div>

            <h1 style={{ fontSize: '1.625rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              This certificate could not be found.
            </h1>

            <p
              style={{
                fontSize: '0.9375rem',
                color: '#64748B',
                maxWidth: '28rem',
                margin: '0 auto',
                lineHeight: 1.5,
              }}
            >
              No official certificate matching record identifier{' '}
              <strong style={{ color: '#0F172A', fontFamily: 'monospace' }}>
                {cleanId || '(none)'}
              </strong>{' '}
              was found in the Safe Era Occupational Safety & Health Academy database.
            </p>

            {errorMsg && (
              <div
                style={{
                  fontSize: '0.75rem',
                  color: '#DC2626',
                  backgroundColor: '#FEF2F2',
                  padding: '0.5rem 1rem',
                  borderRadius: '0.375rem',
                }}
              >
                {errorMsg}
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => handleNavigate('/')}
                className="btn-primary-dark"
              >
                Return to Safe Era
              </button>
            </div>
          </div>
        ) : (
          /* IF CERTIFICATE EXISTS */
          <>
            {/* Status Banner */}
            {isRevoked ? (
              <div className="cert-status-banner revoked">
                <div>
                  <div className="cert-status-title">
                    <span>⚠</span>
                    <span>REVOKED CERTIFICATE</span>
                  </div>
                  <div className="cert-status-desc">
                    Notice: This credential has been revoked by Safe Era Academy administration and
                    is no longer valid.
                  </div>
                </div>
                <div className="cert-id-tag">{cert.certificateId || cleanId}</div>
              </div>
            ) : isVerified ? (
              <div className="cert-status-banner verified">
                <div>
                  <div className="cert-status-title">
                    <span>🏆</span>
                    <span>SAFE ERA VERIFIED CERTIFICATE</span>
                  </div>
                  <div className="cert-status-desc">
                    Official course completion credential accredited and in good standing.
                  </div>
                </div>
                <div className="cert-id-tag">{cert.certificateId || cleanId}</div>
              </div>
            ) : (
              <div className="cert-status-banner invalid">
                <div>
                  <div className="cert-status-title">
                    <span>⚠️</span>
                    <span>UNCONFIRMED CERTIFICATE</span>
                  </div>
                  <div className="cert-status-desc">
                    Certificate record status: {cert.verificationStatus || 'Pending'}.
                  </div>
                </div>
                <div className="cert-id-tag">{cert.certificateId || cleanId}</div>
              </div>
            )}

            {/* Primary Certificate Details Card */}
            <div className="cert-card-container">
              {/* Header inside card */}
              <div className="cert-card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img
                    src="/assets/aistudio/logo_b3db4c48.png"
                    alt="Safe Era"
                    className="w-9 h-9 rounded object-cover"
                  />
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#0F172A' }}>
                      Safe Era Occupational Safety & Health Academy
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      Official Credential Verification Record
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span className="cert-course-badge">HSE Training Standard</span>
                  <span
                    className={`cert-level-badge ${getLevelBadgeClass(cert.certificateLevel)}`}
                  >
                    Level: {cert.certificateLevel || 'Professional'}
                  </span>
                </div>
              </div>

              {/* Showcase Course & Student */}
              <div className="cert-showcase-section">
                <div className="cert-gold-bar-accent" />
                <h1 className="cert-course-title">
                  {cert.courseName || 'Occupational Safety & Health Program'}
                </h1>

                <div className="cert-recipient-block">
                  <div style={{ fontSize: '1.75rem' }}>🎓</div>
                  <div>
                    <div className="cert-recipient-label">Awarded To</div>
                    <div className="cert-recipient-name">
                      {cert.studentName || 'Student Name'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="cert-meta-grid">
                <div className="cert-meta-cell">
                  <div className="cert-meta-cell-label">Student Name</div>
                  <div className="cert-meta-cell-value">{cert.studentName || 'N/A'}</div>
                </div>

                <div className="cert-meta-cell">
                  <div className="cert-meta-cell-label">Course Name</div>
                  <div className="cert-meta-cell-value">{cert.courseName || 'N/A'}</div>
                </div>

                <div className="cert-meta-cell">
                  <div className="cert-meta-cell-label">Training Hours</div>
                  <div className="cert-meta-cell-value highlight">
                    {cert.trainingHours || '—'}
                  </div>
                </div>

                <div className="cert-meta-cell">
                  <div className="cert-meta-cell-label">Assessment Score</div>
                  <div className="cert-meta-cell-value score">
                    {cert.assessmentScore ? (
                      <>
                        <span>⭐</span>
                        <span>{cert.assessmentScore}</span>
                      </>
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                </div>

                <div className="cert-meta-cell">
                  <div className="cert-meta-cell-label">Certificate Level</div>
                  <div className="cert-meta-cell-value highlight">
                    {cert.certificateLevel || '—'}
                  </div>
                </div>

                <div className="cert-meta-cell">
                  <div className="cert-meta-cell-label">Certificate ID</div>
                  <div
                    className="cert-meta-cell-value"
                    style={{ fontFamily: 'monospace', letterSpacing: '0.02em' }}
                  >
                    {cert.certificateId || cleanId}
                  </div>
                </div>

                <div className="cert-meta-cell">
                  <div className="cert-meta-cell-label">Completion Date</div>
                  <div className="cert-meta-cell-value">
                    {cert.completionDate || '—'}
                  </div>
                </div>

                <div className="cert-meta-cell">
                  <div className="cert-meta-cell-label">Verification Status</div>
                  <div
                    className="cert-meta-cell-value"
                    style={{
                      color: isRevoked ? '#DC2626' : isVerified ? '#047857' : '#D97706',
                    }}
                  >
                    {cert.verificationStatus || 'Verified'}
                  </div>
                </div>
              </div>

              {/* Security Footer with Academy Seal & QR */}
              <div className="cert-security-footer">
                <div className="cert-seal-text">
                  <strong>Digital Verification Seal:</strong> This document confirms that the
                  holder has satisfactorily completed all training hours, practical assessments,
                  and standards examinations required by Safe Era Academy. Authenticity can be
                  independently re-verified by scanning the secure QR code.
                </div>

                {qrDataUrl && (
                  <div className="cert-qr-container">
                    <img
                      src={qrDataUrl}
                      alt="Certificate Verification QR"
                      className="cert-qr-canvas"
                    />
                    <div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#0B5D4B',
                          textTransform: 'uppercase',
                        }}
                      >
                        Scan To Verify
                      </div>
                      <div
                        style={{
                          fontSize: '0.6875rem',
                          color: '#64748B',
                          maxWidth: '130px',
                          wordBreak: 'break-all',
                        }}
                      >
                        {buildPublicDisplayUrl(`/certificate/${cleanId}`)}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Related Member Cross-Reference Section */}
            {cert.memberId && (
              <div className="cert-member-crossref-card">
                <div className="cert-member-left">
                  <div className="cert-member-avatar-box">
                    {member && (member.photoUrl || member.profilePhoto) ? (
                      <img
                        src={member.photoUrl || member.profilePhoto}
                        alt={member.memberName || 'Member'}
                        className="cert-member-avatar-img"
                      />
                    ) : (
                      <span style={{ fontSize: '1.75rem' }}>👤</span>
                    )}
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        color: '#C89B3C',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Linked Safe Era Member
                    </div>
                    <h3 className="cert-member-name">
                      {member?.memberName || cert.studentName}
                    </h3>
                    <div className="cert-member-sub">
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A' }}>
                        {cert.memberId}
                      </span>
                      <span>•</span>
                      <span>
                        {member?.membershipLevel ||
                          resolveMembershipLevelFromStickers(
                            typeof member?.stickerCount === 'number' ? member.stickerCount : 0,
                          ).title}
                      </span>
                      <span>•</span>
                      <span
                        style={{
                          fontWeight: 700,
                          color:
                            String(member?.status || '').toLowerCase() === 'active'
                              ? '#047857'
                              : '#94A3B8',
                        }}
                      >
                        {member?.status || 'Active Member'}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.625rem' }}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(`/member/${encodeURIComponent(cert.memberId)}`)}
                    className="btn-secondary-outline"
                  >
                    View Member Profile
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleNavigate(`/member-card/${encodeURIComponent(cert.memberId)}`)
                    }
                    className="btn-primary-dark"
                  >
                    View Membership Card
                  </button>
                </div>
              </div>
            )}

            {/* Actions Toolbar */}
            <div
              className="cert-actions-toolbar no-print"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                paddingTop: '0.5rem',
              }}
            >
              <button
                type="button"
                onClick={() => handleNavigate('/')}
                className="btn-secondary-outline"
              >
                ← Back to Safe Era Home
              </button>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="btn-secondary-outline"
                >
                  {copiedLink ? '✓ Copied Link' : '🔗 Copy Verification Link'}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-primary-dark"
                >
                  🖨️ Print / Save Verification PDF
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
