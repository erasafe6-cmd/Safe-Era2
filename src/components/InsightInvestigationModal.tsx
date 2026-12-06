import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Flame,
  GitBranch,
  Headphones,
  History,
  Info,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type { KnowledgeInsight, ToolPrefillContext } from '../types/platform';
import {
  ALERT_CATEGORY_LABELS,
  INDUSTRY_LABELS,
  INSIGHT_CATEGORY_META,
  PRIORITY_META,
  resolveInsightCoverImage,
} from '../data/seedInsights';

interface InsightInvestigationModalProps {
  insight: KnowledgeInsight;
  onClose: () => void;
  onLaunchTool: (ctx: ToolPrefillContext) => void;
  onPlayLinkedPodcast: (podcastId?: string) => void;
}

export function downloadInsightSummaryHtml(insight: KnowledgeInsight) {
  const esc = (s: string) =>
    String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${esc(insight.headline)} — Safe Era Insights Center</title>
  <style>
    body { font-family: 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif; color: #111827; padding: 32px; line-height: 1.75; background: #fff; }
    .header { border-bottom: 3px solid #064E3B; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { color: #064E3B; font-weight: 800; font-size: 13px; letter-spacing: 0.5px; }
    h1 { font-size: 22px; margin: 8px 0; color: #0F172A; }
    .meta { font-size: 12px; color: #475569; }
    .box { border: 1px solid #E2E8F0; border-radius: 10px; padding: 16px; margin-bottom: 16px; }
    .facts { border-right: 4px solid #064E3B; background: #ECFDF5; }
    .analysis { border-right: 4px solid #0F172A; background: #F8FAFC; }
    .hypo { border-right: 4px solid #D97706; background: #FFFBEB; }
    h2 { font-size: 15px; margin: 0 0 8px; color: #064E3B; }
    ul { margin: 0; padding-right: 20px; }
    .footer { border-top: 1px solid #CBD5E1; padding-top: 14px; font-size: 12px; color: #475569; margin-top: 24px; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">SAFE ERA INSIGHTS CENTER · مركز المعرفة والتحليلات</div>
    <h1>${esc(insight.headline)}</h1>
    <div class="meta">تاريخ النشر: ${esc(insight.publishDate)} · آخر تحديث: ${esc(insight.lastUpdatedAt)} · مؤشر الموثوقية: ${insight.trustScore}/100 · مراجعة: ${esc(insight.reviewerName)}</div>
  </div>
  <div class="box">
    <h2>الملخص التنفيذي السريع</h2>
    <p><strong>التغيير / الحدث المحوري:</strong> ${esc(insight.executiveSummary.keyChange)}</p>
    <p><strong>الأثر التشغيلي:</strong> ${esc(insight.executiveSummary.businessImpact)}</p>
    <p><strong>الإجراء المطلوب:</strong> ${esc(insight.executiveSummary.requiredAction)}</p>
  </div>
  <div class="box facts">
    <h2>الوقائع المؤكدة (FACTS)</h2>
    <ul>${insight.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
  </div>
  <div class="box analysis">
    <h2>التحليل المهني (ANALYSIS)</h2>
    <p>${esc(insight.analysis)}</p>
  </div>
  ${insight.hypotheses.length ? `<div class="box hypo"><h2>الفرضيات المحتملة وقيد التحقق (HYPOTHESES)</h2><ul>${insight.hypotheses.map((h) => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}
  <div class="box">
    <h2>الأسباب المباشرة والعوامل المساهمة</h2>
    <ul>${insight.directCauses.concat(insight.contributingFactors).map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
  </div>
  <div class="box">
    <h2>الإجراءات التصحيحية والوقائية والدروس المستفادة</h2>
    <ul>${insight.correctiveActions.concat(insight.preventiveActions, insight.lessonsLearned).map((a) => `<li>${esc(a)}</li>`).join('')}</ul>
  </div>
  <div class="footer">
    <strong>المصادر الرسمية الموثقة (${insight.sources.length}):</strong>
    <ul>${insight.sources.map((s) => `<li>${esc(s.name)} (${esc(s.publishDate)}) — ${esc(s.url)}</li>`).join('')}</ul>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `safe-era-insight-${insight.slug || insight.id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function InsightInvestigationModal({
  insight,
  onClose,
  onLaunchTool,
  onPlayLinkedPodcast,
}: InsightInvestigationModalProps) {
  const [executiveMode, setExecutiveMode] = useState(false);
  const [showRevisions, setShowRevisions] = useState(false);

  const catMeta = INSIGHT_CATEGORY_META[insight.category];
  const priorityMeta = PRIORITY_META[insight.alertPriority];
  const alertMeta = ALERT_CATEGORY_LABELS[insight.alertCategory];
  const coverUrl = resolveInsightCoverImage(insight);

  const confidenceBadge =
    insight.confidenceLevel === 'high'
      ? { label: '🟢 ثقة عالية — مصادر رسمية متعددة', cls: 'bg-emerald-50 text-[#064E3B] border-emerald-200' }
      : insight.confidenceLevel === 'medium'
        ? { label: '🟡 ثقة متوسطة — تحقق مستمر', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
        : { label: '🔴 قيد التطور والتحقق', cls: 'bg-red-50 text-red-700 border-red-200' };

  const rootNodesByLevel = {
    event: insight.rootCauseNodes.filter((n) => n.level === 'event'),
    direct: insight.rootCauseNodes.filter((n) => n.level === 'direct'),
    contributing: insight.rootCauseNodes.filter((n) => n.level === 'contributing'),
    root: insight.rootCauseNodes.filter((n) => n.level === 'root'),
  };

  function buildPrefill(target: ToolPrefillContext['target']): ToolPrefillContext {
    return {
      id: `${insight.id}-${target}-${Date.now()}`,
      target,
      sourceTitle: insight.headline,
      activity:
        target === 'emergency_plan'
          ? `خطة طوارئ مستندة إلى: ${insight.headline}`
          : insight.headline.slice(0, 180),
      siteType:
        insight.industries.map((ind) => INDUSTRY_LABELS[ind]).join(' / ') ||
        'موقع عمل صناعي وإنشائي',
      equipment: insight.impactAnalysis.relatedStandards.join(', ') || 'معدات العمل والحماية الميدانية',
      notes: [
        `ملخص الخطر: ${insight.summary}`,
        insight.directCauses[0] ? `سبب مباشر: ${insight.directCauses[0]}` : '',
        insight.preventiveActions[0] ? `ضابط وقائي مطلوب: ${insight.preventiveActions[0]}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-5 overflow-y-auto">
      <article className="bg-white border border-slate-200 rounded-2xl max-w-5xl w-full my-4 overflow-hidden shadow-2xl flex flex-col">
        {/* Top Cover Banner */}
        <div className="relative h-56 sm:h-64 bg-[#0B1120] overflow-hidden">
          <img
            src={coverUrl}
            alt={insight.headline}
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/70 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التحليل"
            className="absolute top-4 left-4 p-2 rounded-lg bg-black/55 hover:bg-black/80 text-white border border-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-5 right-5 left-5 text-white space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-md bg-[#064E3B] text-white font-semibold">
                {catMeta.badgeIcon} {catMeta.label}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-xs text-[#FDE68A] font-semibold">
                {alertMeta.icon} {alertMeta.label}
              </span>
              <span className="px-2.5 py-1 rounded-md bg-black/45 border border-white/20 font-mono-num">
                موثوقية Safe Era: {insight.trustScore}/100
              </span>
            </div>
            <h2 className="text-lg sm:text-2xl font-bold leading-snug text-white">
              {insight.headline}
            </h2>
          </div>
        </div>

        {/* Mode Toolbar */}
        <div className="bg-[#EEF1F4] border-b border-slate-200 px-5 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`px-2.5 py-1 rounded-md border font-semibold ${confidenceBadge.cls}`}>
              {confidenceBadge.label}
            </span>
            <span className={`px-2.5 py-1 rounded-md border font-semibold ${priorityMeta.badgeClass}`}>
              {priorityMeta.dot} أولوية: {priorityMeta.label}
            </span>
            <span className="text-slate-600 flex items-center gap-1 font-mono-num">
              <Calendar className="w-3.5 h-3.5" />
              <span>{insight.publishDate}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setExecutiveMode((v) => !v)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1.5 ${
                executiveMode
                  ? 'bg-[#C59B38] text-[#0B1120] border-[#C59B38]'
                  : 'bg-[#0F172A] text-[#E5C158] border-[#C59B38]/50 hover:bg-slate-800'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{executiveMode ? 'عرض التحليل الهندسي الكامل' : 'ملخص تنفيذي (< ٦٠ ثانية)'}</span>
            </button>

            <button
              type="button"
              onClick={() => downloadInsightSummaryHtml(insight)}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-[#064E3B]" />
              <span>تحميل التقرير</span>
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="p-5 sm:p-7 space-y-6">
          {/* Preliminary Story Banner (Trust Score 60-79) */}
          {(insight.trustScore < 80 || insight.preliminaryNotice) && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 space-y-0.5">
                <div className="font-bold">
                  {insight.preliminaryNotice || 'معلومة أولية قيد التحقق'} — درجة الثقة:{' '}
                  <span className="font-mono-num">{insight.trustScore}/100</span>
                </div>
                <p>
                  تعتمد هذه النشرة على مصدر رسمي أولي واحد وما زالت تفاصيل التحقيق التكميلية قيد
                  المراجعة والربط بمصادر دولية مستقلة إضافية.
                </p>
              </div>
            </div>
          )}

          {/* Executive Summary Card (Always shown in Executive Mode, or prominent at top) */}
          <div className="bg-[#0B1120] text-white rounded-2xl p-5 border border-[#C59B38]/40 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#E5C158] flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>الوضع التنفيذي السريع — قراءة أقل من ٦٠ ثانية</span>
              </div>
              <span className="text-[11px] text-slate-400">موجه للإدارة العليا ومشرفي المواقع</span>
            </div>

            <div className="grid md:grid-cols-3 gap-3.5 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <div className="font-bold text-[#E5C158]">١. التغيير / الحدث الجوهري</div>
                <p className="text-slate-200 leading-relaxed">
                  {insight.executiveSummary.keyChange}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <div className="font-bold text-[#E5C158]">٢. الأثر على التشغيل والأعمال</div>
                <p className="text-slate-200 leading-relaxed">
                  {insight.executiveSummary.businessImpact}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-[#064E3B] space-y-1">
                <div className="font-bold text-emerald-300">٣. الإجراء التنفيذي المطلوب</div>
                <p className="text-emerald-50 leading-relaxed">
                  {insight.executiveSummary.requiredAction}
                </p>
              </div>
            </div>
          </div>

          {/* Full Detailed Analysis when NOT restricted solely to Executive Mode */}
          {!executiveMode && (
            <>
              {/* Strict Separation: FACTS vs ANALYSIS vs HYPOTHESES */}
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#064E3B]" />
                  <span>التحقق المنهجي: الفصل الصارم بين الوقائع والتحليل والفرضيات</span>
                </h3>

                <div className="grid md:grid-cols-3 gap-4">
                  {/* FACTS */}
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-[#064E3B]/30 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#064E3B]">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>الوقائع المؤكدة (FACTS)</span>
                      </span>
                      <span className="font-mono-num">موثقة ١٠٠٪</span>
                    </div>
                    <ul className="space-y-2 text-xs text-slate-800 leading-relaxed">
                      {insight.facts.map((fact, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-[#064E3B] font-bold mt-0.5">✓</span>
                          <span>{fact}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* ANALYSIS */}
                  <div className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-300 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                      <span className="flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-[#0F172A]" />
                        <span>التحليل المهني (ANALYSIS)</span>
                      </span>
                      <span>هندسي</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{insight.analysis}</p>
                  </div>

                  {/* HYPOTHESES */}
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-300 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                      <span className="flex items-center gap-1.5">
                        <Info className="w-4 h-4 text-amber-700" />
                        <span>الفرضيات المحتملة (HYPOTHESES)</span>
                      </span>
                      <span>غير مؤكدة بعد</span>
                    </div>
                    {insight.hypotheses.length === 0 ? (
                      <p className="text-xs text-amber-900">
                        لا توجد فرضيات معلقة؛ كافة الأسباب مثبتة في التقرير الرسمي.
                      </p>
                    ) : (
                      <ul className="space-y-2 text-xs text-amber-950 leading-relaxed">
                        {insight.hypotheses.map((hyp, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-amber-700 font-bold mt-0.5">?</span>
                            <span>{hyp}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>

              {/* Standard Diff Panel (if applicable) */}
              {insight.standardDiff && (
                <div className="p-5 rounded-xl bg-[#EEF1F4] border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#064E3B]" />
                      <span>مقارنة تحديث المواصفة الدولية ({insight.standardDiff.standard})</span>
                    </h3>
                  </div>
                  <div className="grid md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-lg bg-white border border-slate-200 space-y-1">
                      <div className="font-bold text-slate-500">المتطلب السابق</div>
                      <p className="text-slate-700 leading-relaxed">
                        {insight.standardDiff.previousRequirement}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-emerald-50 border border-[#064E3B]/30 space-y-1">
                      <div className="font-bold text-[#064E3B]">التحديث الجديد</div>
                      <p className="text-slate-900 leading-relaxed font-medium">
                        {insight.standardDiff.newUpdate}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-[#0F172A] text-white space-y-1">
                      <div className="font-bold text-[#E5C158]">الأثر على بيئات العمل</div>
                      <p className="text-slate-200 leading-relaxed">
                        {insight.standardDiff.workplaceImpact}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Investigation Breakdown: What Happened + Timeline */}
              <div className="grid md:grid-cols-2 gap-5">
                <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#064E3B]" />
                    <span>ماذا حدث؟ (السرد الميداني الدقيق)</span>
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{insight.whatHappened}</p>
                </div>

                <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#064E3B]" />
                    <span>الخط الزمني للأحداث (Timeline)</span>
                  </h3>
                  <ol className="space-y-2 text-xs text-slate-700">
                    {insight.timeline.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-[#064E3B] text-white font-mono-num text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* Direct Causes & Contributing Factors */}
              <div className="grid md:grid-cols-2 gap-5">
                <div className="p-5 rounded-xl bg-red-50/40 border border-red-200 space-y-2.5">
                  <h3 className="text-sm font-bold text-red-900 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-700" />
                    <span>الأسباب المباشرة (Direct Causes)</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-800">
                    {insight.directCauses.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-red-700 font-bold">•</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-xl bg-amber-50/40 border border-amber-200 space-y-2.5">
                  <h3 className="text-sm font-bold text-amber-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-700" />
                    <span>العوامل المساهمة (Contributing Factors)</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-800">
                    {insight.contributingFactors.map((c, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-amber-700 font-bold">•</span>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Visual Root Cause Analysis Tree Diagram */}
              {insight.rootCauseNodes.length > 0 && (
                <div className="bg-[#0B1120] border border-[#C59B38]/35 rounded-2xl p-5 sm:p-6 text-white space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#E5C158] flex items-center gap-2">
                      <GitBranch className="w-4 h-4" />
                      <span>مخطط تحليل الأسباب الجذرية البصري (Root Cause Analysis Tree)</span>
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      من الحدث الميداني وصولاً للجذر النظامي
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-2.5">
                    {(
                      [
                        {
                          key: 'event',
                          title: '١. الحدث / الواقعة (Event)',
                          cls: 'bg-red-950/70 border-red-500/60 text-red-100',
                        },
                        {
                          key: 'direct',
                          title: '٢. السبب المباشر (Direct Cause)',
                          cls: 'bg-amber-950/60 border-amber-500/50 text-amber-100',
                        },
                        {
                          key: 'contributing',
                          title: '٣. العوامل المساهمة (Contributing Factors)',
                          cls: 'bg-slate-800/90 border-slate-600 text-slate-100',
                        },
                        {
                          key: 'root',
                          title: '٤. السبب الجذري النظامي (Root Cause)',
                          cls: 'bg-[#064E3B]/70 border-[#C59B38] text-white',
                        },
                      ] as const
                    ).map((tier, tierIdx) => {
                      const nodes = rootNodesByLevel[tier.key];
                      if (nodes.length === 0) return null;
                      return (
                        <div key={tier.key} className="w-full flex flex-col items-center gap-2">
                          <div className="w-full max-w-3xl grid sm:grid-cols-1 gap-2.5">
                            {nodes.map((node) => (
                              <div
                                key={node.id}
                                className={`p-3.5 rounded-xl border text-center space-y-1 ${tier.cls}`}
                              >
                                <div className="text-[10px] font-bold uppercase tracking-wide opacity-80">
                                  {tier.title}
                                </div>
                                <div className="text-xs sm:text-sm font-bold">{node.label}</div>
                                {node.detail && (
                                  <div className="text-[11px] opacity-80">{node.detail}</div>
                                )}
                              </div>
                            ))}
                          </div>
                          {tierIdx < 3 && (
                            <ArrowDown className="w-4 h-4 text-[#C59B38]" aria-hidden="true" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Corrective, Preventive Actions & Lessons Learned */}
              <div className="grid md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-[#064E3B]">الإجراءات التصحيحية الفورية</h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {insight.correctiveActions.map((act, i) => (
                      <li key={i}>• {act}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-[#0F172A]">الإجراءات الوقائية لمنع التكرار</h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {insight.preventiveActions.map((act, i) => (
                      <li key={i}>• {act}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/50 border border-[#064E3B]/25 space-y-2">
                  <h4 className="text-xs font-bold text-[#064E3B]">الدروس المستفادة</h4>
                  <ul className="space-y-1.5 text-xs text-slate-800">
                    {insight.lessonsLearned.map((l, i) => (
                      <li key={i}>• {l}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Impact Analysis Box */}
              <div className="p-5 rounded-xl bg-[#F6F7F8] border border-slate-200 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-[#064E3B]" />
                  <span>تحليل الأثر والامتثال التشريعي (Impact Analysis)</span>
                </h3>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-white border border-slate-200">
                    <div className="font-bold text-slate-500 mb-1">من يتأثر؟</div>
                    <p className="text-slate-800">{insight.impactAnalysis.whoAffected}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-slate-200">
                    <div className="font-bold text-slate-500 mb-1">الإجراءات المطلوبة</div>
                    <ul className="space-y-1 text-slate-800">
                      {insight.impactAnalysis.requiredActions.map((r, i) => (
                        <li key={i}>• {r}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-3 rounded-lg bg-white border border-slate-200">
                    <div className="font-bold text-slate-500 mb-1">الموعد المستهدف</div>
                    <p className="font-mono-num font-bold text-[#064E3B]">
                      {insight.impactAnalysis.deadline || 'تطبيق فوري'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-red-50/60 border border-red-200">
                    <div className="font-bold text-red-800 mb-1">مخاطر عدم الامتثال</div>
                    <p className="text-red-900">{insight.impactAnalysis.nonComplianceRisks}</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Smart Tool Integration ("أدوات مرتبطة") */}
          <div className="p-5 rounded-2xl bg-[#0F172A] text-white border border-[#C59B38]/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#E5C158]">
                <Wrench className="w-4 h-4" />
                <span>أدوات مرتبطة — تطبيق فوري داخل منصتك ببيانات هذا التحليل</span>
              </div>
              <span className="text-[11px] text-slate-300">
                تعبئة تلقائية لحقول المولدات الذكية والاجتماع التفاعلي
              </span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <button
                type="button"
                onClick={() => onLaunchTool(buildPrefill('hira'))}
                className="px-3 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
                <span>توليد HIRA مشابه</span>
              </button>

              <button
                type="button"
                onClick={() => onLaunchTool(buildPrefill('jsa'))}
                className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <ClipboardList className="w-3.5 h-3.5 text-[#E5C158]" />
                <span>توليد JSA لهذا النشاط</span>
              </button>

              <button
                type="button"
                onClick={() => onLaunchTool(buildPrefill('emergency_plan'))}
                className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <Flame className="w-3.5 h-3.5 text-[#E5C158]" />
                <span>إنشاء خطة طوارئ</span>
              </button>

              <button
                type="button"
                onClick={() => onLaunchTool(buildPrefill('ppe'))}
                className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 font-semibold transition-colors flex items-center justify-center gap-1.5"
              >
                <Award className="w-3.5 h-3.5 text-[#E5C158]" />
                <span>إنشاء مصفوفة PPE</span>
              </button>

              <button
                type="button"
                onClick={() => onPlayLinkedPodcast(insight.relatedPodcastId)}
                className="px-3 py-2.5 rounded-xl bg-[#C59B38] hover:bg-[#E5C158] text-[#0B1120] font-bold transition-colors flex items-center justify-center gap-1.5"
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>الاستماع للبودكاست</span>
              </button>
            </div>
          </div>

          {/* Mandatory Verified Article Footer */}
          <footer className="border-t border-slate-200 pt-5 space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F6F7F8] border border-slate-200">
                <div className="text-slate-500">تاريخ النشر / آخر تحديث</div>
                <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                  {insight.publishDate} · تحديث: {insight.lastUpdatedAt}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#F6F7F8] border border-slate-200">
                <div className="text-slate-500">مؤشر ثقة Safe Era (0–100)</div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        insight.trustScore >= 80 ? 'bg-[#064E3B]' : 'bg-amber-600'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, insight.trustScore))}%` }}
                    />
                  </div>
                  <span className="font-mono-num font-bold text-slate-900">
                    {insight.trustScore}/100
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#F6F7F8] border border-slate-200">
                <div className="text-slate-500">عدد المصادر الرسمية الموثقة</div>
                <div className="font-mono-num font-bold text-[#064E3B] mt-0.5">
                  {insight.sources.length} مصدر مستقل معتمد
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#F6F7F8] border border-slate-200">
                <div className="text-slate-500">المراجع الإداري المعتمد</div>
                <div className="font-bold text-slate-900 mt-0.5">{insight.reviewerName}</div>
              </div>
            </div>

            {/* Sources List */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-slate-900">
                المصادر الرسمية الموثقة والروابط المرجعية
              </div>
              <div className="space-y-1.5">
                {insight.sources.map((src, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs py-1.5 border-b last:border-none border-slate-100"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{src.name}</span>
                      {src.authorityType && (
                        <span className="text-slate-500 mr-2">({src.authorityType})</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500 font-mono-num">{src.publishDate}</span>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#064E3B] font-semibold hover:underline inline-flex items-center gap-1"
                      >
                        <span>المصدر الرسمي</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Revision History */}
            {insight.revisionHistory && insight.revisionHistory.length > 0 && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowRevisions((s) => !s)}
                  className="text-xs font-semibold text-slate-700 hover:text-[#064E3B] flex items-center gap-1.5"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>
                    سجل التعديلات والمراجعات ({insight.revisionHistory.length}) —{' '}
                    {showRevisions ? 'إخفاء' : 'عرض التفاصيل'}
                  </span>
                </button>

                {showRevisions && (
                  <div className="p-3.5 rounded-xl bg-[#F6F7F8] border border-slate-200 space-y-2 text-xs">
                    {insight.revisionHistory.map((rev, i) => (
                      <div key={i} className="border-b last:border-none border-slate-200 pb-2 last:pb-0">
                        <div className="font-semibold text-slate-900">
                          <span className="font-mono-num text-[#064E3B]">{rev.updatedAt}</span> —{' '}
                          {rev.reason} ({rev.reviewerName})
                        </div>
                        {rev.previousSummary && (
                          <div className="text-slate-500 mt-0.5">
                            ملخص النسخة السابقة: {rev.previousSummary}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </footer>
        </div>
      </article>
    </div>
  );
}
