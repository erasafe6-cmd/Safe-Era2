import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import '../styles/memberVerification.css';

export default function MemberVerification({ memberId: propMemberId, onNavigate }) {
  // Extract memberId from prop, or react-router path, or window.location.pathname
  const memberId = (() => {
    if (propMemberId) return propMemberId;
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/member\/([^/?#]+)/i);
      if (match && match[1]) return decodeURIComponent(match[1]);
    }
    return '';
  })();

  const cleanId = String(memberId || '').trim().replace(/[^a-zA-Z0-9_\-]/g, '');

  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (!cleanId) {
      setMember(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const docRef = doc(db, 'members', cleanId);

    // Real-time snapshot listener with fallback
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
        console.error('Firestore verification query error:', err);
        setErrorMsg(err.message || 'Unable to fetch member record.');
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

  const getStatusColorClass = (status) => {
    const s = String(status || '').trim().toLowerCase();
    if (s === 'active') return 'status-badge-active';
    if (s === 'suspended') return 'status-badge-suspended';
    return 'status-badge-inactive';
  };

  const getLevelBadgeClass = (level) => {
    const l = String(level || '').trim().toLowerCase();
    if (l.includes('expert')) return 'badge-expert';
    if (l.includes('certified') || l.includes('professional')) return 'badge-certified';
    return 'badge-learner';
  };

  const photo = member ? (member.photoUrl || member.profilePhoto || null) : null;
  const isActive = member && String(member.status || '').trim().toLowerCase() === 'active';
  const isSuspended = member && String(member.status || '').trim().toLowerCase() === 'suspended';

  return (
    <div dir="ltr" className="safe-era-verification-page">
      {/* Top Header */}
      <header className="verification-header">
        <div className="verification-header-inner">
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
            <span style={{ fontSize: '1rem', fontWeight: 800 }}>Safe Era Verification Registry</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            {member && (
              <button
                type="button"
                onClick={() => handleNavigate(`/member-card/${encodeURIComponent(cleanId)}`)}
                className="btn-secondary-outline"
              >
                View Membership Card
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

      {/* Main Content */}
      <main className="verification-main">
        {loading ? (
          <div className="verification-profile-card" style={{ textAlign: 'center', padding: '4rem 1rem' }}>
            <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#0B5D4B' }}>
              Verifying credential record ({cleanId || '...'})
            </div>
            <p style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '0.5rem' }}>
              Querying official Safe Era Firestore registry in real time...
            </p>
          </div>
        ) : !member ? (
          /* IF MEMBER DOES NOT EXIST */
          <div className="verification-not-found">
            <div className="invalid-pill">
              <span>❌</span>
              <span>INVALID MEMBER</span>
            </div>

            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              Member not found.
            </h1>

            <p style={{ fontSize: '0.9375rem', color: '#64748B', maxWidth: '28rem', margin: '0 auto' }}>
              No official membership record exists for identifier{' '}
              <strong style={{ color: '#0F172A', fontFamily: 'monospace' }}>
                {cleanId || '(none)'}
              </strong>{' '}
              in the Safe Era Academy registry.
            </p>

            {errorMsg && (
              <div style={{ fontSize: '0.75rem', color: '#DC2626', backgroundColor: '#FEF2F2', padding: '0.5rem 1rem', borderRadius: '0.375rem' }}>
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="btn-primary-dark"
              style={{ marginTop: '0.5rem' }}
            >
              Return to Safe Era
            </button>
          </div>
        ) : (
          /* IF MEMBER EXISTS */
          <>
            {/* Status Banner */}
            <div
              className={`verification-banner ${
                isActive ? 'active' : isSuspended ? 'suspended' : 'inactive'
              }`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span style={{ fontSize: '1.75rem' }}>
                  {isActive ? '✅' : isSuspended ? '⚠️' : '❌'}
                </span>
                <div>
                  <div style={{ fontSize: '1.125rem', fontWeight: 800 }}>
                    {isActive
                      ? '✅ VERIFIED MEMBER'
                      : isSuspended
                      ? '⚠️ SUSPENDED MEMBER'
                      : '❌ INACTIVE MEMBER'}
                  </div>
                  <div style={{ fontSize: '0.8125rem', opacity: 0.9, marginTop: '0.125rem' }}>
                    {isActive
                      ? 'Official academy membership verified and in good standing.'
                      : `Current membership status is recorded as ${member.status}.`}
                  </div>
                </div>
              </div>

              <div
                style={{
                  fontFamily: 'monospace',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  padding: '0.375rem 0.75rem',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '0.5rem',
                  border: '1px solid #CBD5E1',
                  color: '#0F172A',
                }}
              >
                {member.memberId || cleanId}
              </div>
            </div>

            {/* Primary Profile Card */}
            <div className="verification-profile-card">
              <div className="verification-profile-top">
                <div className="verification-photo-frame">
                  {photo ? (
                    <img
                      src={photo}
                      alt={member.memberName || 'Member'}
                      className="verification-photo-img"
                    />
                  ) : (
                    <div style={{ fontSize: '2rem' }}>👤</div>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0B5D4B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Safe Era Official Record
                  </div>
                  <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', margin: '0.25rem 0 0.5rem 0' }}>
                    {member.memberName || 'Academy Member'}
                  </h1>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                    <span className={`membership-level-badge ${getLevelBadgeClass(member.membershipLevel)}`}>
                      {member.membershipLevel || 'Certified Professional'}
                    </span>
                    <span style={{ color: '#94A3B8' }}>•</span>
                    <span style={{ fontSize: '0.8125rem', color: '#64748B' }}>
                      Member Since <strong>{member.memberSince || '2026'}</strong>
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(`/member-card/${encodeURIComponent(cleanId)}`)}
                    className="btn-primary-dark"
                  >
                    Membership Card
                  </button>
                </div>
              </div>

              {/* Grid of Dynamic Fields */}
              <div className="verification-meta-grid">
                <div className="verification-meta-item">
                  <div className="verification-meta-label">Member ID</div>
                  <div className="verification-meta-value" style={{ fontFamily: 'monospace' }}>
                    {member.memberId || cleanId}
                  </div>
                </div>

                <div className="verification-meta-item">
                  <div className="verification-meta-label">Member Name</div>
                  <div className="verification-meta-value">
                    {member.memberName || 'N/A'}
                  </div>
                </div>

                <div className="verification-meta-item">
                  <div className="verification-meta-label">Membership Level</div>
                  <div className="verification-meta-value" style={{ color: '#0B5D4B' }}>
                    {member.membershipLevel || 'Certified Professional'}
                  </div>
                </div>

                <div className="verification-meta-item">
                  <div className="verification-meta-label">Member Since</div>
                  <div className="verification-meta-value">
                    {member.memberSince || '2026'}
                  </div>
                </div>

                <div className="verification-meta-item">
                  <div className="verification-meta-label">Issue Date</div>
                  <div className="verification-meta-value">
                    {member.issueDate || '07 December 2026'}
                  </div>
                </div>

                <div className="verification-meta-item">
                  <div className="verification-meta-label">Status</div>
                  <div className={`verification-meta-value ${getStatusColorClass(member.status)}`}>
                    {member.status || 'Active'}
                  </div>
                </div>

                <div className="verification-meta-item">
                  <div className="verification-meta-label">Certificates Earned</div>
                  <div className="verification-meta-value" style={{ color: '#0B5D4B' }}>
                    {typeof member.certificateCount === 'number' ? member.certificateCount : 12}
                  </div>
                </div>

                <div className="verification-meta-item">
                  <div className="verification-meta-label">Safety Stickers Earned</div>
                  <div className="verification-meta-value" style={{ color: '#0B5D4B' }}>
                    {typeof member.stickerCount === 'number' ? member.stickerCount : 8}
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
