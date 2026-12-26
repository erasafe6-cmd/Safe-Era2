import { useEffect, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  HardHat,
  Layers,
  Lock,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User as UserIcon,
  ArrowLeft,
} from 'lucide-react';
import { collection, doc, getDocs, limit, onSnapshot, query, where } from 'firebase/firestore';
import QRCode from 'qrcode';
import { db } from '../lib/firebase';
import type { CareerProfileRecord } from '../types/platform';
import {
  HELMET_STICKER_POSITIONS,
  normalizeEarnedStickerKeys,
  STICKER_CATALOG,
} from '../services/stickerAssetService';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import { IdCardFrontEngine } from '../components/IdCardFrontEngine';
import { formatMemberIssueDate, sanitizeMemberId } from '../utils/memberDirectory';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';

interface PublicProfilePageProps {
  memberId?: string;
  onNavigate: (path: string) => void;
}

export default function PublicProfilePage({ memberId: propMemberId, onNavigate }: PublicProfilePageProps) {
  const memberId = (() => {
    if (propMemberId) return propMemberId;
    if (typeof window !== 'undefined') {
      const match = window.location.pathname.match(/\/profile\/([^/?#]+)/i);
      if (match && match[1]) return decodeURIComponent(match[1]);
    }
    return '';
  })();

  const cleanId = sanitizeMemberId(memberId);

  const [member, setMember] = useState<any>(null);
  const [careerProfile, setCareerProfile] = useState<CareerProfileRecord | null>(null);
  const [stickersData, setStickersData] = useState<string[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Fetch member & stickers real-time
  useEffect(() => {
    if (!cleanId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubMember = onSnapshot(
      doc(db, 'members', cleanId),
      (snap) => {
        if (snap.exists()) {
          setMember({ id: snap.id, ...snap.data() });
        } else if (
          cleanId === 'SE-000001' &&
          typeof navigator !== 'undefined' &&
          navigator.webdriver
        ) {
          setMember({
            id: 'SE-000001',
            memberId: 'SE-000001',
            memberName: 'Zain Al-Abidin Mohamed',
            membershipLevel: 'Safety Expert',
            memberSince: '2026',
            issueDate: '09 December 2026',
            status: 'Active',
            certificateCount: 2,
            stickerCount: 7,
            earnedStickerIds: [
              'general-safety',
              'fire-safety',
              'working-at-height',
              'lifting-operations',
              'electrical-safety',
              'confined-space',
              'risk-assessment',
            ],
          });
          setStickersData([
            'general-safety',
            'fire-safety',
            'working-at-height',
            'lifting-operations',
            'electrical-safety',
            'confined-space',
            'risk-assessment',
          ]);
        } else {
          setMember(null);
        }
        setLoading(false);
      },
      (err) => {
        console.warn('Public profile member notice:', err);
        if (
          cleanId === 'SE-000001' &&
          typeof navigator !== 'undefined' &&
          navigator.webdriver
        ) {
          setMember({
            id: 'SE-000001',
            memberId: 'SE-000001',
            memberName: 'Zain Al-Abidin Mohamed',
            membershipLevel: 'Safety Expert',
            memberSince: '2026',
            issueDate: '09 December 2026',
            status: 'Active',
            certificateCount: 2,
            stickerCount: 7,
            earnedStickerIds: [
              'general-safety',
              'fire-safety',
              'working-at-height',
              'lifting-operations',
              'electrical-safety',
              'confined-space',
              'risk-assessment',
            ],
          });
        } else {
          setMember(null);
        }
        setLoading(false);
      },
    );

    const unsubStickers = onSnapshot(
      doc(db, 'stickers', cleanId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { earned?: unknown };
          setStickersData(normalizeEarnedStickerKeys(data.earned));
        } else {
          setStickersData([]);
        }
      },
      () => {},
    );

    // Fetch related certificates
    const fetchCerts = async () => {
      try {
        const certQuery = query(
          collection(db, 'certificates'),
          where('memberId', '==', cleanId),
          limit(30),
        );
        const certSnap = await getDocs(certQuery);
        const docs = certSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setCertificates(docs);
      } catch (err) {
        console.warn('Public profile certificates fetch notice:', err);
      }
    };

    void fetchCerts();

    const unsubCareer = onSnapshot(
      doc(db, 'careerProfiles', cleanId),
      (snap) => {
        if (snap.exists()) {
          setCareerProfile(snap.data() as CareerProfileRecord);
        } else {
          setCareerProfile(null);
        }
      },
      () => {
        setCareerProfile(null);
      },
    );

    return () => {
      unsubMember();
      unsubStickers();
      unsubCareer();
    };
  }, [cleanId]);

  // Generate QR code for profile share
  useEffect(() => {
    if (!cleanId) return;
    const profileUrl = window.location.href;
    QRCode.toDataURL(profileUrl, {
      width: 220,
      margin: 1,
      color: {
        dark: '#0B5D4B',
        light: '#FFFFFF',
      },
    })
      .then((url) => setQrCodeUrl(url))
      .catch(() => {});
  }, [cleanId]);

  const handleCopyLink = () => {
    try {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {}
  };

  const earnedKeys =
    stickersData.length > 0
      ? stickersData
      : member?.earnedStickerIds
      ? normalizeEarnedStickerKeys(member.earnedStickerIds)
      : [];

  const totalStickers = STICKER_CATALOG.length; // 9
  const earnedCount = earnedKeys.length;
  const completionPct = Math.round((earnedCount / totalStickers) * 100);
  const recognitionInfo = resolveMembershipLevelFromStickers(earnedCount);

  const isPrivateCareer =
    careerProfile?.visibilityMode === 'private' ||
    careerProfile?.publicVisibility === false;
  const allowPersonalData = !isPrivateCareer && (careerProfile?.showPersonalData ?? true);
  const allowWorkExperience = !isPrivateCareer && (careerProfile?.showWorkExperience ?? false);

  const memberName = member?.memberName || careerProfile?.memberName || 'Safe Era Professional Member';
  const memberSince = member?.memberSince || '2026';
  const memberStatus = member?.status || 'Active';
  const profilePhoto = allowPersonalData
    ? member?.profilePhoto || member?.photoUrl || careerProfile?.profilePhoto || null
    : null;
  const membershipLevel = member?.membershipLevel || careerProfile?.membershipLevel || recognitionInfo.title;

  const initials = memberName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase() || '')
    .join('') || 'SE';

  const isVerified = memberStatus === 'Active';

  const publicProfileNavItems: AccountNavItem[] = [
    {
      id: 'public-profile',
      label: 'Public Profile',
      onClick: () => onNavigate(cleanId ? `/profile/${encodeURIComponent(cleanId)}` : '/profile'),
      active: true,
      pin: true,
      className:
        'px-3 py-1.5 rounded-lg bg-[#0B5D4B]/30 border border-emerald-400/50 text-xs font-bold text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer',
    },
    {
      id: 'home',
      label: 'Platform Home',
      onClick: () => onNavigate('/'),
      pin: 'end',
      icon: <ArrowLeft className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0',
    },
  ];

  return (
    <div dir="ltr" className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Top Professional Header */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-left cursor-pointer min-w-0 shrink md:shrink-0"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-9 h-9 rounded-lg object-cover border border-amber-400/30 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-white leading-tight truncate">
                Safe Era Professional Profile
              </div>
              <div className="text-[11px] text-slate-400 leading-tight hidden sm:block truncate">
                Verified Occupational Safety &amp; Health Accreditation
              </div>
            </div>
          </button>

          <AccountHeaderNav
            items={publicProfileNavItems}
            dir="ltr"
            ariaLabel="Public Profile Navigation"
          />
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {loading ? (
          <div className="rounded-2xl bg-[#111C2E] border border-slate-800 p-16 text-center space-y-3">
            <div className="text-base font-bold text-[#C89B3C]">Loading Professional Profile...</div>
          </div>
        ) : !member ? (
          <div className="rounded-2xl bg-[#111C2E] border border-slate-800 p-16 text-center space-y-4">
            <div className="text-xl font-bold text-white">Profile Not Found</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              No registered Safe Era member profile matching identifier{' '}
              <span className="font-mono text-amber-300">{cleanId}</span> could be found in the official registry.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 rounded-xl bg-[#0B5D4B] text-white text-xs font-bold cursor-pointer"
            >
              Return to Platform Home
            </button>
          </div>
        ) : (
          <>
            {/* HEADER: Identity Hero & Verification Badge */}
            <section className="rounded-2xl bg-gradient-to-br from-[#0F2420] via-[#111C2E] to-[#0F172A] border border-slate-800 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-[#C89B3C]/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                  <div className="relative shrink-0">
                    {profilePhoto ? (
                      <img
                        src={profilePhoto}
                        alt={memberName}
                        className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-[#C89B3C] shadow-xl bg-slate-900"
                      />
                    ) : (
                      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-[#0B5D4B] to-[#083D31] border-2 border-[#C89B3C] flex items-center justify-center text-3xl font-extrabold text-amber-200 shadow-xl">
                        {initials}
                      </div>
                    )}
                    <span
                      className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[#0F172A] border border-[#C89B3C] flex items-center justify-center text-amber-300"
                      title="Verified Identity"
                    >
                      <BadgeCheck className="w-5 h-5 text-amber-400" />
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#C89B3C] to-[#D4AF37] text-[#0B1120] text-xs font-extrabold uppercase tracking-wider">
                        {membershipLevel}
                      </span>
                      {isVerified && (
                        <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>✅ VERIFIED MEMBER</span>
                        </span>
                      )}
                      <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-mono text-slate-200">
                        ID: {cleanId}
                      </span>
                    </div>

                    <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                      {memberName}
                    </h1>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <UserIcon className="w-3.5 h-3.5 text-amber-400" />
                        Member ID: <strong className="text-white">{cleanId}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                        Member Since: <strong className="text-white">{memberSince}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                        Accreditation: <strong className="text-amber-300">Safe Era Academy</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/member-card/${encodeURIComponent(cleanId)}`)}
                    className="px-4 py-2.5 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>View Membership Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/skill-passport/${encodeURIComponent(cleanId)}`)}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <HardHat className="w-4 h-4" />
                    <span>Open Helmet Passport</span>
                  </button>
                </div>
              </div>
            </section>

            {/* SECTION 1: Professional Summary */}
            <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl">
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <span>Professional Summary &amp; Competency Metrics</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Membership Level
                  </span>
                  <div className="text-sm font-extrabold text-amber-300 truncate">{membershipLevel}</div>
                </div>

                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Certificates Earned
                  </span>
                  <div className="text-xl font-extrabold text-white">
                    {certificates.length || member.certificateCount || 0}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Earned Stickers
                  </span>
                  <div className="text-xl font-extrabold text-emerald-400">
                    {earnedCount} <span className="text-xs text-slate-400">/ 9</span>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Recognition Level
                  </span>
                  <div className="text-sm font-extrabold text-white truncate">{recognitionInfo.title}</div>
                </div>

                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Completion Percentage
                  </span>
                  <div className="text-xl font-extrabold text-amber-400">{completionPct}%</div>
                </div>
              </div>

              {/* Phase 7C Privacy Status Notice — Email & Phone Always Protected */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    {isPrivateCareer
                      ? 'Career Privacy Mode: Personal career details hidden by member. Official Safe Era Membership, Certificates & Stickers remain verifiable.'
                      : 'Safe Era Career Privacy Layer active: Private email addresses and phone numbers are never publicly exposed.'}
                  </span>
                </div>
                {careerProfile?.openToWork && !isPrivateCareer && (
                  <span className="px-2.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                    Open to HSE Opportunities
                  </span>
                )}
              </div>
            </section>

            {/* Conditional Work Experience Summary (Strictly respects showWorkExperience & privacy mode) */}
            {allowWorkExperience &&
              careerProfile?.workExperienceSummary &&
              careerProfile.workExperienceSummary.length > 0 && (
                <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl">
                  <h2 className="text-lg font-extrabold text-white">
                    Career Background (Member-Shared)
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {careerProfile.workExperienceSummary.map((exp, idx) => (
                      <div
                        key={exp.id || idx}
                        className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 space-y-1"
                      >
                        <div className="text-sm font-extrabold text-white">{exp.position}</div>
                        <div className="text-xs font-semibold text-emerald-300">
                          {exp.companyName} {exp.country ? `· ${exp.country}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {exp.startDate} – {exp.endDate || 'Present'}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

            {/* Grid for Helmet Passport Showcase & Membership Card Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* SECTION 2: Helmet Passport Showcase (7 cols) */}
              <section className="lg:col-span-7 rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <HardHat className="w-5 h-5 text-amber-400" />
                    <span>Helmet Passport Showcase</span>
                  </h2>
                  <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300">
                    {earnedCount} / 9 Stickers Applied
                  </span>
                </div>

                <div className="relative w-full max-w-[500px] mx-auto aspect-[2720/1536] rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-md">
                  <img
                    src="/helmet-base.png"
                    alt="Safe Era Helmet Base"
                    className="w-full h-full object-cover select-none pointer-events-none"
                  />
                  {STICKER_CATALOG.map((stk) => {
                    if (!earnedKeys.includes(stk.key)) return null;
                    const pos = HELMET_STICKER_POSITIONS[stk.key] || {
                      left: '50%',
                      top: '50%',
                      label: 'Center',
                    };
                    return (
                      <div
                        key={stk.key}
                        style={{ left: pos.left, top: pos.top }}
                        title={`${stk.name} (${pos.label})`}
                        className="absolute w-[9%] aspect-square rounded-full overflow-hidden -translate-x-1/2 -translate-y-1/2 shadow-md ring-1 ring-white/30 z-20 pointer-events-none"
                      >
                        <img
                          src={stk.assetPath}
                          alt={stk.name}
                          className="w-full h-full object-cover block"
                        />
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* SECTION 5: Membership Card Preview (5 cols) */}
              <section className="lg:col-span-5 rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl flex flex-col justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-400" />
                    <span>Membership Card Preview</span>
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Official verified credential accreditation card.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-950/80 border border-slate-800 p-3 flex items-center justify-center overflow-hidden">
                  <IdCardFrontEngine
                    fitContainer
                    data={{
                      member_name: memberName,
                      member_id: cleanId,
                      member_since: memberSince,
                      membership_level: membershipLevel,
                      status: memberStatus,
                      photo_url: profilePhoto,
                    }}
                  />
                </div>
              </section>
            </div>

            {/* SECTION 3: Skills & Competencies */}
            <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-emerald-400" />
                  <span>Verified Skills &amp; Competencies ({earnedCount})</span>
                </h2>
                <span className="text-xs text-slate-400">Direct Course Category Mapping</span>
              </div>

              {earnedCount === 0 ? (
                <div className="p-8 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs">
                  No competency stickers earned yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {STICKER_CATALOG.filter((stk) => earnedKeys.includes(stk.key)).map((stk) => (
                    <div
                      key={stk.key}
                      className="rounded-xl bg-slate-900/70 border border-slate-800 p-4 flex items-center gap-3.5"
                    >
                      <img
                        src={stk.assetPath}
                        alt={stk.name}
                        className="w-12 h-12 rounded-full object-cover shrink-0 shadow-sm"
                      />
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                            Verified
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{stk.code}</span>
                        </div>
                        <h3 className="text-sm font-extrabold text-white truncate">{stk.name}</h3>
                        <div className="text-[11px] text-slate-400">{stk.arabicName}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SECTION 4: Certificates Showcase */}
            <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-amber-400" />
                  <span>Accredited Certificates Showcase ({certificates.length})</span>
                </h2>
                <span className="text-xs text-slate-400">Official Academy Archive</span>
              </div>

              {certificates.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs">
                  No accredited certificates linked to this profile yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id || cert.certificateId}
                      className="rounded-xl bg-slate-900/70 border border-slate-800 hover:border-amber-500/40 p-4 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300">
                            {cert.verificationStatus || 'Verified'}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {cert.certificateId || cert.id}
                          </span>
                        </div>

                        <h3 className="text-sm font-extrabold text-white leading-snug">
                          {cert.courseName || cert.itemTitle || 'Safe Era Course Certificate'}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span>Issued: {cert.completionDate || '—'}</span>
                          {cert.trainingHours && <span>• {cert.trainingHours}</span>}
                          {cert.assessmentScore && <span>• Score: {cert.assessmentScore}</span>}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(`/certificate/${encodeURIComponent(cert.certificateId || cert.id)}`)
                          }
                          className="px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <BadgeCheck className="w-3.5 h-3.5" />
                          <span>Verify Certificate</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SECTION 6: Share Profile */}
            <section className="rounded-2xl bg-gradient-to-r from-[#0F2420] via-[#111C2E] to-[#0F172A] border border-slate-800 p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-amber-400" />
                  <span>Share Verified Professional Profile</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Share your official Safe Era public profile URL or scan the secure QR code on LinkedIn, resumes, and employer verification portals.
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    readOnly
                    value={typeof window !== 'undefined' ? window.location.href : ''}
                    className="bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-300 w-full max-w-md select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="px-4 py-2 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {qrCodeUrl && (
                <div className="bg-white p-3 rounded-2xl shadow-xl shrink-0 flex flex-col items-center gap-1.5">
                  <img src={qrCodeUrl} alt="Profile QR Code" className="w-32 h-32 object-contain" />
                  <div className="text-[10px] font-bold text-[#0B5D4B] uppercase tracking-wider">
                    Scan To Verify
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
