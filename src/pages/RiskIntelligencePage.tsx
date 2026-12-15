import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BookOpen,
  Compass,
  ExternalLink,
  Megaphone,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type { PredictiveRiskCategory, PredictiveRiskSnapshot } from '../types/platform';
import { stickerAssets } from '../services/stickerAssetService';

interface RiskIntelligencePageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function RiskIntelligencePage({
  user: _user,
  onNavigate,
}: RiskIntelligencePageProps) {
  const [snapshot, setSnapshot] = useState<PredictiveRiskSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<PredictiveRiskCategory>('Working At Height');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [trajectoryFilter, setTrajectoryFilter] = useState<string>('all');

  useEffect(() => {
    try {
      const riskParam = new URLSearchParams(window.location.search).get('risk');
      if (riskParam) {
        setSelectedCategory(riskParam as PredictiveRiskCategory);
      }
    } catch {
      // Ignore query parse
    }

    async function load() {
      setLoading(true);
      try {
        const res = await fetch('/api/risk-intelligence/summary');
        const data = (await res.json()) as { ok?: boolean; snapshot?: PredictiveRiskSnapshot };
        if (data.ok && data.snapshot) {
          setSnapshot(data.snapshot);
        }
      } catch {
        // Ignore load error
      } finally {
        setLoading(false);
      }
    }
    void load();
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
          ...c.lessonsLearned,
          ...c.industries.map((i) => i.industry),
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

  async function handleCampaignClick(campaignId: string, category: PredictiveRiskCategory) {
    setSelectedCategory(category);
    try {
      await fetch(`/api/risk-intelligence/campaign/${encodeURIComponent(campaignId)}/click`, {
        method: 'POST',
      });
    } catch {
      // Ignore tracking error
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
            onClick={() => onNavigate('/news')}
            className="inline-flex items-center gap-2 text-sm font-extrabold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-400" />
            <span>Safe Era Predictive Risk Intelligence</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Safety News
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
              onClick={() => onNavigate('/jobs')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              HSE Jobs
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/careers')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Career Center
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/admin/risk-intelligence')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              Admin Risk Console
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {/* Hero */}
        <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Evidence-Based Preventive Risk Intelligence</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white text-balance">
              Predictive Safety Trends, Emerging Hazards &amp; Training Priorities
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Non-graphic, educational analysis identifying recurring hazard patterns, regional and sector trends, preventive engineering controls, and Safe Era competency pathways.
            </p>
          </div>

          {snapshot && (
            <div className="grid grid-cols-2 gap-4 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 pt-4 lg:pt-0 lg:pl-6 text-xs">
              <div>
                <div className="text-slate-400">Signals Evaluated</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-400">
                  {snapshot.analytics.totalSignalsAnalyzed}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Risk Categories</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                  {snapshot.categories.length}
                </div>
              </div>
            </div>
          )}
        </section>

        {loading || !snapshot ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Loading Predictive Risk Intelligence Dashboard...
          </div>
        ) : (
          <>
            {/* Top Risks, Emerging Risks, Regional & Industry Trends */}
            <section
              data-testid="public-risk-dashboard"
              className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs"
            >
              <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                <div className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>Top &amp; Emerging Risks</span>
                </div>
                <div className="space-y-2">
                  {snapshot.emergingRiskIntelligence.risingIncidentCategories.slice(0, 4).map((r) => (
                    <button
                      key={r.category}
                      type="button"
                      onClick={() => setSelectedCategory(r.category)}
                      className="w-full text-left flex items-center justify-between text-slate-300 hover:text-white cursor-pointer"
                    >
                      <span className="truncate font-semibold">{r.category}</span>
                      <span className="font-mono tabular-nums text-amber-300">
                        +{r.growthPct}% ({r.evidenceCount})
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                <div className="text-sm font-extrabold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-sky-400" />
                  <span>Industry &amp; Regional Trends</span>
                </div>
                <div className="space-y-2">
                  {snapshot.emergingRiskIntelligence.industrySpecificRiskIncreases.slice(0, 4).map((ind) => (
                    <div key={ind.industry} className="flex items-center justify-between text-slate-300">
                      <span>
                        {ind.industry} · <span className="text-sky-300">{ind.topRisk}</span>
                      </span>
                      <span className="font-mono tabular-nums text-emerald-400">
                        +{ind.growthPct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                <div className="text-sm font-extrabold text-white">
                  Predictive Future Training Priorities
                </div>
                <div className="space-y-2">
                  {snapshot.predictiveInsights.trainingPriorities.slice(0, 4).map((tp) => (
                    <div key={tp.topic} className="space-y-0.5">
                      <div className="font-semibold text-slate-200 line-clamp-1">{tp.topic}</div>
                      <div className="text-[11px] text-emerald-300 line-clamp-1">
                        Course: {tp.linkedCourse}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 17 Risk Categories Explorer + Detailed Deep Dive */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4 text-xs">
                <div className="font-extrabold text-white flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-400" />
                  <span>Explore 17 Risk Categories</span>
                </div>

                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      aria-label="Search public risk categories"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search risk or hazard..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>
                  <select
                    aria-label="Filter trajectory"
                    value={trajectoryFilter}
                    onChange={(e) => setTrajectoryFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="all">All Trajectories</option>
                    <option value="Rising">Rising</option>
                    <option value="Elevated">Elevated</option>
                    <option value="Emerging">Emerging</option>
                    <option value="Stable">Stable</option>
                  </select>
                </div>

                <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                  {filteredCategories.map((c) => (
                    <button
                      key={c.category}
                      type="button"
                      onClick={() => setSelectedCategory(c.category)}
                      className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer ${
                        activeProfile?.category === c.category
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="font-bold truncate">{c.category}</span>
                      <span className="font-mono tabular-nums text-[11px] text-amber-300">
                        {c.riskScore}/100
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {activeProfile && (
                <div
                  data-testid="public-risk-profile-detail"
                  className="lg:col-span-8 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-6 text-xs"
                >
                  <div className="border-b border-slate-800 pb-4 space-y-1">
                    <div className="text-[11px] font-bold text-emerald-400">
                      {activeProfile.trajectory} Trajectory · {activeProfile.categoryAr}
                    </div>
                    <h2 className="text-xl font-extrabold text-white">{activeProfile.category}</h2>
                    <div className="text-slate-400 font-mono tabular-nums">
                      Risk Index: {activeProfile.riskScore}/100 · Growth: +{activeProfile.monthlyGrowthPct}% ·{' '}
                      Industries: {activeProfile.industries.map((i) => i.industry).join(', ')}
                    </div>
                  </div>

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
                      <div className="font-extrabold text-white">Recent Incidents &amp; Briefs</div>
                      {activeProfile.recentIncidents.length === 0 ? (
                        <p className="text-slate-400">
                          Continuous monitoring across standards &amp; Safe Era research libraries.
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

                  {/* Safe Era Training & Competency Pathway */}
                  <div className="border-t border-slate-800 pt-5 space-y-4">
                    <div className="text-sm font-extrabold text-white flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-400" />
                      <span>Recommended Courses, Stickers &amp; Helmet Requirements</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        {activeProfile.safeEraIntegration.linkedCourses.map((course) => (
                          <button
                            key={course.id}
                            type="button"
                            onClick={() => onNavigate(course.route)}
                            className="w-full text-left p-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/40 cursor-pointer"
                          >
                            <div className="font-bold text-white flex items-center justify-between">
                              <span>{course.title}</span>
                              <ExternalLink className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            </div>
                            <div className="text-[11px] text-emerald-300 mt-0.5">
                              {course.certificateTitle}
                            </div>
                          </button>
                        ))}
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex flex-wrap gap-2">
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

            {/* Active Awareness Campaigns */}
            <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs">
              <div className="text-sm font-extrabold text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-400" />
                <span>Active Monthly &amp; Weekly Risk Awareness Campaigns</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {snapshot.campaigns.map((camp) => (
                  <button
                    key={camp.campaignId}
                    type="button"
                    onClick={() => void handleCampaignClick(camp.campaignId, camp.riskCategory)}
                    className="text-left rounded-xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 p-4 space-y-2 cursor-pointer"
                  >
                    <div className="text-[11px] font-bold text-amber-300">
                      {camp.cadence} · {camp.riskCategory}
                    </div>
                    <div className="font-extrabold text-white line-clamp-2">{camp.title}</div>
                    <div className="text-slate-400 line-clamp-2">{camp.summary}</div>
                    <div className="text-[11px] text-emerald-400 font-bold">
                      Inspect Controls &rarr;
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
