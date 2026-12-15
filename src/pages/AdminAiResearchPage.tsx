import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  BookOpen,
  Megaphone,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type {
  PublishTarget,
  ResearchAnalyticsSummary,
  ResearchContentType,
  ResearchInputMethod,
  SafetyResearchRecord,
} from '../types/platform';

interface AdminAiResearchPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

const INPUT_METHODS: ResearchInputMethod[] = [
  'Source URL',
  'Article URL',
  'Incident URL',
  'PDF Report',
  'Manual Paste',
  'Standard Update',
  'Research Paper',
  'News Article',
  'Investigation Report',
];

const RESEARCH_TYPES: ResearchContentType[] = [
  'Safety Incident',
  'Near Miss',
  'Road Accident',
  'Industrial Accident',
  'Fire Event',
  'Environmental Incident',
  'Standards Update',
  'ISO Update',
  'OSHA Update',
  'NFPA Update',
  'Investigation Report',
  'Government Safety Bulletin',
  'Research Study',
  'Technical Guidance',
  'Safety Alert',
];

const COPILOT_PRESETS = [
  'What are the lessons learned?',
  'What was the probable root cause?',
  'What controls could prevent recurrence?',
  'What training is recommended?',
  'What Safe Era course should be linked?',
];

export default function AdminAiResearchPage({ user: _user, onNavigate }: AdminAiResearchPageProps) {
  const [inputMethod, setInputMethod] = useState<ResearchInputMethod>('Manual Paste');
  const [contentType, setContentType] = useState<ResearchContentType>('Safety Incident');
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [titleHint, setTitleHint] = useState<string>('');
  const [pastedText, setPastedText] = useState<string>('');

  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [records, setRecords] = useState<SafetyResearchRecord[]>([]);
  const [activeRecord, setActiveRecord] = useState<SafetyResearchRecord | null>(null);
  const [analytics, setAnalytics] = useState<ResearchAnalyticsSummary | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [outputFormat, setOutputFormat] = useState<
    | 'executiveSummary'
    | 'englishArticle'
    | 'arabicArticle'
    | 'safetyAlertVersion'
    | 'facebookTeaser'
    | 'linkedInPostVersion'
    | 'newsletterVersion'
  >('executiveSummary');
  const [publishTarget, setPublishTarget] = useState<PublishTarget>('Platform Only');

  // Copilot
  const [copilotQuestion, setCopilotQuestion] = useState<string>('');
  const [askingCopilot, setAskingCopilot] = useState<boolean>(false);
  const [copilotReply, setCopilotReply] = useState<{
    answer: string;
    answerAr: string;
    referencedCourses: string[];
  } | null>(null);

  async function authHeaders() {
    let token = '';
    if (_user) token = await _user.getIdToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async function loadLibrary() {
    try {
      const res = await fetch('/api/research/library');
      const data = (await res.json()) as {
        ok?: boolean;
        records?: SafetyResearchRecord[];
        analytics?: ResearchAnalyticsSummary;
      };
      if (data.ok && Array.isArray(data.records)) {
        setRecords(data.records);
        setActiveRecord((prev) => prev || data.records![0] || null);
      }
      if (data.ok && data.analytics) {
        setAnalytics(data.analytics);
      }
    } catch {
      // ignore load error
    }
  }

  useEffect(() => {
    void loadLibrary();
  }, []);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!sourceUrl.trim() && !pastedText.trim() && !titleHint.trim()) {
      setFeedback({ type: 'error', text: 'Provide a Source URL or paste report text to analyze.' });
      return;
    }

    setAnalyzing(true);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/ai-research/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          inputMethod,
          contentType,
          sourceUrl: sourceUrl.trim() || undefined,
          pastedText: pastedText.trim() || undefined,
          titleHint: titleHint.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        record?: SafetyResearchRecord;
        analytics?: ResearchAnalyticsSummary;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.record) {
        throw new Error(data.error || 'Research analysis failed.');
      }
      setActiveRecord(data.record);
      if (data.analytics) setAnalytics(data.analytics);
      setRecords((prev) => [data.record!, ...prev]);
      setFeedback({
        type: 'success',
        text: `Analyzed "${data.record.extracted.title}" (${data.record.sourceValidation.tier} Source) and stored in Safety Research Library.`,
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Unable to analyze source.';
      const cleanMsg =
        rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')
          ? 'Gemini AI rate/quota limit reached (429 RESOURCE_EXHAUSTED). Please retry shortly or browse validated dossiers below.'
          : rawMsg;
      setFeedback({
        type: 'error',
        text: cleanMsg,
      });
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleAskCopilot(questionText: string) {
    if (!questionText.trim()) return;
    setAskingCopilot(true);
    setCopilotQuestion(questionText);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/ai-research/copilot', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          researchId: activeRecord?.researchId,
          question: questionText.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        reply?: { answer: string; answerAr: string; referencedCourses: string[] };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.reply) {
        throw new Error(data.error || 'Copilot response failed.');
      }
      setCopilotReply(data.reply);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'AI Copilot request failed.';
      const cleanMsg =
        rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')
          ? 'Gemini AI rate/quota limit reached (429 RESOURCE_EXHAUSTED). Please retry shortly.'
          : rawMsg;
      setFeedback({
        type: 'error',
        text: cleanMsg,
      });
    } finally {
      setAskingCopilot(false);
    }
  }

  async function handlePublishResearch() {
    if (!activeRecord) return;
    setPublishing(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(
        `/api/ai-research/${encodeURIComponent(activeRecord.researchId)}/publish`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ publishTarget }),
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        research?: SafetyResearchRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.research) {
        throw new Error(data.error || 'Failed to publish research dossier.');
      }
      setActiveRecord(data.research);
      setRecords((prev) =>
        prev.map((r) => (r.researchId === data.research!.researchId ? data.research! : r)),
      );
      setFeedback({
        type: 'success',
        text: `Published research article "${data.research.extracted.title}" to Content Center & /news!`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to publish research article.',
      });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('/admin/content-center')}
            className="inline-flex items-center gap-2 text-sm font-extrabold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-400" />
            <span>Safe Era AI Safety Research Assistant</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/admin/content-center')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Content Center
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/ai-writer')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              AI Writer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/research')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Research Library
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              News Feed
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/research')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              Public /research Library
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        {feedback && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
              feedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Research Analytics KPI Strip */}
        {analytics && (
          <section
            data-testid="ai-research-analytics"
            className="grid grid-cols-2 sm:grid-cols-5 gap-3"
          >
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Sources Analyzed</div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-white">
                {analytics.sourcesAnalyzed}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Articles Generated</div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-emerald-400">
                {analytics.articlesGenerated}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Lessons Learned</div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-sky-400">
                {analytics.lessonsLearnedGenerated}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Courses Recommended</div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-amber-300">
                {analytics.coursesRecommended}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Research Library Views</div>
              <div className="text-xl font-extrabold font-mono tabular-nums text-white">
                {analytics.researchLibraryUsage}
              </div>
            </div>
          </section>
        )}

        {/* Root Cause Dashboard & Trend Analysis */}
        {analytics && (
          <section
            data-testid="root-cause-dashboard"
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            <div className="lg:col-span-7 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
              <div className="text-xs font-extrabold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>Root Cause Classification Dashboard (9 Taxonomy Pillars)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {analytics.rootCauseDistribution.map((rc) => (
                  <div
                    key={rc.category}
                    className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-200 truncate">{rc.category}</span>
                    <span className="font-mono tabular-nums font-bold text-emerald-400">
                      {rc.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3 text-xs">
              <div className="font-extrabold text-white">Global Safety Trend Analysis</div>
              <div className="space-y-1.5">
                <div className="text-[11px] text-slate-400 font-bold">Most Common Industries</div>
                <div className="text-slate-200">
                  {analytics.mostCommonIndustries
                    .slice(0, 4)
                    .map((i) => `${i.industry} (${i.count})`)
                    .join(' · ')}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] text-slate-400 font-bold">Emerging Hazards</div>
                <div className="text-amber-300">
                  {analytics.emergingHazards.slice(0, 3).join(' · ')}
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Analyze Source Input Form + Library Selector */}
          <section className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <h1 className="text-sm font-extrabold text-white">
                  Analyze Safety Source / Incident / Standard
                </h1>
              </div>

              <form onSubmit={handleAnalyze} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Input Method</label>
                    <select
                      value={inputMethod}
                      onChange={(e) => setInputMethod(e.target.value as ResearchInputMethod)}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    >
                      {INPUT_METHODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-300">Content Type</label>
                    <select
                      value={contentType}
                      onChange={(e) => setContentType(e.target.value as ResearchContentType)}
                      className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    >
                      {RESEARCH_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Source / Article / Incident URL</label>
                  <input
                    type="text"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://www.hse.gov.uk/... or https://www.osha.gov/..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Title / Topic Hint (Optional)</label>
                  <input
                    type="text"
                    value={titleHint}
                    onChange={(e) => setTitleHint(e.target.value)}
                    placeholder="e.g. Scaffolding Tie-In Inspection Lessons"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">
                    Paste Report / PDF Extract / Investigation Text
                  </label>
                  <textarea
                    rows={5}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Paste safety report excerpt, investigation findings, or standards clause update..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={analyzing}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 font-extrabold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{analyzing ? 'Analyzing with AI Safety Engine...' : 'Run AI Safety Research Analysis'}</span>
                </button>
              </form>
            </div>

            {/* Stored Research Dossiers */}
            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3 text-xs">
              <div className="font-extrabold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>Analyzed Dossiers ({records.length})</span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {records.map((rec) => (
                  <button
                    key={rec.researchId}
                    type="button"
                    onClick={() => {
                      setActiveRecord(rec);
                      setCopilotReply(null);
                    }}
                    className={`w-full text-left p-3 rounded-xl border cursor-pointer space-y-1 ${
                      activeRecord?.researchId === rec.researchId
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-emerald-400 font-bold">{rec.contentType}</span>
                      <span className="text-sky-300 font-semibold">{rec.sourceValidation.tier}</span>
                    </div>
                    <div className="font-bold line-clamp-1">{rec.extracted.title}</div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Right: Structured Dossier, Outputs, Copilot & 1-Click Publish */}
          <section className="lg:col-span-7 space-y-6">
            {activeRecord && (
              <div
                data-testid="ai-research-dossier-panel"
                className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-6 text-xs"
              >
                <div className="space-y-2 border-b border-slate-800 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>
                      {activeRecord.extracted.organization} · {activeRecord.extracted.country} ·{' '}
                      {activeRecord.extracted.industry}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>
                        Source: {activeRecord.sourceValidation.tier} ({activeRecord.sourceValidation.score}/100)
                      </span>
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold text-white">
                    {activeRecord.extracted.title}
                  </h2>
                  <p className="text-slate-300 leading-relaxed">{activeRecord.extracted.summary}</p>
                </div>

                {/* Root Causes & Lessons Learned Engine */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="font-extrabold text-amber-300">Root Causes &amp; Taxonomy</div>
                    <div className="text-[11px] text-slate-400">
                      {activeRecord.analysis.rootCauseCategories.join(' · ')}
                    </div>
                    <ul className="list-disc pl-4 text-slate-300 space-y-1">
                      {activeRecord.analysis.rootCauses.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-extrabold text-emerald-300">Lessons Learned &amp; Controls</div>
                    <ul className="list-disc pl-4 text-slate-300 space-y-1">
                      {activeRecord.lessonsEngine.lessonsLearned.map((l, i) => (
                        <li key={i}>{l}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Safe Era Knowledge Enrichment */}
                <div className="border-t border-slate-800 pt-4 space-y-1.5">
                  <div className="font-extrabold text-white">Safe Era Knowledge Enrichment</div>
                  <div className="text-emerald-300">
                    Courses: {activeRecord.knowledgeEnrichment.linkedCourses.map((c) => c.title).join(' · ')}
                  </div>
                  <div className="text-amber-300">
                    Stickers: {activeRecord.knowledgeEnrichment.linkedStickers.map((s) => `${s.code} ${s.name}`).join(' · ')}
                  </div>
                  <div className="text-slate-300">
                    Standards: {activeRecord.knowledgeEnrichment.relatedStandards.map((st) => st.code).join(' · ')}
                  </div>
                </div>

                {/* Multi-Format Output Switcher */}
                <div className="border-t border-slate-800 pt-4 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'executiveSummary', label: 'Executive Summary' },
                        { id: 'englishArticle', label: 'English Article' },
                        { id: 'arabicArticle', label: 'Arabic Article' },
                        { id: 'safetyAlertVersion', label: 'Safety Alert' },
                        { id: 'facebookTeaser', label: 'Facebook Teaser' },
                        { id: 'linkedInPostVersion', label: 'LinkedIn' },
                        { id: 'newsletterVersion', label: 'Newsletter' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setOutputFormat(tab.id)}
                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                          outputFormat === tab.id
                            ? 'bg-[#0B5D4B] text-white'
                            : 'bg-slate-900 text-slate-300 border border-slate-800'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div
                    dir={outputFormat === 'arabicArticle' ? 'rtl' : 'ltr'}
                    className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-200 whitespace-pre-line leading-relaxed"
                  >
                    {activeRecord.outputs[outputFormat]}
                  </div>
                </div>

                {/* AI Safety Copilot */}
                <div
                  data-testid="ai-safety-copilot"
                  className="border-t border-slate-800 pt-4 space-y-3"
                >
                  <div className="flex items-center gap-2 font-extrabold text-white">
                    <Bot className="w-4 h-4 text-sky-400" />
                    <span>AI Safety Copilot</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {COPILOT_PRESETS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={askingCopilot}
                        onClick={() => void handleAskCopilot(q)}
                        className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 hover:border-sky-500/40 text-[11px] text-slate-200 cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={copilotQuestion}
                      onChange={(e) => setCopilotQuestion(e.target.value)}
                      placeholder="Ask AI Safety Copilot about root causes, controls, or Safe Era courses..."
                      className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                    <button
                      type="button"
                      disabled={askingCopilot || !copilotQuestion.trim()}
                      onClick={() => void handleAskCopilot(copilotQuestion)}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{askingCopilot ? 'Asking...' : 'Ask'}</span>
                    </button>
                  </div>

                  {copilotReply && (
                    <div
                      data-testid="copilot-reply-box"
                      className="rounded-xl bg-slate-950/70 border border-sky-500/30 p-4 space-y-2"
                    >
                      <p className="text-slate-100 leading-relaxed">{copilotReply.answer}</p>
                      <p dir="rtl" className="text-slate-300 leading-relaxed">
                        {copilotReply.answerAr}
                      </p>
                      {copilotReply.referencedCourses.length > 0 && (
                        <div className="text-[11px] text-emerald-400 font-semibold">
                          Recommended Courses: {copilotReply.referencedCourses.join(' · ')}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* One-Click Content Center Publishing Workflow */}
                <div className="border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
                  <select
                    aria-label="Research publish target"
                    value={publishTarget}
                    onChange={(e) => setPublishTarget(e.target.value as PublishTarget)}
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="Platform Only">Publish to /news &amp; Content Center</option>
                    <option value="Both">Publish to /news + Facebook Teaser</option>
                    <option value="Facebook Only">Facebook Teaser Only</option>
                  </select>

                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => void handlePublishResearch()}
                    className="px-5 py-2.5 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 font-extrabold text-white inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Megaphone className="w-4 h-4" />
                    <span>
                      {publishing
                        ? 'Publishing Research Dossier...'
                        : activeRecord.publishedContentId
                          ? 'Re-Publish / Sync to Content Center'
                          : '1-Click Publish to Content Center'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
