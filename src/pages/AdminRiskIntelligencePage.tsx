import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BookOpen,
  Bot,
  Compass,
  ExternalLink,
  FileText,
  Globe,
  Megaphone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type {
  ExecutiveReportType,
  PredictiveRiskCategory,
  PredictiveRiskSnapshot,
  PublishTarget,
} from '../types/platform';
import { stickerAssets } from '../services/stickerAssetService';

interface AdminRiskIntelligencePageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

const COPILOT_QUESTIONS = [
  'What is the fastest growing risk?',
  'Which incident category appears most often?',
  'Which training area needs attention?',
  'What industries show increasing risk?',
  'What should be our next awareness campaign?',
];

export default function AdminRiskIntelligencePage({
  user: _user,
  onNavigate,
}: AdminRiskIntelligencePageProps) {
  const [snapshot, setSnapshot] = useState<PredictiveRiskSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<PredictiveRiskCategory>('Working At Height');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [trajectoryFilter, setTrajectoryFilter] = useState<string>('all');
  const [publishTarget, setPublishTarget] = useState<PublishTarget>('Platform Only');
  const [activeReportType, setActiveReportType] = useState<ExecutiveReportType>('Executive Summary');
  const [executiveLang, setExecutiveLang] = useState<'en' | 'ar'>('en');

  const [publishingWorkflow, setPublishingWorkflow] = useState<boolean>(false);
  const [generatingAi, setGeneratingAi] = useState<boolean>(false);
  const [copilotQuestion, setCopilotQuestion] = useState<string>('');
  const [askingCopilot, setAskingCopilot] = useState<boolean>(false);
  const [copilotReply, setCopilotReply] = useState<{
    answer: string;
    answerAr: string;
    highlightedCategories: PredictiveRiskCategory[];
    recommendedActions: string[];
  } | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function authHeaders() {
    let token = '';
    if (_user) token = await _user.getIdToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  function formatApiError(rawMsg: string): string {
    if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
      return 'Gemini AI rate/quota limit reached (429 RESOURCE_EXHAUSTED). Evidence-based dashboards remain live below.';
    }
    return rawMsg;
  }

  async function loadSummary() {
    setLoading(true);
    try {
      const res = await fetch('/api/risk-intelligence/summary');
      const data = (await res.json()) as { ok?: boolean; snapshot?: PredictiveRiskSnapshot };
      if (data.ok && data.snapshot) {
        setSnapshot(data.snapshot);
      }
    } catch {
      // ignore load error
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSummary();
  }, []);

  const filteredCategories = useMemo(() => {
    if (!snapshot) return [];
    const q = searchQuery.trim().toLowerCase();
    return snapshot.categories.filter((c) => {
      if (trajectoryFilter !== 'all' && c.trajectory !== trajectoryFilter) {
        return false;
      }
      if (q) {
        const hay = [
          c.category,
          c.categoryAr,
          ...c.commonRootCauses,
          ...c.industries.map((i) => i.industry),
          ...c.regions.map((r) => r.country),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [snapshot, searchQuery, trajectoryFilter]);

  const activeProfile = useMemo(() => {
    if (!snapshot) return null;
    return (
      snapshot.categories.find((c) => c.category === selectedCategory) ||
      filteredCategories[0] ||
      snapshot.categories[0]
    );
  }, [snapshot, selectedCategory, filteredCategories]);

  const activeExecutiveReport = useMemo(() => {
    if (!snapshot) return null;
    return (
      snapshot.executiveReports.find((r) => r.reportType === activeReportType) ||
      snapshot.executiveReports[0] ||
      null
    );
  }, [snapshot, activeReportType]);

  async function handleOneClickWorkflow() {
    if (!activeProfile) return;
    setPublishingWorkflow(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/risk-intelligence/publish', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          riskCategory: activeProfile.category,
          publishTarget,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item?: { title: string; contentId: string };
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'One-click predictive publishing failed.');
      }
      await loadSummary();
      setFeedback({
        type: 'success',
        text: `1-Click Predictive Workflow Published "${data.item?.title}" to Content Center & /news (${publishTarget}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatApiError(err instanceof Error ? err.message : 'Unable to execute workflow.'),
      });
    } finally {
      setPublishingWorkflow(false);
    }
  }

  async function handleGenerateAiBrief(action: 'campaign' | 'executive') {
    if (!activeProfile) return;
    setGeneratingAi(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/risk-intelligence/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action,
          riskCategory: activeProfile.category,
          cadence: 'Monthly',
          reportType: activeReportType,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        snapshot?: PredictiveRiskSnapshot;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'AI synthesis failed.');
      }
      if (data.snapshot) setSnapshot(data.snapshot);
      setFeedback({
        type: 'success',
        text:
          action === 'campaign'
            ? `Generated evidence-based Awareness Campaign for ${activeProfile.category}.`
            : `Generated updated ${activeReportType} for Safe Era leadership.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatApiError(err instanceof Error ? err.message : 'AI synthesis failed.'),
      });
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleAskCopilot(questionText: string) {
    if (!questionText.trim()) return;
    setAskingCopilot(true);
    setCopilotQuestion(questionText);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/risk-intelligence/copilot', {
        method: 'POST',
        headers,
        body: JSON.stringify({ question: questionText.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        reply?: typeof copilotReply;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.reply) {
        throw new Error(data.error || 'Copilot request failed.');
      }
      setCopilotReply(data.reply);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatApiError(err instanceof Error ? err.message : 'Copilot unavailable.'),
      });
    } finally {
      setAskingCopilot(false);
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
            <span>Predictive Risk Intelligence Engine</span>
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
              onClick={() => onNavigate('/admin/ai-research')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              AI Research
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
              onClick={() => onNavigate('/admin/publisher-settings')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0 text-emerald-300"
            >
              Publisher Settings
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
              onClick={() => onNavigate('/risk-intelligence')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              Public /risk-intelligence
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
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

        {loading || !snapshot ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Computing Predictive Safety Risk Intelligence across platform sources...
          </div>
        ) : (
          <>
            {/* Analytics KPI Strip */}
            <section
              data-testid="risk-analytics-kpis"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
            >
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
                <div className="text-[11px] text-slate-400">Signals Analyzed</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-white">
                  {snapshot.analytics.totalSignalsAnalyzed}
                </div>
              </div>
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
                <div className="text-[11px] text-slate-400">Fastest Growing Risk</div>
                <div className="text-sm font-extrabold text-amber-300 truncate">
                  {snapshot.analytics.fastestGrowingRisk} (+{snapshot.analytics.fastestGrowingPct}%)
                </div>
              </div>
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
                <div className="text-[11px] text-slate-400">Most Frequent Category</div>
                <div className="text-sm font-extrabold text-emerald-400 truncate">
                  {snapshot.analytics.mostFrequentCategory}
                </div>
              </div>
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
                <div className="text-[11px] text-slate-400">Course Recommendations</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-sky-400">
                  {snapshot.analytics.courseRecommendationsCount}
                </div>
              </div>
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
                <div className="text-[11px] text-slate-400">Campaign Engagement</div>
                <div className="text-xl font-extrabold font-mono tabular-nums text-emerald-300">
                  {snapshot.analytics.campaignEngagementRate}% ({snapshot.analytics.campaignClicks} clicks)
                </div>
              </div>
            </section>

            {/* Risk Intelligence Dashboard */}
            <section
              data-testid="risk-intelligence-dashboard"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              <div className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>Top Risks &amp; Emerging Risks</span>
                </h2>
                <div className="space-y-2 text-xs">
                  {snapshot.categories.slice(0, 6).map((c) => (
                    <button
                      key={c.category}
                      type="button"
                      onClick={() => setSelectedCategory(c.category)}
                      className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer ${
                        selectedCategory === c.category
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="font-bold truncate">{c.category}</span>
                      <span className="font-mono tabular-nums text-[11px] text-amber-300 shrink-0">
                        {c.riskScore}/100 · +{c.monthlyGrowthPct}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-sky-400" />
                  <span>Regional &amp; Industry Risk Trends</span>
                </h2>
                <div className="space-y-2 text-xs">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Geographical Risk Trends
                  </div>
                  {snapshot.emergingRiskIntelligence.geographicalRiskTrends.slice(0, 4).map((g) => (
                    <div
                      key={g.country}
                      className="flex items-center justify-between text-slate-300 border-b border-slate-800/70 pb-1.5"
                    >
                      <span>
                        {g.country} · <span className="text-emerald-300">{g.topRisk}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        {g.incidents} ({g.trend})
                      </span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2 text-xs pt-1">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Industry-Specific Risk Increases
                  </div>
                  {snapshot.emergingRiskIntelligence.industrySpecificRiskIncreases.slice(0, 4).map((ind) => (
                    <div
                      key={ind.industry}
                      className="flex items-center justify-between text-slate-300"
                    >
                      <span>
                        {ind.industry} · <span className="text-sky-300">{ind.topRisk}</span>
                      </span>
                      <span className="font-mono tabular-nums text-amber-300">
                        +{ind.growthPct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <span>Monthly Risk Changes &amp; Hazards</span>
                </h2>
                <div className="grid grid-cols-6 gap-2 items-end h-28 pt-2">
                  {snapshot.analytics.monthlyRiskChanges.map((m) => (
                    <div key={m.month} className="flex flex-col items-center gap-1 h-full justify-end">
                      <span className="text-[10px] font-mono tabular-nums text-emerald-300">
                        {m.index}
                      </span>
                      <div
                        className="w-full rounded-t bg-[#0B5D4B] border border-emerald-500/40"
                        style={{ height: `${Math.max(20, Math.min(100, m.index))}%` }}
                      />
                      <span className="text-[10px] text-slate-400 font-mono">{m.month}</span>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 border-t border-slate-800 pt-3 text-xs">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Emerging Hazard Patterns
                  </div>
                  {snapshot.emergingRiskIntelligence.emergingHazardPatterns.slice(0, 3).map((p) => (
                    <div key={p.pattern} className="text-slate-300 line-clamp-1">
                      • {p.pattern}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 17 Risk Categories Filter + Deep-Dive Risk Profile & Safe Era Integration */}
            <section
              data-testid="risk-classification-explorer"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4 text-xs">
                <div className="font-extrabold text-white flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-400" />
                  <span>17 Risk Classification Categories</span>
                </div>

                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      aria-label="Filter risk categories"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter risk, industry, root cause..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                  <select
                    aria-label="Filter by trend trajectory"
                    value={trajectoryFilter}
                    onChange={(e) => setTrajectoryFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="all">All Risk Trajectories</option>
                    <option value="Rising">Rising Risks</option>
                    <option value="Elevated">Elevated Risks</option>
                    <option value="Emerging">Emerging Risks</option>
                    <option value="Stable">Stable Baseline</option>
                  </select>
                </div>

                <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                  {filteredCategories.map((c) => (
                    <button
                      key={c.category}
                      type="button"
                      data-testid={`risk-category-btn-${c.category}`}
                      onClick={() => setSelectedCategory(c.category)}
                      className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer ${
                        activeProfile?.category === c.category
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold truncate">{c.category}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {c.categoryAr} · {c.evidenceCount} signals
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-emerald-400 font-bold shrink-0">
                        {c.trajectory}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Risk Deep-Dive & 1-Click Content Center Workflow */}
              {activeProfile && (
                <div
                  data-testid="risk-profile-detail"
                  className="lg:col-span-8 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-6 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <div className="text-[11px] font-bold text-emerald-400">
                        {activeProfile.trajectory} Risk Profile · {activeProfile.categoryAr}
                      </div>
                      <h2 className="text-xl font-extrabold text-white">{activeProfile.category}</h2>
                      <div className="text-slate-400 font-mono tabular-nums mt-1">
                        Risk Index: {activeProfile.riskScore}/100 · Growth: +{activeProfile.monthlyGrowthPct}% ·{' '}
                        {activeProfile.evidenceCount} Verified Signals
                      </div>
                    </div>

                    {/* 1-Click Workflow to Content Center, Facebook Teaser & /news */}
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="One-click publish target"
                        value={publishTarget}
                        onChange={(e) => setPublishTarget(e.target.value as PublishTarget)}
                        className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      >
                        <option value="Platform Only">Publish to /news Feed</option>
                        <option value="Both">Both (/news + Facebook Teaser)</option>
                      </select>
                      <button
                        type="button"
                        disabled={publishingWorkflow}
                        onClick={() => void handleOneClickWorkflow()}
                        className="px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-50 font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Megaphone className="w-3.5 h-3.5" />
                        <span>
                          {publishingWorkflow ? 'Publishing Workflow...' : '1-Click Publish Risk Campaign'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Recent Incidents, Root Causes, Lessons Learned, Controls */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <div className="font-extrabold text-amber-300">Common Root Causes</div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-300">
                        {activeProfile.commonRootCauses.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <div className="font-extrabold text-emerald-300">Lessons Learned</div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-300">
                        {activeProfile.lessonsLearned.map((l, i) => (
                          <li key={i}>{l}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <div className="font-extrabold text-sky-300">Control Recommendations</div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-300">
                        {activeProfile.controlRecommendations.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <div className="font-extrabold text-white">Recent Evidence Signals</div>
                      {activeProfile.recentIncidents.length === 0 ? (
                        <p className="text-slate-400">
                          Baseline standards &amp; hazard repository coverage active for this category.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {activeProfile.recentIncidents.map((inc) => (
                            <button
                              key={inc.id}
                              type="button"
                              onClick={() => onNavigate(inc.route)}
                              className="w-full text-left p-2 rounded bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-slate-200 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <span className="truncate">{inc.title}</span>
                              <ExternalLink className="w-3 h-3 text-emerald-400 shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Safe Era Integration: Courses, Certificates, Stickers, Helmet Competencies, Career Pathways */}
                  <div className="border-t border-slate-800 pt-5 space-y-4">
                    <div className="text-sm font-extrabold text-white flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-400" />
                      <span>Safe Era Courses, Stickers, Helmet Requirements &amp; Career Pathways</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="text-[11px] font-bold text-slate-400">
                          Recommended Courses &amp; Certificates
                        </div>
                        {activeProfile.safeEraIntegration.linkedCourses.map((course) => (
                          <button
                            key={course.id}
                            type="button"
                            onClick={() => onNavigate(course.route)}
                            className="w-full text-left p-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/40 space-y-0.5 cursor-pointer"
                          >
                            <div className="font-bold text-white flex items-center justify-between">
                              <span>{course.title}</span>
                              <ExternalLink className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            </div>
                            <div className="text-[11px] text-emerald-300">
                              Certificate: {course.certificateTitle}
                            </div>
                          </button>
                        ))}
                      </div>

                      <div className="space-y-3">
                        <div className="text-[11px] font-bold text-slate-400">
                          Related Safety Stickers &amp; Helmet Requirements
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                          {activeProfile.safeEraIntegration.linkedStickers.map((st) => (
                            <div
                              key={st.key}
                              className="flex items-center gap-2 p-2 rounded-lg bg-slate-900 border border-slate-800"
                            >
                              {stickerAssets[st.key] ? (
                                <img
                                  src={stickerAssets[st.key]}
                                  alt={st.name}
                                  className="w-7 h-7 rounded object-contain"
                                />
                              ) : (
                                <Award className="w-5 h-5 text-amber-400" />
                              )}
                              <div>
                                <div className="font-mono text-[10px] text-amber-300">{st.code}</div>
                                <div className="font-bold text-white">{st.name}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="text-slate-300">
                          <span className="font-bold text-white">Helmet Competencies:</span>{' '}
                          {activeProfile.safeEraIntegration.helmetCompetencies.join(' · ')}
                        </div>
                        <div className="text-sky-300">
                          <span className="font-bold text-white">Career Pathways:</span>{' '}
                          {activeProfile.safeEraIntegration.careerPathways.join(' · ')}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* 8-Dimension Trend Detection Matrix */}
            <section
              data-testid="trend-detection-matrix"
              className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4"
            >
              <h2 className="text-sm font-extrabold text-white">
                Cross-Platform Pattern &amp; Trend Detection Engine (8 Intelligence Dimensions)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {[
                  { title: 'Most Common Incident Types', items: snapshot.trendDetection.mostCommonIncidentTypes },
                  { title: 'Most Common Root Causes', items: snapshot.trendDetection.mostCommonRootCauses },
                  { title: 'Most Common Industries', items: snapshot.trendDetection.mostCommonIndustries },
                  { title: 'Most Common Contributing Factors', items: snapshot.trendDetection.mostCommonContributingFactors },
                  { title: 'Most Frequent Training Gaps', items: snapshot.trendDetection.mostFrequentTrainingGaps },
                  { title: 'Most Frequent Human Factors', items: snapshot.trendDetection.mostFrequentHumanFactors },
                  { title: 'Most Frequent Equipment Failures', items: snapshot.trendDetection.mostFrequentEquipmentFailures },
                  { title: 'Most Frequent Management Failures', items: snapshot.trendDetection.mostFrequentManagementFailures },
                ].map((dim) => (
                  <div
                    key={dim.title}
                    className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2"
                  >
                    <div className="font-extrabold text-emerald-300">{dim.title}</div>
                    <div className="space-y-1.5">
                      {dim.items.slice(0, 3).map((item) => (
                        <div key={item.label} className="flex items-center justify-between gap-2 text-slate-300">
                          <span className="truncate">{item.label}</span>
                          <span className="font-mono tabular-nums text-slate-400 shrink-0">
                            {item.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Awareness Campaigns & Executive Reports */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Automated Awareness Campaigns */}
              <div
                data-testid="awareness-campaigns-panel"
                className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <Megaphone className="w-4 h-4 text-amber-400" />
                    <span>Automated Risk Awareness Campaigns</span>
                  </div>
                  <button
                    type="button"
                    disabled={generatingAi}
                    onClick={() => void handleGenerateAiBrief('campaign')}
                    className="px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate AI Campaign</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {snapshot.campaigns.map((camp) => (
                    <div
                      key={camp.campaignId}
                      className="rounded-xl bg-slate-900/80 border border-slate-800 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-extrabold text-amber-300">
                          {camp.cadence} · {camp.riskCategory}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          Sticker {camp.linkedStickerCode} · CTR {camp.engagementRate}%
                        </span>
                      </div>
                      <div className="font-extrabold text-white text-sm">{camp.title}</div>
                      <p className="text-slate-300 leading-relaxed">{camp.summary}</p>
                      <div className="text-[11px] text-emerald-300">
                        Course: {camp.linkedCourseTitle}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Executive Insights Reports */}
              <div
                data-testid="executive-reports-panel"
                className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>Executive Risk Intelligence Reports</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExecutiveLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
                      className="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 text-slate-300 font-bold cursor-pointer"
                    >
                      {executiveLang === 'en' ? 'Arabic Brief' : 'English Brief'}
                    </button>
                    <button
                      type="button"
                      disabled={generatingAi}
                      onClick={() => void handleGenerateAiBrief('executive')}
                      className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Executive Brief</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'Executive Summary',
                      'Monthly Safety Intelligence Brief',
                      'Quarterly Risk Report',
                      'Yearly Trend Report',
                    ] as ExecutiveReportType[]
                  ).map((rt) => (
                    <button
                      key={rt}
                      type="button"
                      onClick={() => setActiveReportType(rt)}
                      className={`px-2.5 py-1.5 rounded-lg font-bold cursor-pointer ${
                        activeReportType === rt
                          ? 'bg-[#0B5D4B] text-white'
                          : 'bg-slate-900 border border-slate-800 text-slate-300'
                      }`}
                    >
                      {rt}
                    </button>
                  ))}
                </div>

                {activeExecutiveReport && (
                  <div
                    dir={executiveLang === 'ar' ? 'rtl' : 'ltr'}
                    className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3"
                  >
                    <div className="text-[11px] font-mono text-emerald-400">
                      {activeExecutiveReport.reportType} · {activeExecutiveReport.periodLabel}
                    </div>
                    <div className="text-sm font-extrabold text-white">
                      {executiveLang === 'ar'
                        ? activeExecutiveReport.titleAr
                        : activeExecutiveReport.title}
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {executiveLang === 'ar'
                        ? activeExecutiveReport.summaryAr
                        : activeExecutiveReport.summary}
                    </p>
                    <div className="space-y-1">
                      <div className="font-bold text-white">Key Findings</div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-300">
                        {activeExecutiveReport.keyFindings.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <div className="font-bold text-amber-300">Strategic Actions</div>
                      <ul className="list-disc pl-4 space-y-1 text-slate-300">
                        {activeExecutiveReport.strategicActions.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* AI Predictive Risk Copilot + Connected Data Sources */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div
                data-testid="risk-ai-copilot-panel"
                className="lg:col-span-7 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <Bot className="w-4 h-4 text-emerald-400" />
                  <span>Predictive Risk Intelligence AI Copilot</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {COPILOT_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={askingCopilot}
                      onClick={() => void handleAskCopilot(q)}
                      className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-slate-200 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Ask Predictive Risk Copilot"
                    value={copilotQuestion}
                    onChange={(e) => setCopilotQuestion(e.target.value)}
                    placeholder="Ask about fastest growing risks, industry increases, or training gaps..."
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                  <button
                    type="button"
                    disabled={askingCopilot || !copilotQuestion.trim()}
                    onClick={() => void handleAskCopilot(copilotQuestion)}
                    className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-50 font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{askingCopilot ? 'Analyzing...' : 'Ask Copilot'}</span>
                  </button>
                </div>

                {copilotReply && (
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-2">
                    <p className="text-slate-200 leading-relaxed">{copilotReply.answer}</p>
                    <p dir="rtl" className="text-emerald-300 leading-relaxed">
                      {copilotReply.answerAr}
                    </p>
                    <div className="text-[11px] text-amber-300 font-semibold">
                      Focus Categories: {copilotReply.highlightedCategories.join(' · ')}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-3 text-xs">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Connected Evidence Sources ({snapshot.dataSources.length})</span>
                </div>
                <div className="space-y-2">
                  {snapshot.dataSources.map((src) => (
                    <div
                      key={src.sourceId}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900/70 border border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">{src.name}</div>
                        <div className="text-[10px] text-slate-400">{src.category}</div>
                      </div>
                      <span
                        className={`font-mono tabular-nums text-[11px] font-bold shrink-0 ${
                          src.status === 'Connected' ? 'text-emerald-400' : 'text-sky-300'
                        }`}
                      >
                        {src.recordCount} · {src.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
