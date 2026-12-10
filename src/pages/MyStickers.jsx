import React, { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, onAuthStateChanged } from '../lib/firebase';
import { STICKER_CATALOG, stickerAssets, normalizeEarnedStickerKeys } from '../services/stickerAssetService';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import { resolveMemberIdFromFirestore, sanitizeMemberId } from '../utils/memberDirectory';
import '../styles/myStickers.css';

export default function MyStickers({
  memberId,
  onNavigate = (path) => {
    if (typeof window !== 'undefined') window.location.href = path;
  },
}) {
  const explicitMemberId = (() => {
    if (typeof window !== 'undefined') {
      const pathMatch = window.location.pathname.match(/\/my-stickers\/([a-zA-Z0-9_\-]+)/i);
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
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'earned' | 'locked'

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
        console.warn('Firestore stickers query notice:', err);
        setEarnedKeys([]);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [cleanMemberId, authChecked]);

  // Metrics calculation
  const normalizedEarnedKeys = normalizeEarnedStickerKeys(earnedKeys);
  const totalStickers = STICKER_CATALOG.length; // 9
  const earnedCount = normalizedEarnedKeys.length;
  const progressPercent = Math.round((earnedCount / totalStickers) * 100);
  const unifiedLevel = resolveMembershipLevelFromStickers(earnedCount);

  const earnedList = STICKER_CATALOG.filter((s) => normalizedEarnedKeys.includes(s.key));
  const lockedList = STICKER_CATALOG.filter((s) => !normalizedEarnedKeys.includes(s.key));

  const displayList =
    activeTab === 'earned'
      ? earnedList
      : activeTab === 'locked'
      ? lockedList
      : STICKER_CATALOG;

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
    <div dir="ltr" className="my-stickers-page">
      {/* Top Header */}
      <header className="stickers-header">
        <div className="stickers-header-inner">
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
              style={{ width: '2rem', height: '2rem', borderRadius: '0.375rem', objectFit: 'cover' }}
            />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#0F172A' }}>
                Safe Era Skills Passport
              </div>
              <div style={{ fontSize: '0.6875rem', color: '#64748B' }}>
                Field Safety Stickers Registry
              </div>
            </div>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <button
              type="button"
              onClick={() =>
                handleNavigate(
                  cleanMemberId
                    ? `/skill-passport/${encodeURIComponent(cleanMemberId)}`
                    : '/skill-passport'
                )
              }
              className="btn-cert-primary"
              style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem' }}
            >
              <span>🪖</span>
              <span>View Helmet Passport</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('/')}
              className="btn-cert-secondary"
              style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem' }}
            >
              Home
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="stickers-main">
        {!cleanMemberId && authChecked && (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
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
              <div style={{ fontSize: '0.9375rem', fontWeight: 800, color: '#0F172A' }}>
                No Active Member Profile Selected
              </div>
              <div style={{ fontSize: '0.8125rem', color: '#475569', marginTop: '0.25rem' }}>
                Sign in with your Safe Era account or open your member dashboard to view your verified safety stickers.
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

        {/* Progress Summary Card */}
        <div className="stickers-progress-card">
          <div className="stickers-progress-header">
            <div>
              <h1 className="stickers-progress-title">My Safety Skills Stickers</h1>
              <div className="stickers-progress-sub">
                Professional competencies verified and accredited on industrial work sites.
              </div>
            </div>
            <div className="stickers-member-tag">
              Member: {cleanMemberId || 'Sign In Required'} · {unifiedLevel.title}
            </div>
          </div>

          {/* Big Metrics Stats */}
          <div className="stickers-stats-grid">
            <div className="stickers-stat-box">
              <div className="stickers-stat-label">Skills Earned</div>
              <div className="stickers-stat-value">
                {earnedCount} / {totalStickers}
              </div>
            </div>

            <div className="stickers-stat-box">
              <div className="stickers-stat-label">Completion Progress</div>
              <div className="stickers-stat-value">{progressPercent}%</div>
            </div>

            <div className="stickers-stat-box">
              <div className="stickers-stat-label">Locked Stickers</div>
              <div className="stickers-stat-value">{totalStickers - earnedCount}</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div className="stickers-bar-outer">
              <div
                className="stickers-bar-inner"
                style={{ width: `${Math.max(4, progressPercent)}%` }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.75rem',
                color: '#A7F3D0',
                fontWeight: 700,
              }}
            >
              <span>{earnedCount} Competencies Certified</span>
              <span>{progressPercent}% Complete</span>
            </div>
          </div>
        </div>

        {/* Filter Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div className="stickers-section-title">
            <span>🛡️</span>
            <span>Accredited Stickers Registry ({displayList.length})</span>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '0.375rem',
              backgroundColor: '#E2E8F0',
              padding: '0.25rem',
              borderRadius: '0.625rem',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              style={{
                padding: '0.375rem 0.875rem',
                borderRadius: '0.5rem',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.8125rem',
                backgroundColor: activeTab === 'all' ? '#FFFFFF' : 'transparent',
                color: activeTab === 'all' ? '#0F172A' : '#64748B',
                boxShadow: activeTab === 'all' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              All ({totalStickers})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('earned')}
              style={{
                padding: '0.375rem 0.875rem',
                borderRadius: '0.5rem',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.8125rem',
                backgroundColor: activeTab === 'earned' ? '#FFFFFF' : 'transparent',
                color: activeTab === 'earned' ? '#064E3B' : '#64748B',
                boxShadow: activeTab === 'earned' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              Earned ({earnedCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('locked')}
              style={{
                padding: '0.375rem 0.875rem',
                borderRadius: '0.5rem',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.8125rem',
                backgroundColor: activeTab === 'locked' ? '#FFFFFF' : 'transparent',
                color: activeTab === 'locked' ? '#991B1B' : '#64748B',
                boxShadow: activeTab === 'locked' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              Locked ({totalStickers - earnedCount})
            </button>
          </div>
        </div>

        {/* Sticker Cards Grid */}
        <div className="stickers-grid">
          {displayList.map((stk) => {
            const isEarned = normalizedEarnedKeys.includes(stk.key);
            const assetPath = stk.assetPath || stickerAssets[stk.key] || '/stickers/general-safety.png';

            return (
              <div
                key={stk.id}
                data-testid="sticker-card"
                className={`sticker-card ${isEarned ? 'earned' : 'locked'}`}
              >
                <div className="sticker-img-frame">
                  {/* Uploaded sticker asset only */}
                  <img
                    src={assetPath}
                    alt={stk.name}
                    className="sticker-img"
                  />
                  {!isEarned && (
                    <div className="sticker-lock-badge" title="Complete course to unlock">
                      🔒
                    </div>
                  )}
                </div>

                <div className="sticker-info">
                  <div className="sticker-name">{stk.name}</div>
                  <div className="sticker-sub">{stk.arabicName}</div>
                  <div style={{ fontSize: '0.6875rem', color: '#94A3B8', fontFamily: 'monospace' }}>
                    {stk.code} • {stk.category}
                  </div>

                  <div>
                    <span className={`sticker-badge-tag ${isEarned ? 'earned' : 'locked'}`}>
                      {isEarned ? '✓ EARNED' : '🔒 LOCKED'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
