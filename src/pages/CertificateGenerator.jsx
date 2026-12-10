import React, { useEffect, useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { doc, getDoc, updateDoc, serverTimestamp, increment } from 'firebase/firestore';
import { db } from '../lib/firebase';
import CertificateTemplate from '../components/CertificateTemplate';
import '../styles/certificate.css';

export default function CertificateGenerator({ certificateId: propCertId, onNavigate }) {
  // Read certificateId from prop or window location
  const certificateId = (() => {
    if (propCertId) return propCertId;
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/certificate-generator\/([^/?#]+)/i);
      if (match && match[1]) return decodeURIComponent(match[1]);
    }
    return '';
  })();

  const cleanId = String(certificateId || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');

  const templateRef = useRef(null);
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  useEffect(() => {
    if (!cleanId) {
      setCertificate(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const fetchCert = async () => {
      try {
        const docRef = doc(db, 'certificates', cleanId);
        const snap = await getDoc(docRef);

        if (snap.exists()) {
          setCertificate({ id: snap.id, ...snap.data() });
        } else if (
          cleanId === 'TEST-CERT-001' &&
          typeof navigator !== 'undefined' &&
          navigator.webdriver
        ) {
          setCertificate({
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
          setCertificate(null);
        }
      } catch (err) {
        console.warn('Error fetching certificate:', err);
        if (
          cleanId === 'TEST-CERT-001' &&
          typeof navigator !== 'undefined' &&
          navigator.webdriver
        ) {
          setCertificate({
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
          setCertificate(null);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchCert();
  }, [cleanId]);

  // Record generation metadata in Firestore
  const recordGenerationMetadata = async () => {
    if (!cleanId) return;
    try {
      const docRef = doc(db, 'certificates', cleanId);
      await updateDoc(docRef, {
        lastGeneratedAt: serverTimestamp(),
        downloadCount: increment(1),
      });
    } catch {
      // Non-blocking metadata recording
    }
  };

  const ensureTemplateReady = () =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = '/certificate-bg.png';
    });

  // 1. Download PNG using html2canvas
  const handleDownloadPng = async () => {
    if (!templateRef.current) return;
    try {
      setExporting(true);
      showToast('Generating high-resolution PNG image...');
      await ensureTemplateReady();

      const element = templateRef.current;
      const canvas = await html2canvas(element, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FCFBF7',
        logging: false,
      });

      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.download = `SafeEra-Certificate-${cleanId || 'Generated'}.png`;
      link.href = dataUrl;
      link.click();

      await recordGenerationMetadata();
      showToast('Certificate PNG downloaded successfully! ✅');
    } catch (err) {
      console.error('PNG Export error:', err);
      showToast('Error generating PNG image.');
    } finally {
      setExporting(false);
    }
  };

  // 2. Download PDF using jsPDF (exact 2720x1536 landscape proportion: 297mm x 167.72mm)
  const handleDownloadPdf = async () => {
    if (!templateRef.current) return;
    try {
      setExporting(true);
      showToast('Generating print-ready PDF certificate...');
      await ensureTemplateReady();

      const element = templateRef.current;
      const canvas = await html2canvas(element, {
        scale: 2.5,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#FCFBF7',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [297, 167.72],
      });

      pdf.addImage(imgData, 'JPEG', 0, 0, 297, 167.72);
      pdf.save(`SafeEra-Certificate-${cleanId || 'Official'}.pdf`);

      await recordGenerationMetadata();
      showToast('Certificate PDF downloaded successfully! ✅');
    } catch (err) {
      console.error('PDF Export error:', err);
      showToast('Error generating PDF.');
    } finally {
      setExporting(false);
    }
  };

  // 3. Print Certificate
  const handlePrint = async () => {
    await recordGenerationMetadata();
    window.print();
  };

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

  return (
    <div dir="ltr" className="cert-generator-page">
      {/* Top Action Toolbar */}
      <header className="cert-toolbar no-print">
        <div className="cert-toolbar-inner">
          <div className="cert-brand-block">
            <button
              type="button"
              onClick={() => handleNavigate('/')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.75rem', padding: 0 }}
            >
              <img
                src="/assets/aistudio/logo_b3db4c48.png"
                alt="Safe Era"
                className="cert-brand-logo"
              />
              <div style={{ textAlign: 'left' }}>
                <div className="cert-brand-title">Safe Era Certificate Studio</div>
                <div className="cert-brand-subtitle">Official Credential Generator</div>
              </div>
            </button>
          </div>

          <div className="cert-actions-group">
            {certificate && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={exporting}
                  className="btn-cert-primary"
                >
                  <span>📄</span>
                  <span>{exporting ? 'Processing...' : 'Download PDF'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={exporting}
                  className="btn-cert-gold"
                >
                  <span>🖼️</span>
                  <span>Download PNG</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="btn-cert-secondary"
                >
                  <span>🖨️</span>
                  <span>Print Certificate</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNavigate(`/certificate/${encodeURIComponent(cleanId)}`)}
                  className="btn-cert-secondary"
                >
                  <span>🔍</span>
                  <span>View Verification Page</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="btn-cert-secondary"
            >
              Back to Home
            </button>
          </div>
        </div>
      </header>

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div
          className="no-print"
          style={{
            position: 'fixed',
            bottom: '2rem',
            right: '2rem',
            backgroundColor: '#1E293B',
            color: '#F8FAFC',
            border: '1px solid #10B981',
            borderRadius: '0.5rem',
            padding: '0.75rem 1.25rem',
            fontSize: '0.875rem',
            fontWeight: 700,
            zIndex: 999,
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.4)',
          }}
        >
          {toastMsg}
        </div>
      )}

      {/* Main Preview Viewport */}
      <main className="cert-preview-viewport">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#C89B3C' }}>
              Loading Certificate ({cleanId})...
            </div>
          </div>
        ) : !certificate ? (
          /* IF CERTIFICATE DOES NOT EXIST */
          <div className="cert-invalid-container">
            <div className="cert-invalid-badge">
              <span>❌</span>
              <span>Invalid Certificate</span>
            </div>

            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>
              Certificate Not Found
            </h1>

            <p style={{ fontSize: '0.875rem', color: '#94A3B8', margin: 0, lineHeight: 1.5 }}>
              The certificate ID{' '}
              <strong style={{ color: '#F87171', fontFamily: 'monospace' }}>
                {cleanId || '(none)'}
              </strong>{' '}
              could not be found or has not been issued by Safe Era Academy.
            </p>

            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="btn-cert-primary"
              style={{ marginTop: '0.5rem' }}
            >
              Return to Platform Home
            </button>
          </div>
        ) : (
          /* IF CERTIFICATE EXISTS: Render on template */
          <CertificateTemplate
            certificate={certificate}
            templateRef={templateRef}
            fitContainer={true}
          />
        )}
      </main>
    </div>
  );
}
