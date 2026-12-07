import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Copy,
  Edit3,
  FileText,
  Flame,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { addDoc, collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import type {
  InsightCategory,
  InsightWorkflowStatus,
  KnowledgeInsight,
  WatchLifecycleStatus,
} from '../types/platform';
import {
  db,
  handleFirestoreError,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';
import { INSIGHT_CATEGORY_META, PRIORITY_META } from '../data/seedInsights';

interface AdminInsightsManagerProps {
  user: User;
  insights: KnowledgeInsight[];
  onInsightSaved: (insight: KnowledgeInsight) => void;
  onInsightDeleted: (insightId: string) => void;
}

export function sanitizeInsightForFirestore(insight: KnowledgeInsight): Record<string, unknown> {
  const clean: Record<string, unknown> = {
    id: String(insight.id).slice(0, 100),
    slug: String(insight.slug || insight.id).slice(0, 140),
    metaTitle: String(insight.metaTitle || insight.headline).slice(0, 180),
    metaDescription: String(insight.metaDescription || insight.summary).slice(0, 320),
    headline: String(insight.headline).slice(0, 260),
    summary: String(insight.summary).slice(0, 800),
    category: insight.category,
    industries: (insight.industries || []).slice(0, 9),
    interests: (insight.interests || []).slice(0, 14),
    publishDate: String(insight.publishDate || new Date().toISOString().slice(0, 10)),
    lastUpdatedAt: String(insight.lastUpdatedAt || new Date().toISOString().slice(0, 10)),
    status: insight.status,
    scheduledAt: insight.scheduledAt || null,
    isFeatured: Boolean(insight.isFeatured),
    isWeeklyIncident: Boolean(insight.isWeeklyIncident),
    relatedPodcastId: insight.relatedPodcastId || 'ws-01',
    trustScore: Number(insight.trustScore || 0),
    confidenceLevel: insight.confidenceLevel || 'developing',
    preliminaryNotice: insight.preliminaryNotice || '',
    rejectedLowTrust: Boolean(insight.rejectedLowTrust),
    sources: (insight.sources || []).slice(0, 10).map((s) => ({
      name: String(s.name || ''),
      publishDate: String(s.publishDate || ''),
      url: String(s.url || ''),
      authorityType: String(s.authorityType || ''),
    })),
    reviewerName: String(insight.reviewerName || 'مالك Safe Era'),
    facts: (insight.facts || []).slice(0, 15),
    analysis: String(insight.analysis || ''),
    hypotheses: (insight.hypotheses || []).slice(0, 12),
    whatHappened: String(insight.whatHappened || ''),
    timeline: (insight.timeline || []).slice(0, 15),
    directCauses: (insight.directCauses || []).slice(0, 12),
    contributingFactors: (insight.contributingFactors || []).slice(0, 12),
    rootCauseNodes: (insight.rootCauseNodes || []).slice(0, 15),
    correctiveActions: (insight.correctiveActions || []).slice(0, 12),
    preventiveActions: (insight.preventiveActions || []).slice(0, 12),
    lessonsLearned: (insight.lessonsLearned || []).slice(0, 12),
    executiveSummary: insight.executiveSummary || {
      keyChange: insight.summary.slice(0, 200),
      businessImpact: 'يتطلب متابعة تشغيلية.',
      requiredAction: 'تحديث إجراءات السلامة.',
    },
    shortBulletin: String(insight.shortBulletin || ''),
    podcastScript: String(insight.podcastScript || ''),
    telegramPost: String(insight.telegramPost || ''),
    socialSummary: String(insight.socialSummary || ''),
    alertCategory: insight.alertCategory || 'global_bulletin',
    alertPriority: insight.alertPriority || 'important',
    watchStatus: insight.watchStatus || 'active',
    impactAnalysis: insight.impactAnalysis || {
      whatChanged: insight.summary,
      whoAffected: 'فرق السلامة والمشرفين',
      requiredActions: ['تحديث مصفوفة المخاطر'],
      deadline: '',
      nonComplianceRisks: 'مخاطر عدم امتثال محتملة',
      relatedStandards: ['OSHA', 'ISO 45001'],
    },
    standardDiff: insight.standardDiff || null,
    revisionHistory: (insight.revisionHistory || []).slice(0, 20),
    updatedAt: serverTimestamp(),
  };
  if (typeof insight.readingMinutes === 'number' && insight.readingMinutes >= 1) {
    clean.readingMinutes = Math.min(30, Math.max(1, Math.round(insight.readingMinutes)));
  }
  if (insight.roleImplications) {
    clean.roleImplications = {
      safetyEngineers: String(insight.roleImplications.safetyEngineers || '').slice(0, 500),
      projectManagers: String(insight.roleImplications.projectManagers || '').slice(0, 500),
      contractors: String(insight.roleImplications.contractors || '').slice(0, 500),
      supervisors: String(insight.roleImplications.supervisors || '').slice(0, 500),
      companyManagement: String(insight.roleImplications.companyManagement || '').slice(0, 500),
    };
  }
  if (insight.weeklyQuiz && insight.weeklyQuiz.length > 0) {
    clean.weeklyQuiz = insight.weeklyQuiz.slice(0, 8);
  }
  return clean;
}

export function AdminInsightsManager({
  user,
  insights,
  onInsightSaved,
  onInsightDeleted,
}: AdminInsightsManagerProps) {
  const [topicFocus, setTopicFocus] = useState('');
  const [collecting, setCollecting] = useState(false);
  const [collectingRss, setCollectingRss] = useState(false);
  const [autoCollectEnabled, setAutoCollectEnabled] = useState(false);
  const [collectorFeedback, setCollectorFeedback] = useState<string | null>(null);
  const [rejectedNotices, setRejectedNotices] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | InsightWorkflowStatus>('all');

  // Edit & Revision modal state
  const [editTarget, setEditTarget] = useState<KnowledgeInsight | null>(null);
  const [editHeadline, setEditHeadline] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editFactsText, setEditFactsText] = useState('');
  const [editAnalysis, setEditAnalysis] = useState('');
  const [editHypothesesText, setEditHypothesesText] = useState('');
  const [editCategory, setEditCategory] = useState<InsightCategory>('standards');
  const [editScheduledAt, setEditScheduledAt] = useState('');
  const [editWatchStatus, setEditWatchStatus] = useState<WatchLifecycleStatus>('active');
  const [revisionReason, setRevisionReason] = useState('');

  // 5-Format Output Preview Modal
  const [bundlePreviewItem, setBundlePreviewItem] = useState<KnowledgeInsight | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function saveInsightToFirestore(nextInsight: KnowledgeInsight) {
    const payload = sanitizeInsightForFirestore(nextInsight);
    try {
      await setDoc(doc(db, 'knowledgeInsights', nextInsight.id), payload, { merge: true });
      onInsightSaved(nextInsight);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `knowledgeInsights/${nextInsight.id}`);
    }
  }

  async function handleRunAutoCollect() {
    setCollecting(true);
    setCollectorFeedback(null);
    setRejectedNotices([]);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/insights/collect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          topicFocus: topicFocus.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        candidates?: KnowledgeInsight[];
        rejectedMessages?: string[];
        groundedLinksCount?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'تعذر تشغيل المجمّع المعرفي.');
      }

      const candidates = data.candidates || [];
      for (const cand of candidates) {
        await saveInsightToFirestore(cand);
      }

      if (data.rejectedMessages && data.rejectedMessages.length > 0) {
        setRejectedNotices(data.rejectedMessages);
      }

      setCollectorFeedback(
        candidates.length > 0
          ? `تم تجميع ${candidates.length} مسودات موثقة من مصادر رسمية وحفظها في طابور المراجعة ✅ (الروابط الموثقة: ${data.groundedLinksCount || 0}).`
          : 'لم تُعتمد أي مسودة من البحث الحالي بسبب نقص المصادر الرسمية الكافية (<60%).',
      );
    } catch (err) {
      setCollectorFeedback(err instanceof Error ? err.message : 'تعذر تشغيل المجمّع الآلي.');
    } finally {
      setCollecting(false);
    }
  }

  async function handleRunRssPipeline() {
    setCollectingRss(true);
    setCollectorFeedback(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/incidents/collect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ maxPerRun: 5 }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        summary?: {
          fetchedCount: number;
          filteredCount: number;
          insertedCount: number;
          tickerCount: number;
        };
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'تعذر تشغيل جامع RSS + SQLite.');
      }
      const s = data.summary;
      setCollectorFeedback(
        s
          ? `تم مسح ${s.fetchedCount} خبر رسمي عبر RSS، وتصنيف ${s.insertedCount} حادث/تحديث جديد في قاعدة SQLite وتحديث ${s.tickerCount} عنصر في شريط السلامة المباشر ✅.`
          : 'تم تحديث قاعدة بيانات الحوادث وشريط السلامة المباشر ✅.',
      );
    } catch (err) {
      setCollectorFeedback(err instanceof Error ? err.message : 'تعذر تشغيل جامع RSS.');
    } finally {
      setCollectingRss(false);
    }
  }

  useEffect(() => {
    if (!autoCollectEnabled) return;
    const timer = setInterval(() => {
      void handleRunAutoCollect();
    }, 30 * 60 * 1000);
    return () => clearInterval(timer);
  }, [autoCollectEnabled]);

  async function handleApproveAndPublish(item: KnowledgeInsight, publishNow: boolean) {
    setBusyId(item.id);
    setCollectorFeedback(null);
    try {
      const nowDate = new Date().toISOString().slice(0, 10);
      const nextStatus: InsightWorkflowStatus = publishNow ? 'published' : 'approved';
      const updated: KnowledgeInsight = {
        ...item,
        status: nextStatus,
        lastUpdatedAt: nowDate,
        reviewerName: user.displayName || user.email || 'مالك Safe Era',
        revisionHistory: [
          ...(item.revisionHistory || []),
          {
            updatedAt: nowDate,
            reason: publishNow
              ? 'اعتماد ونشر فوري + بث للصيغ الخمس'
              : `اعتماد وجدولة النشر (${item.scheduledAt || 'فوري'})`,
            reviewerName: user.displayName || user.email || 'مالك Safe Era',
          },
        ],
      };

      await saveInsightToFirestore(updated);

      if (publishNow) {
        const token = await user.getIdToken();
        const tgRes = await fetch('/api/insights/publish-telegram', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            id: updated.id,
            headline: updated.headline,
            summary: updated.summary,
            telegramPost: updated.telegramPost,
            shortBulletin: updated.shortBulletin,
            slug: updated.slug,
            trustScore: updated.trustScore,
            alertPriority: updated.alertPriority,
          }),
        });
        const tgJson = (await tgRes.json().catch(() => ({}))) as { message?: string };

        // Create global Notification Bell alert
        await addDoc(collection(db, 'notifications'), {
          userId: 'all',
          title:
            updated.category === 'regulations' || updated.category === 'standards'
              ? `تحديث امتثال رسمي: ${updated.headline.slice(0, 90)}`
              : `تحليل وتنبيه سلامة جديد: ${updated.headline.slice(0, 90)}`,
          body: updated.shortBulletin || updated.summary,
          type:
            updated.category === 'regulations' || updated.category === 'standards'
              ? 'compliance_watch'
              : 'safety_alert',
          read: false,
          createdAt: serverTimestamp(),
        });

        setCollectorFeedback(
          tgJson.message || `تم نشر "${updated.headline}" وتنبيه المشتركين بنجاح ✅`,
        );
      } else {
        setCollectorFeedback(`تم اعتماد "${updated.headline}" للجدولة التلقائية ✅`);
      }
    } catch (err) {
      setCollectorFeedback(err instanceof Error ? err.message : 'تعذر اعتماد المقال.');
    } finally {
      setBusyId(null);
    }
  }

  function openEditModal(item: KnowledgeInsight) {
    setEditTarget(item);
    setEditHeadline(item.headline);
    setEditSummary(item.summary);
    setEditFactsText(item.facts.join('\n'));
    setEditAnalysis(item.analysis);
    setEditHypothesesText(item.hypotheses.join('\n'));
    setEditCategory(item.category);
    setEditScheduledAt(item.scheduledAt || '');
    setEditWatchStatus(item.watchStatus);
    setRevisionReason('');
  }

  async function handleSaveEdit() {
    if (!editTarget) return;
    setBusyId(editTarget.id);
    const nowDate = new Date().toISOString().slice(0, 10);
    const updated: KnowledgeInsight = {
      ...editTarget,
      headline: editHeadline.trim() || editTarget.headline,
      summary: editSummary.trim() || editTarget.summary,
      category: editCategory,
      scheduledAt: editScheduledAt.trim() || null,
      watchStatus: editWatchStatus,
      facts: editFactsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      analysis: editAnalysis.trim(),
      hypotheses: editHypothesesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      lastUpdatedAt: nowDate,
      reviewerName: user.displayName || user.email || 'مالك Safe Era',
      revisionHistory: [
        ...(editTarget.revisionHistory || []),
        {
          updatedAt: nowDate,
          reason: revisionReason.trim() || 'تحديث ومراجعة إدارية للمحتوى',
          reviewerName: user.displayName || user.email || 'مالك Safe Era',
          previousSummary: editTarget.summary.slice(0, 160),
        },
      ],
    };
    try {
      await saveInsightToFirestore(updated);
      setEditTarget(null);
      setCollectorFeedback('تم حفظ التعديلات وتوثيق سجل المراجعة بنجاح ✅');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleFlag(
    item: KnowledgeInsight,
    field: 'isFeatured' | 'isWeeklyIncident',
  ) {
    setBusyId(item.id);
    try {
      const updated = { ...item, [field]: !item[field] };
      await saveInsightToFirestore(updated);
      setCollectorFeedback('تم تحديث تمييز المحتوى بنجاح.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteInsight(item: KnowledgeInsight) {
    setBusyId(item.id);
    try {
      await deleteDoc(doc(db, 'knowledgeInsights', item.id));
      onInsightDeleted(item.id);
      setCollectorFeedback(`تم حذف "${item.headline}" من طابور المحتوى.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `knowledgeInsights/${item.id}`);
      } catch (wrapped) {
        setCollectorFeedback(wrapped instanceof Error ? wrapped.message : 'تعذر حذف المقال.');
      }
    } finally {
      setBusyId(null);
    }
  }

  const visibleQueue = insights.filter((i) => statusFilter === 'all' || i.status === statusFilter);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <div className="text-xs font-bold text-[#064E3B] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>مركز إدارة المحتوى المعرفي والتحقق من المصادر</span>
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            التجميع التلقائي من المصادر الرسمية · طابور الموافقة · النشر المجدول والصيغ الـ ٥
          </h3>
          <p className="text-xs text-slate-600">
            لا يدخل الطابور إلا المحتوى الموثّق من نطاقات رسمية (OSHA, ISO, NFPA, ILO, HSE UK, NIOSH). المواد تحت ٦٠٪ تُرفض تلقائياً.
          </p>
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-[#F6F7F8] border border-slate-200 px-3 py-2 rounded-lg cursor-pointer">
          <input
            type="checkbox"
            checked={autoCollectEnabled}
            onChange={(e) => setAutoCollectEnabled(e.target.checked)}
            className="accent-[#064E3B]"
          />
          <span>تجميع دوري تلقائي كل ٣٠ دقيقة</span>
        </label>
      </div>

      {/* Auto Collector Controls */}
      <div className="p-4 rounded-xl bg-[#0B1120] text-white border border-[#C59B38]/40 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={topicFocus}
          onChange={(e) => setTopicFocus(e.target.value)}
          placeholder="موضوع بحث اختياري (مثال: حوادث رافعات OSHA أو تعديلات NFPA 70E أو ISO 45001)..."
          className="flex-1 min-w-[240px] px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#C59B38]"
        />
        <button
          type="button"
          disabled={collecting || collectingRss}
          onClick={() => void handleRunAutoCollect()}
          className="px-4 py-2 rounded-lg bg-[#C59B38] hover:bg-[#E5C158] text-[#0B1120] text-xs font-bold disabled:opacity-60 flex items-center gap-1.5 shrink-0"
        >
          {collecting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جارٍ الفحص عبر الويب والتحقق من المصادر...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>تجميع أخبار وتحديثات رسمية الآن</span>
            </>
          )}
        </button>
        <button
          type="button"
          disabled={collecting || collectingRss}
          onClick={() => void handleRunRssPipeline()}
          className="px-4 py-2 rounded-lg bg-[#064E3B] hover:bg-[#047857] text-white text-xs font-bold disabled:opacity-60 flex items-center gap-1.5 shrink-0"
        >
          {collectingRss ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جارٍ سحب RSS وتحليلها...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4" />
              <span>تحديث شريط RSS + SQLite</span>
            </>
          )}
        </button>
      </div>

      {collectorFeedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-[#064E3B]/30 text-xs text-slate-900 font-medium">
          {collectorFeedback}
        </div>
      )}

      {rejectedNotices.length > 0 && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 space-y-1 text-xs text-red-800">
          <div className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4" />
            <span>مسودات مرفوضة تلقائياً لعدم كفاية المصادر الموثوقة (&lt; 60):</span>
          </div>
          {rejectedNotices.map((msg, i) => (
            <div key={i}>• {msg}</div>
          ))}
        </div>
      )}

      {/* Status Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 bg-[#EEF1F4] p-1 rounded-lg text-xs">
          {(
            [
              { id: 'all', label: `الكل (${insights.length})` },
              {
                id: 'under_review',
                label: `قيد المراجعة (${insights.filter((i) => i.status === 'under_review' || i.status === 'draft').length})`,
              },
              {
                id: 'approved',
                label: `معتمد مجدول (${insights.filter((i) => i.status === 'approved').length})`,
              },
              {
                id: 'published',
                label: `منشور (${insights.filter((i) => i.status === 'published').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-[#064E3B] text-white'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Queue Table */}
      <div className="space-y-3">
        {visibleQueue.map((item) => {
          const isBusy = busyId === item.id;
          const catMeta = INSIGHT_CATEGORY_META[item.category];
          const pMeta = PRIORITY_META[item.alertPriority];
          return (
            <div
              key={item.id}
              className="p-4 rounded-xl border border-slate-200 bg-[#F6F7F8]/70 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span
                    className={`px-2 py-0.5 rounded font-bold border ${
                      item.status === 'published'
                        ? 'bg-emerald-50 text-[#064E3B] border-emerald-200'
                        : item.status === 'approved'
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {item.status === 'published'
                      ? 'منشور'
                      : item.status === 'approved'
                        ? 'معتمد ومجدول'
                        : 'قيد مراجعة المالك'}
                  </span>

                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-700">
                    {catMeta.badgeIcon} {catMeta.label}
                  </span>

                  <span className={`px-2 py-0.5 rounded border font-semibold ${pMeta.badgeClass}`}>
                    {pMeta.dot} ثقة: <span className="font-mono-num">{item.trustScore}/100</span>
                  </span>

                  {(item.trustScore < 80 || item.preliminaryNotice) && (
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                      ⚠️ {item.preliminaryNotice || 'معلومة أولية قيد التحقق'}
                    </span>
                  )}
                </div>

                <div className="text-sm font-bold text-slate-900">{item.headline}</div>
                <div className="text-xs text-slate-600 line-clamp-2">{item.summary}</div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span>المصادر: {item.sources.length}</span>
                  <span>·</span>
                  <span>التاريخ: {item.publishDate}</span>
                  {item.scheduledAt && (
                    <>
                      <span>·</span>
                      <span className="text-[#064E3B] font-semibold flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>مجدول: {item.scheduledAt}</span>
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleToggleFlag(item, 'isFeatured')}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 ${
                    item.isFeatured
                      ? 'bg-[#C59B38] text-[#0B1120] border-[#C59B38]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                  title="تثبيت في البنر الرئيسي"
                >
                  <Star className="w-3 h-3" />
                  <span>رئيسي</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleToggleFlag(item, 'isWeeklyIncident')}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 ${
                    item.isWeeklyIncident
                      ? 'bg-red-700 text-white border-red-700'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                  title="تعيين كحادث الأسبوع"
                >
                  <Flame className="w-3 h-3" />
                  <span>حادث الأسبوع</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBundlePreviewItem(item)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-[11px] font-semibold hover:bg-slate-50 flex items-center gap-1"
                >
                  <FileText className="w-3 h-3 text-[#064E3B]" />
                  <span>الصيغ الـ ٥</span>
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-[11px] font-semibold hover:bg-slate-50 flex items-center gap-1"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>تحرير وجدولة</span>
                </button>

                {item.status !== 'published' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleApproveAndPublish(item, true)}
                    className="px-3 py-1.5 rounded-lg bg-[#064E3B] text-white text-[11px] font-bold hover:bg-[#047857] flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" />
                    <span>اعتماد ونشر + تليجرام</span>
                  </button>
                )}

                {item.scheduledAt && item.status !== 'approved' && item.status !== 'published' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleApproveAndPublish(item, false)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] text-[#E5C158] text-[11px] font-semibold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>اعتماد الجدولة</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleDeleteInsight(item)}
                  className="px-2.5 py-1.5 rounded-lg border border-red-300 text-red-700 text-[11px] font-semibold hover:bg-red-50 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>حذف</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit & Revision Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 my-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h4 className="text-base font-bold text-slate-900">
                تحرير وجدولة التحليل المعرفي وتسجيل سجل المراجعة
              </h4>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-800 mb-1">العنوان الرئيسي</label>
                <input
                  type="text"
                  value={editHeadline}
                  onChange={(e) => setEditHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">الملخص التنفيذي</label>
                <textarea
                  rows={2}
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-800 mb-1">التصنيف</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as InsightCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    {(Object.keys(INSIGHT_CATEGORY_META) as InsightCategory[]).map((k) => (
                      <option key={k} value={k}>
                        {INSIGHT_CATEGORY_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">جدولة النشر التلقائي</label>
                  <input
                    type="datetime-local"
                    value={editScheduledAt}
                    onChange={(e) => setEditScheduledAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1">حالة مراقبة الامتثال</label>
                  <select
                    value={editWatchStatus}
                    onChange={(e) => setEditWatchStatus(e.target.value as WatchLifecycleStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="active">نشط (Active)</option>
                    <option value="archived">مؤرشف</option>
                    <option value="superseded">مستبدل</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#064E3B] mb-1">
                  الوقائع المؤكدة — FACTS (سطر لكل حقيقة)
                </label>
                <textarea
                  rows={3}
                  value={editFactsText}
                  onChange={(e) => setEditFactsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">التحليل المهني — ANALYSIS</label>
                <textarea
                  rows={3}
                  value={editAnalysis}
                  onChange={(e) => setEditAnalysis(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-amber-800 mb-1">
                  الفرضيات المحتملة — HYPOTHESES (سطر لكل فرضية)
                </label>
                <textarea
                  rows={2}
                  value={editHypothesesText}
                  onChange={(e) => setEditHypothesesText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-800 mb-1">
                  سبب التعديل (يُسجل تلقائياً في سجل التحديثات)
                </label>
                <input
                  type="text"
                  value={revisionReason}
                  onChange={(e) => setRevisionReason(e.target.value)}
                  placeholder="مثال: تحديث أرقام التقرير التكميلي لـ OSHA"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={busyId === editTarget.id}
                onClick={() => void handleSaveEdit()}
                className="px-5 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-bold hover:bg-[#047857] flex items-center gap-1.5"
              >
                {busyId === editTarget.id && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>حفظ التعديلات في سجل المراجعة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5-Format Output Modal */}
      {bundlePreviewItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full p-6 my-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h4 className="text-base font-bold text-slate-900">
                مخرجات النشر الـ ٥ التلقائية — {bundlePreviewItem.headline.slice(0, 65)}
              </h4>
              <button
                type="button"
                onClick={() => setBundlePreviewItem(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-[65vh] overflow-y-auto text-xs">
              {[
                { key: 'full', label: '١. المقال / التحليل التفصيلي', text: `${bundlePreviewItem.headline}\n\n${bundlePreviewItem.whatHappened}\n\n${bundlePreviewItem.analysis}` },
                { key: 'bulletin', label: '٢. النشرة الإخبارية المختصرة', text: bundlePreviewItem.shortBulletin },
                { key: 'telegram', label: '٣. منشور قناة تليجرام الجاهز', text: bundlePreviewItem.telegramPost },
                { key: 'podcast', label: '٤. سكربت حلقة البودكاست الصوتية', text: bundlePreviewItem.podcastScript },
                { key: 'social', label: '٥. ملخص منصات التواصل الاجتماعي', text: bundlePreviewItem.socialSummary },
              ].map((fmt) => (
                <div key={fmt.key} className="p-3.5 rounded-xl bg-[#F6F7F8] border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#064E3B]">{fmt.label}</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(fmt.text);
                        setCopiedKey(fmt.key);
                        setTimeout(() => setCopiedKey(null), 1800);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 font-semibold flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedKey === fmt.key ? 'تم النسخ ✅' : 'نسخ'}</span>
                    </button>
                  </div>
                  <p className="text-slate-800 whitespace-pre-line leading-relaxed">{fmt.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
