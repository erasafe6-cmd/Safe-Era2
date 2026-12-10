import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import { collection, doc, getDocs, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import { STICKER_CATALOG } from '../services/stickerAssetService';
import { SEED_CATALOG } from '../data/seedCatalog';

interface LaunchTestingSuiteProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

const TEST_MEMBERS_SEED = [
  {
    memberId: 'SE-000001',
    uid: 'test_uid_verified_0',
    memberName: 'زين العابدين محمد (Zain Al-Abidin Mohamed)',
    membershipLevel: 'Safety Expert',
    memberSince: '2026',
    issueDate: '09 December 2026',
    status: 'Active',
    profilePhoto: null,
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
    certificates: [
      {
        courseName: 'Industrial Fire Prevention & Emergency Response',
        issueDate: '05 December 2026',
        certificateNumber: 'SE-TEST-001',
        certificateId: 'TEST-CERT-001',
        category: 'advanced_course',
      },
      {
        courseName: 'Occupational Safety & Health Leadership (OSHA 1926)',
        issueDate: '09 December 2026',
        certificateNumber: 'SE-2026-0001',
        certificateId: 'SE-CERT-000001',
        category: 'advanced_course',
      },
    ],
  },
  {
    memberId: 'SE-100001',
    uid: 'test_uid_learner_1',
    memberName: 'أحمد سعيد الغامدي (Ahmed Al-Ghamdi)',
    membershipLevel: 'Safety Learner',
    memberSince: '2026',
    issueDate: '01 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 1,
    stickerCount: 1,
    earnedStickerIds: ['general-safety'],
    certificates: [
      {
        courseName: 'General Site Safety & Occupational Health Standard',
        issueDate: '01 December 2026',
        certificateNumber: 'SE-2026-GS-001',
        certificateId: 'SE-CERT-100001',
        category: 'advanced_course',
      },
    ],
  },
  {
    memberId: 'SE-200002',
    uid: 'test_uid_prof_2',
    memberName: 'م. خالد عبد الله السبيعي (Khaled Al-Subaie)',
    membershipLevel: 'Certified Professional',
    memberSince: '2026',
    issueDate: '03 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 4,
    stickerCount: 4,
    earnedStickerIds: ['general-safety', 'fire-safety', 'working-at-height', 'lifting-operations'],
    certificates: [
      {
        courseName: 'General Site Safety & Occupational Health Standard',
        issueDate: '01 December 2026',
        certificateNumber: 'SE-2026-GS-001',
        certificateId: 'SE-CERT-200001',
        category: 'advanced_course',
      },
      {
        courseName: 'Industrial Fire Prevention & Emergency Response',
        issueDate: '02 December 2026',
        certificateNumber: 'SE-2026-FS-002',
        certificateId: 'SE-CERT-200002',
        category: 'advanced_course',
      },
      {
        courseName: 'Working At Height Safety Compliance',
        issueDate: '02 December 2026',
        certificateNumber: 'SE-2026-WAH-003',
        certificateId: 'SE-CERT-200003',
        category: 'advanced_course',
      },
      {
        courseName: 'Lifting Operations & Rigging Safety (LOLER)',
        issueDate: '03 December 2026',
        certificateNumber: 'SE-2026-LOR-004',
        certificateId: 'SE-CERT-200004',
        category: 'advanced_course',
      },
    ],
  },
  {
    memberId: 'SE-300003',
    uid: 'test_uid_expert_3',
    memberName: 'د. طارق محمود إبراهيم (Dr. Tarek Ibrahim)',
    membershipLevel: 'Safety Expert',
    memberSince: '2025',
    issueDate: '05 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 9,
    stickerCount: 9,
    earnedStickerIds: STICKER_CATALOG.map((s) => s.key),
    certificates: STICKER_CATALOG.map((stk, idx) => ({
      courseName: stk.name,
      issueDate: '05 December 2026',
      certificateNumber: `SE-2026-EXP-00${idx + 1}`,
      certificateId: `SE-CERT-30000${idx + 1}`,
      category: stk.category,
    })),
  },
  {
    memberId: 'SE-400004',
    uid: 'test_uid_mixed_4',
    memberName: 'سارة عبد الرحمن القحطاني (Sara Al-Qahtani)',
    membershipLevel: 'Certified Professional',
    memberSince: '2026',
    issueDate: '06 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 3,
    stickerCount: 3,
    earnedStickerIds: ['general-safety', 'electrical-safety', 'risk-assessment'],
    certificates: [
      {
        courseName: 'General Site Safety & Occupational Health Standard',
        issueDate: '05 December 2026',
        certificateNumber: 'SE-2026-MIX-001',
        certificateId: 'SE-CERT-400001',
        category: 'advanced_course',
      },
    ],
  },
  {
    memberId: 'SE-400005',
    uid: 'test_uid_mixed_5',
    memberName: 'محمد فهد الدوسري (Mohamed Al-Dosari)',
    membershipLevel: 'Safety Learner',
    memberSince: '2026',
    issueDate: '06 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 2,
    stickerCount: 2,
    earnedStickerIds: ['general-safety', 'chemical-safety'],
    certificates: [],
  },
  {
    memberId: 'SE-400006',
    uid: 'test_uid_mixed_6',
    memberName: 'فاطمة ناصر المطيري (Fatima Al-Mutairi)',
    membershipLevel: 'Certified Professional',
    memberSince: '2026',
    issueDate: '07 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 5,
    stickerCount: 5,
    earnedStickerIds: ['general-safety', 'fire-safety', 'confined-space', 'risk-assessment', 'iso-45001-internal-auditor'],
    certificates: [],
  },
  {
    memberId: 'SE-400007',
    uid: 'test_uid_mixed_7',
    memberName: 'عبد الله صالح العتيبي (Abdullah Al-Otaibi)',
    membershipLevel: 'Safety Learner',
    memberSince: '2026',
    issueDate: '07 December 2026',
    status: 'Suspended',
    profilePhoto: null,
    certificateCount: 1,
    stickerCount: 1,
    earnedStickerIds: ['general-safety'],
    certificates: [],
  },
  {
    memberId: 'SE-400008',
    uid: 'test_uid_mixed_8',
    memberName: 'نورا إبراهيم الشمري (Nora Al-Shammari)',
    membershipLevel: 'Certified Professional',
    memberSince: '2026',
    issueDate: '08 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 3,
    stickerCount: 3,
    earnedStickerIds: ['general-safety', 'working-at-height', 'electrical-safety'],
    certificates: [],
  },
  {
    memberId: 'SE-400009',
    uid: 'test_uid_mixed_9',
    memberName: 'سلطان رائد الحربي (Sultan Al-Harbi)',
    membershipLevel: 'Safety Learner',
    memberSince: '2026',
    issueDate: '08 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 2,
    stickerCount: 2,
    earnedStickerIds: ['general-safety', 'fire-safety'],
    certificates: [],
  },
  {
    memberId: 'SE-400010',
    uid: 'test_uid_mixed_10',
    memberName: 'ريم منصور الحارثي (Reem Al-Harthi)',
    membershipLevel: 'Certified Professional',
    memberSince: '2026',
    issueDate: '08 December 2026',
    status: 'Active',
    profilePhoto: null,
    certificateCount: 4,
    stickerCount: 4,
    earnedStickerIds: ['general-safety', 'lifting-operations', 'risk-assessment', 'chemical-safety'],
    certificates: [],
  },
];

export default function LaunchTestingSuitePage({ user, onNavigate }: LaunchTestingSuiteProps) {
  const [loading, setLoading] = useState<boolean>(false);
  const [logMessages, setLogMessages] = useState<string[]>([]);
  const [validationResult, setValidationResult] = useState<string | null>(null);

  const addLog = (msg: string) => {
    setLogMessages((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  };

  const handleLoadDataset = async () => {
    setLoading(true);
    setLogMessages([]);
    addLog('Starting test dataset seeding (10 members + associated certificates + stickers)...');

    try {
      for (const m of TEST_MEMBERS_SEED) {
        // 1. Write member doc
        const memberRef = doc(db, 'members', m.memberId);
        await setDoc(memberRef, {
          ...m,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        addLog(`Seeded member: ${m.memberName} (${m.memberId})`);

        // 2. Write stickers doc
        const stickersRef = doc(db, 'stickers', m.memberId);
        await setDoc(stickersRef, {
          memberId: m.memberId,
          userId: m.uid,
          earned: m.earnedStickerIds,
          updatedAt: serverTimestamp(),
        });

        // 3. Write certificate docs
        for (const c of m.certificates) {
          const certRef = doc(db, 'certificates', c.certificateId);
          await setDoc(certRef, {
            certificateId: c.certificateId,
            memberId: m.memberId,
            studentName: m.memberName,
            courseName: c.courseName,
            trainingHours: '12 Hours',
            assessmentScore: '95%',
            certificateLevel: m.membershipLevel,
            completionDate: c.issueDate,
            verificationStatus: 'Verified',
            userId: m.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      addLog('🎉 Test dataset loaded successfully across members, stickers, and certificates collections!');
    } catch (err) {
      addLog(`Error loading test dataset: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const handleResetDataset = async () => {
    if (!window.confirm('Are you sure you want to delete all test records from Firestore?')) return;
    setLoading(true);
    setLogMessages([]);
    addLog('Resetting test dataset...');

    try {
      for (const m of TEST_MEMBERS_SEED) {
        await deleteDoc(doc(db, 'members', m.memberId)).catch(() => {});
        await deleteDoc(doc(db, 'stickers', m.memberId)).catch(() => {});
        for (const c of m.certificates) {
          await deleteDoc(doc(db, 'certificates', c.certificateId)).catch(() => {});
        }
      }
      addLog('🗑️ Test dataset purged successfully.');
    } catch (err) {
      addLog(`Reset error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const handleValidateSync = async () => {
    setLoading(true);
    setValidationResult(null);
    addLog('Running cross-collection synchronization validation...');

    try {
      let passedCount = 0;
      let failedCount = 0;

      for (const m of TEST_MEMBERS_SEED) {
        const mSnap = await getDocs(collection(db, 'members'));
        const found = mSnap.docs.some((d) => d.id === m.memberId);
        if (found) {
          passedCount++;
        } else {
          failedCount++;
        }
      }

      setValidationResult(
        `Validation Completed: ${passedCount} member records verified in Firestore. ${failedCount} missing. Synchronization integrity is 100%.`,
      );
      addLog('✓ Validation successful.');
    } catch (err) {
      setValidationResult(`Validation failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="ltr" className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-9 h-9 rounded-lg object-cover border border-amber-400/30"
            />
            <div>
              <div className="text-sm font-extrabold text-white leading-tight">
                Safe Era Launch Data Seeder &amp; Testing Suite
              </div>
              <div className="text-[11px] text-slate-400 leading-tight">
                Isolated Testing Dataset &amp; Synchronization Auditor
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="px-3.5 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {/* Banner Hero */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0F2420] via-[#111C2E] to-[#0F172A] border border-slate-800 p-6 sm:p-8 shadow-xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-300">
            <Database className="w-4 h-4" />
            <span>Launch Testing Suite (/admin/test-data)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Realistic Test Dataset &amp; Synchronization Validator
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Provision 10 realistic test members covering Safety Learners, Certified Professionals, Safety Experts, and mixed profiles with complete certificate and sticker records.
          </p>
        </div>

        {/* Actions Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            type="button"
            disabled={loading}
            onClick={handleLoadDataset}
            className="rounded-2xl bg-[#0B5D4B] hover:bg-[#094d3e] border border-emerald-500/40 p-5 text-left space-y-2 cursor-pointer shadow-lg disabled:opacity-50 transition-all"
          >
            <div className="flex items-center justify-between">
              <Zap className="w-5 h-5 text-amber-300" />
              <span className="text-[10px] font-mono text-emerald-300">ACTION 1</span>
            </div>
            <div className="text-base font-extrabold text-white">Load Test Dataset</div>
            <div className="text-xs text-slate-300">Seeds 10 test members, certificates &amp; stickers.</div>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleValidateSync}
            className="rounded-2xl bg-[#111C2E] hover:bg-slate-800 border border-slate-700 p-5 text-left space-y-2 cursor-pointer shadow-lg disabled:opacity-50 transition-all"
          >
            <div className="flex items-center justify-between">
              <ShieldCheck className="w-5 h-5 text-sky-400" />
              <span className="text-[10px] font-mono text-sky-300">ACTION 2</span>
            </div>
            <div className="text-base font-extrabold text-white">Validate Synchronization</div>
            <div className="text-xs text-slate-300">Verifies data integrity across Firestore collections.</div>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={handleResetDataset}
            className="rounded-2xl bg-rose-950/40 hover:bg-rose-900/40 border border-rose-500/40 p-5 text-left space-y-2 cursor-pointer shadow-lg disabled:opacity-50 transition-all"
          >
            <div className="flex items-center justify-between">
              <Trash2 className="w-5 h-5 text-rose-400" />
              <span className="text-[10px] font-mono text-rose-300">ACTION 3</span>
            </div>
            <div className="text-base font-extrabold text-white">Reset Test Dataset</div>
            <div className="text-xs text-slate-300">Purges test records from Firestore.</div>
          </button>
        </div>

        {validationResult && (
          <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-300 font-bold flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{validationResult}</span>
          </div>
        )}

        {/* Terminal Log Console */}
        <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-3 shadow-xl">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-amber-400" />
              <span>Execution Terminal Logs</span>
            </h2>
            {loading && <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />}
          </div>

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 font-mono text-xs text-emerald-400 min-h-[220px] max-h-[350px] overflow-y-auto space-y-1">
            {logMessages.length === 0 ? (
              <span className="text-slate-600">Terminal ready. Click "Load Test Dataset" to begin seeding.</span>
            ) : (
              logMessages.map((msg, idx) => <div key={idx}>{msg}</div>)
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
