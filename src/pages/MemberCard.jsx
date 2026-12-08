import React, { useEffect, useState, useRef } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { db } from '../firebase/firebase';
import MemberCardFront from '../components/MemberCardFront';
import MemberCardBack from '../components/MemberCardBack';
import {
  downloadCustomIdCardFrontPng,
  downloadCustomIdCardBackPng,
  downloadCustomIdCardFrontAndBackPdf,
} from '../utils/membershipCardRenderer';
import '../styles/memberCard.css';

export default function MemberCard({ memberId: propMemberId, onNavigate }) {
  const memberId = (() => {
    if (propMemberId) return propMemberId;
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/member-card\/([^/?#]+)/i);
      if (match && match[1]) return decodeURIComponent(match[1]);
    }
    return '';
  })();

  const cleanId = String(memberId || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');

  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [exporting, setExporting] = useState(null);

  const frontRef = useRef(null);
  const backRef = useRef(null);

  useEffect(() => {
    if (!cleanId) {
      setMember(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const docRef = doc(db, 'members', cleanId);
    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          setMember({ id: snap.id, ...snap.data() });
        } else {
          setMember(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error('Firestore member query error:', err);
        setErrorMsg(err.message || 'Unable to load member card.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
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

  // Export Front PNG using html2canvas with renderer fallback
  const handleDownloadFrontPng = async () => {
    if (!member) return;
    setExporting('front_png');
    try {
      if (frontRef.current) {
        const canvas = await html2canvas(frontRef.current, {
          scale: 3,
          useCORS: true,
          backgroundColor: '#FCFBF7',
        });
        const link = document.createElement('a');
        link.download = `SafeEra-MemberCard-Front-${cleanId}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      } else {
        await downloadCustomIdCardFrontPng({
          member_name: member.memberName,
          member_id: member.memberId || cleanId,
          member_since: member.memberSince,
          membership_level: member.membershipLevel,
          status: member.status,
          photo_url: member.photoUrl || member.profilePhoto || null,
        });
      }
    } catch (err) {
      console.warn('html2canvas capture fallback:', err);
      await downloadCustomIdCardFrontPng({
        member_name: member.memberName,
        member_id: member.memberId || cleanId,
        member_since: member.memberSince,
        membership_level: member.membershipLevel,
        status: member.status,
        photo_url: member.photoUrl || member.profilePhoto || null,
      });
    } finally {
      setExporting(null);
    }
  };

  // Export Back PNG using html2canvas with renderer fallback
  const handleDownloadBackPng = async () => {
    if (!member) return;
    setExporting('back_png');
    try {
      if (backRef.current) {
        const canvas = await html2canvas(backRef.current, {
          scale: 3,
          useCORS: true,
          backgroundColor: '#F9F4ED',
        });
        const link = document.createElement('a');
        link.download = `SafeEra-MemberCard-Back-${cleanId}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      } else {
        await downloadCustomIdCardBackPng({
          member_id: member.memberId || cleanId,
          membership_level: member.membershipLevel,
          issue_date: member.issueDate,
          status: member.status,
        });
      }
    } catch (err) {
      console.warn('html2canvas capture fallback:', err);
      await downloadCustomIdCardBackPng({
        member_id: member.memberId || cleanId,
        membership_level: member.membershipLevel,
        issue_date: member.issueDate,
        status: member.status,
      });
    } finally {
      setExporting(null);
    }
  };

  // Export Front & Back PDF using jsPDF
  const handleDownloadPdf = async () => {
    if (!member) return;
    setExporting('pdf');
    try {
      const frontInput = {
        member_name: member.memberName,
        member_id: member.memberId || cleanId,
        member_since: member.memberSince,
        membership_level: member.membershipLevel,
        status: member.status,
        photo_url: member.photoUrl || member.profilePhoto || null,
      };
      const backInput = {
        member_id: member.memberId || cleanId,
        membership_level: member.membershipLevel,
        issue_date: member.issueDate,
        status: member.status,
      };

      if (frontRef.current && backRef.current) {
        const [frontCanvas, backCanvas] = await Promise.all([
          html2canvas(frontRef.current, { scale: 3, useCORS: true }),
          html2canvas(backRef.current, { scale: 3, useCORS: true }),
        ]);
        const pdf = new jsPDF({
          orientation: 'landscape',
          unit: 'cm',
          format: [9, 6],
          compress: true,
        });
        pdf.addImage(frontCanvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 9, 6);
        pdf.addPage([9, 6], 'landscape');
        pdf.addImage(backCanvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, 9, 6);
        pdf.save(`SafeEra-MembershipCard-${cleanId}.pdf`);
      } else {
        await downloadCustomIdCardFrontAndBackPdf(frontInput, backInput);
      }
    } catch (err) {
      console.warn('jsPDF capture fallback:', err);
      await downloadCustomIdCardFrontAndBackPdf(
        {
          member_name: member.memberName,
          member_id: member.memberId || cleanId,
          member_since: member.memberSince,
          membership_level: member.membershipLevel,
          status: member.status,
          photo_url: member.photoUrl || member.profilePhoto || null,
        },
        {
          member_id: member.memberId || cleanId,
          membership_level: member.membershipLevel,
          issue_date: member.issueDate,
          status: member.status,
        }
      );
    } finally {
      setExporting(null);
    }
  };

  const handlePrintCard = () => {
    window.print();
  };

  return (
    <div dir="ltr" className="safe-era-member-card-page">
      {/* Top Bar */}
      <header className="member-card-header no-print">
        <div className="member-card-header-inner">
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
            <span style={{ fontSize: '1rem', fontWeight: 800 }}>Safe Era Membership Card</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <button
              type="button"
              onClick={() => handleNavigate(`/member/${encodeURIComponent(cleanId)}`)}
              className="btn-card-outline"
            >
              Public Verification
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="btn-card-dark"
            >
              Back to Home
            </button>
          </div>
        </div>
      </header>

      {/* Main Page Area */}
      <main className="member-card-main">
        {loading ? (
          <div className="member-card-preview-card" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0B5D4B' }}>
              Loading membership card ({cleanId || '...'})
            </div>
            <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '0.5rem' }}>
              Fetching verified record from Firestore...
            </p>
          </div>
        ) : !member ? (
          /* IF MEMBER DOES NOT EXIST */
          <div className="verification-not-found">
            <div className="invalid-pill">
              <span>❌</span>
              <span>MEMBER NOT FOUND</span>
            </div>

            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              Member Not Found
            </h1>

            <p style={{ fontSize: '0.9375rem', color: '#64748B', maxWidth: '28rem', margin: '0 auto' }}>
              No membership record matches ID{' '}
              <strong style={{ color: '#0F172A', fontFamily: 'monospace' }}>
                {cleanId || '(none)'}
              </strong>.
            </p>

            {errorMsg && (
              <div style={{ fontSize: '0.75rem', color: '#DC2626', backgroundColor: '#FEF2F2', padding: '0.5rem 1rem', borderRadius: '0.375rem' }}>
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="btn-card-primary"
              style={{ marginTop: '0.5rem' }}
            >
              Return Home
            </button>
          </div>
        ) : (
          /* IF MEMBER EXISTS */
          <>
            {/* Header & Export Toolbar */}
            <div className="member-card-toolbar no-print">
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0B5D4B', textTransform: 'uppercase' }}>
                  Approved Card Template · 9 cm × 6 cm
                </div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', margin: '0.125rem 0' }}>
                  {member.memberName}
                </h1>
                <div style={{ fontSize: '0.8125rem', color: '#64748B', display: 'flex', gap: '0.5rem' }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0F172A' }}>
                    {member.memberId || cleanId}
                  </span>
                  <span>•</span>
                  <span style={{ fontWeight: 700, color: '#0B5D4B' }}>
                    {member.membershipLevel}
                  </span>
                  <span>•</span>
                  <span
                    className={
                      member.status === 'Active'
                        ? 'card-status-active'
                        : member.status === 'Suspended'
                        ? 'card-status-suspended'
                        : 'card-status-inactive'
                    }
                    style={{ fontWeight: 800 }}
                  >
                    {member.status}
                  </span>
                </div>
              </div>

              {/* Action Buttons: Download PNG, Download PDF, Print Card */}
              <div className="member-card-actions">
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleDownloadFrontPng}
                  className="btn-card-outline"
                >
                  {exporting === 'front_png' ? 'Exporting...' : 'Download Front PNG'}
                </button>
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleDownloadBackPng}
                  className="btn-card-outline"
                >
                  {exporting === 'back_png' ? 'Exporting...' : 'Download Back PNG'}
                </button>
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleDownloadPdf}
                  className="btn-card-gold"
                >
                  {exporting === 'pdf' ? 'Generating PDF...' : 'Download PDF (Front & Back)'}
                </button>
                <button
                  type="button"
                  onClick={handlePrintCard}
                  className="btn-card-dark"
                >
                  Print Card
                </button>
              </div>
            </div>

            {/* Dual Card Stage (Front & Back) */}
            <div className="member-card-stage-grid">
              {/* Front Card Box */}
              <div className="member-card-preview-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 700 }} className="no-print">
                  <span>Front Side · Official Template</span>
                  <span style={{ color: '#64748B', fontFamily: 'monospace' }}>9 cm × 6 cm</span>
                </div>
                <div className="member-card-viewport-wrapper">
                  <div style={{ width: '100%', maxWidth: '540px' }}>
                    <MemberCardFront
                      member={member}
                      cardRef={frontRef}
                      fitContainer={true}
                    />
                  </div>
                </div>
              </div>

              {/* Back Card Box */}
              <div className="member-card-preview-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 700 }} className="no-print">
                  <span>Back Side · Dynamic QR & Verification</span>
                  <span style={{ color: '#64748B', fontFamily: 'monospace' }}>https://safe-era.com/member/{member.memberId || cleanId}</span>
                </div>
                <div className="member-card-viewport-wrapper">
                  <div style={{ width: '100%', maxWidth: '540px' }}>
                    <MemberCardBack
                      member={member}
                      cardRef={backRef}
                      fitContainer={true}
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
