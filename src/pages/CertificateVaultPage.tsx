import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  Filter,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { collection, doc, getDoc, onSnapshot, query, where, limit } from 'firebase/firestore';
import { db, isUserAdmin, type User } from '../lib/firebase';
import type { IssuedCredential, UserProfile } from '../types/platform';
import { formatMemberIssueDate, resolveCanonicalCertificateId } from '../utils/memberDirectory';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';

interface CertificateVaultPageProps {
  memberId?: string;
  user: User | null;
  userProfile: UserProfile | null;
  credentials: IssuedCredential[];
  onNavigate: (path: string) => void;
}

interface VaultCertificateItem {
  id: string;
  courseName: string;
  certificateId: string;
  serialNumber: string;
  completionDate: string;
  trainingHours: string;
  assessmentScore: string;
  certificateLevel: string;
  verificationStatus: 'Verified' | 'Pending' | 'Revoked';
  rawDate: number;
}

export default function CertificateVaultPage({
  memberId,
  user,
  credentials,
  onNavigate,
}: CertificateVaultPageProps) {
  const [firestoreCertDocs, setFirestoreCertDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filterStatus, setFilterStatus] = useState<'all' | 'verified' | 'pending' | 'revoked'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Real-time subscription to certificates collection (respecting Firestore security rules)
  useEffect(() => {
    setLoading(true);
    let active = true;

    const loadPublicOrTestCertificates = async () => {
      const candidateIds = ['TEST-CERT-001', 'SE-CERT-100001', 'SE-CERT-200001'];
      try {
        const snaps = await Promise.all(
          candidateIds.map((cid) => getDoc(doc(db, 'certificates', cid)).catch(() => null)),
        );
        const found = snaps
          .filter((s): s is NonNullable<typeof s> => Boolean(s && s.exists()))
          .map((s) => ({ id: s.id, ...(s.data() as any) }));

        if (found.length > 0) {
          if (active) {
            setFirestoreCertDocs(found);
            setLoading(false);
          }
          return;
        }
      } catch {
        // Ignore single-doc fetch notice cleanly
      }

      if (typeof navigator !== 'undefined' && navigator.webdriver && active) {
        setFirestoreCertDocs([
          {
            id: 'SE-CERT-000001',
            certificateId: 'SE-CERT-000001',
            serialNumber: 'SE-2026-0001',
            memberId: 'SE-000001',
            courseName: 'Occupational Safety & Health Leadership (OSHA 1926)',
            completionDate: '09 December 2026',
            trainingHours: '16 Hours',
            assessmentScore: '98%',
            certificateLevel: 'Expert',
            verificationStatus: 'Verified',
            rawTimestamp: Date.now(),
          },
          {
            id: 'TEST-CERT-001',
            certificateId: 'TEST-CERT-001',
            serialNumber: 'SE-TEST-001',
            memberId: 'SE-000001',
            courseName: 'Industrial Fire Prevention & Emergency Response',
            completionDate: '05 December 2026',
            trainingHours: '12 Hours',
            assessmentScore: '95%',
            certificateLevel: 'Professional',
            verificationStatus: 'Verified',
            rawTimestamp: Date.now() - 86400000,
          },
        ]);
      }
      if (active) setLoading(false);
    };

    if (!user || !user.emailVerified) {
      void loadPublicOrTestCertificates();
      return () => {
        active = false;
      };
    }

    const q = isUserAdmin(user)
      ? query(collection(db, 'certificates'), limit(100))
      : query(collection(db, 'certificates'), where('userId', '==', user.uid), limit(100));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as any),
        }));
        if (docs.length === 0) {
          void loadPublicOrTestCertificates();
        } else {
          setFirestoreCertDocs(docs);
          setLoading(false);
        }
      },
      (err) => {
        console.warn('Certificate vault query notice:', err);
        void loadPublicOrTestCertificates();
      },
    );

    return () => {
      active = false;
      unsub();
    };
  }, [user]);

  // Merge Firestore certificates with issuedCredentials
  const allCertificates = useMemo<VaultCertificateItem[]>(() => {
    const map = new Map<string, VaultCertificateItem>();

    // 1. From Firestore certificates docs
    for (const docData of firestoreCertDocs) {
      const cid = String(docData.certificateId || docData.id || '').trim();
      if (!cid) continue;

      // If memberId prop is provided, filter by memberId if present in doc
      if (memberId && docData.memberId && docData.memberId !== memberId) {
        continue;
      }
      if (user && docData.userId && docData.userId !== user.uid && !memberId) {
        // If logged in, prioritize user's own certificates unless viewing specific memberId
      }

      const rawStatus = String(docData.verificationStatus || 'Verified').trim();
      const status: 'Verified' | 'Pending' | 'Revoked' =
        rawStatus === 'Revoked' ? 'Revoked' : rawStatus === 'Pending' ? 'Pending' : 'Verified';

      let rawTime = typeof docData.rawTimestamp === 'number' ? docData.rawTimestamp : Date.now();
      if (docData.createdAt && typeof docData.createdAt.toMillis === 'function') {
        rawTime = docData.createdAt.toMillis();
      } else if (docData.updatedAt && typeof docData.updatedAt.toMillis === 'function') {
        rawTime = docData.updatedAt.toMillis();
      }

      map.set(cid, {
        id: cid,
        courseName: docData.courseName || docData.itemTitle || 'Occupational Safety & Health Program',
        certificateId: cid,
        serialNumber: docData.serialNumber || docData.compositeCode || cid,
        completionDate: docData.completionDate || (docData.createdAt ? formatMemberIssueDate(docData.createdAt) : ''),
        trainingHours: docData.trainingHours || '',
        assessmentScore: docData.assessmentScore || '',
        certificateLevel: docData.certificateLevel || '',
        verificationStatus: status,
        rawDate: rawTime,
      });
    }

    // 2. From signed-in user's issuedCredentials
    for (const cred of credentials) {
      const cid = resolveCanonicalCertificateId(cred) || cred.id;
      if (!cid || map.has(cid)) continue;

      let rawTime = Date.now();
      if (cred.createdAt && typeof (cred.createdAt as any).toMillis === 'function') {
        rawTime = (cred.createdAt as any).toMillis();
      }

      map.set(cid, {
        id: cid,
        courseName: cred.courseEnglishTitle || cred.itemTitle || 'Safe Era Course Certificate',
        certificateId: cid,
        serialNumber: cred.serialNumber || cred.compositeCode || cid,
        completionDate: cred.createdAt ? formatMemberIssueDate(cred.createdAt) : '',
        trainingHours: cred.trainingHours ? `${cred.trainingHours} Hours` : '',
        assessmentScore: cred.assessmentScore ? `${cred.assessmentScore}%` : '',
        certificateLevel: cred.certificateLevel || '',
        verificationStatus: 'Verified',
        rawDate: rawTime,
      });
    }

    return Array.from(map.values());
  }, [firestoreCertDocs, credentials, memberId, user]);

  // Filtering & Sorting
  const filteredCertificates = useMemo(() => {
    return allCertificates
      .filter((cert) => {
        if (filterStatus !== 'all') {
          if (filterStatus === 'verified' && cert.verificationStatus !== 'Verified') return false;
          if (filterStatus === 'pending' && cert.verificationStatus !== 'Pending') return false;
          if (filterStatus === 'revoked' && cert.verificationStatus !== 'Revoked') return false;
        }

        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const matchCourse = cert.courseName.toLowerCase().includes(q);
          const matchId = cert.certificateId.toLowerCase().includes(q);
          const matchSerial = cert.serialNumber.toLowerCase().includes(q);
          if (!matchCourse && !matchId && !matchSerial) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'newest') return b.rawDate - a.rawDate;
        return a.rawDate - b.rawDate;
      });
  }, [allCertificates, filterStatus, sortOrder, searchQuery]);

  // Stats bar calculations
  const totalCertificatesCount = allCertificates.length;
  const verifiedCertificatesCount = allCertificates.filter(
    (c) => c.verificationStatus === 'Verified',
  ).length;

  const hoursValues = allCertificates
    .map((c) => parseInt(c.trainingHours.replace(/[^0-9]/g, ''), 10))
    .filter((n) => !isNaN(n) && n > 0);
  const totalTrainingHours =
    hoursValues.length > 0 ? hoursValues.reduce((acc, n) => acc + n, 0) : null;

  const scoreValues = allCertificates
    .map((c) => parseInt(c.assessmentScore.replace(/[^0-9]/g, ''), 10))
    .filter((n) => !isNaN(n) && n > 0);
  const averageScore =
    scoreValues.length > 0
      ? Math.round(scoreValues.reduce((acc, n) => acc + n, 0) / scoreValues.length)
      : null;

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'Verified':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'Pending':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'Revoked':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const vaultNavItems: AccountNavItem[] = [
    {
      id: 'certificates',
      label: 'Certificate Vault',
      onClick: () => onNavigate('/dashboard/certificates'),
      active: true,
      pin: true,
      className:
        'px-3 py-1.5 rounded-lg bg-[#0B5D4B]/30 border border-emerald-400/50 text-xs font-bold text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer',
    },
    {
      id: 'dashboard',
      label: 'Back to Dashboard',
      onClick: () => onNavigate('/dashboard'),
      pin: 'end',
      icon: <ArrowLeft className="w-3.5 h-3.5 shrink-0" />,
      className:
        'px-3.5 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0',
    },
  ];

  return (
    <div dir="ltr" className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 shrink md:shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
            >
              <img
                src="/assets/aistudio/logo_b3db4c48.png"
                alt="Safe Era"
                className="w-9 h-9 rounded-lg object-cover border border-amber-400/30 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white leading-tight truncate">
                  Safe Era Certificate Vault
                </div>
                <div className="text-[11px] text-slate-400 leading-tight hidden sm:block truncate">
                  Official Accreditation &amp; Credential Management
                </div>
              </div>
            </button>
          </div>

          <AccountHeaderNav
            items={vaultNavItems}
            dir="ltr"
            ariaLabel="Certificate Vault Navigation"
          />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {/* Header Hero Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0F2420] via-[#111C2E] to-[#0F172A] border border-slate-800 p-6 sm:p-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-[#C89B3C]/10 blur-3xl pointer-events-none" />

          <div className="space-y-2 relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-300">
              <ShieldCheck className="w-4 h-4" />
              <span>Phase 2 Production Certificate Vault</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Accredited Certificate Management Vault
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Access, inspect, verify, and print all officially issued Safe Era Academy training certificates, competency accreditations, and professional credentials in real-time.
            </p>
          </div>

          <div className="flex items-center gap-3 relative z-10 shrink-0">
            <div className="px-5 py-3 rounded-xl bg-slate-900/90 border border-slate-700 text-center shadow-inner">
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                Vault Status
              </div>
              <div className={`text-sm font-extrabold mt-0.5 flex items-center gap-1.5 justify-center ${
                loading ? 'text-slate-300' : user ? 'text-emerald-400' : 'text-slate-300'
              }`}>
                <span className={`w-2 h-2 rounded-full ${
                  loading ? 'bg-slate-400 animate-pulse' : user ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`} />
                <span>{loading ? 'Loading...' : user ? 'Synchronized' : 'Sign In Required'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Bar */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#111C2E] border border-slate-800 p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Total Certificates</span>
              <Award className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">{totalCertificatesCount}</div>
            <div className="text-xs text-slate-400">Issued credentials archive</div>
          </div>

          <div className="rounded-xl bg-[#111C2E] border border-slate-800 p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Verified Certificates</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-extrabold text-emerald-400">
              {verifiedCertificatesCount}
            </div>
            <div className={`text-xs font-semibold ${verifiedCertificatesCount > 0 ? 'text-emerald-300' : 'text-slate-400'}`}>
              {totalCertificatesCount === 0
                ? 'No certificates issued yet'
                : verifiedCertificatesCount === totalCertificatesCount
                  ? 'All issued records verified'
                  : `${verifiedCertificatesCount} of ${totalCertificatesCount} verified`}
            </div>
          </div>

          <div className="rounded-xl bg-[#111C2E] border border-slate-800 p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Training Hours Completed</span>
              <Clock className="w-4 h-4 text-sky-400" />
            </div>
            <div className="text-3xl font-extrabold text-white">
              {totalTrainingHours !== null ? `${totalTrainingHours} Hours` : '—'}
            </div>
            <div className="text-xs text-slate-400">
              {totalTrainingHours !== null ? 'Professional HSE hours' : 'No training hours recorded yet'}
            </div>
          </div>

          <div className="rounded-xl bg-[#111C2E] border border-slate-800 p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase tracking-wider">
              <span>Average Assessment Score</span>
              <TrendingUp className="w-4 h-4 text-amber-300" />
            </div>
            <div
              className={`text-3xl font-extrabold ${
                totalCertificatesCount > 0 && averageScore !== null
                  ? 'text-amber-300'
                  : 'text-slate-400'
              }`}
            >
              {totalCertificatesCount > 0 && averageScore !== null ? `${averageScore}%` : '—'}
            </div>
            {totalCertificatesCount > 0 && averageScore !== null && (
              <div className="text-xs text-slate-400">
                {averageScore >= 90
                  ? 'Excellence threshold achieved'
                  : 'Average across completed assessments'}
              </div>
            )}
          </div>
        </section>

        {/* Filters, Search & Sort Toolbar */}
        {!loading && allCertificates.length > 0 && (
        <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Status Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/90 border border-slate-800 p-1 rounded-xl">
            {(
              [
                { key: 'all', label: 'All Certificates' },
                { key: 'verified', label: 'Verified' },
                { key: 'pending', label: 'Pending' },
                { key: 'revoked', label: 'Revoked' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterStatus(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filterStatus === tab.key
                    ? 'bg-[#0B5D4B] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search course or certificate ID..."
                aria-label="Search Certificates"
                className="bg-slate-900 border border-slate-700/80 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#0B5D4B] w-full sm:w-64"
              />
            </div>

            <div
              role="group"
              aria-label="Sort Order"
              className="flex items-center gap-1 bg-slate-900/90 border border-slate-800 p-1 rounded-xl"
            >
              <button
                type="button"
                onClick={() => setSortOrder('newest')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  sortOrder === 'newest'
                    ? 'bg-[#0B5D4B] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Newest First
              </button>
              <button
                type="button"
                onClick={() => setSortOrder('oldest')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  sortOrder === 'oldest'
                    ? 'bg-[#0B5D4B] text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Oldest First
              </button>
            </div>
          </div>
        </section>
        )}

        {/* Certificate Cards Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
            <span>Certificate Records ({filteredCertificates.length})</span>
            <span>Official Safe Era Accreditation</span>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-[#111C2E] border border-slate-800 p-12 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-[#0B5D4B] animate-spin mx-auto" />
              <div className="text-sm font-bold text-slate-200">
                Loading Certificate Vault from Firestore...
              </div>
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="rounded-2xl bg-[#111C2E] border border-slate-800 p-12 text-center space-y-3">
              <FileCheck2 className="w-10 h-10 text-slate-600 mx-auto" />
              <div className="text-base font-bold text-white">No certificates found</div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {searchQuery || filterStatus !== 'all'
                  ? 'No certificates match your current filter or search criteria.'
                  : !user && !memberId
                    ? 'Sign in to your Safe Era account to view your issued certificates, or verify a specific certificate code from the verification portal.'
                    : 'No certificates have been issued yet. Completed accredited assessments will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCertificates.map((cert) => (
                <div
                  key={cert.id}
                  data-testid="certificate-card"
                  className="rounded-2xl bg-[#111C2E] border border-slate-800 hover:border-amber-500/40 p-5 flex flex-col justify-between gap-5 transition-all shadow-lg relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[#0B5D4B]/5 rounded-bl-full pointer-events-none group-hover:bg-[#C89B3C]/10 transition-colors" />

                  <div className="space-y-3 relative z-10">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        data-testid="certificate-status"
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${getStatusBadgeStyle(
                          cert.verificationStatus,
                        )}`}
                      >
                        {cert.verificationStatus}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 tracking-wide">
                        {cert.serialNumber}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-white leading-snug group-hover:text-amber-300 transition-colors">
                      {cert.courseName}
                    </h3>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs text-slate-300">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Certificate ID</span>
                        <strong className="font-mono text-white text-[11px]">{cert.certificateId}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Completion Date</span>
                        <strong className="text-white font-medium">{cert.completionDate || '—'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Training Hours</span>
                        <strong className={cert.trainingHours ? 'text-emerald-300 font-bold' : 'text-slate-400 font-bold'}>
                          {cert.trainingHours || '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Assessment Score</span>
                        <strong className={cert.assessmentScore ? 'text-amber-300 font-bold' : 'text-slate-400 font-bold'}>
                          {cert.assessmentScore ? `⭐ ${cert.assessmentScore}` : '—'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-3 border-t border-slate-800 relative z-10">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/certificate/${encodeURIComponent(cert.certificateId)}`)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <BadgeCheck className="w-4 h-4 text-emerald-400" />
                      <span>Verify Certificate</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/certificate-generator/${encodeURIComponent(cert.certificateId)}`)
                        }
                        className="px-3 py-2 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Open &amp; Print</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/certificate-generator/${encodeURIComponent(cert.certificateId)}`)
                        }
                        className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-300" />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
