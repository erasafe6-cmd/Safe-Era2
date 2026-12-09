import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/firebase';
import { STICKER_CATALOG, stickerAssets, normalizeEarnedStickerKeys } from '../services/stickerAssetService';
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

const CAREER_LEVELS = [
  { min: 0, max: 2, title: 'Safety Learner', icon: '🌱', badge: 'Tier I — Foundational' },
  { min: 3, max: 6, title: 'Certified Professional', icon: '⚡', badge: 'Tier II — Professional' },
  { min: 7, max: 9, title: 'Safety Expert', icon: '🛡️', badge: 'Tier III — Expert' },
];

export default function SkillPassport({ memberId = 'SE-000158', onNavigate = (path) => { if(typeof window !== 'undefined') window.location.href = path; } }) {
  const resolvedMemberId = (() => {
    if (memberId && memberId !== 'SE-000158') return memberId;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const queryId = params.get('memberId') || params.get('id');
      if (queryId) return queryId;
    }
    return memberId || 'SE-000158';
  })();

  const cleanMemberId = String(resolvedMemberId).trim().replace(/[^a-zA-Z0-9_\-]/g, '') || 'SE-000158';

  const [earnedKeys, setEarnedKeys] = useState(['general-safety', 'fire-safety', 'working-at-height']);
  const [loading, setLoading] = useState(true);
  const [selectedSticker, setSelectedSticker] = useState(null);
  const [savingState, setSavingState] = useState(false);
  const [justEarnedKey, setJustEarnedKey] = useState(null);
  const [celebrationMessage, setCelebrationMessage] = useState(null);

  // Sync with Firestore collection `stickers`
  useEffect(() => {
    setLoading(true);
    const docRef = doc(db, 'stickers', cleanMemberId);

    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.earned)) {
            setEarnedKeys(normalizeEarnedStickerKeys(data.earned));
          }
        }
        setLoading(false);
      },
      (err) => {
        console.warn('Firestore passport notice:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [cleanMemberId]);

  const normalizedEarnedKeys = normalizeEarnedStickerKeys(earnedKeys);
  const totalAvailable = STICKER_CATALOG.length; // 9
  const earnedCount = normalizedEarnedKeys.length;
  const progressPercent = Math.round((earnedCount / totalAvailable) * 100);

  // Determine current Career Recognition Level
  const currentCareerLevel =
    CAREER_LEVELS.find((lvl) => earnedCount >= lvl.min && earnedCount <= lvl.max) ||
    CAREER_LEVELS[0];

  // Save updated sticker state to Firestore
  const updateStickersInFirestore = async (nextKeys) => {
    try {
      setSavingState(true);
      await setDoc(
        doc(db, 'stickers', cleanMemberId),
        {
          memberId: cleanMemberId,
          earned: nextKeys,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.error('Failed to sync passport stickers:', err);
    } finally {
      setSavingState(false);
    }
  };

  // Toggle course completion / sticker award simulation with celebration animation
  const handleToggleSticker = (key) => {
    let next;
    const isAdding = !normalizedEarnedKeys.includes(key);
    if (!isAdding) {
      next = normalizedEarnedKeys.filter((k) => k !== key);
    } else {
      next = [...normalizedEarnedKeys, key];
      setJustEarnedKey(key);
      const meta = STICKER_CATALOG.find((s) => s.key === key);
      setCelebrationMessage(meta ? `🎉 New Skill Earned: ${meta.name}!` : '🎉 New Safety Sticker Applied!');
      setTimeout(() => {
        setJustEarnedKey(null);
      }, 1200);
      setTimeout(() => {
        setCelebrationMessage(null);
      }, 2000);
    }
    setEarnedKeys(next);
    updateStickersInFirestore(next);
  };

  // Preset: Reset to New Member (Empty Helmet)
  const handleResetToNewMember = () => {
    const next = [];
    setEarnedKeys(next);
    updateStickersInFirestore(next);
  };

  // Preset: Complete All Courses
  const handleAwardAllStickers = () => {
    const next = STICKER_CATALOG.map((s) => s.key);
    setEarnedKeys(next);
    updateStickersInFirestore(next);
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
              onClick={() => handleNavigate('/my-stickers')}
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
        {/* Hero Level Banner */}
        <div className="passport-hero-banner">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="passport-level-tag">{currentCareerLevel.badge}</span>
              <span style={{ fontSize: '0.8125rem', color: '#94A3B8' }}>Member ID: {cleanMemberId}</span>
            </div>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#FFFFFF', margin: '0.5rem 0 0.25rem' }}>
              {currentCareerLevel.icon} {currentCareerLevel.title}
            </h1>
            <p style={{ fontSize: '0.875rem', color: '#94A3B8', margin: 0 }}>
              Accredited safety competencies applied directly to your official workplace field hard hat.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleResetToNewMember}
              disabled={savingState}
              className="btn-cert-secondary"
              style={{ fontSize: '0.75rem' }}
            >
              New Member (Empty Helmet)
            </button>
            <button
              type="button"
              onClick={handleAwardAllStickers}
              disabled={savingState}
              className="btn-cert-gold"
              style={{ fontSize: '0.75rem' }}
            >
              Safety Expert (All 9 Applied)
            </button>
          </div>
        </div>

        {/* Two-Column Grid: Left Helmet Preview, Right Progress & Recognition */}
        <div className="passport-layout-grid">
          {/* Left Column: Interactive 3D Helmet Preview */}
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
            <div className="helmet-container-box">
              {/* Base Helmet Image */}
              <img
                src="/helmet-base.png"
                alt="Safe Era Helmet Base"
                className="helmet-base-img"
              />

              {/* Earned Stickers Applied At Fixed Locations */}
              {celebrationMessage && (
                <div className="celebration-toast">
                  <span>{celebrationMessage}</span>
                </div>
              )}

              {STICKER_CATALOG.map((stk) => {
                const isEarned = normalizedEarnedKeys.includes(stk.key);
                if (!isEarned) return null;

                const pos = HELMET_STICKER_POSITIONS[stk.key] || { left: '50%', top: '50%', label: 'Center' };
                const asset = stk.assetPath || stickerAssets[stk.key];
                const isJustEarned = stk.key === justEarnedKey;

                return (
                  <div
                    key={stk.id}
                    className={`helmet-applied-sticker ${isJustEarned ? 'just-earned' : ''}`}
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

          {/* Right Column: Skills Recognition & Training Simulator */}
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
                {CAREER_LEVELS.map((lvl, index) => {
                  const isCurrent = currentCareerLevel.title === lvl.title;
                  const isCompleted = earnedCount > lvl.max;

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
                          {lvl.badge} • Requires {lvl.min} - {lvl.max} stickers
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

            {/* Course Completion & Sticker Placement Simulator */}
            <div className="passport-simulator-box">
              <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#FFFFFF' }}>
                Interactive Training Completion Simulator:
              </div>
              <div style={{ fontSize: '0.6875rem', color: '#94A3B8' }}>
                Click any competency below to simulate course completion and apply sticker to helmet:
              </div>

              <div className="passport-sim-chips">
                {STICKER_CATALOG.map((stk) => {
                  const isEarned = normalizedEarnedKeys.includes(stk.key);
                  return (
                    <button
                      key={stk.key}
                      type="button"
                      onClick={() => handleToggleSticker(stk.key)}
                      className={`passport-sim-chip ${isEarned ? 'earned' : ''}`}
                    >
                      <span>{isEarned ? '✓' : '+'}</span>
                      <span>{stk.name}</span>
                    </button>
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
