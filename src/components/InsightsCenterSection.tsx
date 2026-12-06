import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Filter,
  Flame,
  Headphones,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  AlertPriority,
  InsightCategory,
  InsightIndustryFilter,
  KnowledgeInsight,
  ToolPrefillContext,
  WatchInterest,
} from '../types/platform';
import type { User } from '../lib/firebase';
import {
  ALERT_CATEGORY_LABELS,
  INDUSTRY_LABELS,
  INSIGHT_CATEGORY_META,
  PRIORITY_META,
  WATCH_INTEREST_LABELS,
  resolveInsightCoverImage,
} from '../data/seedInsights';
import {
  InsightInvestigationModal,
  downloadInsightSummaryHtml,
} from './InsightInvestigationModal';

interface InsightsCenterSectionProps {
  insights: KnowledgeInsight[];
  user: User | null;
  subscribedInterests: WatchInterest[];
  savingInterests?: boolean;
  onSaveInterests: (interests: WatchInterest[]) => void;
  onSignInPrompt: () => void;
  onLaunchTool: (ctx: ToolPrefillContext) => void;
  onPlayLinkedPodcast: (podcastId?: string) => void;
  selectedInsight: KnowledgeInsight | null;
  onSelectInsight: (insight: KnowledgeInsight | null) => void;
}

function downloadWeeklyComplianceDigest(insights: KnowledgeInsight[]) {
  const esc = (s: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const today = new Date().toISOString().slice(0, 10);
  const activeWatch = insights.filter((i) => i.watchStatus === 'active');

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>التقرير الأسبوعي للتحديثات الرسمية وحوادث السلامة — Safe Era (${today})</title>
  <style>
    body { font-family: 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif; color: #111827; padding: 36px; line-height: 1.75; }
    .hdr { border-bottom: 3px solid #C59B38; padding-bottom: 14px; margin-bottom: 24px; }
    h1 { font-size: 22px; color: #064E3B; margin: 6px 0; }
    .card { border: 1px solid #E2E8F0; border-radius: 10px; padding: 16px; margin-bottom: 14px; page-break-inside: avoid; }
    .pill { display: inline-block; padding: 2px 10px; border-radius: 6px; font-size: 11px; font-weight: bold; background: #EEF1F4; margin-left: 6px; }
  </style>
</head>
<body>
  <div class="hdr">
    <div style="font-size:12px;color:#475569;font-weight:bold;">SAFE ERA INSIGHTS & COMPLIANCE WATCH</div>
    <h1>النشرة الأسبوعية الموثقة للتحديثات الرسمية وتحليل الحوادث</h1>
    <div style="font-size:12px;color:#475569;">تاريخ الإصدار: ${today} · إجمالي التحديثات النشطة: ${activeWatch.length}</div>
  </div>
  ${activeWatch
    .map(
      (item) => `
    <div class="card">
      <div>
        <span class="pill">${esc(PRIORITY_META[item.alertPriority].dot)} ${esc(PRIORITY_META[item.alertPriority].label)}</span>
        <span class="pill">ثقة: ${item.trustScore}/100</span>
        <span class="pill">الموعد: ${esc(item.impactAnalysis.deadline || 'فوري')}</span>
      </div>
      <h2 style="font-size:16px;margin:8px 0 4px;">${esc(item.headline)}</h2>
      <p style="font-size:13px;color:#334155;margin:4px 0 8px;">${esc(item.shortBulletin || item.summary)}</p>
      <div style="font-size:12px;color:#064E3B;"><strong>المتطلب التنفيذي:</strong> ${esc(item.executiveSummary.requiredAction)}</div>
      <div style="font-size:11px;color:#64748B;margin-top:6px;">المصادر الرسمية: ${item.sources.map((s) => esc(s.name)).join(' · ')}</div>
    </div>`,
    )
    .join('')}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `safe-era-weekly-compliance-digest-${today}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function InsightsCenterSection({
  insights,
  user,
  subscribedInterests,
  savingInterests = false,
  onSaveInterests,
  onSignInPrompt,
  onLaunchTool,
  onPlayLinkedPodcast,
  selectedInsight,
  onSelectInsight,
}: InsightsCenterSectionProps) {
  const [activeTab, setActiveTab] = useState<InsightCategory | 'all' | 'compliance_watch'>('all');
  const [selectedIndustry, setSelectedIndustry] = useState<InsightIndustryFilter | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<AlertPriority | 'all'>('all');
  const [watchFilter, setWatchFilter] = useState<'active' | 'archived' | 'superseded' | 'all'>('active');

  // Weekly Incident interactive quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);

  const publishedInsights = useMemo(
    () => insights.filter((i) => i.status === 'published' && !i.rejectedLowTrust),
    [insights],
  );

  const featuredInsight = useMemo(
    () => publishedInsights.find((i) => i.isFeatured) || publishedInsights[0] || null,
    [publishedInsights],
  );

  const weeklyIncident = useMemo(
    () =>
      publishedInsights.find((i) => i.isWeeklyIncident) ||
      publishedInsights.find((i) => i.category === 'incidents') ||
      null,
    [publishedInsights],
  );

  const standardUpdatesList = useMemo(
    () => publishedInsights.filter((i) => Boolean(i.standardDiff)),
    [publishedInsights],
  );

  const filteredInsights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedInsights.filter((item) => {
      if (activeTab !== 'all' && activeTab !== 'compliance_watch' && item.category !== activeTab) {
        return false;
      }
      if (activeTab === 'compliance_watch') {
        if (watchFilter !== 'all' && item.watchStatus !== watchFilter) return false;
        if (priorityFilter !== 'all' && item.alertPriority !== priorityFilter) return false;
      }
      if (selectedIndustry !== 'all' && !item.industries.includes(selectedIndustry)) {
        return false;
      }
      if (q) {
        const hay = `${item.headline} ${item.summary} ${item.whatHappened} ${item.impactAnalysis.relatedStandards.join(' ')}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [publishedInsights, activeTab, selectedIndustry, searchQuery, watchFilter, priorityFilter]);

  const calendarDeadlines = useMemo(() => {
    return publishedInsights
      .filter((i) => i.watchStatus === 'active' && i.impactAnalysis?.deadline)
      .slice()
      .sort((a, b) =>
        String(a.impactAnalysis.deadline || '').localeCompare(String(b.impactAnalysis.deadline || '')),
      );
  }, [publishedInsights]);

  const tickerItems = useMemo(() => {
    const items = publishedInsights.slice(0, 8);
    return [...items, ...items];
  }, [publishedInsights]);

  function toggleInterest(key: WatchInterest) {
    if (!user) {
      onSignInPrompt();
      return;
    }
    const exists = subscribedInterests.includes(key);
    const next = exists
      ? subscribedInterests.filter((k) => k !== key)
      : [...subscribedInterests, key];
    onSaveInterests(next);
  }

  return (
    <section id="insights" className="border-t border-slate-200 bg-white">
      {/* 2) LIVE SAFETY NEWS TICKER (Top Horizontal Scrolling Strip) */}
      <div className="bg-[#0B1120] border-b border-[#C59B38]/35 text-white overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center gap-3 h-11">
          <div className="shrink-0 px-2.5 py-1 rounded bg-[#C59B38] text-[#0B1120] text-[11px] font-bold flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>بث السلامة المباشر</span>
          </div>

          <div className="flex-1 overflow-hidden safe-era-ticker" dir="rtl">
            <div className="safe-era-ticker-track items-center gap-6">
              {tickerItems.map((it, idx) => {
                const aMeta = ALERT_CATEGORY_LABELS[it.alertCategory];
                return (
                  <button
                    key={`${it.id}-${idx}`}
                    type="button"
                    onClick={() => onSelectInsight(it)}
                    className="inline-flex items-center gap-2 text-xs text-slate-200 hover:text-[#E5C158] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{aMeta.icon}</span>
                    <span className="font-semibold text-[#E5C158]">{aMeta.label}:</span>
                    <span>{it.headline}</span>
                    <span className="text-slate-600 mx-2">|</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        {/* Module Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[#064E3B] tracking-wide flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>SAFE ERA INSIGHTS CENTER · منظومة المعرفة والامتثال الموثقة</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              مركز المعرفة والتحليلات
            </h2>
            <p className="text-sm text-slate-600 max-w-3xl">
              منصة استخبارات السلامة المهنية (HSE): تحقيقات حوادث موثقة، تحديثات OSHA و ISO و NFPA،
              ومركز مراقبة الامتثال الرسمي بمصادر أولية معتمدة وفصل تام بين الوقائع والفرضيات.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadWeeklyComplianceDigest(publishedInsights)}
              className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] border border-[#C59B38]/50 text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تنزيل النشرة الأسبوعية الشاملة</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('compliance_watch')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                activeTab === 'compliance_watch'
                  ? 'bg-[#064E3B] text-white border-[#064E3B]'
                  : 'bg-[#EEF1F4] text-slate-800 border-slate-200 hover:bg-slate-200'
              }`}
            >
              <BellRing className="w-3.5 h-3.5 text-[#C59B38]" />
              <span>مركز مراقبة التحديثات الرسمية</span>
            </button>
          </div>
        </div>

        {/* 1) FEATURED NEWS BANNER */}
        {featuredInsight && (
          <div className="rounded-2xl overflow-hidden bg-[#0B1120] border border-[#C59B38]/40 text-white shadow-xl grid lg:grid-cols-12">
            <div className="lg:col-span-5 relative min-h-[240px]">
              <img
                src={resolveInsightCoverImage(featuredInsight)}
                alt={featuredInsight.headline}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-l from-[#0B1120] via-[#0B1120]/35 to-transparent" />
              <div className="absolute top-4 right-4 px-3 py-1 rounded-md bg-[#C59B38] text-[#0B1120] text-xs font-bold">
                التحليل الرئيسي المميز
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded bg-[#064E3B] text-white font-semibold">
                    {INSIGHT_CATEGORY_META[featuredInsight.category].badgeIcon}{' '}
                    {INSIGHT_CATEGORY_META[featuredInsight.category].label}
                  </span>
                  <span className="text-slate-300 font-mono-num">
                    {featuredInsight.publishDate}
                  </span>
                  <span className="px-2.5 py-1 rounded bg-white/10 text-[#E5C158] font-mono-num font-semibold">
                    مؤشر الثقة: {featuredInsight.trustScore}/100
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold leading-snug text-white">
                  {featuredInsight.headline}
                </h3>

                <p className="text-sm text-slate-300 leading-relaxed">
                  {featuredInsight.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <div className="text-xs text-slate-400">
                  موثّق بعدد{' '}
                  <strong className="text-white font-mono-num">
                    {featuredInsight.sources.length}
                  </strong>{' '}
                  مصادر رسمية · مراجعة: {featuredInsight.reviewerName}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectInsight(featuredInsight)}
                  className="px-5 py-2.5 rounded-xl bg-[#C59B38] hover:bg-[#E5C158] text-[#0B1120] text-xs font-bold transition-colors flex items-center gap-2"
                >
                  <span>قراءة التحليل الكامل</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* WEEKLY INCIDENT SPOTLIGHT + KNOWLEDGE TEST */}
        {weeklyIncident && (
          <div className="rounded-2xl bg-[#F6F7F8] border border-slate-200 p-6 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                  <Flame className="w-4 h-4" />
                  <span>حادث الأسبوع والتحقيق الوقائي المتكامل</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                  {weeklyIncident.headline}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectInsight(weeklyIncident)}
                  className="px-3.5 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
                >
                  عرض مخطط الأسباب الجذرية
                </button>
                <button
                  type="button"
                  onClick={() => downloadInsightSummaryHtml(weeklyIncident)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#064E3B]" />
                  <span>تحميل ملخص الحادث</span>
                </button>
                <button
                  type="button"
                  onClick={() => onPlayLinkedPodcast(weeklyIncident.relatedPodcastId)}
                  className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>البودكاست المرتبط</span>
                </button>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Root Cause Preview */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold text-slate-900">أبرز خلاصات التحقيق</div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {weeklyIncident.whatHappened}
                </p>
                <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs">
                  <div className="font-bold text-[#064E3B]">الوقائع الأساسية:</div>
                  {weeklyIncident.facts.slice(0, 2).map((f, idx) => (
                    <div key={idx} className="text-slate-700">
                      ✓ {f}
                    </div>
                  ))}
                </div>
              </div>

              {/* Interactive Weekly Knowledge Test */}
              {weeklyIncident.weeklyQuiz && weeklyIncident.weeklyQuiz.length > 0 && (
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#064E3B] flex items-center gap-1.5">
                      <ClipboardCheck className="w-4 h-4" />
                      <span>اختبار المعرفة السريع لحادث الأسبوع</span>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono-num">
                      {weeklyIncident.weeklyQuiz.length} أسئلة تطبيقية
                    </span>
                  </div>

                  <div className="space-y-3">
                    {weeklyIncident.weeklyQuiz.map((q, qIdx) => {
                      const picked = quizAnswers[q.id];
                      return (
                        <div
                          key={q.id}
                          className="p-3 rounded-lg bg-[#F6F7F8] border border-slate-200 space-y-2"
                        >
                          <div className="text-xs font-bold text-slate-900">
                            {qIdx + 1}. {q.question}
                          </div>
                          <div className="grid gap-1.5">
                            {q.options.map((opt, optIdx) => {
                              const selected = picked === optIdx;
                              const isCorrect = optIdx === q.correctIndex;
                              let cls = 'bg-white border-slate-200 text-slate-700';
                              if (quizChecked) {
                                if (isCorrect) {
                                  cls = 'bg-emerald-50 border-[#064E3B] text-[#064E3B] font-semibold';
                                } else if (selected && !isCorrect) {
                                  cls = 'bg-red-50 border-red-300 text-red-700';
                                }
                              } else if (selected) {
                                cls = 'bg-[#064E3B]/10 border-[#064E3B] text-slate-900 font-semibold';
                              }
                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  onClick={() => {
                                    setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                                    setQuizChecked(false);
                                  }}
                                  className={`text-right px-3 py-1.5 rounded border text-xs transition-colors ${cls}`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                          {quizChecked && (
                            <div className="text-[11px] text-[#064E3B] font-medium pt-0.5">
                              التوضيح: {q.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setQuizChecked(true)}
                      className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
                    >
                      تحقق من إجاباتك فوراً
                    </button>

                    {quizChecked && (
                      <div className="text-xs font-bold text-[#064E3B]">
                        نتيجتك:{' '}
                        <span className="font-mono-num">
                          {
                            weeklyIncident.weeklyQuiz.filter(
                              (q) => quizAnswers[q.id] === q.correctIndex,
                            ).length
                          }
                          /{weeklyIncident.weeklyQuiz.length}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* GLOBAL STANDARDS UPDATE CENTER (Diff Strip) */}
        {standardUpdatesList.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#064E3B]" />
                <span>مركز تحديثات المواصفات العالمية (OSHA · ISO · NFPA · ILO)</span>
              </h3>
              <span className="text-xs text-slate-500">
                مقارنة فورية: المتطلب السابق مقابل التحديث الجديد وأثره العملي
              </span>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {standardUpdatesList.slice(0, 3).map((item) => {
                const diff = item.standardDiff!;
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#064E3B]/40 transition-colors"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded bg-[#0F172A] text-[#E5C158] font-mono-num text-xs font-bold">
                          {diff.standard}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono-num">
                          {item.publishDate}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">
                        {item.headline}
                      </h4>
                      <div className="space-y-2 text-xs">
                        <div className="p-2.5 rounded-lg bg-[#F6F7F8] border border-slate-200">
                          <span className="font-bold text-slate-500 block">السابق:</span>
                          <span className="text-slate-700">{diff.previousRequirement}</span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-[#064E3B]/25">
                          <span className="font-bold text-[#064E3B] block">التحديث الجديد:</span>
                          <span className="text-slate-900">{diff.newUpdate}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectInsight(item)}
                      className="w-full py-2 rounded-lg border border-[#064E3B] text-[#064E3B] text-xs font-semibold hover:bg-[#064E3B]/5 transition-colors"
                    >
                      تحليل الأثر على بيئات العمل ←
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3) CATEGORY TABS + COMPLIANCE WATCH TAB */}
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeTab === 'all'
                  ? 'bg-[#064E3B] text-white'
                  : 'bg-[#EEF1F4] text-slate-700 hover:bg-slate-200'
              }`}
            >
              الكل ({publishedInsights.length})
            </button>

            {(Object.keys(INSIGHT_CATEGORY_META) as InsightCategory[]).map((catKey) => {
              const meta = INSIGHT_CATEGORY_META[catKey];
              const count = publishedInsights.filter((i) => i.category === catKey).length;
              return (
                <button
                  key={catKey}
                  type="button"
                  onClick={() => setActiveTab(catKey)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === catKey
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-[#EEF1F4] text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{meta.badgeIcon}</span>
                  <span>{meta.label}</span>
                  <span className="font-mono-num opacity-80">({count})</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveTab('compliance_watch')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                activeTab === 'compliance_watch'
                  ? 'bg-[#0F172A] text-[#E5C158] border-[#C59B38]'
                  : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>مراقبة التحديثات وتقويم الامتثال</span>
            </button>
          </div>

          {/* Search Bar & 9 Industry Filters */}
          <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث في مكتبة المعرفة (حفر، كهرباء، ISO 45001، حريق، OSHA)..."
                  className="w-full pr-9 pl-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#064E3B]"
                />
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-600">
                <Filter className="w-3.5 h-3.5 text-[#064E3B]" />
                <span>تصفية حسب القطاع الصناعي:</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedIndustry('all')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  selectedIndustry === 'all'
                    ? 'bg-[#064E3B] text-white border-[#064E3B]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                جميع القطاعات
              </button>
              {(Object.keys(INDUSTRY_LABELS) as InsightIndustryFilter[]).map((indKey) => (
                <button
                  key={indKey}
                  type="button"
                  onClick={() => setSelectedIndustry(indKey)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                    selectedIndustry === indKey
                      ? 'bg-[#064E3B] text-white border-[#064E3B]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {INDUSTRY_LABELS[indKey]}
                </button>
              ))}
            </div>
          </div>

          {/* COMPLIANCE WATCH SPECIFIC PANEL */}
          {activeTab === 'compliance_watch' && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              {/* Personalized 9-Interest Alert Subscriptions */}
              <div className="lg:col-span-5 bg-[#0B1120] text-white border border-[#C59B38]/35 rounded-2xl p-5 space-y-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#E5C158] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    <span>تخصيص تنبيهات السلامة والامتثال (٩ مجالات)</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    اختر مجالات تخصصك ليصلك إشعار فوري داخل جرس المنصة عند نشر أي تحديث تشريعي أو
                    حادث مرتبط بها.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(WATCH_INTEREST_LABELS) as WatchInterest[]).map((interestKey) => {
                    const active = subscribedInterests.includes(interestKey);
                    return (
                      <button
                        key={interestKey}
                        type="button"
                        disabled={savingInterests}
                        onClick={() => toggleInterest(interestKey)}
                        className={`p-2.5 rounded-lg border text-right text-xs transition-colors flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-[#064E3B] border-emerald-400/60 text-white font-semibold'
                            : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{WATCH_INTEREST_LABELS[interestKey]}</span>
                        {active && <CheckCircle2 className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                  <span>
                    {user
                      ? `الاهتمامات المختارة: ${subscribedInterests.length}`
                      : 'سجّل الدخول لحفظ تنبيهاتك المخصصة تلقائياً'}
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={priorityFilter}
                      onChange={(e) => setPriorityFilter(e.target.value as AlertPriority | 'all')}
                      aria-label="تصفية حسب الأولوية"
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]"
                    >
                      <option value="all">كل الأولويات</option>
                      <option value="critical">🔴 حرج وعاجل</option>
                      <option value="important">🟠 هام</option>
                      <option value="informational">🟢 معلوماتي</option>
                    </select>
                    <select
                      value={watchFilter}
                      onChange={(e) =>
                        setWatchFilter(
                          e.target.value as 'active' | 'archived' | 'superseded' | 'all',
                        )
                      }
                      aria-label="حالة دورة حياة التحديث"
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]"
                    >
                      <option value="active">نشط (Active)</option>
                      <option value="archived">مؤرشف</option>
                      <option value="superseded">مستبدل بتحديث أحدث</option>
                      <option value="all">جميع الحالات</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Compliance Calendar */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#064E3B]" />
                    <span>تقويم الامتثال والمواعيد النهائية الرسمية (Compliance Calendar)</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => downloadWeeklyComplianceDigest(publishedInsights)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-[#F6F7F8] text-slate-800 text-[11px] font-semibold hover:bg-slate-100 flex items-center gap-1"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#064E3B]" />
                    <span>تصدير التقرير الأسبوعي</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {calendarDeadlines.map((item) => {
                    const pMeta = PRIORITY_META[item.alertPriority];
                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectInsight(item)}
                        className="p-3 rounded-xl border border-slate-200 bg-[#F6F7F8] hover:border-[#064E3B]/40 cursor-pointer flex flex-wrap items-center justify-between gap-3 transition-colors"
                      >
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className={`px-2 py-0.5 rounded border font-semibold ${pMeta.badgeClass}`}>
                              {pMeta.dot} {pMeta.label}
                            </span>
                            <span className="text-slate-500">
                              {ALERT_CATEGORY_LABELS[item.alertCategory].label}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {item.headline}
                          </div>
                        </div>

                        <div className="text-left shrink-0">
                          <div className="text-[10px] text-slate-500">الموعد المستهدف</div>
                          <div className="font-mono-num text-xs font-bold text-[#064E3B]">
                            {item.impactAnalysis.deadline}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* INSIGHTS CARDS GRID */}
          {filteredInsights.length === 0 ? (
            <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-10 text-center space-y-2">
              <AlertCircle className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-600">
                لا توجد مقالات أو تحليلات مطابقة لخيارات البحث الحالية.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredInsights.map((insight) => {
                const cat = INSIGHT_CATEGORY_META[insight.category];
                const pMeta = PRIORITY_META[insight.alertPriority];
                const cover = resolveInsightCoverImage(insight);
                return (
                  <article
                    key={insight.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#064E3B]/45 hover:shadow-md transition-all"
                  >
                    <div>
                      <div className="relative h-44 bg-[#0B1120] overflow-hidden">
                        <img
                          src={cover}
                          alt={insight.headline}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                        <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-[#0B1120]/90 text-[#E5C158] text-[11px] font-bold border border-[#C59B38]/40">
                          {cat.badgeIcon} {cat.label}
                        </div>
                        <div className="absolute bottom-2.5 left-3 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono-num">
                          ثقة {insight.trustScore}/100
                        </div>
                      </div>

                      <div className="p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className={`px-2 py-0.5 rounded border font-semibold ${pMeta.badgeClass}`}>
                            {pMeta.dot} {pMeta.label}
                          </span>
                          <span className="text-slate-500 font-mono-num">
                            {insight.publishDate}
                          </span>
                        </div>

                        {insight.preliminaryNotice && (
                          <div className="px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
                            ⚠️ {insight.preliminaryNotice}
                          </div>
                        )}

                        <h3
                          onClick={() => onSelectInsight(insight)}
                          className="text-base font-bold text-slate-900 leading-snug cursor-pointer hover:text-[#064E3B] transition-colors"
                        >
                          {insight.headline}
                        </h3>

                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                          {insight.summary}
                        </p>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {insight.industries.slice(0, 3).map((ind) => (
                            <span
                              key={ind}
                              className="text-[10px] text-slate-600 bg-[#F6F7F8] border border-slate-200 px-2 py-0.5 rounded"
                            >
                              {INDUSTRY_LABELS[ind]}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 border-t border-slate-100 bg-[#F6F7F8]/60 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-500 font-mono-num">
                        {insight.sources.length} مصادر رسمية
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectInsight(insight)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#064E3B] text-white font-semibold hover:bg-[#047857] transition-colors"
                      >
                        قراءة التحليل الكامل
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Full Investigation / Article Modal */}
      {selectedInsight && (
        <InsightInvestigationModal
          insight={selectedInsight}
          onClose={() => onSelectInsight(null)}
          onLaunchTool={(ctx) => {
            onSelectInsight(null);
            onLaunchTool(ctx);
          }}
          onPlayLinkedPodcast={(podcastId) => {
            onSelectInsight(null);
            onPlayLinkedPodcast(podcastId);
          }}
        />
      )}
    </section>
  );
}
