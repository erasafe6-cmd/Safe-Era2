import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  FileCheck2,
  Flame,
  Layers,
  Lock,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { collection, doc, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import { db, type User } from '../lib/firebase';
import { SEED_CATALOG, type CatalogItem } from '../data/seedCatalog';
import { STICKER_CATALOG, normalizeEarnedStickerKeys, type StickerMeta } from '../services/stickerAssetService';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import { mapCourseToStickerKey } from '../services/courseStickerMapping';
import type { IssuedCredential, QuizAttempt, UserProfile } from '../types/platform';
import { formatMemberIssueDate, resolveUserMemberId, sanitizeMemberId } from '../utils/memberDirectory';
import { AccountHeaderNav, type AccountNavItem } from '../components/AccountHeaderNav';

interface LearningProgressPageProps {
  user: User | null;
  userProfile: UserProfile | null;
  credentials: IssuedCredential[];
  attempts: QuizAttempt[];
  onNavigate: (path: string) => void;
}

export default function LearningProgressPage({
  user,
  userProfile,
  credentials,
  attempts,
  onNavigate,
}: LearningProgressPageProps) {
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(SEED_CATALOG);
  const [firestoreAttempts, setFirestoreAttempts] = useState<QuizAttempt[]>(attempts);
  const [firestoreStickers, setFirestoreStickers] = useState<string[]>([]);
  const [memberRecord, setMemberRecord] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const memberId = sanitizeMemberId(resolveUserMemberId(user, userProfile, credentials));

  // Fetch catalog items & quiz attempts from Firestore
  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const catSnap = await getDocs(collection(db, 'catalogItems'));
        if (!catSnap.empty && active) {
          const items = catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
          if (items.length > 0) setCatalogItems(items);
        }
      } catch {}

      if (user?.uid) {
        try {
          const attSnap = await getDocs(
            query(collection(db, 'quizAttempts'), where('userId', '==', user.uid)),
          );
          if (!attSnap.empty && active) {
            const atts = attSnap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
            setFirestoreAttempts(atts);
          }
        } catch {}
      }
      setLoading(false);
    };

    void loadData();

    return () => {
      active = false;
    };
  }, [user?.uid]);

  // Real-time subscription for stickers & member record
  useEffect(() => {
    if (!memberId) return;
    const unsubStickers = onSnapshot(
      doc(db, 'stickers', memberId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { earned?: unknown };
          setFirestoreStickers(normalizeEarnedStickerKeys(data.earned));
        }
      },
      () => {},
    );

    const unsubMember = onSnapshot(
      doc(db, 'members', memberId),
      (snap) => {
        if (snap.exists()) {
          setMemberRecord(snap.data());
        }
      },
      () => {},
    );

    return () => {
      unsubStickers();
      unsubMember();
    };
  }, [memberId]);

  // Earned stickers calculation
  const earnedStickerKeys = useMemo(() => {
    const fromCreds = credentials.map((c) =>
      mapCourseToStickerKey({
        id: c.itemId,
        title: c.itemTitle,
        englishTitle: c.courseEnglishTitle,
        credentialCode: c.credentialCode,
        specialtyTitle: c.specialtyTitle,
      }),
    ).filter(Boolean) as string[];

    return normalizeEarnedStickerKeys([...firestoreStickers, ...fromCreds]);
  }, [firestoreStickers, credentials]);

  const totalStickers = STICKER_CATALOG.length; // 9
  const earnedCount = earnedStickerKeys.length;
  const remainingCount = Math.max(0, totalStickers - earnedCount);
  const completionPct = Math.round((earnedCount / totalStickers) * 100);
  const recognitionInfo = resolveMembershipLevelFromStickers(earnedCount);
  const certificatesCount = credentials.length;

  // Next sticker to unlock
  const nextSticker = useMemo(() => {
    return STICKER_CATALOG.find((stk) => !earnedStickerKeys.includes(stk.key)) || null;
  }, [earnedStickerKeys]);

  const nextStickerCourse = useMemo(() => {
    if (!nextSticker) return null;
    return (
      catalogItems.find(
        (it) => mapCourseToStickerKey(it) === nextSticker.key || it.category === nextSticker.category,
      ) || catalogItems[0]
    );
  }, [nextSticker, catalogItems]);

  // Recommended Learning Path (based on missing stickers)
  const recommendedCourses = useMemo(() => {
    const missingKeys = STICKER_CATALOG.filter((s) => !earnedStickerKeys.includes(s.key)).map(
      (s) => s.key,
    );
    return catalogItems
      .filter((it) => {
        const sKey = mapCourseToStickerKey(it);
        return sKey && missingKeys.includes(sKey);
      })
      .slice(0, 4);
  }, [catalogItems, earnedStickerKeys]);

  // Quiz Recovery Center (failed attempts)
  const failedAttempts = useMemo(() => {
    return firestoreAttempts.filter((att) => att.passed === false);
  }, [firestoreAttempts]);

  // Achievement Timeline
  const timelineEvents = useMemo(() => {
    const events: Array<{ title: string; date: string; desc: string; icon: string }> = [];

    if (memberRecord?.createdAt) {
      events.push({
        title: 'Membership Established',
        date: formatMemberIssueDate(memberRecord.createdAt),
        desc: `Joined Safe Era Academy with Member ID ${memberId}`,
        icon: 'user',
      });
    }

    for (const cred of credentials) {
      events.push({
        title: `Certificate Earned: ${cred.itemTitle}`,
        date: formatMemberIssueDate(cred.createdAt),
        desc: `Achieved ${cred.assessmentScore || 95}% assessment score (${cred.trainingHours || 12} Hours)`,
        icon: 'cert',
      });
    }

    events.push({
      title: `Current Level: ${recognitionInfo.title}`,
      date: 'Active Status',
      desc: `Earned ${earnedCount} of 9 safety competency stickers`,
      icon: 'trophy',
    });

    return events;
  }, [memberRecord, credentials, recognitionInfo.title, earnedCount, memberId]);

  // Career Target analysis
  const careerTarget = useMemo(() => {
    if (earnedCount <= 2) {
      const needStickers = 3 - earnedCount;
      return {
        targetTitle: 'Certified Professional (Level 2)',
        description: `You need ${needStickers} more sticker${needStickers === 1 ? '' : 's'} to unlock Certified Professional status and advanced privileges.`,
        remainingStickers: needStickers,
      };
    } else if (earnedCount <= 6) {
      const needStickers = 7 - earnedCount;
      return {
        targetTitle: 'Safety Expert (Level 3)',
        description: `You need ${needStickers} more sticker${needStickers === 1 ? '' : 's'} to achieve the highest Safe Era Safety Expert standing.`,
        remainingStickers: needStickers,
      };
    } else {
      return {
        targetTitle: 'Master Safety Expert',
        description: 'You have attained the pinnacle Safety Expert accreditation tier across all competency domains!',
        remainingStickers: 0,
      };
    }
  }, [earnedCount]);

  const progressNavItems: AccountNavItem[] = [
    {
      id: 'progress',
      label: 'Learning Progress',
      onClick: () => onNavigate('/dashboard/progress'),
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
      {/* Top Header */}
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
                  Learning Progress &amp; Career Growth Center
                </div>
                <div className="text-[11px] text-slate-400 leading-tight hidden sm:block truncate">
                  Guidance &amp; Achievement Pathway
                </div>
              </div>
            </button>
          </div>

          <AccountHeaderNav
            items={progressNavItems}
            dir="ltr"
            ariaLabel="Learning Progress Navigation"
          />
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {/* SECTION 1: Career Progress Overview */}
        <section className="rounded-2xl bg-gradient-to-r from-[#0F2420] via-[#111C2E] to-[#0F172A] border border-slate-800 p-6 sm:p-8 shadow-xl relative overflow-hidden space-y-6">
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#C89B3C]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-300">
                <Compass className="w-4 h-4" />
                <span>Phase 4 Career Growth Center</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Your Professional Advancement Roadmap
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                Track your HSE competency milestones, bridge learning gaps, recover quiz assessments, and advance to elite safety expert recognition.
              </p>
            </div>

            <div className="px-5 py-4 rounded-2xl bg-slate-900/90 border border-slate-700 text-center shrink-0">
              <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                Overall Progress
              </div>
              <div className="text-3xl font-extrabold text-amber-300 mt-1">{completionPct}%</div>
              <div className="text-[11px] text-emerald-400 font-bold mt-0.5">
                {earnedCount} of 9 Stickers Earned
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 relative z-10 pt-2 border-t border-slate-800">
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Current Level
              </span>
              <div className="text-sm font-extrabold text-amber-300 truncate">{recognitionInfo.title}</div>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Recognition Tier
              </span>
              <div className="text-sm font-extrabold text-white truncate">{recognitionInfo.badgeText}</div>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Earned Stickers
              </span>
              <div className="text-xl font-extrabold text-emerald-400">{earnedCount}</div>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Remaining Stickers
              </span>
              <div className="text-xl font-extrabold text-rose-400">{remainingCount}</div>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Certificates Earned
              </span>
              <div className="text-xl font-extrabold text-white">{certificatesCount}</div>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                Completion Rate
              </span>
              <div className="text-xl font-extrabold text-sky-400">{completionPct}%</div>
            </div>
          </div>
        </section>

        {/* SECTION 2 & 6: Next Sticker To Unlock & Career Target */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* SECTION 2: Next Sticker To Unlock (7 cols) */}
          <section className="lg:col-span-7 rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-5 shadow-xl flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-amber-400" />
                  <span>Next Sticker To Unlock</span>
                </h2>
                <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-300">
                  Priority Target
                </span>
              </div>

              {nextSticker ? (
                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 flex flex-col sm:flex-row items-center gap-5">
                  <div className="relative w-24 h-24 rounded-2xl bg-slate-950 border-2 border-amber-400/50 overflow-hidden flex items-center justify-center shrink-0 shadow-lg">
                    <img
                      src={nextSticker.assetPath}
                      alt={nextSticker.name}
                      className="w-16 h-16 object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-950/50 text-amber-300">
                      <Lock className="w-6 h-6" />
                    </span>
                  </div>

                  <div className="space-y-2 text-center sm:text-left min-w-0 flex-1">
                    <div className="text-xs font-mono text-amber-300 font-bold uppercase tracking-wider">
                      {nextSticker.code} · {nextSticker.category}
                    </div>
                    <h3 className="text-lg font-extrabold text-white">{nextSticker.name}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Required Course:{' '}
                      <strong className="text-amber-300">
                        {nextStickerCourse?.title || nextSticker.arabicName}
                      </strong>
                    </p>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-[#0B5D4B] to-[#C89B3C] h-full rounded-full"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-emerald-400 font-bold text-sm">
                  🎉 All 9 Safety Competency Stickers Unlocked!
                </div>
              )}
            </div>

            {nextStickerCourse && (
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="w-full px-4 py-3 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Start Required Course &amp; Assessment Now</span>
              </button>
            )}
          </section>

          {/* SECTION 6: Career Target (5 cols) */}
          <section className="lg:col-span-5 rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-5 shadow-xl flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-emerald-400" />
                <span>Career Target &amp; Tier Requirements</span>
              </h2>

              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-5 space-y-3">
                <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  Next Milestone Target
                </div>
                <div className="text-lg font-extrabold text-amber-300">{careerTarget.targetTitle}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{careerTarget.description}</p>
              </div>

              <div className="space-y-2 text-xs text-slate-300">
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50">
                  <span>Safety Learner (0-2 Stickers)</span>
                  <span className={earnedCount <= 2 ? 'text-amber-300 font-bold' : 'text-emerald-400'}>
                    {earnedCount <= 2 ? 'Current Tier' : 'Completed ✓'}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50">
                  <span>Certified Professional (3-6 Stickers)</span>
                  <span
                    className={
                      earnedCount >= 3 && earnedCount <= 6
                        ? 'text-amber-300 font-bold'
                        : earnedCount > 6
                        ? 'text-emerald-400'
                        : 'text-slate-500'
                    }
                  >
                    {earnedCount >= 3 && earnedCount <= 6
                      ? 'Current Tier'
                      : earnedCount > 6
                      ? 'Completed ✓'
                      : `${Math.max(0, 3 - earnedCount)} Stickers Needed`}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50">
                  <span>Safety Expert (7-9 Stickers)</span>
                  <span
                    className={
                      earnedCount >= 7 ? 'text-amber-300 font-bold' : 'text-slate-500'
                    }
                  >
                    {earnedCount >= 7 ? 'Current Tier' : `${Math.max(0, 7 - earnedCount)} Stickers Needed`}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* SECTION 3: Recommended Learning Path */}
        <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-sky-400" />
              <span>Recommended Learning Path Based on Missing Stickers</span>
            </h2>
            <span className="text-xs text-slate-400">Curated for Your Growth</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommendedCourses.map((it) => {
              const stickerKey = mapCourseToStickerKey(it);
              const stickerMeta = STICKER_CATALOG.find((s) => s.key === stickerKey);
              return (
                <div
                  key={it.id}
                  className="rounded-xl bg-slate-900/70 border border-slate-800 hover:border-amber-500/40 p-4 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[10px] font-bold text-sky-300">
                        {it.durationLabel || '—'}
                      </span>
                      {stickerMeta && (
                        <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                          <Zap className="w-3 h-3 text-amber-400" />
                          <span>+{stickerMeta.code} Sticker</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-extrabold text-white leading-snug">{it.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2">{it.subtitle || it.description}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="w-full px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>Study Program</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: Quiz Recovery Center */}
        <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-rose-400" />
              <span>Quiz Recovery Center (Failed Assessments)</span>
            </h2>
            <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200">
              {failedAttempts.length} Assessments To Review
            </span>
          </div>

          {failedAttempts.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400 text-xs space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
              <div className="text-slate-200 font-bold">No failed quiz attempts requiring recovery</div>
              <p className="text-slate-500">All submitted training assessments have successfully passed.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {failedAttempts.map((att) => (
                <div
                  key={att.id}
                  className="rounded-xl bg-slate-900/70 border border-rose-500/30 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-rose-400 font-bold">Score: {att.score}% (Failed)</span>
                      <span className="text-slate-400 font-mono">Item ID: {att.itemId}</span>
                    </div>
                    <div className="text-sm font-bold text-white">
                      Assessment Review &amp; Wrong Answers Correction
                    </div>
                    <p className="text-xs text-slate-400">
                      You missed {att.wrongQuestionIds?.length || 0} questions on this attempt. Review study materials and retry to earn your certificate and sticker.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="px-3.5 py-2 rounded-lg bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/40 text-xs font-bold text-rose-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Quiz Assessment</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SECTION 5: Achievement Timeline */}
        <section className="rounded-2xl bg-[#111C2E] border border-slate-800 p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-amber-400" />
              <span>Career Achievement Timeline</span>
            </h2>
            <span className="text-xs text-slate-400">Chronological Progress Record</span>
          </div>

          <div className="relative border-l border-slate-800 ml-3 pl-6 space-y-6 py-2">
            {timelineEvents.map((evt, idx) => (
              <div key={idx} className="relative space-y-1">
                <span className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-[#0B5D4B] border-2 border-amber-400 shadow-xs" />
                <div className="text-[11px] font-mono text-amber-300 font-semibold">{evt.date}</div>
                <div className="text-sm font-extrabold text-white">{evt.title}</div>
                <div className="text-xs text-slate-400 leading-relaxed">{evt.desc}</div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
