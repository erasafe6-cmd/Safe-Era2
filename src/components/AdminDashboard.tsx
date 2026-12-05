import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  Radio,
  Send,
  Star,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { CatalogCategory, CatalogItem } from '../data/seedCatalog';
import type { CourseReview, PaymentRequest } from '../types/platform';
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
  onAudioPersisted: (itemId: string, audioUrl: string) => void;
  onTelegramPublished: (itemId: string, messageId: number | null, publishedAt: string) => void;
  onItemCreated: (item: CatalogItem) => void;
}

export function AdminDashboard({
  user,
  items,
  audioMap,
  paymentRequests,
  reviews,
  onAudioPersisted,
  onTelegramPublished,
  onItemCreated,
}: AdminDashboardProps) {
  const [tgStatus, setTgStatus] = useState<{
    configured: boolean;
    channelPreview: string | null;
  }>({ configured: false, channelPreview: null });
  const [autoPublishTg, setAutoPublishTg] = useState(true);
  const [busyEpisodeId, setBusyEpisodeId] = useState<string | null>(null);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // New Episode Form
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<CatalogCategory>('free_podcast');
  const [newInstructor, setNewInstructor] = useState('م. طارق المنشاوي');
  const [newFee, setNewFee] = useState('150');
  const [newScript, setNewScript] = useState('');
  const [creatingEpisode, setCreatingEpisode] = useState(false);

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
      batch.update(doc(db, 'paymentRequests', reqItem.id), {
        status: decision,
        reviewedBy: user.email || 'knightsacademy3@gmail.com',
        updatedAt: serverTimestamp(),
      });

      if (decision === 'approved') {
        const entitlementId = `${reqItem.userId}_${reqItem.itemId}`;
        batch.set(doc(db, 'entitlements', entitlementId), {
          userId: reqItem.userId,
          itemId: reqItem.itemId,
          paymentRequestId: reqItem.id,
          grantedBy: user.email || 'knightsacademy3@gmail.com',
          createdAt: serverTimestamp(),
        });

        // Check if subscriber already passed the quiz; if so, auto-issue the 3-piece bundle!
        const attemptSnap = await getDoc(doc(db, 'quizAttempts', entitlementId));
        const catalogMeta = items.find((i) => i.id === reqItem.itemId);
        let credentialIssuedNow = false;

        if (attemptSnap.exists() && attemptSnap.data()?.passed === true && catalogMeta) {
          const serialNumber = `SE-${new Date().getFullYear()}-${catalogMeta.id.toUpperCase()}-${reqItem.userId.slice(0, 4).toUpperCase()}`;
          batch.set(doc(db, 'issuedCredentials', entitlementId), {
            userId: reqItem.userId,
            userName: reqItem.userName,
            itemId: catalogMeta.id,
            itemTitle: catalogMeta.title,
            category: catalogMeta.category,
            credentialCode: catalogMeta.credentialCode,
            specialtyTitle: catalogMeta.specialtyTitle,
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
            : 'تم اعتماد الدفع بنجاح',
          body: credentialIssuedNow
            ? `تم تأكيد الدفع وإصدار الشهادة وكارنيه الاعتماد واستيكر الخوذة لبرنامج "${reqItem.itemTitle}".`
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

  async function syncCatalogMetaToFirestore(
    item: CatalogItem,
    patch: { audioUrl?: string; audioGenerated?: boolean; telegramMessageId?: number | null; telegramPublishedAt?: string | null },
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
        await setDoc(ref, {
          id: item.id,
          category: item.category,
          title: item.title,
          subtitle: item.subtitle,
          instructor: item.instructor,
          durationLabel: item.durationLabel,
          levelLabel: item.levelLabel,
          standardRef: item.standardRef,
          credentialCode: item.credentialCode,
          specialtyTitle: item.specialtyTitle,
          priceEgp: item.priceEgp,
          credentialFeeEgp: item.credentialFeeEgp,
          description: item.description,
          script: item.script,
          audioGenerated: patch.audioGenerated ?? Boolean(audioMap[item.id] || item.audioUrl),
          audioUrl: patch.audioUrl ?? audioMap[item.id] ?? item.audioUrl ?? '',
          telegramMessageId: patch.telegramMessageId ?? item.telegramMessageId ?? null,
          telegramPublishedAt: patch.telegramPublishedAt ?? item.telegramPublishedAt ?? null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.warn('Catalog metadata sync warning:', err);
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
          categoryLabel:
            item.category === 'paid_podcast'
              ? 'البودكاست المدفوع'
              : item.category === 'advanced_course'
                ? 'الكورسات المتقدمة'
                : 'البودكاست المجاني',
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
          categoryLabel:
            item.category === 'paid_podcast' ? 'البودكاست المدفوع' : 'البودكاست المجاني',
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

    const newId = `ep-${Date.now()}`;
    const fee = Math.max(0, Number(newFee) || 150);

    try {
      const newItem: CatalogItem = {
        id: newId,
        category: newCategory,
        title: newTitle.trim().slice(0, 200),
        subtitle: 'حلقة بودكاست متخصصة من استوديو Safe Era',
        instructor: newInstructor.trim() || 'م. طارق المنشاوي',
        durationLabel: '١٥ دقيقة',
        levelLabel: newCategory === 'paid_podcast' ? 'متقدم' : 'تأسيسي',
        standardRef: 'OSHA · ISO 45001',
        credentialCode: `SE-${newId.slice(-4)}`,
        specialtyTitle: newTitle.trim().slice(0, 100),
        priceEgp: newCategory === 'advanced_course' ? fee : 0,
        credentialFeeEgp: fee,
        description: newScript.trim().slice(0, 240),
        script: newScript.trim().slice(0, 5500),
        quizQuestions: [
          {
            id: `${newId}-q1`,
            question: `ما هو المبدأ الوقائي الرئيسي الذي ناقشته حلقة "${newTitle.trim()}"؟`,
            options: [
              'الوقاية الاستباقية وتطبيق الضوابط الهندسية والإدارية قبل بدء العمل',
              'الاعتماد على الارتجال دون تقييم مسبق',
              'تجاهل التفتيش الدوري',
              'تأجيل إجراءات الطوارئ',
            ],
            correctIndex: 0,
            explanation: 'تبدأ السلامة المهنية بتحديد المخاطر وتطبيق هرم السيطرة قبل التشغيل.',
            referencePoint: 'المحور الرئيسي للحلقة',
          },
        ],
      };

      await setDoc(doc(db, 'catalogItems', newId), {
        id: newItem.id,
        category: newItem.category,
        title: newItem.title,
        subtitle: newItem.subtitle,
        instructor: newItem.instructor,
        durationLabel: newItem.durationLabel,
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
      });

      onItemCreated(newItem);
      setNewTitle('');
      setNewScript('');
      await handleGenerateAndOptionalTelegram(newItem);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `catalogItems/${newId}`);
      } catch (wrapped) {
        setStatusFeedback(wrapped instanceof Error ? wrapped.message : 'تعذر إضافة الحلقة.');
      }
    } finally {
      setCreatingEpisode(false);
    }
  }

  return (
    <section id="admin" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#064E3B] bg-[#064E3B]/10 px-3 py-1 rounded-lg mb-2">
            <span>مالك المنصة المعتمد:</span>
            <span className="font-mono-num ltr-inline">{user.email}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            لوحة إدارة المنصة وبث تليغرام والمدفوعات
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            مراجعة واعتماد تحويلات كاش وإنستا باي، توليد الصوت الدائم للحلقات، والنشر التلقائي
            على قناة تليغرام.
          </p>
        </div>

        <div className="text-xs px-3.5 py-2 rounded-lg border border-slate-200 bg-white flex items-center gap-2">
          <Radio
            className={`w-4 h-4 ${tgStatus.configured ? 'text-[#047857]' : 'text-amber-600'}`}
          />
          <span>
            {tgStatus.configured
              ? `قناة تليغرام متصلة (${tgStatus.channelPreview})`
              : 'تليغرام بانتظار إضافة TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID في Secrets'}
          </span>
        </div>
      </div>

      {statusFeedback && (
        <div className="p-4 rounded-xl bg-white border border-[#064E3B]/30 text-sm text-slate-800">
          {statusFeedback}
        </div>
      )}

      {/* Payment Verification Queue */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="text-lg font-bold text-slate-900">
          طلبات الدفع (كاش وإنستا باي) —{' '}
          <span className="font-mono-num">
            {paymentRequests.filter((p) => p.status === 'pending').length}
          </span>{' '}
          قيد المراجعة
        </h3>

        {paymentRequests.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد طلبات دفع مسجلة حتى الآن.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-[#EEF1F4] text-slate-700 border-b border-slate-200">
                  <th className="p-3 font-semibold">المشترك</th>
                  <th className="p-3 font-semibold">البرنامج / الاعتماد</th>
                  <th className="p-3 font-semibold">القناة والمحول</th>
                  <th className="p-3 font-semibold">المرجع</th>
                  <th className="p-3 font-semibold">المبلغ</th>
                  <th className="p-3 font-semibold">الحالة / الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paymentRequests.map((reqItem) => (
                  <tr key={reqItem.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <div className="font-semibold text-slate-900">{reqItem.userName}</div>
                      <div className="text-slate-500">{reqItem.userEmail}</div>
                    </td>
                    <td className="p-3 font-medium text-slate-800">{reqItem.itemTitle}</td>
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
                    <td className="p-3">
                      {reqItem.status === 'pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyPaymentId === reqItem.id}
                            onClick={() => void handlePaymentDecision(reqItem, 'approved')}
                            className="px-3 py-1.5 rounded bg-[#064E3B] text-white font-semibold hover:bg-[#047857] flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>اعتماد</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyPaymentId === reqItem.id}
                            onClick={() => void handlePaymentDecision(reqItem, 'rejected')}
                            className="px-3 py-1.5 rounded border border-red-300 text-red-700 font-semibold hover:bg-red-50 flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>رفض</span>
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`font-semibold ${
                            reqItem.status === 'approved' ? 'text-[#047857]' : 'text-red-700'
                          }`}
                        >
                          {reqItem.status === 'approved' ? 'معتمد ومفعّل' : 'مرفوض'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Podcast Audio Studio & Telegram Channel Sync */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleCreateEpisode}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h3 className="text-lg font-bold text-slate-900">
            إضافة حلقة بودكاست جديدة وتوليد صوتها
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              عنوان الحلقة
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="مثال: الحلقة ٤: سلامة الرافعات والأحمال الثقيلة"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">القسم</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as CatalogCategory)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:border-[#064E3B]"
              >
                <option value="free_podcast">البودكاست المجاني</option>
                <option value="paid_podcast">البودكاست المدفوع</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                رسوم الاعتماد (ج.م)
              </label>
              <input
                type="number"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#064E3B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              نص الحلقة (يدعم الحوار: المذيع: / الضيف:)
            </label>
            <textarea
              required
              rows={4}
              value={newScript}
              onChange={(e) => setNewScript(e.target.value)}
              placeholder={'المذيع: أهلاً بكم في حلقة جديدة من Safe Era...\nالضيف: اليوم نناقش...'}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoPublishTg}
              onChange={(e) => setAutoPublishTg(e.target.checked)}
              className="accent-[#064E3B]"
            />
            <span>نشر الصوت تلقائياً على قناة تليغرام فور التوليد الأول</span>
          </label>

          <button
            type="submit"
            disabled={creatingEpisode}
            className="w-full px-4 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {creatingEpisode ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جارٍ الإنشاء وتوليد الصوت الدائم...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>إنشاء الحلقة وتوليد الصوت الدائم</span>
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">
              إدارة الصوت الدائم وبث قناة تليغرام (لكل حلقة)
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
                        {ep.category === 'paid_podcast' ? 'بودكاست مدفوع' : 'بودكاست مجاني'}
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
    </section>
  );
}
