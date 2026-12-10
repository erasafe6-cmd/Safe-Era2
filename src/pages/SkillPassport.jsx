import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, onAuthStateChanged } from '../lib/firebase';
import { STICKER_CATALOG, stickerAssets, normalizeEarnedStickerKeys } from '../services/stickerAssetService';
import {
  MEMBERSHIP_LEVEL_DEFINITIONS,
  resolveMembershipLevelFromStickers,
} from '../services/membershipLevelService';
import { resolveMemberIdFromFirestore, sanitizeMemberId } from '../utils/memberDirectory';
import '../styles/skillPassport.css';

// Fixed physical coordinate mapping onto helmet-base.png (2720x1536, 16:9)
// Anchored symmetrically on the white helmet dome with zero overlap across resolutions
export const HELMET_STICKER_POSITIONS = {
  'iso-45001-internal-auditor': { left: '50%', top: '18.5%', label: 'Upper Center' },
  'iso-45001': { left: '50%', top: '18.5%', label: 'Upper Center' },
  'general-safety': { left: '50%', top: '37.5%', label: 'Top Center' },
  'chemical-safety': { left: '50%', top: '57%', label: 'Lower Center' },
  'lifting-operations': { left: '38%', top: '29%', label: 'Top Left' },
  'fire-safety': { left: '62%', top: '29%', label: 'Top Right' },
  'electrical-safety': { left: '34.5%', top: '47%', label: 'Middle Left' },
  'working-at-height': { left: '65.5%', top: '47%', label: 'Middle Right' },
  'confined-space': { left: '38%', top: '64.5%', label: 'Bottom Left' },
  'risk-assessment': { left: '62%', top: '64.5%', label: 'Bottom Right' },
};

export default function SkillPassport({
  memberId,
  onNavigate = (path) => {
    if (typeof window !== 'undefined') window.location.href = path;
  },
}) {
  const explicitMemberId = (() => {
    if (typeof window !== 'undefined') {
      const pathMatch = window.location.pathname.match(/\/skill-passport\/([a-zA-Z0-9_\-]+)/i);
      if (pathMatch && pathMatch[1]) {
        const cleaned = sanitizeMemberId(decodeURIComponent(pathMatch[1]));
        if (cleaned) return cleaned;
      }
      const params = new URLSearchParams(window.location.search);
      const queryId = params.get('memberId') || params.get('id');
      if (queryId) {
        const cleaned = sanitizeMemberId(queryId);
        if (cleaned) return cleaned;
      }
    }
    return memberId ? sanitizeMemberId(memberId) : '';
  })();

  const [authResolvedId, setAuthResolvedId] = useState('');
  const [authChecked, setAuthChecked] = useState(Boolean(explicitMemberId));

  useEffect(() => {
    if (explicitMemberId) {
      setAuthResolvedId('');
      setAuthChecked(true);
      return;
    }

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAuthResolvedId('');
        setAuthChecked(true);
        return;
      }
      const resolved = await resolveMemberIdFromFirestore(fbUser);
      setAuthResolvedId(resolved || '');
      setAuthChecked(true);
    });

    return () => unsubAuth();
  }, [explicitMemberId]);

  const cleanMemberId = explicitMemberId || authResolvedId;

  const [earnedKeys, setEarnedKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSticker, setSelectedSticker] = useState(null);

  // Read-only real-time sync with Firestore collection `stickers`
  useEffect(() => {
    if (!cleanMemberId) {
      setEarnedKeys([]);
      setLoading(!authChecked);
      return;
    }

    setLoading(true);
    const docRef = doc(db, 'stickers', cleanMemberId);

    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.earned)) {
            setEarnedKeys(normalizeEarnedStickerKeys(data.earned));
          } else {
            setEarnedKeys([]);
          }
        } else {
          setEarnedKeys([]);
        }
        setLoading(false);
      },
      (err) => {
        console.warn('Firestore passport notice:', err);
        setEarnedKeys([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [cleanMemberId, authChecked]);

  const normalizedEarnedKeys = normalizeEarnedStickerKeys(earnedKeys);
  const totalAvailable = STICKER_CATALOG.length; // 9
  const earnedCount = normalizedEarnedKeys.length;
  const progressPercent = Math.round((earnedCount / totalAvailable) * 100);

  // Unified Membership Level calculation (0-2 / 3-6 / 7-9 stickers)
  const currentCareerLevel = resolveMembershipLevelFromStickers(earnedCount);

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
    <div dir="ltr" className="skill-passport-page">
      {/* Top Header */}
      <header className="passport-header">
        <div className="passport-header-inner">
          <button
            type="button"
            onClick={() => handleNavigate('/')}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: 0,
            }}
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              style={{ width: '2.25rem', height: '2.25rem', borderRadius: '0.375rem', objectFit: 'cover' }}
            />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#FFFFFF' }}>
                Safe Era Skill Passport
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                3D Field Safety Helmet & Competency Tracker
              </div>
            </div>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <button
              type="button"
              onClick={() =>
                handleNavigate(
                  cleanMemberId
                    ? `/my-stickers/${encodeURIComponent(cleanMemberId)}`
                    : '/my-stickers'
                )
              }
              className="btn-cert-secondary"
              style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem' }}
            >
              <span>⭐</span>
              <span>All Stickers</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="btn-cert-primary"
              style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem' }}
            >
              Safe Era Home
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="passport-main">
        {!cleanMemberId && authChecked && (
          <div
            style={{
              backgroundColor: '#0F172A',
              border: '1px solid #334155',
              borderRadius: '0.875rem',
              padding: '1.25rem 1.5rem',
              marginBottom: '1rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#FFFFFF' }}>
                No Active Member Profile Selected
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#94A3B8', marginTop: '0.25rem' }}>
                Sign in with your Safe Era account or open your member dashboard to view your live Helmet Skill Passport.
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('/dashboard')}
              className="btn-cert-primary"
              style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem' }}
            >
              Open Member Dashboard
            </button>
          </div>
        )}

        {/* Hero Level Banner */}
        <div className="passport-hero-banner">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="passport-level-tag">{currentCareerLevel.badge}</span>
              <span style={{ fontSize: '0.8125rem', color: '#94A3B8' }}>
                Member ID: {cleanMemberId || 'Sign In Required'}
              </span>
            </div>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#FFFFFF', margin: '0.5rem 0 0.25rem' }}>
              {currentCareerLevel.icon} {currentCareerLevel.title}
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#94A3B8', margin: 0 }}>
              Accredited safety competencies applied directly to your official workplace field hard hat.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span className="passport-level-tag">
              {earnedCount} / {totalAvailable} Verified Stickers
            </span>
            {loading && (
              <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Syncing...</span>
            )}
          </div>
        </div>

        {/* Two-Column Grid: Left Helmet Preview, Right Progress & Recognition */}
        <div className="passport-layout-grid">
          {/* Left Column: 3D Helmet Preview */}
          <div className="helmet-stage-card">
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#FFFFFF' }}>
                🪖 Official Field Safety Helmet (Base White)
              </div>
              <div style={{ fontSize: '0.75rem', color: '#C89B3C', fontWeight: 700 }}>
                {earnedCount} / {totalAvailable} Applied
              </div>
            </div>

            {/* Helmet Stage */}
            <div className="helmet-container-box" data-testid="helmet-passport">
              {/* Base Helmet Image */}
              <img
                src="/helmet-base.png"
                alt="Safe Era Helmet Base"
                className="helmet-base-img"
              />

              {STICKER_CATALOG.map((stk) => {
                const isEarned = normalizedEarnedKeys.includes(stk.key);
                if (!isEarned) return null;

                const pos = HELMET_STICKER_POSITIONS[stk.key] || { left: '50%', top: '50%', label: 'Center' };
                const asset = stk.assetPath || stickerAssets[stk.key];

                return (
                  <div
                    key={stk.id}
                    className="helmet-applied-sticker"
                    style={{ left: pos.left, top: pos.top }}
                    onClick={() => setSelectedSticker({ ...stk, anchorLabel: pos.label })}
                    title={`${stk.name} (${stk.code}) — ${pos.label}`}
                  >
                    <img src={asset} alt={stk.name} />
                  </div>
                );
              })}

              {/* Empty Helmet Tag for New Member */}
              {earnedCount === 0 && (
                <div className="helmet-empty-tag">
                  Empty Helmet — Complete your first training course to apply safety stickers!
                </div>
              )}
            </div>

            {/* Selected Sticker Quick Inspection Card */}
            {selectedSticker && (
              <div
                style={{
                  marginTop: '1.25rem',
                  width: '100%',
                  padding: '0.875rem 1rem',
                  borderRadius: '0.75rem',
                  backgroundColor: '#0F172A',
                  border: '1px solid #C89B3C',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img
                    src={selectedSticker.assetPath}
                    alt={selectedSticker.name}
                    style={{ width: '2.5rem', height: '2.5rem', objectFit: 'cover', borderRadius: '50%' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#FFFFFF' }}>
                      {selectedSticker.name}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                      {selectedSticker.arabicName} • {selectedSticker.anchorLabel || HELMET_STICKER_POSITIONS[selectedSticker.key]?.label} • Code: {selectedSticker.code}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedSticker(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#94A3B8',
                    cursor: 'pointer',
                    fontSize: '1rem',
                  }}
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Verified Skills Recognition & Progression */}
          <div className="passport-panel">
            {/* Top Metrics Row */}
            <div className="passport-metrics-row">
              <div className="passport-metric-tile">
                <div className="passport-metric-label">Skills Earned</div>
                <div className="passport-metric-value highlight">
                  {earnedCount} <span style={{ fontSize: '1rem', color: '#94A3B8' }}>/ {totalAvailable}</span>
                </div>
              </div>

              <div className="passport-metric-tile">
                <div className="passport-metric-label">Progress Percentage</div>
                <div className="passport-metric-value highlight">{progressPercent}%</div>
              </div>
            </div>

            {/* Career Recognition Ladder */}
            <div>
              <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.75rem' }}>
                Career Recognition Progression
              </div>
              <div className="career-stages-list">
                {MEMBERSHIP_LEVEL_DEFINITIONS.map((lvl) => {
                  const isCurrent = currentCareerLevel.title === lvl.title;
                  const isCompleted = earnedCount > lvl.maxStickers;

                  return (
                    <div
                      key={lvl.title}
                      className={`career-stage-item ${isCurrent ? 'current' : ''}`}
                    >
                      <div className="career-stage-icon">
                        {isCompleted ? '✓' : lvl.icon}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="career-stage-name">{lvl.title}</div>
                        <div className="career-stage-sub">
                          {lvl.badge} • Requires {lvl.minStickers} - {lvl.maxStickers} stickers
                        </div>
                      </div>
                      {isCurrent && (
                        <span style={{ fontSize: '0.6875rem', fontWeight: 800, color: '#C89B3C', textTransform: 'uppercase' }}>
                          Current
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Verified Competency Status (Read-Only) */}
            <div className="passport-simulator-box">
              <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#FFFFFF' }}>
                Verified Safety Competencies (Read-Only Registry):
              </div>
              <div style={{ fontSize: '0.6875rem', color: '#94A3B8' }}>
                Stickers are issued exclusively upon verified Course Completion, Certificate Issuance, or Admin Verification.
              </div>

              <div className="passport-sim-chips">
                {STICKER_CATALOG.map((stk) => {
                  const isEarned = normalizedEarnedKeys.includes(stk.key);
                  return (
                    <span
                      key={stk.key}
                      className={`passport-sim-chip ${isEarned ? 'earned' : ''}`}
                      style={{ cursor: 'default' }}
                    >
                      <span>{isEarned ? '✓' : '🔒'}</span>
                      <span>{stk.name}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
