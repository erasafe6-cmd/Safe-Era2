import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  Ban,
  BarChart3,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  PenTool,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  CATEGORY_LABELS,
  getCategoryLabel,
  getEnglishCourseTitle,
  getEnglishLevelLabel,
  getTrainingHoursValue,
  SEED_CATALOG,
  type CatalogCategory,
  type CatalogItem,
} from '../data/seedCatalog';
import type {
  CourseReview,
  IssuedCredential,
  KnowledgeInsight,
  MemberRecord,
  MemberStatus,
  PaymentRequest,
  PlatformStats,
  UserProfile,
} from '../types/platform';
import { AdminInsightsManager } from './AdminInsightsManager';
import { FOUNDER_SIGNATURE_STORAGE_KEY } from '../utils/credentialRenderer';
import {
  resolveUserMemberId,
  sanitizeCertificateId,
  sanitizeMemberId,
  syncIssuedCredentialAcrossCollections,
} from '../utils/memberDirectory';
import {
  db,
  handleFirestoreError,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';

interface AdminDashboardProps {
  user: User;
  items: CatalogItem[];
  audioMap: Record<string, string>;
  paymentRequests: PaymentRequest[];
  reviews: CourseReview[];
  platformStats: PlatformStats | null;
  insights: KnowledgeInsight[];
  founderSignatureUrl?: string | null;
  onFounderSignatureUpdated?: (nextUrl: string | null) => void;
  onAudioPersisted: (itemId: string, audioUrl: string) => void;
  onTelegramPublished: (itemId: string, messageId: number | null, publishedAt: string) => void;
  onItemCreated: (item: CatalogItem) => void;
  onItemUpdated: (item: CatalogItem) => void;
  onItemDeleted: (itemId: string) => void;
  onStatsSynced: (stats: PlatformStats) => void;
  onInsightSaved: (insight: KnowledgeInsight) => void;
  onInsightDeleted: (insightId: string) => void;
}

export function AdminDashboard({
  user,
  items,
  audioMap,
  paymentRequests,
  reviews,
  platformStats,
  insights,
  founderSignatureUrl,
  onFounderSignatureUpdated,
  onAudioPersisted,
  onTelegramPublished,
  onItemCreated,
  onItemUpdated,
  onItemDeleted,
  onStatsSynced,
  onInsightSaved,
  onInsightDeleted,
}: AdminDashboardProps) {
  const [tgStatus, setTgStatus] = useState<{
    configured: boolean;
    channelPreview: string | null;
  }>({ configured: false, channelPreview: null });
  const [autoPublishTg, setAutoPublishTg] = useState(true);
  const [testingTg, setTestingTg] = useState(false);
  const [busyEpisodeId, setBusyEpisodeId] = useState<string | null>(null);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // New Episode / Course Form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<CatalogCategory>('free_podcast');
  const [newInstructor, setNewInstructor] = useState('م. طارق المنشاوي');
  const [newFee, setNewFee] = useState('150');
  const [newLivePrice, setNewLivePrice] = useState('950');
  const [newLiveSessionsLabel, setNewLiveSessionsLabel] = useState(
    '٥ جلسات أونلاين تفاعلية مباشرة مع المدرب شخصياً',
  );
  const [newDurationHours, setNewDurationHours] = useState('0.5');
  const [newStandardRef, setNewStandardRef] = useState('OSHA · ISO 45001');
  const [newScript, setNewScript] = useState('');
  const [creatingEpisode, setCreatingEpisode] = useState(false);

  // Control Center: Course/Episode Deletion, Inline Pricing Editor & Stats Sync
  const [catalogFilter, setCatalogFilter] = useState<'all' | CatalogCategory>('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CatalogItem | null>(null);
  const [deletingItem, setDeletingItem] = useState(false);
  const [syncingStats, setSyncingStats] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editPriceEgp, setEditPriceEgp] = useState('0');
  const [editLivePriceEgp, setEditLivePriceEgp] = useState('0');
  const [editCredentialFeeEgp, setEditCredentialFeeEgp] = useState('0');
  const [savingPriceId, setSavingPriceId] = useState<string | null>(null);
  const [savingCertSignature, setSavingCertSignature] = useState(false);

  // Manual Credential Issue state
  const [directoryUsers, setDirectoryUsers] = useState<UserProfile[]>([]);
  const [loadingDirectoryUsers, setLoadingDirectoryUsers] = useState(false);
  const [manualUserId, setManualUserId] = useState('');
  const [manualItemId, setManualItemId] = useState(() => items[0]?.id || '');
  const [manualScore, setManualScore] = useState('95');
  const [issuingManualCred, setIssuingManualCred] = useState(false);

  // Admin Governance & Exception Controls: Suspension, Revocation, Fraud Review, Manual Corrections
  const [govMemberIdInput, setGovMemberIdInput] = useState('');
  const [govMemberRecord, setGovMemberRecord] = useState<MemberRecord | null>(null);
  const [govMemberBusy, setGovMemberBusy] = useState(false);
  const [govCertIdInput, setGovCertIdInput] = useState('');
  const [govCertRecord, setGovCertRecord] = useState<{
    certificateId: string;
    memberId: string;
    studentName: string;
    courseName: string;
    trainingHours: string;
    assessmentScore: string;
    certificateLevel: string;
    completionDate: string;
    verificationStatus: 'Verified' | 'Revoked' | 'Pending' | 'Active';
  } | null>(null);
  const [govCertBusy, setGovCertBusy] = useState(false);
  const [fraudNotesByReqId, setFraudNotesByReqId] = useState<Record<string, string>>({});

  async function loadDirectoryUsers() {
    setLoadingDirectoryUsers(true);
    try {
      const snap = await getDocs(query(collection(db, 'users'), limit(150)));
      const loaded = snap.docs
        .map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) }))
        .sort((a, b) => (a.displayName || '').localeCompare(b.displayName || ''));
      setDirectoryUsers(loaded);
      if (!manualUserId && loaded.length > 0) {
        setManualUserId(loaded[0].uid);
      }
      if (!govMemberIdInput && loaded.length > 0) {
        const firstMid = resolveUserMemberId({ uid: loaded[0].uid } as User, loaded[0]);
        if (firstMid) setGovMemberIdInput(firstMid);
      }
    } catch (err) {
      console.warn('Directory users load notice:', err);
    } finally {
      setLoadingDirectoryUsers(false);
    }
  }

  useEffect(() => {
    void loadDirectoryUsers();
  }, []);

  async function handleLookupGovMember(targetIdRaw?: string) {
    const cleanId = sanitizeMemberId(targetIdRaw ?? govMemberIdInput);
    if (!cleanId) {
      setStatusFeedback('يرجى إدخال رقم عضوية صالح (مثل SE-123456).');
      return;
    }
    setGovMemberBusy(true);
    setStatusFeedback(null);
    try {
      const snap = await getDoc(doc(db, 'members', cleanId));
      if (!snap.exists()) {
        setGovMemberRecord(null);
        setStatusFeedback(`لم يتم العثور على سجل عضوية للرقم ${cleanId}.`);
      } else {
        setGovMemberRecord(snap.data() as MemberRecord);
        setGovMemberIdInput(cleanId);
      }
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر تحميل سجل العضوية.');
    } finally {
      setGovMemberBusy(false);
    }
  }

  async function handleGovMemberStatusUpdate(nextStatus: MemberStatus) {
    if (!govMemberRecord) return;
    setGovMemberBusy(true);
    setStatusFeedback(null);
    try {
      await updateDoc(doc(db, 'members', govMemberRecord.memberId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setGovMemberRecord({ ...govMemberRecord, status: nextStatus });
      setStatusFeedback(
        `تم تحديث حالة العضو ${govMemberRecord.memberId} إلى "${nextStatus}" بنجاح ✅`,
      );
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر تحديث حالة العضو.');
    } finally {
      setGovMemberBusy(false);
    }
  }

  async function handleLookupGovCert(targetCertRaw?: string) {
    const cleanCertId = sanitizeCertificateId(targetCertRaw ?? govCertIdInput);
    if (!cleanCertId) {
      setStatusFeedback('يرجى إدخال رقم شهادة صالح (Certificate ID).');
      return;
    }
    setGovCertBusy(true);
    setStatusFeedback(null);
    try {
      const snap = await getDoc(doc(db, 'certificates', cleanCertId));
      if (!snap.exists()) {
        setGovCertRecord(null);
        setStatusFeedback(`لم يتم العثور على شهادة برقم ${cleanCertId} في سجل التحقق العام.`);
      } else {
        const d = snap.data() as Record<string, unknown>;
        setGovCertRecord({
          certificateId: String(d.certificateId || cleanCertId),
          memberId: String(d.memberId || ''),
          studentName: String(d.studentName || ''),
          courseName: String(d.courseName || ''),
          trainingHours: String(d.trainingHours || ''),
          assessmentScore: String(d.assessmentScore || ''),
          certificateLevel: String(d.certificateLevel || ''),
          completionDate: String(d.completionDate || ''),
          verificationStatus:
            d.verificationStatus === 'Revoked'
              ? 'Revoked'
              : d.verificationStatus === 'Pending'
                ? 'Pending'
                : 'Verified',
        });
        setGovCertIdInput(cleanCertId);
      }
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر تحميل بيانات الشهادة.');
    } finally {
      setGovCertBusy(false);
    }
  }

  async function handleGovCertRevokeToggle(nextStatus: 'Verified' | 'Revoked') {
    if (!govCertRecord) return;
    setGovCertBusy(true);
    setStatusFeedback(null);
    try {
      await updateDoc(doc(db, 'certificates', govCertRecord.certificateId), {
        verificationStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setGovCertRecord({ ...govCertRecord, verificationStatus: nextStatus });
      setStatusFeedback(
        nextStatus === 'Revoked'
          ? `تم سحب وإلغاء اعتماد الشهادة ${govCertRecord.certificateId} (Revoked) ✅`
          : `تمت استعادة اعتماد الشهادة ${govCertRecord.certificateId} (Verified) ✅`,
      );
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر تحديث حالة الشهادة.');
    } finally {
      setGovCertBusy(false);
    }
  }

  async function handleGovCertCorrectionSave(e: FormEvent) {
    e.preventDefault();
    if (!govCertRecord) return;
    setGovCertBusy(true);
    setStatusFeedback(null);
    try {
      await updateDoc(doc(db, 'certificates', govCertRecord.certificateId), {
        studentName: govCertRecord.studentName.trim().slice(0, 140),
        courseName: govCertRecord.courseName.trim().slice(0, 200),
        trainingHours: govCertRecord.trainingHours.trim().slice(0, 60),
        assessmentScore: govCertRecord.assessmentScore.trim().slice(0, 60),
        certificateLevel: govCertRecord.certificateLevel.trim().slice(0, 60),
        updatedAt: serverTimestamp(),
      });
      setStatusFeedback(
        `تم حفظ التصحيح اليدوي لبيانات الشهادة ${govCertRecord.certificateId} بنجاح ✅`,
      );
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر حفظ التصحيح اليدوي للشهادة.');
    } finally {
      setGovCertBusy(false);
    }
  }

  useEffect(() => {
    if (!manualItemId && items.length > 0) {
      setManualItemId(items[0].id);
    }
  }, [items, manualItemId]);

  async function handleAdminSignatureUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      setStatusFeedback('يرجى اختيار ملف صورة صالح للتوقيع (PNG / JPG / SVG).');
      return;
    }
    setSavingCertSignature(true);
    setStatusFeedback(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('تعذر قراءة ملف التوقيع.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('تعذر تحميل صورة التوقيع.'));
          img.onload = () => {
            const maxW = 640;
            const maxH = 260;
            const scale = Math.min(1, maxW / img.width, maxH / img.height);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('تعذر معالجة صورة التوقيع.'));
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/png'));
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });

      await setDoc(
        doc(db, 'platformSettings', 'certificate'),
        {
          founderSignatureUrl: dataUrl.slice(0, 240000),
          founderName: 'Mohamed Zain Alabedin',
          founderTitle: 'Founder & Lead HSE Instructor',
          updatedBy: user.email || 'admin',
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      try {
        localStorage.setItem(FOUNDER_SIGNATURE_STORAGE_KEY, dataUrl);
      } catch {
        // Ignore storage error
      }
      onFounderSignatureUpdated?.(dataUrl);
      setStatusFeedback('تم اعتماد وحفظ صورة التوقيع الرسمي للمؤسس على جميع الشهادات الدولية ✅');
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر حفظ التوقيع الرسمي.');
    } finally {
      setSavingCertSignature(false);
    }
  }

  async function handleAdminSignatureReset() {
    setSavingCertSignature(true);
    setStatusFeedback(null);
    try {
      await setDoc(
        doc(db, 'platformSettings', 'certificate'),
        {
          founderSignatureUrl: null,
          founderName: 'Mohamed Zain Alabedin',
          founderTitle: 'Founder & Lead HSE Instructor',
          updatedBy: user.email || 'admin',
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      try {
        localStorage.removeItem(FOUNDER_SIGNATURE_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }
      onFounderSignatureUpdated?.(null);
      setStatusFeedback('تمت استعادة التوقيع الخطي الافتراضي للأكاديمية.');
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر استعادة التوقيع الافتراضي.');
    } finally {
      setSavingCertSignature(false);
    }
  }

  useEffect(() => {
    fetch('/api/telegram/status')
      .then((r) => r.json())
      .then((d) => setTgStatus(d))
      .catch(() => {});
  }, []);

  async function handlePaymentDecision(
    reqItem: PaymentRequest,
    decision: 'approved' | 'rejected',
  ) {
    setBusyPaymentId(reqItem.id);
    setStatusFeedback(null);
    try {
      const batch = writeBatch(db);
      const fraudNote = (fraudNotesByReqId[reqItem.id] || '').trim().slice(0, 320);
      batch.update(doc(db, 'paymentRequests', reqItem.id), {
        status: decision,
        reviewedBy: user.email || 'knightsacademy3@gmail.com',
        ...(fraudNote ? { notes: fraudNote } : {}),
        updatedAt: serverTimestamp(),
      });

      let credentialIssuedNow = false;
      let issuedCatalogMeta: CatalogItem | null = null;
      let issuedSubProfile: Partial<UserProfile> | null = null;
      let issuedCredPayload: IssuedCredential | null = null;
      if (decision === 'approved') {
        const entitlementId = `${reqItem.userId}_${reqItem.itemId}`;
        batch.set(doc(db, 'entitlements', entitlementId), {
          userId: reqItem.userId,
          itemId: reqItem.itemId,
          paymentRequestId: reqItem.id,
          grantedBy: user.email || 'knightsacademy3@gmail.com',
          enrollmentMode: reqItem.enrollmentMode || 'self_paced',
          createdAt: serverTimestamp(),
        });

        // Check if subscriber already passed the quiz; if so, auto-issue the 3-piece bundle with their saved profile data!
        const attemptSnap = await getDoc(doc(db, 'quizAttempts', entitlementId));
        const catalogMeta = items.find((i) => i.id === reqItem.itemId);

        if (attemptSnap.exists() && attemptSnap.data()?.passed === true && catalogMeta) {
          let subProfile: {
            displayName?: string;
            englishName?: string | null;
            photoUrl?: string | null;
            studentCode?: string;
          } = {};
          try {
            const subSnap = await getDoc(doc(db, 'users', reqItem.userId));
            if (subSnap.exists()) {
              subProfile = subSnap.data() as typeof subProfile;
            }
          } catch {
            // Fall back cleanly to payment request metadata
          }
          issuedCatalogMeta = catalogMeta;
          issuedSubProfile = {
            displayName: subProfile.displayName || reqItem.userName,
            englishName: subProfile.englishName ?? undefined,
            photoUrl: subProfile.photoUrl ?? undefined,
            studentCode: subProfile.studentCode,
          };

          const rawStudent =
            (subProfile.studentCode || reqItem.userId.slice(0, 3))
              .replace(/[^a-zA-Z0-9]/g, '')
              .toUpperCase()
              .slice(0, 3) || reqItem.userId.slice(0, 3).toUpperCase();
          const rawCourseCode =
            catalogMeta.credentialCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) ||
            'SE';
          const compositeCode = `${rawCourseCode}-${rawStudent}`;
          const rawCatSerial = catalogMeta.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
          const serialNumber = `SE-${new Date().getFullYear()}-${rawCatSerial}-${reqItem.userId.slice(0, 4).toUpperCase()}`;

          const attemptScore = Math.min(100, Math.max(80, Math.round(Number(attemptSnap.data()?.score ?? 95))));
          const courseEnglishTitle = getEnglishCourseTitle(catalogMeta).slice(0, 200);
          const trainingHours = getTrainingHoursValue(catalogMeta);
          const certificateLevel = getEnglishLevelLabel(catalogMeta).slice(0, 80);
          const resolvedArabicName = (subProfile.displayName || reqItem.userName).slice(0, 120);

          issuedCredPayload = {
            id: entitlementId,
            userId: reqItem.userId,
            userName: resolvedArabicName,
            certEnglishName: subProfile.englishName
              ? String(subProfile.englishName).slice(0, 120)
              : undefined,
            userPhotoUrl: subProfile.photoUrl ? String(subProfile.photoUrl) : undefined,
            studentCode: rawStudent,
            compositeCode,
            itemId: catalogMeta.id,
            itemTitle: catalogMeta.title,
            courseEnglishTitle,
            trainingHours,
            assessmentScore: attemptScore,
            certificateLevel,
            category: catalogMeta.category,
            credentialCode: rawCourseCode,
            specialtyTitle: catalogMeta.specialtyTitle,
            serialNumber,
          };

          batch.set(doc(db, 'issuedCredentials', entitlementId), {
            userId: issuedCredPayload.userId,
            userName: issuedCredPayload.userName,
            certEnglishName: issuedCredPayload.certEnglishName ?? null,
            userPhotoUrl: issuedCredPayload.userPhotoUrl ?? null,
            studentCode: rawStudent,
            compositeCode,
            itemId: issuedCredPayload.itemId,
            itemTitle: issuedCredPayload.itemTitle,
            courseEnglishTitle,
            trainingHours,
            assessmentScore: attemptScore,
            certificateLevel,
            category: issuedCredPayload.category,
            credentialCode: rawCourseCode,
            specialtyTitle: issuedCredPayload.specialtyTitle,
            serialNumber,
            createdAt: serverTimestamp(),
          });
          credentialIssuedNow = true;
        }

        const notifRef = doc(collection(db, 'notifications'));
        batch.set(notifRef, {
          userId: reqItem.userId,
          title: credentialIssuedNow
            ? 'تم اعتماد الدفع وإصدار شهاداتك'
            : reqItem.enrollmentMode === 'live_instructor'
              ? 'تم اعتماد حجز الكورس الأونلاين التفاعلي مع المدرب'
              : 'تم اعتماد الدفع بنجاح',
          body: credentialIssuedNow
            ? `تم تأكيد الدفع وإصدار الشهادة وكارنيه الاعتماد واستيكر الخوذة لبرنامج "${reqItem.itemTitle}".`
            : reqItem.enrollmentMode === 'live_instructor'
              ? `تم تأكيد حجزك الأونلاين مع المدرب لبرنامج "${reqItem.itemTitle}". سيتم التواصل معك على ${reqItem.bookingPhone || 'الرقم المسجل'} لتأكيد رابط الجلسات.`
              : `تم تفعيل الدفع لبرنامج "${reqItem.itemTitle}". أكمل الاختبار لتوليد الشهادة والكارنيه واستيكر الخوذة تلقائياً.`,
          type: credentialIssuedNow ? 'credential' : 'payment',
          read: false,
          createdAt: serverTimestamp(),
        });
      } else {
        const notifRef = doc(collection(db, 'notifications'));
        batch.set(notifRef, {
          userId: reqItem.userId,
          title: 'تحديث بخصوص طلب الدفع',
          body: `تعذر مطابقة الرقم المرجعي لطلب "${reqItem.itemTitle}". يرجى مراجعة البيانات وإعادة الإرسال.`,
          type: 'payment',
          read: false,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();

      if (credentialIssuedNow && issuedCatalogMeta && issuedCredPayload) {
        try {
          await syncIssuedCredentialAcrossCollections({
            credential: issuedCredPayload,
            targetUser: {
              uid: reqItem.userId,
              displayName: issuedSubProfile?.displayName || reqItem.userName,
              email: reqItem.userEmail,
              photoURL: issuedSubProfile?.photoUrl || null,
            } as User,
            targetUserProfile: issuedSubProfile,
            course: issuedCatalogMeta,
            actingAdminUser: user,
          });
        } catch (syncErr) {
          console.warn('Admin approval full collection sync notice:', syncErr);
        }
        try {
          const statsRef = doc(db, 'platformStats', 'public');
          const statsSnap = await getDoc(statsRef);
          if (statsSnap.exists()) {
            await updateDoc(statsRef, {
              certificatesCount: increment(1),
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-blocking stats increment
        }
      }

      setStatusFeedback(
        decision === 'approved'
          ? `تم اعتماد دفع ${reqItem.userName} وإرسال تنبيه فوري.`
          : `تم رفض طلب ${reqItem.userName}.`,
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `paymentRequests/${reqItem.id}`);
      } catch (wrapped) {
        setStatusFeedback(wrapped instanceof Error ? wrapped.message : 'تعذر تحديث الطلب.');
      }
    } finally {
      setBusyPaymentId(null);
    }
  }

  async function handleManualCredentialIssue(e: FormEvent) {
    e.preventDefault();
    const targetProfile = directoryUsers.find((u) => u.uid === manualUserId);
    const catalogMeta = items.find((i) => i.id === manualItemId);
    if (!targetProfile || !catalogMeta) {
      setStatusFeedback('يرجى اختيار مشترك وبرنامج تدريبي صحيح قبل الإصدار اليدوي.');
      return;
    }

    setIssuingManualCred(true);
    setStatusFeedback(null);
    const credDocId = `${targetProfile.uid}_${catalogMeta.id}`;

    try {
      const credRef = doc(db, 'issuedCredentials', credDocId);
      const existingCredSnap = await getDoc(credRef);

      let credPayload: IssuedCredential;
      let createdNew = false;

      if (existingCredSnap.exists()) {
        const existingData = existingCredSnap.data() as Omit<IssuedCredential, 'id'>;
        credPayload = {
          id: credDocId,
          ...existingData,
        };
      } else {
        const rawStudent =
          (targetProfile.studentCode || targetProfile.uid.slice(0, 3))
            .replace(/[^a-zA-Z0-9]/g, '')
            .toUpperCase()
            .slice(0, 3) || targetProfile.uid.slice(0, 3).toUpperCase();
        const rawCourseCode =
          catalogMeta.credentialCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) ||
          'SE';
        const compositeCode = `${rawCourseCode}-${rawStudent}`;
        const rawCatSerial = catalogMeta.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
        const serialNumber = `SE-${new Date().getFullYear()}-${rawCatSerial}-${targetProfile.uid.slice(0, 4).toUpperCase()}`;
        const clampedScore = Math.min(100, Math.max(80, Math.round(Number(manualScore) || 95)));
        const courseEnglishTitle = getEnglishCourseTitle(catalogMeta).slice(0, 200);
        const trainingHours = getTrainingHoursValue(catalogMeta);
        const certificateLevel = getEnglishLevelLabel(catalogMeta).slice(0, 80);

        credPayload = {
          id: credDocId,
          userId: targetProfile.uid,
          userName: (targetProfile.displayName || targetProfile.email || 'Safe Era Member').slice(
            0,
            120,
          ),
          certEnglishName: targetProfile.englishName
            ? String(targetProfile.englishName).slice(0, 120)
            : undefined,
          userPhotoUrl: targetProfile.photoUrl ? String(targetProfile.photoUrl) : undefined,
          studentCode: rawStudent,
          compositeCode,
          itemId: catalogMeta.id,
          itemTitle: catalogMeta.title.slice(0, 200),
          courseEnglishTitle,
          trainingHours,
          assessmentScore: clampedScore,
          certificateLevel,
          category: catalogMeta.category,
          credentialCode: rawCourseCode,
          specialtyTitle: catalogMeta.specialtyTitle.slice(0, 140),
          serialNumber,
        };

        await setDoc(credRef, {
          userId: credPayload.userId,
          userName: credPayload.userName,
          certEnglishName: credPayload.certEnglishName ?? null,
          userPhotoUrl: credPayload.userPhotoUrl ?? null,
          studentCode: rawStudent,
          compositeCode,
          itemId: credPayload.itemId,
          itemTitle: credPayload.itemTitle,
          courseEnglishTitle,
          trainingHours,
          assessmentScore: clampedScore,
          certificateLevel,
          category: credPayload.category,
          credentialCode: rawCourseCode,
          specialtyTitle: credPayload.specialtyTitle,
          serialNumber,
          createdAt: serverTimestamp(),
        });

        await addDoc(collection(db, 'notifications'), {
          userId: targetProfile.uid,
          title: 'تم إصدار شهادة واعتماد مهني من الإدارة',
          body: `تم إصدار الشهادة وكارنيه Safe Era واستيكر الخوذة لبرنامج "${catalogMeta.title}" ومزامنتها في حسابك.`,
          type: 'credential',
          read: false,
          createdAt: serverTimestamp(),
        });

        try {
          const statsRef = doc(db, 'platformStats', 'public');
          const statsSnap = await getDoc(statsRef);
          if (statsSnap.exists()) {
            await updateDoc(statsRef, {
              certificatesCount: increment(1),
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // Non-blocking stats increment
        }
        createdNew = true;
      }

      const syncResult = await syncIssuedCredentialAcrossCollections({
        credential: credPayload,
        targetUser: {
          uid: targetProfile.uid,
          displayName: targetProfile.displayName,
          email: targetProfile.email,
          photoURL: targetProfile.photoUrl || null,
        } as User,
        targetUserProfile: targetProfile,
        course: catalogMeta,
        actingAdminUser: user,
      });

      setStatusFeedback(
        `${createdNew ? 'تم الإصدار اليدوي ومزامنة جميع السجلات' : 'تمت إعادة مزامنة الشهادة الحالية'}: العضو ${syncResult.memberId} · الشهادة ${syncResult.certificateId || credPayload.serialNumber}${syncResult.awardedSticker ? ` · استيكر ${syncResult.awardedSticker}` : ''} ✅`,
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `issuedCredentials/${credDocId}`);
      } catch (wrapped) {
        setStatusFeedback(
          wrapped instanceof Error ? wrapped.message : 'تعذر تنفيذ الإصدار اليدوي للشهادة.',
        );
      }
    } finally {
      setIssuingManualCred(false);
    }
  }

  async function syncCatalogMetaToFirestore(
    item: CatalogItem,
    patch: {
      audioUrl?: string;
      audioGenerated?: boolean;
      telegramMessageId?: number | null;
      telegramPublishedAt?: string | null;
      priceEgp?: number;
      livePriceEgp?: number;
      credentialFeeEgp?: number;
    },
  ) {
    try {
      const ref = doc(db, 'catalogItems', item.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } else {
        const resolvedPrice = patch.priceEgp ?? item.priceEgp;
        const resolvedCredentialFee = patch.credentialFeeEgp ?? item.credentialFeeEgp;
        const resolvedLivePrice =
          typeof patch.livePriceEgp === 'number' ? patch.livePriceEgp : item.livePriceEgp;
        const payload: Record<string, unknown> = {
          id: item.id,
          category: item.category,
          title: item.title,
          subtitle: item.subtitle,
          instructor: item.instructor,
          durationLabel: item.durationLabel,
          durationHours: item.durationHours ?? (item.category === 'advanced_course' ? 10 : 0.5),
          levelLabel: item.levelLabel,
          standardRef: item.standardRef,
          credentialCode: item.credentialCode,
          specialtyTitle: item.specialtyTitle,
          priceEgp: resolvedPrice,
          credentialFeeEgp: resolvedCredentialFee,
          description: item.description,
          script: item.script,
          audioGenerated: patch.audioGenerated ?? Boolean(audioMap[item.id] || item.audioUrl),
          audioUrl: patch.audioUrl ?? audioMap[item.id] ?? item.audioUrl ?? '',
          telegramMessageId: patch.telegramMessageId ?? item.telegramMessageId ?? null,
          telegramPublishedAt: patch.telegramPublishedAt ?? item.telegramPublishedAt ?? null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (typeof resolvedLivePrice === 'number') {
          payload.livePriceEgp = resolvedLivePrice;
        }
        if (item.liveSessionsLabel) {
          payload.liveSessionsLabel = item.liveSessionsLabel;
        }
        await setDoc(ref, payload);
      }
    } catch (err) {
      console.warn('Catalog metadata sync warning:', err);
      throw err;
    }
  }

  function openPriceEditor(item: CatalogItem) {
    setEditingPriceId(item.id);
    setEditPriceEgp(String(item.priceEgp ?? 0));
    setEditLivePriceEgp(String(item.livePriceEgp ?? item.priceEgp ?? 0));
    setEditCredentialFeeEgp(String(item.credentialFeeEgp ?? 0));
  }

  async function handleSaveCatalogPrices(item: CatalogItem) {
    const nextPrice = Math.min(100000, Math.max(0, Math.round(Number(editPriceEgp) || 0)));
    const nextCredFee = Math.min(
      100000,
      Math.max(0, Math.round(Number(editCredentialFeeEgp) || 0)),
    );
    const nextLivePrice = Math.min(
      100000,
      Math.max(0, Math.round(Number(editLivePriceEgp) || 0)),
    );

    setSavingPriceId(item.id);
    setStatusFeedback(null);
    try {
      const patch: {
        priceEgp: number;
        credentialFeeEgp: number;
        livePriceEgp?: number;
      } = {
        priceEgp: nextPrice,
        credentialFeeEgp: nextCredFee,
      };
      if (item.category === 'advanced_course' || typeof item.livePriceEgp === 'number') {
        patch.livePriceEgp = nextLivePrice;
      }

      await syncCatalogMetaToFirestore(item, patch);

      const updatedItem: CatalogItem = {
        ...item,
        priceEgp: nextPrice,
        credentialFeeEgp: nextCredFee,
        ...(typeof patch.livePriceEgp === 'number' ? { livePriceEgp: patch.livePriceEgp } : {}),
      };
      onItemUpdated(updatedItem);
      setEditingPriceId(null);

      const isNowFreeAutoCert =
        updatedItem.category === 'free_podcast' ||
        (updatedItem.priceEgp === 0 && updatedItem.credentialFeeEgp === 0);
      setStatusFeedback(
        isNowFreeAutoCert
          ? `تم تحديث أسعار "${item.title}" بنجاح — البرنامج الآن مجاني بالكامل ويُصدر الشهادة تلقائياً عند اجتياز الاختبار بنسبة 80% فأكثر.`
          : `تم تحديث أسعار "${item.title}" (القراءة: ${nextPrice} ج.م${
              typeof patch.livePriceEgp === 'number' ? ` · المباشر: ${patch.livePriceEgp} ج.م` : ''
            } · الشهادة: ${nextCredFee} ج.م).`,
      );
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر حفظ تعديل الأسعار.');
    } finally {
      setSavingPriceId(null);
    }
  }

  async function handleGenerateAndOptionalTelegram(item: CatalogItem) {
    setBusyEpisodeId(item.id);
    setStatusFeedback(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/podcast/generate-audio', {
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
          categoryLabel: getCategoryLabel(item.category),
          autoPublishTelegram: autoPublishTg,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        audioUrl?: string;
        generatedNow?: boolean;
        telegram?: { ok?: boolean; error?: string; telegramMessageId?: number; publishedAt?: string };
        error?: string;
      };
      if (!res.ok || !data.audioUrl) {
        throw new Error(data.error || 'تعذر توليد الصوت.');
      }
      onAudioPersisted(item.id, data.audioUrl);
      await syncCatalogMetaToFirestore(item, {
        audioGenerated: true,
        audioUrl: data.audioUrl,
        ...(data.telegram?.ok
          ? {
              telegramMessageId: data.telegram.telegramMessageId ?? null,
              telegramPublishedAt: data.telegram.publishedAt ?? null,
            }
          : {}),
      });

      if (data.telegram?.ok && data.telegram.publishedAt) {
        onTelegramPublished(
          item.id,
          data.telegram.telegramMessageId ?? null,
          data.telegram.publishedAt,
        );
        await addDoc(collection(db, 'notifications'), {
          userId: 'all',
          title: 'حلقة بودكاست جديدة متاحة الآن',
          body: `تم نشر "${item.title}" على المنصة وقناة تليغرام Safe Era.`,
          type: 'telegram',
          read: false,
          createdAt: serverTimestamp(),
        });
        setStatusFeedback(`تم حفظ الصوت الدائم وبث "${item.title}" إلى قناة تليغرام بنجاح.`);
      } else if (autoPublishTg && data.telegram?.error) {
        setStatusFeedback(`تم حفظ الصوت الدائم على المنصة. تنبيه تليغرام: ${data.telegram.error}`);
      } else {
        setStatusFeedback(
          data.generatedNow
            ? `تم توليد وحفظ الصوت الدائم للحلقة "${item.title}".`
            : `الحلقة "${item.title}" محفوظة مسبقاً بصوتها الدائم.`,
        );
      }
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر تنفيذ العملية.');
    } finally {
      setBusyEpisodeId(null);
    }
  }

  async function handleTestTelegramConnection() {
    setTestingTg(true);
    setStatusFeedback(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/telegram/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'تعذر الاتصال بقناة التليجرام.');
      }
      setStatusFeedback(data.message || 'تم التحقق من ربط قناة التليجرام بنجاح ✅');
    } catch (err) {
      setStatusFeedback(
        err instanceof Error ? err.message : 'تعذر اختبار اتصال قناة التليجرام.',
      );
    } finally {
      setTestingTg(false);
    }
  }

  async function handlePublishOnlyTelegram(item: CatalogItem) {
    setBusyEpisodeId(item.id);
    setStatusFeedback(null);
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
          categoryLabel: getCategoryLabel(item.category),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        audioUrl?: string;
        telegramMessageId?: number | null;
        publishedAt?: string;
        error?: string;
      };
      if (data.audioUrl) onAudioPersisted(item.id, data.audioUrl);
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'تعذر النشر على تليغرام.');
      }

      const pubAt = data.publishedAt || new Date().toISOString();
      onTelegramPublished(item.id, data.telegramMessageId ?? null, pubAt);
      await syncCatalogMetaToFirestore(item, {
        audioGenerated: true,
        audioUrl: data.audioUrl || audioMap[item.id] || item.audioUrl || '',
        telegramMessageId: data.telegramMessageId ?? null,
        telegramPublishedAt: pubAt,
      });

      await addDoc(collection(db, 'notifications'), {
        userId: 'all',
        title: 'بث حلقة جديدة على قناة تليغرام',
        body: `يمكنكم الآن الاستماع لحلقة "${item.title}" عبر قناة Safe Era على تليغرام والمنصة.`,
        type: 'telegram',
        read: false,
        createdAt: serverTimestamp(),
      });

      setStatusFeedback(`تم نشر "${item.title}" في قناة تليغرام بنجاح.`);
    } catch (err) {
      setStatusFeedback(err instanceof Error ? err.message : 'تعذر النشر على قناة تليغرام.');
    } finally {
      setBusyEpisodeId(null);
    }
  }

  async function handleCreateEpisode(e: FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newScript.trim()) return;
    setCreatingEpisode(true);
    setStatusFeedback(null);

    const isCourse = newCategory === 'advanced_course';
    const newId = isCourse ? `ac-${Date.now()}` : `ep-${Date.now()}`;
    const fee = Math.max(0, Number(newFee) || (isCourse ? 390 : 150));
    const liveFee = isCourse ? Math.max(fee, Number(newLivePrice) || 950) : undefined;
    const hours = Math.max(0.25, Number(newDurationHours) || (isCourse ? 12 : 0.5));
    const durationLabel = isCourse ? `${hours} ساعة تدريبية` : '١٥ دقيقة';
    const liveSessionsLabel = isCourse
      ? (newLiveSessionsLabel.trim() || 'جلسات أونلاين تفاعلية مباشرة مع المدرب شخصياً').slice(0, 140)
      : undefined;

    try {
      const newItem: CatalogItem = {
        id: newId,
        category: newCategory,
        title: newTitle.trim().slice(0, 200),
        subtitle: `برنامج متخصص ضمن مسار ${getCategoryLabel(newCategory)}`,
        instructor: newInstructor.trim() || 'م. طارق المنشاوي',
        durationLabel,
        durationHours: hours,
        levelLabel: newCategory === 'free_podcast' ? 'تأسيسي' : 'متقدم',
        standardRef: (newStandardRef.trim() || 'OSHA · ISO 45001').slice(0, 120),
        credentialCode: `SE-${newId.slice(-4)}`,
        specialtyTitle: newTitle.trim().slice(0, 100),
        priceEgp: isCourse ? fee : 0,
        ...(isCourse ? { livePriceEgp: liveFee, liveSessionsLabel } : {}),
        credentialFeeEgp: fee,
        description: newScript.trim().slice(0, 240),
        script: newScript.trim().slice(0, 5500),
        ...(isCourse
          ? {
              modules: [
                {
                  title: 'الوحدة ١: الإطار القياسي وتحديد المخاطر',
                  duration: `${Math.max(1, Math.round(hours / 2))} ساعات`,
                  topics: ['تحليل المتطلبات الدولية', 'تقييم المخاطر الميداني', 'إجراءات السيطرة الهندسية'],
                },
                {
                  title: 'الوحدة ٢: التطبيق العملي والتفتيش والاعتماد',
                  duration: `${Math.max(1, Math.round(hours / 2))} ساعات`,
                  topics: ['قوائم الفحص الميدانية', 'إدارة الطوارئ والتصحيح', 'التطبيق التفاعلي المباشر'],
                },
              ],
            }
          : {}),
        quizQuestions: [
          {
            id: `${newId}-q1`,
            question: `ما هو المبدأ الوقائي الرئيسي الذي يناقشه برنامج "${newTitle.trim()}"؟`,
            options: [
              'الوقاية الاستباقية وتطبيق الضوابط الهندسية والإدارية قبل بدء العمل',
              'الاعتماد على الارتجال دون تقييم مسبق',
              'تجاهل التفتيش الدوري',
              'تأجيل إجراءات الطوارئ',
            ],
            correctIndex: 0,
            explanation: 'تبدأ السلامة المهنية بتحديد المخاطر وتطبيق هرم السيطرة قبل التشغيل.',
            referencePoint: 'المحور الرئيسي للبرنامج',
          },
        ],
      };

      const firestorePayload: Record<string, unknown> = {
        id: newItem.id,
        category: newItem.category,
        title: newItem.title,
        subtitle: newItem.subtitle,
        instructor: newItem.instructor,
        durationLabel: newItem.durationLabel,
        durationHours: hours,
        levelLabel: newItem.levelLabel,
        standardRef: newItem.standardRef,
        credentialCode: newItem.credentialCode,
        specialtyTitle: newItem.specialtyTitle,
        priceEgp: newItem.priceEgp,
        credentialFeeEgp: newItem.credentialFeeEgp,
        description: newItem.description,
        script: newItem.script,
        audioGenerated: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (isCourse && typeof liveFee === 'number') {
        firestorePayload.livePriceEgp = liveFee;
      }
      if (isCourse && liveSessionsLabel) {
        firestorePayload.liveSessionsLabel = liveSessionsLabel;
      }

      await setDoc(doc(db, 'catalogItems', newId), firestorePayload);

      onItemCreated(newItem);
      setNewTitle('');
      setNewScript('');
      if (isCourse) {
        setStatusFeedback(`تم نشر كورس "${newItem.title}" في قسم ${getCategoryLabel(newCategory)} بنجاح.`);
      } else {
        await handleGenerateAndOptionalTelegram(newItem);
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `catalogItems/${newId}`);
      } catch (wrapped) {
        setStatusFeedback(wrapped instanceof Error ? wrapped.message : 'تعذر إضافة البرنامج.');
      }
    } finally {
      setCreatingEpisode(false);
    }
  }

  async function handleConfirmDeleteCatalogItem() {
    if (!deleteTarget) return;
    const item = deleteTarget;
    setDeletingItem(true);
    setStatusFeedback(null);

    try {
      const isSeedItem = SEED_CATALOG.some((s) => s.id === item.id);
      const ref = doc(db, 'catalogItems', item.id);
      const snap = await getDoc(ref);

      if (isSeedItem) {
        if (snap.exists()) {
          await updateDoc(ref, {
            isDeleted: true,
            updatedAt: serverTimestamp(),
          });
        } else {
          const tombstonePayload: Record<string, unknown> = {
            id: item.id,
            category: item.category,
            title: item.title,
            subtitle: item.subtitle,
            instructor: item.instructor,
            durationLabel: item.durationLabel,
            durationHours: item.durationHours ?? (item.category === 'advanced_course' ? 10 : 0.5),
            levelLabel: item.levelLabel,
            standardRef: item.standardRef,
            credentialCode: item.credentialCode,
            specialtyTitle: item.specialtyTitle,
            priceEgp: item.priceEgp,
            credentialFeeEgp: item.credentialFeeEgp,
            description: item.description,
            script: item.script,
            isDeleted: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (typeof item.livePriceEgp === 'number') {
            tombstonePayload.livePriceEgp = item.livePriceEgp;
          }
          if (item.liveSessionsLabel) {
            tombstonePayload.liveSessionsLabel = item.liveSessionsLabel;
          }
          await setDoc(ref, tombstonePayload);
        }
      } else if (snap.exists()) {
        await deleteDoc(ref);
      }

      onItemDeleted(item.id);
      setDeleteTarget(null);
      setStatusFeedback(
        `تم مسح "${item.title}" نهائياً من كتالوج المنصة مع الاحتفاظ بكافة الشهادات الصادرة للمشتركين.`,
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `catalogItems/${item.id}`);
      } catch (wrapped) {
        setStatusFeedback(
          wrapped instanceof Error ? wrapped.message : 'تعذر مسح الكورس من قاعدة البيانات.',
        );
      }
    } finally {
      setDeletingItem(false);
    }
  }

  async function handleSyncStats() {
    setSyncingStats(true);
    setStatusFeedback(null);
    try {
      const [usersCountSnap, credsCountSnap] = await Promise.all([
        getCountFromServer(collection(db, 'users')),
        getCountFromServer(collection(db, 'issuedCredentials')),
      ]);
      const nextStats: PlatformStats = {
        subscribersCount: usersCountSnap.data().count,
        certificatesCount: credsCountSnap.data().count,
        baselineTrainingHours: Number(platformStats?.baselineTrainingHours ?? 0),
      };
      await setDoc(doc(db, 'platformStats', 'public'), {
        ...nextStats,
        updatedAt: serverTimestamp(),
      });
      onStatsSynced(nextStats);
      setStatusFeedback(
        `تم تحديث إحصائيات المنصة: ${nextStats.subscribersCount} مشترك، ${nextStats.certificatesCount} شهادة صادرة.`,
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'platformStats/public');
      } catch (wrapped) {
        setStatusFeedback(
          wrapped instanceof Error ? wrapped.message : 'تعذر مزامنة إحصائيات المنصة.',
        );
      }
    } finally {
      setSyncingStats(false);
    }
  }

  const managedCatalogItems = items.filter((item) => {
    if (catalogFilter !== 'all' && item.category !== catalogFilter) return false;
    if (!catalogSearch.trim()) return true;
    const q = catalogSearch.trim().toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.standardRef.toLowerCase().includes(q) ||
      item.instructor.toLowerCase().includes(q)
    );
  });

  return (
    <section id="admin" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#064E3B] bg-[#064E3B]/10 px-3 py-1 rounded-lg mb-2">
            <span>مالك المنصة المعتمد:</span>
            <span className="font-mono-num ltr-inline">{user.email}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            لوحة إدارة المنصة وإعدادات التحكم والمدفوعات
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            مراجعة طلبات الدفع وحجوزات المدرب المباشرة، إدارة ومزيل الكورسات، ومزامنة الإحصائيات وبث تليغرام.
          </p>
        </div>

        <div className="text-xs px-3.5 py-2 rounded-lg border border-slate-200 bg-white flex flex-wrap items-center gap-2.5">
          <Radio
            className={`w-4 h-4 ${tgStatus.configured ? 'text-[#047857]' : 'text-amber-600'}`}
          />
          <span>
            {tgStatus.configured
              ? `قناة تليغرام متصلة (${tgStatus.channelPreview})`
              : 'تليغرام بانتظار إضافة TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID في Secrets'}
          </span>
          <button
            type="button"
            disabled={testingTg}
            onClick={() => void handleTestTelegramConnection()}
            className="px-2.5 py-1 rounded bg-[#064E3B] text-white text-[11px] font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center gap-1"
          >
            {testingTg ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Send className="w-3 h-3" />
            )}
            <span>اختبار الاتصال (للمالك)</span>
          </button>
        </div>
      </div>

      {statusFeedback && (
        <div className="p-4 rounded-xl bg-white border border-[#064E3B]/30 text-sm text-slate-800">
          {statusFeedback}
        </div>
      )}

      {/* Owner Control Settings: Course Deletion & Live Stats Sync */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              إعدادات التحكم في الكورسات والحلقات والإحصائيات
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              إمكانية مسح أي كورس أو حلقة نهائياً من المنصة مع الحفاظ الكامل على الشهادات الصادرة مسبقاً للمشتركين.
            </p>
          </div>

          <button
            type="button"
            disabled={syncingStats}
            onClick={() => void handleSyncStats()}
            className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] border border-[#C59B38]/40 text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 flex items-center gap-2 shrink-0"
          >
            {syncingStats ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>مزامنة إحصائيات المنصة الحية</span>
          </button>
        </div>

        {/* Current Live Counts Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 text-xs">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#064E3B]" />
            <span>
              المشتركون المسجلون:{' '}
              <strong className="font-mono-num">
                {platformStats?.subscribersCount ?? 0}
              </strong>
            </span>
          </div>
          <div>
            الشهادات الصادرة:{' '}
            <strong className="font-mono-num">
              {platformStats?.certificatesCount ?? 0}
            </strong>
          </div>
          <div>
            البرامج النشطة حالياً:{' '}
            <strong className="font-mono-num">{items.length}</strong>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#EEF1F4] p-1 rounded-lg">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'free_podcast', label: CATEGORY_LABELS.free_podcast.title },
                { id: 'paid_podcast', label: CATEGORY_LABELS.paid_podcast.title },
                { id: 'advanced_course', label: CATEGORY_LABELS.advanced_course.title },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCatalogFilter(f.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  catalogFilter === f.id
                    ? 'bg-[#064E3B] text-white'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
            placeholder="تصفية بالعنوان أو المعيار..."
            className="w-full sm:w-64 px-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#064E3B]"
          />
        </div>

        {/* Active Courses & Episodes Table with Inline Price Editor & Permanent Delete */}
        {managedCatalogItems.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            لا توجد برامج أو حلقات مطابقة في هذا القسم.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-[#EEF1F4] text-slate-700 border-b border-slate-200">
                  <th className="p-3 font-semibold">البرنامج / الحلقة</th>
                  <th className="p-3 font-semibold">المسار</th>
                  <th className="p-3 font-semibold">التسعير (القراءة / المباشر / الشهادة)</th>
                  <th className="p-3 font-semibold">المرجع</th>
                  <th className="p-3 font-semibold">إجراءات الإدارة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {managedCatalogItems.map((it) => {
                  const isEditing = editingPriceId === it.id;
                  const isSaving = savingPriceId === it.id;
                  const isZeroFree =
                    it.category === 'free_podcast' ||
                    (Number(it.priceEgp || 0) === 0 && Number(it.credentialFeeEgp || 0) === 0);

                  return (
                    <tr key={it.id} className="hover:bg-slate-50 align-top">
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{it.title}</div>
                        <div className="text-[11px] text-slate-500">{it.instructor}</div>
                      </td>
                      <td className="p-3 font-semibold text-[#064E3B]">
                        <div>{getCategoryLabel(it.category)}</div>
                        {isZeroFree && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-[#047857]">
                            شهادة مجانية فورية ≥ 80%
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-mono-num">
                        {isEditing ? (
                          <div className="grid sm:grid-cols-3 gap-2 min-w-[270px]">
                            <div>
                              <label className="block text-[10px] font-sans font-semibold text-slate-600 mb-0.5">
                                سعر القراءة (ج.م)
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={100000}
                                value={editPriceEgp}
                                onChange={(e) => setEditPriceEgp(e.target.value)}
                                className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-xs text-slate-900"
                              />
                            </div>
                            {(it.category === 'advanced_course' ||
                              typeof it.livePriceEgp === 'number') && (
                              <div>
                                <label className="block text-[10px] font-sans font-semibold text-slate-600 mb-0.5">
                                  سعر المباشر (ج.م)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={100000}
                                  value={editLivePriceEgp}
                                  onChange={(e) => setEditLivePriceEgp(e.target.value)}
                                  className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-xs text-slate-900"
                                />
                              </div>
                            )}
                            <div>
                              <label className="block text-[10px] font-sans font-semibold text-slate-600 mb-0.5">
                                رسوم الشهادة (ج.م)
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={100000}
                                value={editCredentialFeeEgp}
                                onChange={(e) => setEditCredentialFeeEgp(e.target.value)}
                                className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-xs text-slate-900"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <div>قراءة/استماع: {it.priceEgp} ج.م</div>
                            {(it.category === 'advanced_course' ||
                              typeof it.livePriceEgp === 'number') && (
                              <div className="text-[#064E3B] font-semibold">
                                مباشر مع المدرب: {it.livePriceEgp ?? it.priceEgp} ج.م
                              </div>
                            )}
                            <div className="text-slate-600">
                              رسوم الشهادة:{' '}
                              {it.category === 'free_podcast' ? (
                                <span className="text-[#047857] font-bold">مجاناً (0 ج.م)</span>
                              ) : (
                                `${it.credentialFeeEgp} ج.م`
                              )}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="p-3 font-mono-num ltr-inline text-slate-600">
                        {it.standardRef}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => void handleSaveCatalogPrices(it)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#064E3B] text-white font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center gap-1"
                              >
                                {isSaving ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>حفظ السعر</span>
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => setEditingPriceId(null)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                              >
                                إلغاء
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => openPriceEditor(it)}
                                className="px-2.5 py-1.5 rounded-lg border border-[#064E3B]/30 text-[#064E3B] font-semibold hover:bg-[#064E3B]/5 flex items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>تعديل السعر</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(it)}
                                className="px-2.5 py-1.5 rounded-lg border border-red-300 text-red-700 font-semibold hover:bg-red-50 flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>مسح</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Paid Payment & Fraud Review Queue */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
              <span>
                مراجعة مكافحة الاحتيال والتحويلات المدفوعة (Fraud Review) —{' '}
                <span className="font-mono-num">
                  {paymentRequests.filter((p) => p.status === 'pending').length}
                </span>{' '}
                قيد الفحص
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              تفعيل العضوية عند التسجيل وإصدار شهادات الكورسات المجانية يعملان تلقائياً بالكامل بدون مراجعة. يقتصر هذا القسم على التحقق من تحويلات الكورسات المدفوعة ومراجعة حالات الاشتباه المالي فقط.
            </p>
          </div>
        </div>

        {paymentRequests.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد طلبات دفع مسجلة حتى الآن.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-[#EEF1F4] text-slate-700 border-b border-slate-200">
                  <th className="p-3 font-semibold">المشترك</th>
                  <th className="p-3 font-semibold">البرنامج ونوع الاشتراك</th>
                  <th className="p-3 font-semibold">القناة والمحول</th>
                  <th className="p-3 font-semibold">المرجع</th>
                  <th className="p-3 font-semibold">المبلغ</th>
                  <th className="p-3 font-semibold">قرار التحقق / مكافحة الاحتيال</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paymentRequests.map((reqItem) => (
                  <tr key={reqItem.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{reqItem.userName}</div>
                      <div className="text-slate-500">{reqItem.userEmail}</div>
                    </td>
                    <td className="p-3 space-y-1">
                      <div className="font-medium text-slate-800">{reqItem.itemTitle}</div>
                      {reqItem.enrollmentMode === 'live_instructor' ? (
                        <div className="text-[11px] font-semibold text-[#064E3B]">
                          حجز أونلاين تفاعلي مع المدرب · واتساب:{' '}
                          <span className="font-mono-num">{reqItem.bookingPhone || '—'}</span>
                          {reqItem.preferredSchedule && ` (${reqItem.preferredSchedule})`}
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-500">القراءة والاستماع الذاتي</div>
                      )}
                    </td>
                    <td className="p-3">
                      <div>{reqItem.paymentMethod}</div>
                      <div className="font-mono-num text-slate-500">{reqItem.senderAccount}</div>
                    </td>
                    <td className="p-3 font-mono-num font-semibold text-slate-900">
                      {reqItem.referenceNumber}
                    </td>
                    <td className="p-3 font-mono-num font-bold text-[#064E3B]">
                      {reqItem.amountEgp} ج.م
                    </td>
                    <td className="p-3 space-y-2">
                      {reqItem.status === 'pending' ? (
                        <>
                          <input
                            type="text"
                            value={fraudNotesByReqId[reqItem.id] || ''}
                            onChange={(e) =>
                              setFraudNotesByReqId((prev) => ({
                                ...prev,
                                [reqItem.id]: e.target.value,
                              }))
                            }
                            placeholder="ملاحظة فحص الاحتيال (اختياري)..."
                            className="w-full px-2.5 py-1 rounded border border-slate-300 text-[11px] bg-white"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyPaymentId === reqItem.id}
                              onClick={() => void handlePaymentDecision(reqItem, 'approved')}
                              className="px-3 py-1.5 rounded bg-[#064E3B] text-white font-semibold hover:bg-[#047857] flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>تحقق وتفعيل</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyPaymentId === reqItem.id}
                              onClick={() => void handlePaymentDecision(reqItem, 'rejected')}
                              className="px-3 py-1.5 rounded border border-red-300 text-red-700 font-semibold hover:bg-red-50 flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>رفض / اشتباه احتيال</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="space-y-0.5">
                          <span
                            className={`font-semibold ${
                              reqItem.status === 'approved' ? 'text-[#047857]' : 'text-red-700'
                            }`}
                          >
                            {reqItem.status === 'approved' ? 'تحويل موثق ومفعّل' : 'مرفوض (مراجعة احتيال)'}
                          </span>
                          {reqItem.notes && (
                            <div className="text-[11px] text-slate-500">{reqItem.notes}</div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Governance & Exception Controls (Revocation, Suspension, Manual Corrections) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#064E3B]" />
            <span>حوكمة الإدارة والتدخلات الاستثنائية (Revocation · Suspension · Manual Corrections)</span>
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            تفعيل العضويات عند التسجيل وإصدار شهادات الكورسات المجانية وتحديث الاستيكرات والخوذة تعمل تلقائياً بالكامل. يقتصر التدخل الإداري هنا على: إيقاف العضوية (Suspension)، سحب الشهادات (Revocation)، مراجعة الاحتيال، والتصحيحات اليدوية.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* 1. Member Suspension Control */}
          <div className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 space-y-3">
            <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Ban className="w-4 h-4 text-amber-700" />
              <span>التحكم في تعليق / إيقاف العضوية (Member Suspension)</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={govMemberIdInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setGovMemberIdInput(val);
                  if (val) void handleLookupGovMember(val);
                }}
                className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              >
                <option value="">اختر عضو من القائمة...</option>
                {directoryUsers.map((u) => {
                  const mid = resolveUserMemberId({ uid: u.uid } as User, u);
                  return (
                    <option key={u.uid} value={mid}>
                      {u.displayName || u.email} ({mid})
                    </option>
                  );
                })}
              </select>
              <input
                type="text"
                dir="ltr"
                value={govMemberIdInput}
                onChange={(e) => setGovMemberIdInput(e.target.value)}
                placeholder="SE-123456"
                className="w-36 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono-num"
              />
              <button
                type="button"
                disabled={govMemberBusy}
                onClick={() => void handleLookupGovMember()}
                className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                {govMemberBusy ? 'جارٍ البحث...' : 'تحميل العضو'}
              </button>
            </div>

            {govMemberRecord && (
              <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{govMemberRecord.memberName}</div>
                    <div className="text-slate-500 font-mono-num ltr-inline">
                      {govMemberRecord.memberId} · {govMemberRecord.membershipLevel}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded font-bold ${
                      govMemberRecord.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : govMemberRecord.status === 'Suspended'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {govMemberRecord.status}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={govMemberBusy || govMemberRecord.status === 'Active'}
                    onClick={() => void handleGovMemberStatusUpdate('Active')}
                    className="px-3 py-1.5 rounded-lg bg-[#064E3B] text-white font-semibold disabled:opacity-40"
                  >
                    تفعيل (Active)
                  </button>
                  <button
                    type="button"
                    disabled={govMemberBusy || govMemberRecord.status === 'Suspended'}
                    onClick={() => void handleGovMemberStatusUpdate('Suspended')}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold disabled:opacity-40"
                  >
                    تعليق مؤقت (Suspended)
                  </button>
                  <button
                    type="button"
                    disabled={govMemberBusy || govMemberRecord.status === 'Inactive'}
                    onClick={() => void handleGovMemberStatusUpdate('Inactive')}
                    className="px-3 py-1.5 rounded-lg bg-red-700 text-white font-semibold disabled:opacity-40"
                  >
                    إيقاف (Inactive)
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 2. Certificate Revocation & Manual Corrections */}
          <div className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 space-y-3">
            <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Edit3 className="w-4 h-4 text-[#064E3B]" />
              <span>سحب الشهادات والتصحيح اليدوي (Revocation &amp; Manual Corrections)</span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={govCertIdInput}
                onChange={(e) => setGovCertIdInput(e.target.value)}
                placeholder="SE-2026-FP1-..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono-num"
              />
              <button
                type="button"
                disabled={govCertBusy}
                onClick={() => void handleLookupGovCert()}
                className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                {govCertBusy ? 'جارٍ التحميل...' : 'فتح سجل الشهادة'}
              </button>
            </div>

            {govCertRecord && (
              <form
                onSubmit={handleGovCertCorrectionSave}
                className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <div className="font-mono-num font-bold text-slate-900 ltr-inline">
                    {govCertRecord.certificateId} · Member: {govCertRecord.memberId}
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded font-bold ${
                        govCertRecord.verificationStatus === 'Revoked'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {govCertRecord.verificationStatus}
                    </span>
                    {govCertRecord.verificationStatus === 'Revoked' ? (
                      <button
                        type="button"
                        disabled={govCertBusy}
                        onClick={() => void handleGovCertRevokeToggle('Verified')}
                        className="px-2.5 py-1 rounded bg-[#064E3B] text-white font-semibold"
                      >
                        استعادة الاعتماد
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={govCertBusy}
                        onClick={() => void handleGovCertRevokeToggle('Revoked')}
                        className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold"
                      >
                        سحب الشهادة (Revoke)
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      اسم المتدرب (تصحيح يدوي)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={govCertRecord.studentName}
                      onChange={(e) =>
                        setGovCertRecord({ ...govCertRecord, studentName: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      اسم البرنامج التدريبي
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={govCertRecord.courseName}
                      onChange={(e) =>
                        setGovCertRecord({ ...govCertRecord, courseName: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      ساعات التدريب
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={govCertRecord.trainingHours}
                      onChange={(e) =>
                        setGovCertRecord({ ...govCertRecord, trainingHours: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      الدرجة والمستوى
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        dir="ltr"
                        value={govCertRecord.assessmentScore}
                        onChange={(e) =>
                          setGovCertRecord({
                            ...govCertRecord,
                            assessmentScore: e.target.value,
                          })
                        }
                        className="w-20 px-2 py-1.5 rounded border border-slate-300 bg-white text-xs"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={govCertRecord.certificateLevel}
                        onChange={(e) =>
                          setGovCertRecord({
                            ...govCertRecord,
                            certificateLevel: e.target.value,
                          })
                        }
                        className="flex-1 px-2 py-1.5 rounded border border-slate-300 bg-white text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={govCertBusy}
                    className="px-3.5 py-1.5 rounded-lg bg-[#064E3B] text-white font-semibold hover:bg-[#047857] disabled:opacity-50"
                  >
                    حفظ التصحيح اليدوي
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Manual Credential Issue & Full Collection Sync */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-[#064E3B]" />
              <span>الإصدار اليدوي للشهادات ومزامنة السجلات (Manual Credential Issue)</span>
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              إصدار شهادة واعتماد مباشر لأي مشترك مع إنشاء سجل certificates ومزامنة الاستيكر وعضوية members تلقائياً.
            </p>
          </div>
          <button
            type="button"
            disabled={loadingDirectoryUsers}
            onClick={() => void loadDirectoryUsers()}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingDirectoryUsers ? 'animate-spin' : ''}`} />
            <span>تحديث قائمة الأعضاء ({directoryUsers.length})</span>
          </button>
        </div>

        <form onSubmit={handleManualCredentialIssue} className="grid sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              المشترك المستهدف
            </label>
            <select
              value={manualUserId}
              onChange={(e) => setManualUserId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-[#064E3B]"
            >
              {directoryUsers.length === 0 ? (
                <option value="">
                  {loadingDirectoryUsers ? 'جارٍ تحميل المشتركين...' : 'لا يوجد مشتركين مسجلين'}
                </option>
              ) : (
                directoryUsers.map((u) => {
                  const mid = resolveUserMemberId({ uid: u.uid } as User, u) || u.uid.slice(0, 6);
                  return (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName || u.email} ({mid})
                    </option>
                  );
                })
              )}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              البرنامج / الدورة التدريبية
            </label>
            <select
              value={manualItemId}
              onChange={(e) => setManualItemId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-[#064E3B]"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.title}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">الدرجة %</label>
            <input
              type="number"
              min={80}
              max={100}
              value={manualScore}
              onChange={(e) => setManualScore(e.target.value)}
              className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-mono-num focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={issuingManualCred || !manualUserId || !manualItemId}
              className="w-full px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-bold hover:bg-[#047857] disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {issuingManualCred ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جارٍ الإصدار...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>إصدار ومزامنة</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Create New Episode or Technical Course + Telegram Sync */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreateEpisode}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-lg font-bold text-slate-900">
            إضافة حلقة أو كورس تأهيل فني جديد
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              عنوان الحلقة / الكورس
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="مثال: سلامة الرافعات والأحمال الثقيلة"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">القسم</label>
              <select
                value={newCategory}
                onChange={(e) => {
                  const next = e.target.value as CatalogCategory;
                  setNewCategory(next);
                  if (next === 'advanced_course') {
                    setNewFee('450');
                    setNewDurationHours('12');
                  } else {
                    setNewFee(next === 'paid_podcast' ? '250' : '150');
                    setNewDurationHours('0.5');
                  }
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#064E3B]"
              >
                <option value="free_podcast">{CATEGORY_LABELS.free_podcast.title}</option>
                <option value="paid_podcast">{CATEGORY_LABELS.paid_podcast.title}</option>
                <option value="advanced_course">{CATEGORY_LABELS.advanced_course.title}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {newCategory === 'advanced_course'
                  ? 'سعر القراءة والاستماع (ج.م)'
                  : 'رسوم الاعتماد (ج.م)'}
              </label>
              <input
                type="number"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#064E3B]"
              />
            </div>
          </div>

          {newCategory === 'advanced_course' && (
            <div className="p-3.5 rounded-lg bg-[#F6F7F8] border border-slate-200 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    سعر الأونلاين التفاعلي مع المدرب (ج.م)
                  </label>
                  <input
                    type="number"
                    value={newLivePrice}
                    onChange={(e) => setNewLivePrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono-num focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    عدد ساعات التدريب
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={newDurationHours}
                    onChange={(e) => setNewDurationHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono-num focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  وصف الجلسات المباشرة مع المدرب
                </label>
                <input
                  type="text"
                  value={newLiveSessionsLabel}
                  onChange={(e) => setNewLiveSessionsLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-[#064E3B]"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">المدرب / المقدم</label>
              <input
                type="text"
                value={newInstructor}
                onChange={(e) => setNewInstructor(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#064E3B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">المواصفة القياسية</label>
              <input
                type="text"
                value={newStandardRef}
                onChange={(e) => setNewStandardRef(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs ltr-inline focus:outline-none focus:border-[#064E3B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {newCategory === 'advanced_course'
                ? 'الوصف والمنهج العلمي للكورس'
                : 'نص الحلقة (يدعم الحوار: المذيع: / الضيف:)'}
            </label>
            <textarea
              required
              rows={4}
              value={newScript}
              onChange={(e) => setNewScript(e.target.value)}
              placeholder={
                newCategory === 'advanced_course'
                  ? 'اشرح محاور الكورس والمواصفة الدولية المعتمدة...'
                  : 'المذيع: أهلاً بكم في حلقة جديدة من Safe Era...\nالضيف: اليوم نناقش...'
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          {newCategory !== 'advanced_course' && (
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPublishTg}
                onChange={(e) => setAutoPublishTg(e.target.checked)}
                className="accent-[#064E3B]"
              />
              <span>نشر الصوت تلقائياً على قناة تليغرام فور التوليد الأول</span>
            </label>
          )}

          <button
            type="submit"
            disabled={creatingEpisode}
            className="w-full px-4 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {creatingEpisode ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جارٍ الإضافة والحفظ...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>
                  {newCategory === 'advanced_course'
                    ? 'نشر كورس التأهيل الفني'
                    : 'إنشاء الحلقة وتوليد الصوت الدائم'}
                </span>
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">
              إدارة الصوت الدائم وبث قناة تليغرام (حلقات {CATEGORY_LABELS.free_podcast.title} و{' '}
              {CATEGORY_LABELS.paid_podcast.title})
            </h3>
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={autoPublishTg}
                onChange={(e) => setAutoPublishTg(e.target.checked)}
                className="accent-[#064E3B]"
              />
              <span>ربط تلقائي عند التوليد</span>
            </label>
          </div>

          <div className="divide-y divide-slate-200">
            {items
              .filter((i) => i.category !== 'advanced_course')
              .map((ep) => {
                const hasAudio = Boolean(audioMap[ep.id] || ep.audioUrl);
                const busy = busyEpisodeId === ep.id;
                return (
                  <div
                    key={ep.id}
                    className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 max-w-md">
                      <div className="text-sm font-bold text-slate-900">{ep.title}</div>
                      <div className="text-xs text-slate-500">
                        {getCategoryLabel(ep.category)}
                        <span className="mx-1.5">·</span>
                        <span className={hasAudio ? 'text-[#047857] font-semibold' : ''}>
                          {hasAudio ? 'صوت محفوظ دائماً' : 'بانتظار التوليد الأول'}
                        </span>
                        {ep.telegramMessageId && (
                          <>
                            <span className="mx-1.5">·</span>
                            <span className="font-mono-num text-[#064E3B]">
                              Telegram #{ep.telegramMessageId}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!hasAudio && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleGenerateAndOptionalTelegram(ep)}
                          className="px-3 py-1.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center gap-1.5"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{busy ? 'جارٍ التوليد...' : 'توليد الصوت الدائم'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handlePublishOnlyTelegram(ep)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-60 flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5 text-[#064E3B]" />
                        <span>{busy ? 'جارٍ البث...' : 'نشر في تليغرام'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Insights Center & Official Compliance Watch Auto-Collector + Approval Queue */}
      <AdminInsightsManager
        user={user}
        insights={insights}
        onInsightSaved={onInsightSaved}
        onInsightDeleted={onInsightDeleted}
      />

      {/* Official International Certificate & Founder Signature Settings */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <PenTool className="w-5 h-5 text-[#0B5D4B]" />
              <span>التوقيع الرسمي للمؤسس على الشهادات الدولية (Founder Signature)</span>
            </h3>
            <p className="text-xs text-slate-600">
              يظهر التوقيع المرفوع تلقائياً في جميع شهادات Safe Era الأكاديمية وملفات PDF بدقة 300 DPI.
              يُفضل رفع صورة PNG بخلفية شفافة أو بيضاء واضحة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="px-4 py-2 rounded-lg bg-[#0B5D4B] text-white text-xs font-semibold hover:bg-[#094a3c] cursor-pointer flex items-center gap-1.5">
              <Upload className="w-4 h-4" />
              <span>
                {savingCertSignature
                  ? 'جارٍ الحفظ...'
                  : founderSignatureUrl
                    ? 'تغيير صورة التوقيع'
                    : 'رفع صورة التوقيع الرسمي'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleAdminSignatureUpload(e)}
                className="hidden"
              />
            </label>
            {founderSignatureUrl && (
              <button
                type="button"
                disabled={savingCertSignature}
                onClick={() => void handleAdminSignatureReset()}
                className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة التوقيع الافتراضي</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[#C89B3C]/45 bg-[#FCFBF7] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-right space-y-1">
            <div className="text-xs font-bold text-[#0B5D4B]">معاينة التوقيع على خلفية الشهادة العاجية</div>
            <div className="text-xs text-slate-600">
              Mohamed Zain Alabedin — Founder &amp; Lead HSE Instructor
            </div>
          </div>
          <div className="w-56 h-20 border-b border-[#0B5D4B] flex items-end justify-center pb-1">
            {founderSignatureUrl ? (
              <img
                src={founderSignatureUrl}
                alt="توقيع المؤسس الرسمي"
                className="max-h-full max-w-full object-contain mix-blend-multiply"
              />
            ) : (
              <svg viewBox="0 0 260 72" className="h-14 w-auto" aria-label="التوقيع الخطي الافتراضي">
                <path
                  d="M18 50 C30 8, 46 14, 54 46 C64 14, 84 14, 92 46 C106 20, 122 56, 140 38 C156 22, 174 14, 188 42 C202 52, 224 24, 246 30"
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M36 60 Q132 48 232 56"
                  fill="none"
                  stroke="#0B5D4B"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Moderation Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-slate-900">
          إدارة تقييمات وتعليقات المشتركين —{' '}
          <span className="font-mono-num">{reviews.length}</span> تعليق منشور
        </h3>

        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد تقييمات أو تعليقات مسجلة بعد.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-[#EEF1F4] text-slate-700 border-b border-slate-200">
                  <th className="p-3 font-semibold">المشترك</th>
                  <th className="p-3 font-semibold">البرنامج / الحلقة</th>
                  <th className="p-3 font-semibold">التقييم</th>
                  <th className="p-3 font-semibold">التعليق</th>
                  <th className="p-3 font-semibold">إجراء الإدارة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-slate-50">
                    <td className="p-3 font-semibold text-slate-900">{rev.userName}</td>
                    <td className="p-3 text-slate-700">{rev.itemTitle}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1 font-mono-num font-bold text-[#0F172A]">
                        <Star className="w-3.5 h-3.5 text-[#C59B38] fill-[#C59B38]" />
                        <span>{rev.rating}/5</span>
                      </div>
                    </td>
                    <td className="p-3 text-slate-600 max-w-md">{rev.comment}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => {
                          deleteDoc(doc(db, 'courseReviews', rev.id)).catch((err) => {
                            try {
                              handleFirestoreError(
                                err,
                                OperationType.DELETE,
                                `courseReviews/${rev.id}`,
                              );
                            } catch (wrapped) {
                              setStatusFeedback(
                                wrapped instanceof Error ? wrapped.message : 'تعذر حذف التعليق.',
                              );
                            }
                          });
                        }}
                        className="px-3 py-1.5 rounded border border-red-300 text-red-700 font-semibold hover:bg-red-50 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>إزالة</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal for Permanent Catalog Deletion */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-red-700">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h4 className="text-base font-bold text-slate-900">تأكيد مسح البرنامج نهائياً</h4>
              </div>
              <button
                type="button"
                disabled={deletingItem}
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 space-y-1.5 text-xs">
              <div className="font-bold text-slate-900">{deleteTarget.title}</div>
              <div className="text-slate-600">القسم: {getCategoryLabel(deleteTarget.category)}</div>
              <p className="text-red-800 pt-1 leading-relaxed">
                سيتم مسح هذا البرنامج نهائياً من كتالوج المنصة للجميع، مع الاحتفاظ بكافة الشهادات
                الصادرة مسبقاً في محافظ المشتركين.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingItem}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                تراجع
              </button>
              <button
                type="button"
                disabled={deletingItem}
                onClick={() => void handleConfirmDeleteCatalogItem()}
                className="px-4 py-2 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-60 flex items-center gap-1.5"
              >
                {deletingItem && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>تأكيد المسح النهائي</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
