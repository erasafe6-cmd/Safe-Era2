import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bell,
  Headphones,
  LogIn,
  LogOut,
  MessageSquareText,
  Moon,
  ShieldCheck,
  Sun,
  UserCog,
  Wrench,
} from 'lucide-react';
import {
  addDoc,
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SEED_CATALOG, type CatalogItem } from './data/seedCatalog';
import { SEED_INSIGHTS } from './data/seedInsights';
import {
  auth,
  db,
  getRedirectResult,
  handleFirestoreError,
  isUserAdmin,
  onAuthStateChanged,
  OperationType,
  parseAuthError,
  serverTimestamp,
  signInWithGoogle,
  signInWithGoogleRedirect,
  signOutUser,
  updateProfile,
  type ParsedAuthError,
  type User,
} from './lib/firebase';
import type {
  AppNotification,
  CourseReview,
  EnrollmentMode,
  Entitlement,
  IssuedCredential,
  KnowledgeInsight,
  ListeningLog,
  PaymentRequest,
  PlatformStats,
  QuizAttempt,
  SafetyDocument,
  ToolPrefillContext,
  UserProfile,
  WatchInterest,
} from './types/platform';
import { HeroPromoPlayer } from './components/HeroPromoPlayer';
import { WhyChooseSection } from './components/WhyChooseSection';
import { PlatformStatsSection } from './components/PlatformStatsSection';
import { MeetFounderSection } from './components/MeetFounderSection';
import { CatalogSection } from './components/CatalogSection';
import { InsightsCenterSection } from './components/InsightsCenterSection';
import { StandardsLibrarySection } from './components/StandardsLibrarySection';
import { GeneratorsHub } from './components/GeneratorsHub';
import { AiMeetingRoom } from './components/AiMeetingRoom';
import { CredentialsWallet } from './components/CredentialsWallet';
import { AdminDashboard } from './components/AdminDashboard';
import { QuizModal } from './components/QuizModal';
import { PaymentModal } from './components/PaymentModal';
import { CredentialStudioModal } from './components/CredentialStudioModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { AuthModal, type ProfileRegistrationDraft } from './components/AuthModal';
import { CommunitySection } from './components/CommunitySection';
import { SubscriberProfileModal } from './components/SubscriberProfileModal';
import { MembershipCardModal } from './components/MembershipCardModal';
import { SafetyStickersPromoCard } from './components/SafetyStickersPromoCard';
import { MySafetyStickersPage } from './components/MySafetyStickersPage';
import { FOUNDER_SIGNATURE_STORAGE_KEY } from './utils/credentialRenderer';
import { CertificateVerificationModal } from './components/CertificateVerificationModal';
import { MemberCardPage } from './components/MemberCardPage';
import { MemberVerificationPage } from './components/MemberVerificationPage';
import CertificateVerification from './pages/CertificateVerification.jsx';
import CertificateGenerator from './pages/CertificateGenerator.jsx';
import MyStickers from './pages/MyStickers.jsx';
import SkillPassport from './pages/SkillPassport.jsx';
import MemberDashboard from './pages/MemberDashboard';
import CertificateVaultPage from './pages/CertificateVaultPage';
import PublicProfilePage from './pages/PublicProfilePage';
import LearningProgressPage from './pages/LearningProgressPage';
import EmployerVerificationPortal from './pages/EmployerVerificationPortal';
import SoftLaunchMonitorPage from './pages/SoftLaunchMonitorPage';
import LaunchTestingSuitePage from './pages/LaunchTestingSuitePage';
import { PlatformNavigation } from './components/PlatformNavigation';
import { resolveUserMemberId, syncUserMemberRecord } from './utils/memberDirectory';
import { STICKER_CATALOG } from './services/stickerAssetService';

const PENDING_DRAFT_KEY = 'safe_era_pending_profile_draft';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [membershipModalOpen, setMembershipModalOpen] = useState(false);
  const [stickersPageOpen, setStickersPageOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authErrorInfo, setAuthErrorInfo] = useState<ParsedAuthError | null>(null);
  const pendingDraftRef = useRef<ProfileRegistrationDraft | null>(null);
  const [verificationCertId, setVerificationCertId] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('verify') || params.get('id') || params.get('certificate_id');
    } catch {
      return null;
    }
  });
  const [routePath, setRoutePath] = useState<string>(() => {
    try {
      return window.location.pathname || '/';
    } catch {
      return '/';
    }
  });

  useEffect(() => {
    const onPopState = () => {
      setRoutePath(window.location.pathname || '/');
      try {
        const params = new URLSearchParams(window.location.search);
        setVerificationCertId(
          params.get('verify') || params.get('id') || params.get('certificate_id'),
        );
      } catch {
        // Ignore URL search parse error
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigateToPath(nextPath: string) {
    try {
      window.history.pushState({}, '', nextPath);
      const url = new URL(nextPath, window.location.origin);
      setRoutePath(url.pathname || '/');
      setVerificationCertId(
        url.searchParams.get('verify') ||
          url.searchParams.get('id') ||
          url.searchParams.get('certificate_id'),
      );
    } catch {
      setRoutePath(nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Dark Mode Engine toggled via CSS class on document.body as requested
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('safe_era_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (darkMode) {
        document.body.classList.add('dark-mode');
        document.documentElement.classList.add('dark');
        localStorage.setItem('safe_era_theme', 'dark');
      } else {
        document.body.classList.remove('dark-mode');
        document.documentElement.classList.remove('dark');
        localStorage.setItem('safe_era_theme', 'light');
      }
    } catch {
      // Storage access error
    }
  }, [darkMode]);

  // Unique Permanent Subscriber Code (strictly 2 to 3 characters max, e.g. U74, 821)
  const [studentCode, setStudentCode] = useState<string>(() => {
    try {
      let code = localStorage.getItem('safe_era_student_code');
      if (code && /^[A-Z0-9]{2,3}$/.test(code)) {
        return code;
      }
      const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
      let rand = '';
      for (let i = 0; i < 3; i++) {
        rand += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      localStorage.setItem('safe_era_student_code', rand);
      return rand;
    } catch {
      return '';
    }
  });

  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(SEED_CATALOG);
  const [audioMap, setAudioMap] = useState<Record<string, string>>({});
  const [audioBlobMap, setAudioBlobMap] = useState<Record<string, Blob>>({});
  const [audioObjectUrlMap, setAudioObjectUrlMap] = useState<Record<string, string>>({});
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const [activeAudioItem, setActiveAudioItem] = useState<CatalogItem | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [generatingAudioId, setGeneratingAudioId] = useState<string | null>(null);
  const [downloadingAudioId, setDownloadingAudioId] = useState<string | null>(null);
  const [publishingTelegramId, setPublishingTelegramId] = useState<string | null>(null);
  const [audioErrorByItem, setAudioErrorByItem] = useState<Record<string, string>>({});
  const [telegramStatusByItem, setTelegramStatusByItem] = useState<
    Record<string, { ok: boolean; message: string }>
  >({});

  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [credentials, setCredentials] = useState<IssuedCredential[]>([]);
  const [safetyDocs, setSafetyDocs] = useState<SafetyDocument[]>([]);
  const [personalNotifications, setPersonalNotifications] = useState<AppNotification[]>([]);
  const [broadcastNotifications, setBroadcastNotifications] = useState<AppNotification[]>([]);
  const [readBroadcastIds, setReadBroadcastIds] = useState<string[]>([]);
  const [listeningLogs, setListeningLogs] = useState<ListeningLog[]>([]);
  const [courseReviews, setCourseReviews] = useState<CourseReview[]>([]);

  const [quizItem, setQuizItem] = useState<CatalogItem | null>(null);
  const [paymentItem, setPaymentItem] = useState<CatalogItem | null>(null);
  const [paymentMode, setPaymentMode] = useState<EnrollmentMode>('self_paced');
  const [activeCredential, setActiveCredential] = useState<IssuedCredential | null>(null);
  const [platformStats, setPlatformStats] = useState<PlatformStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Safe Era Insights Center & Compliance Watch state
  const [insightsList, setInsightsList] = useState<KnowledgeInsight[]>(SEED_INSIGHTS);
  const [selectedInsight, setSelectedInsight] = useState<KnowledgeInsight | null>(null);
  const [subscribedInterests, setSubscribedInterests] = useState<WatchInterest[]>([]);
  const [savingInterests, setSavingInterests] = useState(false);
  const [toolPrefill, setToolPrefill] = useState<ToolPrefillContext | null>(null);
  const initialInsightSlugHandledRef = useRef(false);
  const [founderSignatureUrl, setFounderSignatureUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(FOUNDER_SIGNATURE_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const adminMode = isUserAdmin(user);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  }

  async function ensureLessonAudioCached(
    item: CatalogItem,
  ): Promise<{ blob: Blob; url: string }> {
    const existingObjUrl = audioObjectUrlMap[item.id];
    const existingBlob = audioBlobMap[item.id];
    if (existingBlob && existingObjUrl) {
      return { blob: existingBlob, url: existingObjUrl };
    }

    let serverAudioUrl = audioMap[item.id] || item.audioUrl || '';
    if (!serverAudioUrl) {
      const res = await fetch('/api/podcast/generate-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          episodeId: item.id,
          title: item.title,
          script: item.script,
          description: item.description,
          categoryLabel:
            item.category === 'paid_podcast'
              ? 'بوابتك للمجال'
              : item.category === 'advanced_course'
                ? 'التأهيل الفني'
                : 'لماذا السلامة',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        audioUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.audioUrl) {
        throw new Error(data.error || 'تعذر توليد الصوت الاحترافي من الخادم.');
      }
      serverAudioUrl = data.audioUrl;
      setAudioMap((prev) => ({ ...prev, [item.id]: serverAudioUrl }));
    }

    const audioRes = await fetch(serverAudioUrl);
    if (!audioRes.ok) {
      throw new Error('تعذر تحميل الملف الصوتي المحفوظ من الخادم.');
    }
    const blob = await audioRes.blob();
    setAudioBlobMap((prev) => ({ ...prev, [item.id]: blob }));
    setAudioObjectUrlMap((prev) => ({ ...prev, [item.id]: serverAudioUrl }));
    return { blob, url: serverAudioUrl };
  }

  async function handleTogglePlayLessonAudio(item: CatalogItem) {
    setAudioErrorByItem((prev) => {
      if (!prev[item.id]) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    if (activeAudioItem?.id === item.id && audioPlayerRef.current) {
      if (isAudioPlaying) {
        audioPlayerRef.current.pause();
        setIsAudioPlaying(false);
      } else {
        try {
          await audioPlayerRef.current.play();
          setIsAudioPlaying(true);
        } catch (err) {
          setAudioErrorByItem((prev) => ({
            ...prev,
            [item.id]: err instanceof Error ? err.message : 'تعذر تشغيل الصوت.',
          }));
        }
      }
      return;
    }

    const alreadyCachedUrl = audioMap[item.id] || item.audioUrl || audioObjectUrlMap[item.id];
    if (alreadyCachedUrl) {
      setActiveAudioItem({ ...item, audioUrl: alreadyCachedUrl });
      setIsAudioPlaying(true);
      if (user) void handleRecordListening(item.id);
      return;
    }

    setGeneratingAudioId(item.id);
    try {
      const { url } = await ensureLessonAudioCached(item);
      setActiveAudioItem({ ...item, audioUrl: url });
      setIsAudioPlaying(true);
      if (user) void handleRecordListening(item.id);
    } catch (err) {
      setAudioErrorByItem((prev) => ({
        ...prev,
        [item.id]:
          err instanceof Error
            ? err.message
            : 'حدث خطأ أثناء توليد الصوت. يرجى المحاولة مرة أخرى.',
      }));
    } finally {
      setGeneratingAudioId(null);
    }
  }

  async function handleDownloadLessonMp3(item: CatalogItem) {
    setAudioErrorByItem((prev) => {
      if (!prev[item.id]) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    setDownloadingAudioId(item.id);
    try {
      const { blob } = await ensureLessonAudioCached(item);
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `${item.id}-safe-era.wav`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
      showToast('تم تحميل الملف الصوتي على جهازك.');
    } catch (err) {
      setAudioErrorByItem((prev) => ({
        ...prev,
        [item.id]:
          err instanceof Error ? err.message : 'تعذر تحميل الملف الصوتي.',
      }));
    } finally {
      setDownloadingAudioId(null);
    }
  }

  async function handlePublishLessonToTelegram(item: CatalogItem) {
    if (!user || !adminMode) {
      showToast('النشر على قناة تليجرام مقتصر على مالك المنصة فقط.');
      return;
    }
    setPublishingTelegramId(item.id);
    setTelegramStatusByItem((prev) => {
      if (!prev[item.id]) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/telegram/publish-episode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          episodeId: item.id,
          title: item.title,
          script: item.script,
          description: item.description,
          categoryLabel:
            item.category === 'paid_podcast'
              ? 'بوابتك للمجال'
              : item.category === 'advanced_course'
                ? 'التأهيل الفني'
                : 'لماذا السلامة',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        audioUrl?: string;
        error?: string;
      };
      if (data.audioUrl) {
        setAudioMap((prev) => ({ ...prev, [item.id]: data.audioUrl! }));
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'تعذر النشر على قناة تليغرام.');
      }

      setTelegramStatusByItem((prev) => ({
        ...prev,
        [item.id]: { ok: true, message: 'تم النشر في قناة تليجرام ✅' },
      }));
      showToast('تم نشر الحلقة الصوتية في قناة تليجرام ✅');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر النشر على قناة تليغرام.';
      setTelegramStatusByItem((prev) => ({
        ...prev,
        [item.id]: { ok: false, message: msg },
      }));
      showToast(msg);
    } finally {
      setPublishingTelegramId(null);
    }
  }

  // Load permanent server audio index, custom catalog items, & live platform stats
  useEffect(() => {
    fetch('/api/podcast/audio-index')
      .then((r) => r.json())
      .then((data: { audioMap?: Record<string, string> }) => {
        if (data?.audioMap) {
          setAudioMap(data.audioMap);
        }
      })
      .catch(() => {});

    getDocs(query(collection(db, 'catalogItems'), limit(100)))
      .then((snap) => {
        if (snap.empty) return;
        const customMap = new Map<string, CatalogItem>();
        for (const seed of SEED_CATALOG) customMap.set(seed.id, seed);
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Partial<CatalogItem>;
          if (data.isDeleted === true) {
            customMap.delete(docSnap.id);
            return;
          }
          if (data.id && data.title) {
            const existing = customMap.get(data.id);
            const baseItem: CatalogItem = existing ?? {
              id: data.id,
              category: data.category || 'free_podcast',
              title: data.title,
              subtitle: data.subtitle || '',
              instructor: data.instructor || 'م. طارق المنشاوي',
              durationLabel: data.durationLabel || '١٥ دقيقة',
              durationHours:
                typeof data.durationHours === 'number'
                  ? data.durationHours
                  : data.category === 'advanced_course'
                    ? 10
                    : 0.5,
              levelLabel: data.levelLabel || 'تأسيسي',
              standardRef: data.standardRef || 'OSHA · ISO 45001',
              credentialCode: data.credentialCode || 'SE-100',
              specialtyTitle: data.specialtyTitle || data.title,
              priceEgp: Number(data.priceEgp || 0),
              livePriceEgp:
                typeof data.livePriceEgp === 'number' ? data.livePriceEgp : undefined,
              liveSessionsLabel: data.liveSessionsLabel,
              credentialFeeEgp: Number(data.credentialFeeEgp || 150),
              description: data.description || '',
              script: data.script || '',
              quizQuestions: [
                {
                  id: `${data.id}-q1`,
                  question: `ما هو المبدأ الوقائي الأساسي في "${data.title}"؟`,
                  options: [
                    'الوقاية الاستباقية وتطبيق الضوابط الهندسية والإدارية قبل بدء العمل',
                    'تجاهل التقييم المسبق للمخاطر',
                    'الاعتماد على الارتجال دون فحص',
                    'تأجيل إجراءات الطوارئ',
                  ],
                  correctIndex: 0,
                  explanation: 'الوقاية الاستباقية وتطبيق هرم السيطرة هما أساس السلامة المهنية.',
                  referencePoint: 'المحور الرئيسي للبرنامج',
                },
              ],
            };
            customMap.set(data.id, {
              ...baseItem,
              ...data,
            });
          }
        });
        setCatalogItems(Array.from(customMap.values()));
      })
      .catch(() => {});

    const unsubStats = onSnapshot(
      doc(db, 'platformStats', 'public'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<PlatformStats>;
          setPlatformStats({
            subscribersCount: Number(data.subscribersCount ?? 0),
            certificatesCount: Number(data.certificatesCount ?? 0),
            baselineTrainingHours: Number(data.baselineTrainingHours ?? 0),
          });
        }
        setStatsLoading(false);
      },
      () => {
        setStatsLoading(false);
      },
    );

    const unsubCertSettings = onSnapshot(
      doc(db, 'platformSettings', 'certificate'),
      (snap) => {
        if (snap.exists()) {
          const sigUrl = (snap.data() as { founderSignatureUrl?: string | null })
            .founderSignatureUrl;
          const normalized = sigUrl && typeof sigUrl === 'string' ? sigUrl : null;
          setFounderSignatureUrl(normalized);
          try {
            if (normalized) {
              localStorage.setItem(FOUNDER_SIGNATURE_STORAGE_KEY, normalized);
            } else {
              localStorage.removeItem(FOUNDER_SIGNATURE_STORAGE_KEY);
            }
          } catch {
            // Ignore storage errors
          }
        }
      },
      () => {},
    );

    return () => {
      unsubStats();
      unsubCertSettings();
    };
  }, []);

  // Complete any redirect-based sign-in on mount
  useEffect(() => {
    getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          setAuthModalOpen(false);
          setAuthErrorInfo(null);
          showToast('تم تسجيل الدخول إلى منصة Safe Era بنجاح.');
        }
      })
      .catch((err) => {
        const parsed = parseAuthError(err);
        setAuthErrorInfo(parsed);
        setAuthModalOpen(true);
      });
  }, []);

  // Auth listener & profile sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setDisplayName('');
        setUserProfile(null);
        setProfileModalOpen(false);
        try {
          localStorage.removeItem('safe_era_english_name');
          localStorage.removeItem('safe_era_user_photo');
        } catch {
          // Ignore storage errors
        }
        setAttempts([]);
        setEntitlements([]);
        setPaymentRequests([]);
        setCredentials([]);
        setSafetyDocs([]);
        setPersonalNotifications([]);
        setListeningLogs([]);
        return;
      }

      let draft = pendingDraftRef.current;
      if (!draft) {
        try {
          const saved = localStorage.getItem(PENDING_DRAFT_KEY);
          if (saved) draft = JSON.parse(saved) as ProfileRegistrationDraft;
        } catch {
          // Ignore storage access errors
        }
      }
      pendingDraftRef.current = null;
      try {
        localStorage.removeItem(PENDING_DRAFT_KEY);
      } catch {
        // Ignore storage access errors
      }

      const customName = draft?.fullName?.trim();
      const customSpecialty = draft?.specialty?.trim();
      const fallbackName =
        customName || fbUser.displayName || fbUser.email?.split('@')[0] || 'عضو Safe Era';
      setDisplayName(fallbackName);

      if (customName && !fbUser.displayName) {
        void updateProfile(fbUser, { displayName: customName.slice(0, 120) }).catch(() => {});
      }

      if (!fbUser.emailVerified) {
        setAuthErrorInfo({
          code: 'auth/unverified-email',
          message: 'يرجى تأكيد عنوان البريد الإلكتروني لحسابك لإتمام تفعيل الصلاحيات.',
          needsNewTabOrRedirect: false,
        });
        return;
      }

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        const adminFlag = isUserAdmin(fbUser);
        const statsRef = doc(db, 'platformStats', 'public');
        const statsSnap = await getDoc(statsRef);

        if (!snap.exists()) {
          const resolvedCode = studentCode || fbUser.uid.slice(0, 3).toUpperCase();
          const newUserPayload = {
            uid: fbUser.uid,
            displayName: fallbackName.slice(0, 120),
            email: (fbUser.email || '').slice(0, 160),
            role: adminFlag ? 'admin' : 'member',
            specialty: (customSpecialty || 'السلامة والصحة المهنية').slice(0, 120),
            studentCode: resolvedCode,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (statsSnap.exists()) {
            const batch = writeBatch(db);
            batch.set(userRef, newUserPayload);
            batch.update(statsRef, {
              subscribersCount: increment(1),
              updatedAt: serverTimestamp(),
            });
            await batch.commit();
          } else {
            await setDoc(userRef, newUserPayload);
          }
          setUserProfile({
            uid: fbUser.uid,
            displayName: newUserPayload.displayName,
            email: newUserPayload.email,
            role: adminFlag ? 'admin' : 'member',
            specialty: newUserPayload.specialty,
            studentCode: resolvedCode,
          });
        } else {
          const data = snap.data() as {
            displayName?: string;
            englishName?: string | null;
            role?: 'member' | 'admin';
            specialty?: string | null;
            jobTitle?: string | null;
            photoUrl?: string | null;
            studentCode?: string;
            createdAt?: unknown;
          };
          const resolvedDisplay = customName || data.displayName || fallbackName;
          const resolvedSpecialty = customSpecialty || data.specialty || 'السلامة والصحة المهنية';
          const resolvedCode = data.studentCode || studentCode;
          setDisplayName(resolvedDisplay);
          if (data.studentCode) {
            setStudentCode(data.studentCode);
            try {
              localStorage.setItem('safe_era_student_code', data.studentCode);
            } catch {
              // Ignore
            }
          }
          try {
            if (data.englishName) {
              localStorage.setItem('safe_era_english_name', data.englishName);
            } else {
              localStorage.removeItem('safe_era_english_name');
            }
            if (data.photoUrl) {
              localStorage.setItem('safe_era_user_photo', data.photoUrl);
            } else {
              localStorage.removeItem('safe_era_user_photo');
            }
          } catch {
            // Ignore storage errors
          }

          setUserProfile({
            uid: fbUser.uid,
            displayName: resolvedDisplay,
            englishName: data.englishName || undefined,
            email: fbUser.email || '',
            role: adminFlag ? 'admin' : data.role || 'member',
            specialty: resolvedSpecialty,
            jobTitle: data.jobTitle || undefined,
            photoUrl: data.photoUrl || undefined,
            studentCode: resolvedCode,
            createdAt: data.createdAt,
          });

          const updates: Record<string, unknown> = {};
          if (!data.studentCode && studentCode) {
            updates.studentCode = studentCode;
          }
          if (adminFlag && data.role !== 'admin') {
            updates.role = 'admin';
          }
          if (customName && customName !== data.displayName) {
            updates.displayName = customName.slice(0, 120);
          }
          if (customSpecialty && customSpecialty !== data.specialty) {
            updates.specialty = customSpecialty.slice(0, 120);
          }
          if (Object.keys(updates).length > 0) {
            updates.updatedAt = serverTimestamp();
            await updateDoc(userRef, updates);
          }
        }

        if (adminFlag && !statsSnap.exists()) {
          const [usersCountSnap, credsCountSnap] = await Promise.all([
            getCountFromServer(collection(db, 'users')),
            getCountFromServer(collection(db, 'issuedCredentials')),
          ]);
          await setDoc(statsRef, {
            subscribersCount: usersCountSnap.data().count,
            certificatesCount: credsCountSnap.data().count,
            baselineTrainingHours: 0,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.warn('Profile sync notice:', err);
      }
    });
    return unsub;
  }, []);

  // Real-time user-scoped Firestore subscriptions
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const uid = user.uid;

    const unsubAttempts = onSnapshot(
      query(collection(db, 'quizAttempts'), where('userId', '==', uid), limit(50)),
      (snap) => {
        setAttempts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizAttempt, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'quizAttempts'),
    );

    const unsubEntitlements = onSnapshot(
      query(collection(db, 'entitlements'), where('userId', '==', uid), limit(50)),
      (snap) => {
        setEntitlements(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Entitlement, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'entitlements'),
    );

    const unsubCredentials = onSnapshot(
      query(collection(db, 'issuedCredentials'), where('userId', '==', uid), limit(50)),
      (snap) => {
        setCredentials(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<IssuedCredential, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'issuedCredentials'),
    );

    const unsubDocs = onSnapshot(
      query(collection(db, 'safetyDocuments'), where('userId', '==', uid), limit(50)),
      (snap) => {
        setSafetyDocs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SafetyDocument, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'safetyDocuments'),
    );

    const paymentsQuery = adminMode
      ? query(collection(db, 'paymentRequests'), limit(100))
      : query(collection(db, 'paymentRequests'), where('userId', '==', uid), limit(50));

    const unsubPayments = onSnapshot(
      paymentsQuery,
      (snap) => {
        setPaymentRequests(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRequest, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'paymentRequests'),
    );

    const unsubPersonalNotif = onSnapshot(
      query(collection(db, 'notifications'), where('userId', '==', uid), limit(30)),
      (snap) => {
        setPersonalNotifications(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications'),
    );

    const unsubBroadcastNotif = onSnapshot(
      query(collection(db, 'notifications'), where('userId', '==', 'all'), limit(20)),
      (snap) => {
        setBroadcastNotifications(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications'),
    );

    const unsubListening = onSnapshot(
      query(collection(db, 'listeningLogs'), where('userId', '==', uid), limit(50)),
      (snap) => {
        setListeningLogs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ListeningLog, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'listeningLogs'),
    );

    const unsubAlertPrefs = onSnapshot(
      doc(db, 'alertPreferences', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { interests?: WatchInterest[] };
          setSubscribedInterests(Array.isArray(data.interests) ? data.interests : []);
        } else {
          setSubscribedInterests([]);
        }
      },
      () => {},
    );

    return () => {
      unsubAttempts();
      unsubEntitlements();
      unsubCredentials();
      unsubDocs();
      unsubPayments();
      unsubPersonalNotif();
      unsubBroadcastNotif();
      unsubListening();
      unsubAlertPrefs();
    };
  }, [authReady, user, adminMode]);

  // Public real-time reviews subscription
  useEffect(() => {
    const unsubReviews = onSnapshot(
      query(collection(db, 'courseReviews'), limit(150)),
      (snap) => {
        setCourseReviews(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CourseReview, 'id'>) })),
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'courseReviews'),
    );
    return () => unsubReviews();
  }, []);

  // Real-time Safe Era Insights Center subscription (published for all, all statuses for Admin)
  useEffect(() => {
    const insightsQuery = adminMode
      ? query(collection(db, 'knowledgeInsights'), limit(100))
      : query(
          collection(db, 'knowledgeInsights'),
          where('status', '==', 'published'),
          limit(100),
        );

    const unsubInsights = onSnapshot(
      insightsQuery,
      (snap) => {
        const mergedMap = new Map<string, KnowledgeInsight>();
        for (const seed of SEED_INSIGHTS) {
          mergedMap.set(seed.id, seed);
        }
        snap.forEach((docSnap) => {
          const data = docSnap.data() as Partial<KnowledgeInsight>;
          if (data.id && data.headline) {
            const base = mergedMap.get(data.id);
            mergedMap.set(data.id, {
              ...(base ?? ({} as KnowledgeInsight)),
              ...data,
              id: data.id,
            });
          }
        });
        const merged = Array.from(mergedMap.values()).sort((a, b) =>
          String(b.publishDate || '').localeCompare(String(a.publishDate || '')),
        );
        setInsightsList(merged);
      },
      (err) => {
        console.warn('Insights subscription notice:', err);
      },
    );
    return () => unsubInsights();
  }, [adminMode]);

  // Auto-scheduler: promote scheduled approved insights to published when scheduledAt <= now
  useEffect(() => {
    if (!adminMode || !user) return;
    const checkAndPromoteScheduled = async () => {
      const nowMs = Date.now();
      const dueItems = insightsList.filter(
        (it) =>
          it.status === 'approved' &&
          it.scheduledAt &&
          !Number.isNaN(new Date(it.scheduledAt).getTime()) &&
          new Date(it.scheduledAt).getTime() <= nowMs,
      );
      if (dueItems.length === 0) return;

      const today = new Date().toISOString().slice(0, 10);
      for (const item of dueItems) {
        try {
          await updateDoc(doc(db, 'knowledgeInsights', item.id), {
            status: 'published',
            lastUpdatedAt: today,
            updatedAt: serverTimestamp(),
          });
          await addDoc(collection(db, 'notifications'), {
            userId: 'all',
            title: `نشر تلقائي مجدول: ${item.headline.slice(0, 90)}`,
            body: item.summary.slice(0, 320),
            type: item.category === 'regulations' || item.category === 'standards' ? 'compliance_watch' : 'safety_alert',
            read: false,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Scheduled insight promotion warning:', err);
        }
      }
    };

    void checkAndPromoteScheduled();
    const timer = window.setInterval(() => void checkAndPromoteScheduled(), 60_000);
    return () => window.clearInterval(timer);
  }, [adminMode, user, insightsList]);

  // Deep-link initial URL (?insight=<slug>)
  useEffect(() => {
    if (initialInsightSlugHandledRef.current || insightsList.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const slugParam = params.get('insight');
    if (slugParam) {
      const match = insightsList.find((it) => it.slug === slugParam || it.id === slugParam);
      if (match) {
        setSelectedInsight(match);
      }
    }
    initialInsightSlugHandledRef.current = true;
  }, [insightsList]);

  // Dynamic SEO Title, Meta Description, OpenGraph & JSON-LD Schema.org when an Insight is open
  useEffect(() => {
    const defaultTitle = 'Safe Era — منصة السلامة والصحة المهنية';
    const defaultDesc =
      'أول بودكاست ومنصة متخصصة في السلامة والصحة المهنية في مصر والوطن العربي، مع كورسات متقدمة ومولدات تحليل المخاطر واجتماعات الذكاء الاصطناعي والشهادات المعتمدة.';

    const descMeta = document.querySelector('meta[name="description"]');
    const ogTitleMeta = document.querySelector('meta[property="og:title"]');
    const ogDescMeta = document.querySelector('meta[property="og:description"]');
    let ldScript = document.getElementById('safe-era-insight-ld') as HTMLScriptElement | null;

    if (selectedInsight) {
      const nextTitle = `${selectedInsight.metaTitle || selectedInsight.headline} | Safe Era`;
      const nextDesc = (selectedInsight.metaDescription || selectedInsight.summary).slice(0, 260);
      document.title = nextTitle;
      if (descMeta) descMeta.setAttribute('content', nextDesc);
      if (ogTitleMeta) ogTitleMeta.setAttribute('content', nextTitle);
      if (ogDescMeta) ogDescMeta.setAttribute('content', nextDesc);

      const url = new URL(window.location.href);
      url.searchParams.set('insight', selectedInsight.slug || selectedInsight.id);
      window.history.replaceState({}, '', url.toString());

      if (!ldScript) {
        ldScript = document.createElement('script');
        ldScript.id = 'safe-era-insight-ld';
        ldScript.type = 'application/ld+json';
        document.head.appendChild(ldScript);
      }
      const schemaType =
        selectedInsight.category === 'incidents' || selectedInsight.category === 'regulations'
          ? 'NewsArticle'
          : 'TechArticle';
      ldScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': schemaType,
        headline: selectedInsight.headline,
        description: nextDesc,
        datePublished: selectedInsight.publishDate,
        dateModified: selectedInsight.lastUpdatedAt,
        author: { '@type': 'Organization', name: 'Safe Era Insights Center' },
        publisher: { '@type': 'Organization', name: 'Safe Era' },
        inLanguage: 'ar',
      });
    } else {
      document.title = defaultTitle;
      if (descMeta) descMeta.setAttribute('content', defaultDesc);
      if (ogTitleMeta) ogTitleMeta.setAttribute('content', defaultTitle);
      if (ogDescMeta) ogDescMeta.setAttribute('content', defaultDesc);

      const url = new URL(window.location.href);
      if (url.searchParams.has('insight')) {
        url.searchParams.delete('insight');
        window.history.replaceState({}, '', url.toString());
      }
      if (ldScript) {
        ldScript.remove();
      }
    }
  }, [selectedInsight]);

  const attemptsMap = useMemo(() => {
    const m: Record<string, QuizAttempt> = {};
    for (const a of attempts) m[a.itemId] = a;
    return m;
  }, [attempts]);

  const entitlementsMap = useMemo(() => {
    const m: Record<string, Entitlement> = {};
    for (const e of entitlements) m[e.itemId] = e;
    return m;
  }, [entitlements]);

  const credentialsMap = useMemo(() => {
    const m: Record<string, IssuedCredential> = {};
    for (const c of credentials) m[c.itemId] = c;
    return m;
  }, [credentials]);

  const paymentsByItem = useMemo(() => {
    const m: Record<string, PaymentRequest> = {};
    for (const p of paymentRequests) {
      if (user && p.userId === user.uid) m[p.itemId] = p;
    }
    return m;
  }, [paymentRequests, user]);

  const allNotifications = useMemo(() => {
    const merged = [...personalNotifications, ...broadcastNotifications];
    merged.sort((a, b) => {
      const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
      const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
      return tb - ta;
    });
    return merged;
  }, [personalNotifications, broadcastNotifications]);

  const unreadCount = useMemo(() => {
    return allNotifications.filter((n) =>
      n.userId === 'all' ? !readBroadcastIds.includes(n.id) : !n.read,
    ).length;
  }, [allNotifications, readBroadcastIds]);

  const listeningLogsMap = useMemo(() => {
    const m: Record<string, ListeningLog> = {};
    for (const log of listeningLogs) m[log.itemId] = log;
    return m;
  }, [listeningLogs]);

  const reviewsByItem = useMemo(() => {
    const m: Record<string, CourseReview[]> = {};
    const sorted = [...courseReviews].sort((a, b) => {
      const ta = (a.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
      const tb = (b.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
      return tb - ta;
    });
    for (const rev of sorted) {
      if (!m[rev.itemId]) m[rev.itemId] = [];
      m[rev.itemId].push(rev);
    }
    return m;
  }, [courseReviews]);

  const catalogTrainingHours = useMemo(() => {
    return catalogItems.reduce((sum, item) => {
      if (typeof item.durationHours === 'number' && item.durationHours > 0) {
        return sum + item.durationHours;
      }
      return sum + (item.category === 'advanced_course' ? 10 : 0.5);
    }, 0);
  }, [catalogItems]);

  const totalTrainingHours = Math.round(
    catalogTrainingHours + (platformStats?.baselineTrainingHours ?? 0),
  );

  async function handleRecordListening(itemId: string) {
    if (!user) return;
    const logId = `${user.uid}_${itemId}`;
    try {
      await setDoc(doc(db, 'listeningLogs', logId), {
        userId: user.uid,
        itemId,
        playedAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `listeningLogs/${logId}`);
      } catch (wrapped) {
        console.warn('Listening log notice:', wrapped);
      }
    }
  }

  function handleSignIn() {
    setAuthErrorInfo(null);
    setAuthModalOpen(true);
  }

  async function handleGooglePopupSignIn(draft: ProfileRegistrationDraft) {
    setAuthErrorInfo(null);
    setSigningIn(true);
    pendingDraftRef.current = draft;
    try {
      localStorage.setItem(PENDING_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage access errors
    }

    try {
      const cred = await signInWithGoogle();
      setAuthModalOpen(false);
      if (isUserAdmin(cred.user)) {
        showToast(`أهلاً بك مالك المنصة (${cred.user.email}) — تم تفعيل لوحة الإدارة.`);
      } else {
        showToast('تم تسجيل الدخول إلى منصة Safe Era بنجاح.');
      }
    } catch (err) {
      pendingDraftRef.current = null;
      const parsed = parseAuthError(err);
      setAuthErrorInfo(parsed);
    } finally {
      setSigningIn(false);
    }
  }

  async function handleGoogleRedirectSignIn(draft: ProfileRegistrationDraft) {
    setAuthErrorInfo(null);
    setSigningIn(true);
    pendingDraftRef.current = draft;
    try {
      localStorage.setItem(PENDING_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage access errors
    }

    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      pendingDraftRef.current = null;
      setAuthErrorInfo(parseAuthError(err));
      setSigningIn(false);
    }
  }

  async function handleMarkNotifRead(n: AppNotification) {
    if (n.userId === 'all') {
      setReadBroadcastIds((prev) => [...prev, n.id]);
      return;
    }
    try {
      await updateDoc(doc(db, 'notifications', n.id), { read: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${n.id}`);
    }
  }

  async function handleSaveAlertInterests(nextInterests: WatchInterest[]) {
    if (!user) {
      handleSignIn();
      return;
    }
    setSavingInterests(true);
    try {
      await setDoc(doc(db, 'alertPreferences', user.uid), {
        userId: user.uid,
        interests: nextInterests,
        updatedAt: serverTimestamp(),
      });
      setSubscribedInterests(nextInterests);
      showToast('تم حفظ تفضيلات مراقبة التحديثات الرسمية وتنبيهات السلامة ✅');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `alertPreferences/${user.uid}`);
      } catch (wrapped) {
        showToast(wrapped instanceof Error ? wrapped.message : 'تعذر حفظ تفضيلات التنبيهات.');
      }
    } finally {
      setSavingInterests(false);
    }
  }

  const memberCardRouteMatch = routePath.match(/^\/member-card\/([a-zA-Z0-9_\-]+)\/?$/);
  const memberVerifyRouteMatch = routePath.match(/^\/member\/([a-zA-Z0-9_\-]+)\/?$/);
  const certRouteMatch = routePath.match(/^\/certificate\/([a-zA-Z0-9_\-]+)\/?$/);
  const certGenRouteMatch = routePath.match(/^\/certificate-generator\/([a-zA-Z0-9_\-]+)\/?$/);
  const myStickersRouteMatch = routePath.match(/^\/my-stickers(?:\/([a-zA-Z0-9_\-]+))?\/?$/);
  const skillPassportRouteMatch = routePath.match(/^\/skill-passport(?:\/([a-zA-Z0-9_\-]+))?\/?$/);
  const certVaultRouteMatch = routePath.match(/^\/dashboard\/certificates(?:\/([a-zA-Z0-9_\-]+))?\/?$/);
  const profileRouteMatch = routePath.match(/^\/profile\/([a-zA-Z0-9_\-]+)\/?$/);
  const progressRouteMatch = routePath.match(/^\/dashboard\/progress\/?$/);
  const verifyRouteMatch = routePath.match(/^\/verify\/?$/);
  const monitorRouteMatch = routePath.match(/^\/admin\/launch-monitor\/?$/);
  const testDataRouteMatch = routePath.match(/^\/admin\/test-data\/?$/);
  const dashboardRouteMatch = routePath.match(/^\/dashboard(?:\/([a-zA-Z0-9_\-]+))?\/?$/);
  const authenticatedMemberId = resolveUserMemberId(user, userProfile, credentials);

  if (testDataRouteMatch) {
    return <LaunchTestingSuitePage user={user} onNavigate={navigateToPath} />;
  }

  if (monitorRouteMatch) {
    return <SoftLaunchMonitorPage user={user} onNavigate={navigateToPath} />;
  }

  if (verifyRouteMatch) {
    return <EmployerVerificationPortal onNavigate={navigateToPath} />;
  }

  if (progressRouteMatch) {
    return (
      <LearningProgressPage
        user={user}
        userProfile={userProfile}
        credentials={credentials}
        attempts={attempts}
        onNavigate={navigateToPath}
      />
    );
  }

  if (profileRouteMatch) {
    return (
      <PublicProfilePage
        memberId={profileRouteMatch[1]}
        onNavigate={navigateToPath}
      />
    );
  }

  if (certVaultRouteMatch) {
    return (
      <CertificateVaultPage
        memberId={certVaultRouteMatch[1] || undefined}
        user={user}
        userProfile={userProfile}
        credentials={credentials}
        onNavigate={navigateToPath}
      />
    );
  }

  if (dashboardRouteMatch) {
    return (
      <MemberDashboard
        memberId={dashboardRouteMatch[1] || undefined}
        user={user}
        userProfile={userProfile}
        credentials={credentials}
        attempts={attempts}
        onNavigate={navigateToPath}
      />
    );
  }

  if (certGenRouteMatch) {
    return (
      <CertificateGenerator
        certificateId={certGenRouteMatch[1]}
        onNavigate={navigateToPath}
      />
    );
  }

  if (myStickersRouteMatch) {
    return (
      <MyStickers
        memberId={myStickersRouteMatch[1] || authenticatedMemberId || undefined}
        onNavigate={navigateToPath}
      />
    );
  }

  if (skillPassportRouteMatch) {
    return (
      <SkillPassport
        memberId={skillPassportRouteMatch[1] || authenticatedMemberId || undefined}
        onNavigate={navigateToPath}
      />
    );
  }

  if (certRouteMatch) {
    return (
      <CertificateVerification
        certificateId={certRouteMatch[1]}
        onNavigate={navigateToPath}
      />
    );
  }

  if (memberCardRouteMatch) {
    return (
      <>
        <MemberCardPage
          memberId={memberCardRouteMatch[1]}
          user={user}
          onNavigate={navigateToPath}
          onSignInPrompt={handleSignIn}
        />
        <AuthModal
          open={authModalOpen}
          signingIn={signingIn}
          errorInfo={authErrorInfo}
          onClose={() => setAuthModalOpen(false)}
          onGooglePopupSignIn={handleGooglePopupSignIn}
          onGoogleRedirectSignIn={handleGoogleRedirectSignIn}
        />
      </>
    );
  }

  if (memberVerifyRouteMatch) {
    return (
      <MemberVerificationPage
        memberId={memberVerifyRouteMatch[1]}
        onNavigate={navigateToPath}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#111827]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200 no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Mark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded object-cover"
            />
            <span className="ltr-inline">Safe Era</span>
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-slate-600">
            <a
              href="#catalog"
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0"
            >
              البودكاست والكورسات
            </a>
            <a
              href="#insights"
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 font-semibold text-[#064E3B]"
            >
              مركز المعرفة والتحليلات
            </a>
            <a
              href="#standards"
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0"
            >
              المواصفات العلمية
            </a>
            <a
              href="#generators"
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0"
            >
              المولدات الذكية
            </a>
            <a
              href="#ai-meeting"
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0"
            >
              المساعد الذكي
            </a>
            <a
              href="#founder"
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0"
            >
              المؤسس
            </a>
            <a
              href="#wallet"
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0"
            >
              شهاداتي
            </a>
            <button
              type="button"
              onClick={() => setStickersPageOpen(true)}
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 font-medium text-slate-600 bg-transparent border-0 cursor-pointer p-0"
            >
              استيكرات السلامة
            </button>
            <button
              type="button"
              onClick={() => navigateToPath('/dashboard')}
              className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 font-semibold text-[#0B5D4B] bg-transparent border-0 cursor-pointer p-0"
            >
              لوحة العضو
            </button>
            {adminMode && (
              <a
                href="#admin"
                className="hover:text-[#064E3B] transition-colors whitespace-nowrap shrink-0 font-semibold text-[#064E3B]"
              >
                الإدارة
              </a>
            )}
          </nav>

          {/* Zone 3: Actions + Dark Mode Toggle + Student Code Badge */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Dark Mode Toggle via Body CSS class */}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'التحويل للوضع النهاري' : 'التحويل للوضع الليلي'}
              title={darkMode ? 'التحويل للوضع النهاري' : 'التحويل للوضع الليلي لتقليل إجهاد العين'}
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5"
            >
              {darkMode ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="text-xs hidden lg:inline font-medium text-slate-200">الوضع النهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-600" />
                  <span className="text-xs hidden lg:inline font-medium text-slate-700">الوضع الليلي</span>
                </>
              )}
            </button>

            {/* Subscriber Unique Permanent Code Badge */}
            <div
              title="كود المشترك المعتمد الخاص بك (غير مكرر ويظهر على شهاداتك)"
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#064E3B]/10 border border-[#064E3B]/20 text-xs font-semibold text-[#064E3B]"
            >
              <span className="text-[10px] text-slate-500">كود المشترك:</span>
              <span className="font-mono-num font-bold ltr-inline">{studentCode}</span>
            </div>

            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  aria-label="إدارة الملف الشخصي للشهادات"
                  title="إدارة الاسم العربي والإنجليزي والصورة للشهادات"
                  className="px-2.5 py-2 rounded-lg border border-[#064E3B]/30 bg-[#064E3B]/5 text-[#064E3B] text-xs font-semibold hover:bg-[#064E3B]/10 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {userProfile?.photoUrl ? (
                    <img
                      src={userProfile.photoUrl}
                      alt={displayName}
                      className="w-4 h-4 rounded-full object-cover border border-[#C59B38]"
                    />
                  ) : (
                    <UserCog className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">ملفي الشخصي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  aria-label="عرض التنبيهات"
                  className="relative p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -left-1 px-1.5 py-0.5 rounded bg-[#064E3B] text-white text-[10px] font-mono-num font-bold leading-none">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {adminMode && (
                    <span className="px-1.5 py-0.5 rounded bg-[#0F172A] text-[#E5C158] text-[10px] font-bold">
                      مالك المنصة
                    </span>
                  )}
                  <span className="max-w-[110px] truncate">{displayName}</span>
                  <LogOut className="w-3.5 h-3.5 text-slate-500" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>دخول الأعضاء</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Instant Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 left-5 z-50 bg-[#14171A] text-white border border-[#C59B38] px-4 py-3 rounded-xl text-xs font-semibold shadow-md no-print">
          {toastMsg}
        </div>
      )}

      {authErrorInfo && !authModalOpen && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 no-print">
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
            <span>{authErrorInfo.message}</span>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-3 py-1 rounded bg-red-700 text-white font-semibold shrink-0"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section id="top" className="border-b border-slate-200 bg-white no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-10">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              <div className="text-xs sm:text-sm font-semibold text-[#064E3B] leading-relaxed">
                أول منصة تعلم متكاملة للسلامة والصحة المهنية تجمع بين البودكاست والتدريب والذكاء الاصطناعي في الوطن العربي
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-[1.2]">
                منصة Safe Era لتأهيل واعتماد كوادر السلامة والصحة المهنية
              </h1>

              <div className="flex items-center flex-wrap lg:flex-nowrap gap-x-4 gap-y-1.5 text-xs sm:text-sm font-semibold text-slate-800 whitespace-nowrap overflow-x-auto pb-1">
                <span className="inline-flex items-center gap-1.5 shrink-0">🟢 6 دورات مجانية</span>
                <span className="inline-flex items-center gap-1.5 shrink-0">🟢 50+ موضوع توعوي</span>
                <span className="inline-flex items-center gap-1.5 shrink-0 ltr-inline">🟢 OSHA Learning Path</span>
                <span className="inline-flex items-center gap-1.5 shrink-0 ltr-inline">🟢 ISO 45001 Resources</span>
              </div>

              <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
                استمع للبودكاست المهني واختبر معرفتك مجاناً، وصحّح أي نقطة تخطئ فيها لاحقاً،
                واحصل تلقائياً على الشهادة المعتمدة وكارنيه الاعتماد واستيكر الخوذة مع أدوات
                تحليل المخاطر واجتماعات الذكاء الاصطناعي لخطط السلامة والطوارئ.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#catalog"
                  className="px-5 py-3 rounded-lg bg-[#064E3B] text-white text-sm font-semibold hover:bg-[#047857] transition-colors whitespace-nowrap"
                >
                  استكشف البودكاست والكورسات
                </a>
                <a
                  href="#ai-meeting"
                  className="px-5 py-3 rounded-lg border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  جرب مساعد السلامة الذكي
                </a>
              </div>

              {/* Hero Accredited Safety Stickers Strip (Uploaded Assets Only) */}
              <div className="pt-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                  <span>استيكرات الكفاءة المعتمدة على الخوذة (9 Official Safety Stickers)</span>
                  <button
                    type="button"
                    onClick={() => navigateToPath('/skill-passport')}
                    className="text-[#064E3B] hover:underline font-bold bg-transparent border-0 cursor-pointer p-0 text-xs"
                  >
                    استعرض خوذة المهارات ←
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {STICKER_CATALOG.map((stk) => (
                    <button
                      key={stk.id}
                      type="button"
                      onClick={() => setStickersPageOpen(true)}
                      title={stk.name}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full overflow-hidden border border-slate-200 shadow-xs hover:scale-110 transition-transform bg-white p-0 cursor-pointer shrink-0"
                    >
                      <img
                        src={stk.assetPath}
                        alt={stk.name}
                        className="w-full h-full object-cover object-center scale-[1.06] block"
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 60-Second Cinematic Promotional Video Player */}
            <div className="lg:col-span-5">
              <HeroPromoPlayer user={user} onSignInPrompt={() => void handleSignIn()} />
            </div>
          </div>

          {/* 4-Column Pillar Strip */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-200">
            <a
              href="#catalog"
              className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 hover:border-[#064E3B]/40 transition-colors space-y-1.5"
            >
              <div className="flex items-center gap-2 text-[#064E3B] font-bold text-sm">
                <Headphones className="w-4 h-4" />
                <span>تعلّم بالبودكاست والكورسات</span>
              </div>
              <p className="text-xs text-slate-600">
                برامج لماذا السلامة وبوابتك للمجال والتأهيل الفني بصوت دائم وبث مباشر عبر تليغرام.
              </p>
            </a>

            <a
              href="#generators"
              className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 hover:border-[#064E3B]/40 transition-colors space-y-1.5"
            >
              <div className="flex items-center gap-2 text-[#064E3B] font-bold text-sm">
                <Wrench className="w-4 h-4" />
                <span>طوّر بتحليل المخاطر</span>
              </div>
              <p className="text-xs text-slate-600">
                مولدات هندسية لتحليل مخاطر العمل JSA / HIRA ومصفوفة PPE وتقارير الحوادث.
              </p>
            </a>

            <a
              href="#ai-meeting"
              className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 hover:border-[#064E3B]/40 transition-colors space-y-1.5"
            >
              <div className="flex items-center gap-2 text-[#064E3B] font-bold text-sm">
                <MessageSquareText className="w-4 h-4" />
                <span>قد باجتماعات الذكاء الاصطناعي</span>
              </div>
              <p className="text-xs text-slate-600">
                جلسات استشارية نصية وصوتية لتوليد خطط السلامة وخطط الطوارئ والإخلاء المعتمدة.
              </p>
            </a>

            <a
              href="#wallet"
              className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 hover:border-[#064E3B]/40 transition-colors space-y-1.5"
            >
              <div className="flex items-center gap-2 text-[#064E3B] font-bold text-sm">
                <Award className="w-4 h-4" />
                <span>اعتماد ثلاثي موحد</span>
              </div>
              <p className="text-xs text-slate-600">
                توليد تلقائي للشهادة وكارنيه Safe Era واستيكر الخوذة معاً فور الاجتياز والدفع.
              </p>
            </a>
          </div>
        </div>
      </section>

      <main>
        <WhyChooseSection />

        <PlatformStatsSection
          subscribersCount={platformStats?.subscribersCount ?? 0}
          coursesCount={catalogItems.length}
          trainingHours={totalTrainingHours}
          certificatesCount={platformStats?.certificatesCount ?? 0}
          loading={statsLoading}
        />

        <div className="no-print border-t border-slate-200">
          <CatalogSection
            items={catalogItems}
            audioMap={audioMap}
            audioObjectUrlMap={audioObjectUrlMap}
            audioPlayerRef={audioPlayerRef}
            activeAudioItem={activeAudioItem}
            isAudioPlaying={isAudioPlaying}
            generatingAudioId={generatingAudioId}
            downloadingAudioId={downloadingAudioId}
            publishingTelegramId={publishingTelegramId}
            audioErrorByItem={audioErrorByItem}
            telegramStatusByItem={telegramStatusByItem}
            user={user}
            userName={displayName}
            isAdmin={adminMode}
            attemptsMap={attemptsMap}
            entitlementsMap={entitlementsMap}
            paymentsByItem={paymentsByItem}
            credentialsMap={credentialsMap}
            listeningLogsMap={listeningLogsMap}
            reviewsByItem={reviewsByItem}
            onSignInPrompt={() => void handleSignIn()}
            onTogglePlayAudio={(item) => void handleTogglePlayLessonAudio(item)}
            onDownloadMp3={(item) => void handleDownloadLessonMp3(item)}
            onPublishTelegram={(item) => void handlePublishLessonToTelegram(item)}
            onAudioPlayStateChange={(playing) => setIsAudioPlaying(playing)}
            onRecordListening={(itemId) => void handleRecordListening(itemId)}
            studentCode={studentCode}
            onOpenQuiz={(item) => setQuizItem(item)}
            onOpenPayment={(item, mode = 'self_paced') => {
              setPaymentMode(mode);
              setPaymentItem(item);
            }}
            onOpenCredential={(cred) => setActiveCredential(cred)}
          />
        </div>

        <div className="no-print">
          <InsightsCenterSection
            insights={insightsList}
            user={user}
            subscribedInterests={subscribedInterests}
            savingInterests={savingInterests}
            onSaveInterests={(next) => void handleSaveAlertInterests(next)}
            onSignInPrompt={() => void handleSignIn()}
            onLaunchTool={(ctx) => {
              setToolPrefill(ctx);
              const targetId = ctx.target === 'emergency_plan' ? 'ai-meeting' : 'generators';
              document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
              showToast('تم ربط وتعبئة بيانات الأداة الذكية تلقائياً من التحليل ✅');
            }}
            onPlayLinkedPodcast={(podcastId) => {
              const found =
                catalogItems.find((c) => c.id === podcastId) ||
                catalogItems.find((c) => c.category === 'free_podcast') ||
                catalogItems[0];
              if (found) {
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                void handleTogglePlayLessonAudio(found);
              }
            }}
            selectedInsight={selectedInsight}
            onSelectInsight={(insight) => setSelectedInsight(insight)}
          />
        </div>

        <div className="border-t border-slate-200 bg-[#F6F7F8]">
          <StandardsLibrarySection
            user={user}
            onSignInPrompt={() => void handleSignIn()}
          />
        </div>

        <MeetFounderSection />

        <div className="border-t border-slate-200 bg-white">
          <GeneratorsHub
            user={user}
            prefillContext={toolPrefill}
            onSignInPrompt={() => void handleSignIn()}
          />
        </div>

        <div className="border-t border-slate-200">
          <AiMeetingRoom
            user={user}
            prefillContext={toolPrefill}
            onSignInPrompt={() => void handleSignIn()}
          />
        </div>

        <SafetyStickersPromoCard onOpenStickersPage={() => setStickersPageOpen(true)} />

        <div className="border-t border-slate-200 bg-white no-print">
          <CredentialsWallet
            user={user}
            userName={displayName}
            userProfile={userProfile}
            founderSignatureUrl={founderSignatureUrl}
            items={catalogItems}
            credentials={credentials}
            attempts={attempts}
            safetyDocs={safetyDocs}
            onSignInPrompt={() => void handleSignIn()}
            onOpenProfile={() => setProfileModalOpen(true)}
            onOpenMembershipCard={() => setMembershipModalOpen(true)}
            onOpenCredential={(cred) => setActiveCredential(cred)}
            onResumeQuiz={(item) => setQuizItem(item)}
            onNavigate={navigateToPath}
          />
        </div>

        {adminMode && user && (
          <div className="border-t border-slate-200 no-print">
            <AdminDashboard
              user={user}
              items={catalogItems}
              audioMap={audioMap}
              paymentRequests={paymentRequests}
              reviews={courseReviews}
              platformStats={platformStats}
              insights={insightsList}
              founderSignatureUrl={founderSignatureUrl}
              onFounderSignatureUpdated={(nextUrl) => setFounderSignatureUrl(nextUrl)}
              onAudioPersisted={(itemId, url) =>
                setAudioMap((prev) => ({ ...prev, [itemId]: url }))
              }
              onTelegramPublished={(itemId, msgId, pubAt) =>
                setCatalogItems((prev) =>
                  prev.map((it) =>
                    it.id === itemId
                      ? { ...it, telegramMessageId: msgId, telegramPublishedAt: pubAt }
                      : it,
                  ),
                )
              }
              onItemCreated={(newItem) =>
                setCatalogItems((prev) => [newItem, ...prev])
              }
              onItemUpdated={(updatedItem) =>
                setCatalogItems((prev) =>
                  prev.map((it) => (it.id === updatedItem.id ? updatedItem : it)),
                )
              }
              onItemDeleted={(itemId) =>
                setCatalogItems((prev) => prev.filter((it) => it.id !== itemId))
              }
              onStatsSynced={(nextStats) => setPlatformStats(nextStats)}
              onInsightSaved={(saved) =>
                setInsightsList((prev) => {
                  const exists = prev.some((it) => it.id === saved.id);
                  if (exists) {
                    return prev.map((it) => (it.id === saved.id ? saved : it));
                  }
                  return [saved, ...prev];
                })
              }
              onInsightDeleted={(insightId) =>
                setInsightsList((prev) => prev.filter((it) => it.id !== insightId))
              }
            />
          </div>
        )}

        {/* Join our Telegram Community Section with Test Message Ping */}
        <div className="border-t border-slate-200">
          <CommunitySection />
        </div>
      </main>

      {/* Clean Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 px-4 sm:px-6 no-print">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-[#064E3B]" />
            <span>Safe Era — منصة السلامة والصحة المهنية في مصر والوطن العربي</span>
          </div>
          <div>الدفع المعتمد: إنستا باي (InstaPay) · المحافظ الإلكترونية (كاش)</div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      {quizItem && user && (
        <QuizModal
          item={quizItem}
          user={user}
          userName={displayName}
          userProfile={userProfile}
          existingAttempt={attemptsMap[quizItem.id]}
          hasEntitlement={Boolean(entitlementsMap[quizItem.id])}
          existingCredential={credentialsMap[quizItem.id]}
          onClose={() => setQuizItem(null)}
          onOpenProfile={() => setProfileModalOpen(true)}
          onOpenPayment={(it, mode = 'self_paced') => {
            setPaymentMode(mode);
            setPaymentItem(it);
          }}
          onCredentialIssued={(cred) => {
            setQuizItem(null);
            setActiveCredential(cred);
            showToast('تم إصدار الشهادة وكارنيه الاعتماد واستيكر الخوذة معاً.');
          }}
        />
      )}

      {paymentItem && user && (
        <PaymentModal
          item={paymentItem}
          user={user}
          userName={displayName}
          initialMode={paymentMode}
          onClose={() => setPaymentItem(null)}
          onSubmitted={() => {
            setPaymentItem(null);
            showToast('تم إرسال طلب الدفع عبر كاش/إنستا باي وجارٍ المراجعة.');
          }}
        />
      )}

      {activeCredential && (() => {
        const resolvedCred =
          credentials.find((c) => c.id === activeCredential.id) || activeCredential;
        const matchedItem = catalogItems.find((i) => i.id === resolvedCred.itemId) || null;
        return (
          <CredentialStudioModal
            credential={resolvedCred}
            userProfile={userProfile}
            catalogItem={matchedItem}
            attemptScore={attemptsMap[resolvedCred.itemId]?.score}
            founderSignatureUrl={founderSignatureUrl}
            isAdmin={adminMode}
            onFounderSignatureUpdated={(nextUrl) => setFounderSignatureUrl(nextUrl)}
            onClose={() => setActiveCredential(null)}
            onOpenProfile={() => setProfileModalOpen(true)}
          />
        );
      })()}

      {user && (
        <MembershipCardModal
          open={membershipModalOpen}
          user={user}
          userProfile={userProfile}
          credentials={credentials}
          attempts={attempts}
          onClose={() => setMembershipModalOpen(false)}
          onOpenProfile={() => setProfileModalOpen(true)}
          onNavigate={navigateToPath}
        />
      )}

      {stickersPageOpen && (
        <MySafetyStickersPage
          user={user}
          userName={displayName}
          userProfile={userProfile}
          credentials={credentials}
          attempts={attempts}
          onClose={() => setStickersPageOpen(false)}
          onSignInPrompt={() => void handleSignIn()}
          onOpenMembershipCard={() => {
            setStickersPageOpen(false);
            setMembershipModalOpen(true);
          }}
        />
      )}

      {user && (
        <SubscriberProfileModal
          open={profileModalOpen}
          user={user}
          profile={userProfile}
          studentCode={studentCode}
          credentials={credentials}
          onClose={() => setProfileModalOpen(false)}
          onSaved={(updated, syncedCount) => {
            setUserProfile(updated);
            setDisplayName(updated.displayName);
            setProfileModalOpen(false);
            showToast(
              syncedCount > 0
                ? `تم حفظ ملفك الشخصي وتحديث ${syncedCount} شهادة سابقة تلقائياً ✅`
                : 'تم حفظ بيانات ملفك الشخصي وصورتك للشهادات بنجاح ✅',
            );
            void syncUserMemberRecord({
              user,
              userProfile: updated,
              credentials,
              attempts,
            }).catch((err) => console.warn('Member sync notice:', err));
          }}
        />
      )}

      <NotificationsDrawer
        open={notifOpen}
        notifications={allNotifications}
        readBroadcastIds={readBroadcastIds}
        onClose={() => setNotifOpen(false)}
        onMarkRead={(n) => void handleMarkNotifRead(n)}
      />

      {verificationCertId && (
        <CertificateVerificationModal
          certificateIdParam={verificationCertId}
          onClose={() => setVerificationCertId(null)}
          onOpenCredential={(cred) => setActiveCredential(cred)}
        />
      )}

      <AuthModal
        open={authModalOpen}
        signingIn={signingIn}
        errorInfo={authErrorInfo}
        onClose={() => setAuthModalOpen(false)}
        onGooglePopupSignIn={handleGooglePopupSignIn}
        onGoogleRedirectSignIn={handleGoogleRedirectSignIn}
      />
    </div>
  );
}
