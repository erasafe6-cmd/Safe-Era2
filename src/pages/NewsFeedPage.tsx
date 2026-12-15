import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Compass,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Headphones,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type { AutomatedSourceRegistryItem, PublishedContentItem } from '../types/platform';
import { type User } from '../lib/firebase';
import {
  INCIDENT_COVERAGE_TYPES,
  PHASE81_CATEGORIES,
  SAFETY_COUNTRIES,
  SAFETY_INDUSTRIES,
  normalizeCategoryGroup,
} from '../services/safetyIntelligenceService';
import { stickerAssets } from '../services/stickerAssetService';

interface NewsFeedPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
  initialContentId?: string | null;
}

interface IntelligenceSummaryPayload {
  totalPublicReports: number;
  latestIncidents: PublishedContentItem[];
  mostViewedReports: PublishedContentItem[];
  trendingTopics: Array<{ topic: string; count: number }>;
  recentStandardsUpdates: PublishedContentItem[];
  recentSafetyAlerts?: PublishedContentItem[];
  trendingIntelligence?: {
    mostDiscussedRisks: Array<{ risk: string; mentions: number }>;
    emergingHazards: Array<{ hazard: string; count: number }>;
    mostFrequentIncidentTypes: Array<{ incidentType: string; count: number }>;
    recentSafetyAlerts: PublishedContentItem[];
  };
  countryBreakdown: Record<string, number>;
  automatedSources: AutomatedSourceRegistryItem[];
}

export default function NewsFeedPage({
  user: _user,
  onNavigate,
  initialContentId = null,
}: NewsFeedPageProps) {
  const [items, setItems] = useState<PublishedContentItem[]>([]);
  const [summaryData, setSummaryData] = useState<IntelligenceSummaryPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [industryFilter, setIndustryFilter] = useState<string>('all');
  const [incidentTypeFilter, setIncidentTypeFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [dateRangeFilter, setDateRangeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeItem, setActiveItem] = useState<PublishedContentItem | null>(null);

  async function loadIntelligenceFeed() {
    setLoading(true);
    try {
      const [feedRes, sumRes] = await Promise.all([
        fetch('/api/content/feed'),
        fetch('/api/content/intelligence-summary'),
      ]);
      const feedJson = (await feedRes.json()) as { ok?: boolean; items?: PublishedContentItem[] };
      const sumJson = (await sumRes.json()) as {
        ok?: boolean;
        summary?: IntelligenceSummaryPayload;
      };

      if (feedJson.ok && Array.isArray(feedJson.items)) {
        const publicItems = feedJson.items.filter(
          (i) =>
            i.status === 'published' &&
            i.reviewStatus !== 'Archived' &&
            i.publishTarget !== 'Facebook Page' &&
            i.publishTarget !== 'Facebook Only',
        );
        setItems(publicItems);
        if (initialContentId) {
          const matched = publicItems.find((p) => p.contentId === initialContentId);
          if (matched) setActiveItem(matched);
        }
      }
      if (sumJson.ok && sumJson.summary) {
        setSummaryData(sumJson.summary);
      }
    } catch (err) {
      console.warn('Global Safety Intelligence load notice:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadIntelligenceFeed();
  }, [initialContentId]);

  useEffect(() => {
    if (!initialContentId) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const utmSource = params.get('utm_source') || undefined;
      if (utmSource) {
        void fetch('/api/content/interact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contentId: initialContentId,
            type: 'read_more',
            utmSource,
          }),
        });
      }
    } catch {
      // Ignore query parsing error
    }
  }, [initialContentId]);

  async function handleInteract(
    item: PublishedContentItem,
    type: 'view' | 'click' | 'read_more' | 'complete' | 'course_enroll',
  ) {
    try {
      let utmSource: string | undefined;
      try {
        utmSource = new URLSearchParams(window.location.search).get('utm_source') || undefined;
      } catch {
        utmSource = undefined;
      }
      const res = await fetch('/api/content/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentId: item.contentId, type, utmSource }),
      });
      const json = (await res.json()) as { ok?: boolean; item?: PublishedContentItem };
      if (json.ok && json.item) {
        setItems((prev) =>
          prev.map((curr) => (curr.contentId === json.item!.contentId ? json.item! : curr)),
        );
        if (activeItem?.contentId === json.item.contentId) {
          setActiveItem(json.item);
        }
      }
    } catch {
      // Ignore interaction error
    }
  }

  function openArticle(item: PublishedContentItem) {
    setActiveItem(item);
    void handleInteract(item, 'view');
    void handleInteract(item, 'complete');
    try {
      window.history.pushState({}, '', `/news/${item.contentId}`);
    } catch {
      // Ignore pushState errors in sandbox
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function closeArticle() {
    setActiveItem(null);
    try {
      window.history.pushState({}, '', '/news');
    } catch {
      // Ignore pushState errors
    }
  }

  function resetAllFilters() {
    setSelectedCategory('all');
    setCountryFilter('all');
    setIndustryFilter('all');
    setIncidentTypeFilter('all');
    setSeverityFilter('all');
    setDateRangeFilter('all');
    setSearchTerm('');
  }

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const nowMs = Date.now();
    const daysCutoff =
      dateRangeFilter === '7d'
        ? 7
        : dateRangeFilter === '30d'
          ? 30
          : dateRangeFilter === '90d'
            ? 90
            : null;

    return items.filter((item) => {
      if (selectedCategory !== 'all') {
        const normalized = normalizeCategoryGroup(item.contentType);
        if (item.contentType !== selectedCategory && normalized !== selectedCategory) {
          return false;
        }
      }
      if (countryFilter !== 'all' && (item.country || 'Global') !== countryFilter) {
        return false;
      }
      if (
        industryFilter !== 'all' &&
        (item.industry || item.incidentDetails?.industry || 'Construction') !== industryFilter
      ) {
        return false;
      }
      if (
        incidentTypeFilter !== 'all' &&
        (item.incidentType || item.incidentDetails?.incidentType) !== incidentTypeFilter
      ) {
        return false;
      }
      if (severityFilter !== 'all' && (item.severity || 'Advisory') !== severityFilter) {
        return false;
      }
      if (daysCutoff !== null) {
        const createdMs = Date.parse(item.createdAt || '');
        if (!Number.isNaN(createdMs) && nowMs - createdMs > daysCutoff * 86400000) {
          return false;
        }
      }
      if (q) {
        const hay = [
          item.title,
          item.summary,
          item.contentBody,
          item.contentType,
          item.country || '',
          item.industry || '',
          item.incidentType || '',
          item.incidentDetails?.location || '',
          ...(item.incidentDetails?.relatedSafetyTopics || []),
          ...(item.incidentDetails?.lessonsLearned || []),
          ...(item.incidentDetails?.recommendedControls || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    items,
    selectedCategory,
    countryFilter,
    industryFilter,
    incidentTypeFilter,
    severityFilter,
    dateRangeFilter,
    searchTerm,
  ]);

  const featuredReports = useMemo(
    () => items.filter((i) => i.featured).slice(0, 2),
    [items],
  );

  const latestIncidentsList = useMemo(
    () =>
      summaryData?.latestIncidents && summaryData.latestIncidents.length > 0
        ? summaryData.latestIncidents
        : items.slice(0, 4),
    [summaryData, items],
  );

  const mostViewedList = useMemo(
    () =>
      summaryData?.mostViewedReports && summaryData.mostViewedReports.length > 0
        ? summaryData.mostViewedReports
        : [...items].sort((a, b) => b.platformViews - a.platformViews).slice(0, 4),
    [summaryData, items],
  );

  const trendingTopicsList = useMemo(() => {
    if (summaryData?.trendingTopics && summaryData.trendingTopics.length > 0) {
      return summaryData.trendingTopics;
    }
    return [
      { topic: 'Working at Height', count: 4 },
      { topic: 'LOTO', count: 3 },
      { topic: 'Fire Safety', count: 3 },
      { topic: 'ISO 45001', count: 5 },
      { topic: 'Highway Incidents', count: 2 },
    ];
  }, [summaryData]);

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
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-8 h-8 rounded-lg object-cover border border-slate-700"
            />
            <span className="text-sm font-extrabold text-white tracking-tight whitespace-nowrap shrink-0">
              Safe Era News &amp; Safety Bulletins
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Platform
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
            <button
              type="button"
              onClick={() => onNavigate('/research')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Research Library
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/risk-intelligence')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0 text-emerald-300"
            >
              Risk Intelligence
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/admin/content-center')}
              className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-100 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span>Content Center</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {activeItem ? (
          /* Structured Global Safety Intelligence Article View */
          <section data-testid="intelligence-article-detail" className="space-y-6 max-w-5xl mx-auto">
            <button
              type="button"
              onClick={closeArticle}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Global Safety Intelligence Feed</span>
            </button>

            <article className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 sm:p-8 space-y-8">
              {/* Quiet unboxed metadata line */}
              <div className="space-y-3 border-b border-slate-800 pb-6">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 font-medium">
                  <span className="text-emerald-300 font-bold">{activeItem.contentType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeItem.country || 'Global'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeItem.industry || activeItem.incidentDetails?.industry || 'HSE'}</span>
                  {activeItem.severity && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          activeItem.severity === 'Critical'
                            ? 'text-rose-400 font-bold'
                            : activeItem.severity === 'High'
                              ? 'text-amber-300 font-bold'
                              : 'text-sky-300 font-bold'
                        }
                      >
                        {activeItem.severity} Severity
                      </span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {String(activeItem.createdAt || '').slice(0, 10)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {activeItem.platformViews} views
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug text-balance">
                  {activeItem.title}
                </h1>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {activeItem.summary}
                </p>
              </div>

              {/* Non-Graphic Educational Briefing Visual Header */}
              <div
                className={`rounded-xl p-6 sm:p-8 text-white space-y-3 border border-slate-700/70 ${
                  activeItem.bannerTheme === 'emerald'
                    ? 'bg-gradient-to-br from-[#0B3D30] to-[#0F2420]'
                    : activeItem.bannerTheme === 'amber'
                      ? 'bg-gradient-to-br from-[#3D2D09] to-[#1F1807]'
                      : activeItem.bannerTheme === 'crimson'
                        ? 'bg-gradient-to-br from-[#3F1218] to-[#1B090C]'
                        : 'bg-gradient-to-br from-[#1E293B] to-[#0F172A]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
                  <span>SAFE ERA EDUCATIONAL BRIEFING · NON-GRAPHIC COMPLIANCE DIGEST</span>
                  <span>Quality Score: {activeItem.sourceMeta?.qualityScore ?? 92}/100</span>
                </div>
                <div className="text-lg sm:text-xl font-extrabold">{activeItem.title}</div>
                <div className="text-xs text-slate-300">
                  {activeItem.incidentDetails?.location || activeItem.country || 'Global Operations'} ·{' '}
                  {activeItem.sourceMeta?.authorityCategory || 'Safe Era Editorial'} (
                  {activeItem.sourceMeta?.validationStatus || 'Verified'})
                </div>
              </div>

              {/* Structured Incident Article Breakdown */}
              <section className="space-y-5">
                <h2 className="text-base font-extrabold text-white border-b border-slate-800 pb-2">
                  Structured Incident &amp; Hazard Breakdown
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      What Happened
                    </div>
                    <p className="text-slate-200 leading-relaxed">
                      {activeItem.incidentDetails?.whatHappened || activeItem.summary}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Location
                      </div>
                      <div className="text-white font-semibold mt-1">
                        {activeItem.incidentDetails?.location || activeItem.country || 'Global'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Industry
                      </div>
                      <div className="text-white font-semibold mt-1">
                        {activeItem.incidentDetails?.industry || activeItem.industry || 'HSE'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Incident Category
                      </div>
                      <div className="text-emerald-300 font-semibold mt-1">
                        {activeItem.incidentDetails?.incidentCategory || activeItem.contentType}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Coverage Environment
                      </div>
                      <div className="text-sky-300 font-semibold mt-1">
                        {activeItem.incidentDetails?.incidentType ||
                          activeItem.incidentType ||
                          'Operations'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line border-t border-slate-800 pt-4">
                  {activeItem.contentBody}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
                      Potential Causes
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                      {(activeItem.incidentDetails?.potentialCauses || []).map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-sky-300 uppercase tracking-wider">
                      Contributing Factors
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                      {(activeItem.incidentDetails?.contributingFactors || []).map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider">
                      Lessons Learned
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                      {(activeItem.incidentDetails?.lessonsLearned || []).map((l, idx) => (
                        <li key={idx}>{l}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-emerald-400 uppercase tracking-wider">
                      Recommended Controls
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                      {(activeItem.incidentDetails?.recommendedControls || []).map((r, idx) => (
                        <li key={idx}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Safety Education Layer */}
              <section className="border-t border-slate-800 pt-6 space-y-4">
                <h2 className="text-base font-extrabold text-white">
                  Safety Education &amp; Preventive Intelligence Layer
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {activeItem.educationalLayer?.educationalSummary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                  <div className="space-y-2">
                    <div className="font-extrabold text-white">Root Cause Insights</div>
                    <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                      {(activeItem.educationalLayer?.rootCauseInsights || []).map((ins, i) => (
                        <li key={i}>{ins}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <div className="font-extrabold text-white">Preventive Actions</div>
                    <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                      {(activeItem.educationalLayer?.preventiveActions || []).map((act, i) => (
                        <li key={i}>{act}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <div className="font-extrabold text-white">Training Recommendations</div>
                    <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                      {(activeItem.educationalLayer?.trainingRecommendations || []).map((tr, i) => (
                        <li key={i}>{tr}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Safety Knowledge Enrichment: Courses, Stickers, Helmet Competencies, Learning Paths */}
              {activeItem.knowledgeEnrichment && (
                <section className="border-t border-slate-800 pt-6 space-y-5">
                  <h2 className="text-base font-extrabold text-white">
                    Safe Era Knowledge Enrichment &amp; Competency Mapping
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    <div className="space-y-2.5">
                      <div className="font-bold text-emerald-300">Relevant Safe Era Courses</div>
                      <div className="space-y-2">
                        {activeItem.knowledgeEnrichment.linkedCourses.map((course) => (
                          <button
                            key={course.id}
                            type="button"
                            onClick={() => {
                              void handleInteract(activeItem, 'course_enroll');
                              onNavigate(course.route);
                            }}
                            className="w-full text-left p-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-slate-100 font-semibold flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span>{course.title}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="font-bold text-amber-300">
                        Related Safety Stickers &amp; Helmet Competencies
                      </div>
                      <div className="flex flex-wrap gap-3">
                        {activeItem.knowledgeEnrichment.linkedStickers.map((st) => (
                          <div
                            key={st.key}
                            className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-900 border border-slate-800"
                          >
                            {stickerAssets[st.key] ? (
                              <img
                                src={stickerAssets[st.key]}
                                alt={st.name}
                                className="w-8 h-8 rounded object-contain"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <Award className="w-6 h-6 text-amber-400" />
                            )}
                            <div>
                              <div className="font-mono text-[10px] text-amber-300">{st.code}</div>
                              <div className="text-xs font-bold text-white">{st.name}</div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1 pt-1">
                        <div className="text-[11px] font-bold text-slate-400">
                          Helmet Competencies &amp; Learning Paths
                        </div>
                        <div className="text-xs text-slate-200 leading-relaxed">
                          {activeItem.knowledgeEnrichment.helmetCompetencies.join(' · ')}
                        </div>
                        <div className="text-xs text-emerald-300 font-medium">
                          Tracks: {activeItem.knowledgeEnrichment.recommendedLearningPaths.join(' · ')}
                        </div>
                        {activeItem.knowledgeEnrichment.careerPaths &&
                          activeItem.knowledgeEnrichment.careerPaths.length > 0 && (
                            <div className="text-xs text-sky-300 font-medium pt-0.5">
                              Career Paths: {activeItem.knowledgeEnrichment.careerPaths.join(' · ')}
                            </div>
                          )}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Related Safety Topics */}
                  {activeItem.incidentDetails?.relatedSafetyTopics && (
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <span className="text-[11px] font-bold text-slate-400 mr-1">
                        Related Safety Topics:
                      </span>
                      {activeItem.incidentDetails.relatedSafetyTopics.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => {
                            setSearchTerm(topic);
                            closeArticle();
                          }}
                          className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-[11px] font-semibold text-slate-200 cursor-pointer"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {activeItem.externalUrl && (
                <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      void handleInteract(activeItem, 'click');
                      if (activeItem.externalUrl?.startsWith('/')) {
                        onNavigate(activeItem.externalUrl);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer"
                  >
                    <span>Explore Recommended Training &amp; Standards</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>

                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    Source: {activeItem.sourceMeta?.sourceName || 'Safe Era Intelligence'}
                  </span>
                </div>
              )}
            </article>
          </section>
        ) : (
          /* Global Safety Intelligence Center Main View */
          <>
            {/* Editorial Intelligence Hero */}
            <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2.5 max-w-3xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Safe Era Global Safety Intelligence Center</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight text-balance">
                  Global Safety Incidents, Standards &amp; Preventive Intelligence
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Educational safety intelligence across construction, road transport, industrial plants, fire protection, environmental protection, and regulatory updates—mapped directly to Safe Era competencies.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-800 pt-4 lg:pt-0 lg:pl-6">
                <div>
                  <div className="text-[11px] text-slate-400">Intelligence Reports</div>
                  <div className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums">
                    {items.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Verified Countries</div>
                  <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
                    {Object.keys(summaryData?.countryBreakdown || {}).length || 8}
                  </div>
                </div>
              </div>
            </section>

            {/* News Intelligence Dashboard: Latest, Most Viewed, Trending Topics, Standards, Regional Map */}
            <section
              data-testid="intelligence-dashboard-grid"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Latest Incidents & Most Viewed */}
              <div className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Latest Incidents</span>
                </h2>
                <div className="divide-y divide-slate-800/80">
                  {latestIncidentsList.slice(0, 4).map((inc) => (
                    <button
                      key={inc.contentId}
                      type="button"
                      onClick={() => openArticle(inc)}
                      className="w-full text-left py-2.5 first:pt-0 last:pb-0 hover:text-emerald-300 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="text-xs font-bold text-slate-100 line-clamp-1">
                        {inc.title}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {inc.country || 'Global'} · {inc.contentType} ·{' '}
                        <span className="font-mono tabular-nums">
                          {String(inc.createdAt || '').slice(0, 10)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-400" />
                  <span>Most Viewed Reports</span>
                </h2>
                <div className="divide-y divide-slate-800/80">
                  {mostViewedList.slice(0, 4).map((rep) => (
                    <button
                      key={rep.contentId}
                      type="button"
                      onClick={() => openArticle(rep)}
                      className="w-full text-left py-2.5 first:pt-0 last:pb-0 hover:text-emerald-300 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="text-xs font-bold text-slate-100 line-clamp-1">
                        {rep.title}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        {rep.platformViews} views · {rep.industry || 'HSE'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Global Incident Map Breakdown & Trending Topics */}
              <div className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-5">
                <div className="space-y-3">
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-sky-400" />
                    <span>Global Incident Map Coverage</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {SAFETY_COUNTRIES.map((country) => {
                      const count = summaryData?.countryBreakdown?.[country] || 0;
                      const active = countryFilter === country;
                      return (
                        <button
                          key={country}
                          type="button"
                          onClick={() =>
                            setCountryFilter((prev) => (prev === country ? 'all' : country))
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center justify-between cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-200 font-bold'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span className="truncate">{country}</span>
                          <span className="font-mono tabular-nums text-[11px] text-slate-400">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-800 pt-4">
                  <div className="text-xs font-extrabold text-white">Trending Safety Topics</div>
                  <div className="flex flex-wrap gap-1.5">
                    {trendingTopicsList.slice(0, 6).map((t) => (
                      <button
                        key={t.topic}
                        type="button"
                        onClick={() => setSearchTerm(t.topic)}
                        className="px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-[11px] font-medium text-slate-300 cursor-pointer"
                      >
                        {t.topic} ({t.count})
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Phase 8.2 Trending Intelligence Strip */}
            {summaryData?.trendingIntelligence && (
              <section
                data-testid="trending-intelligence-strip"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
              >
                <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 space-y-2.5">
                  <div className="text-xs font-extrabold text-amber-300">Most Discussed Risks</div>
                  <div className="space-y-1.5 text-xs">
                    {summaryData.trendingIntelligence.mostDiscussedRisks.slice(0, 4).map((r) => (
                      <button
                        key={r.risk}
                        type="button"
                        onClick={() => setSearchTerm(r.risk)}
                        className="w-full flex items-center justify-between text-left text-slate-300 hover:text-white cursor-pointer"
                      >
                        <span className="truncate pr-2">{r.risk}</span>
                        <span className="font-mono tabular-nums text-slate-400">{r.mentions}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 space-y-2.5">
                  <div className="text-xs font-extrabold text-rose-300">Emerging Hazards</div>
                  <div className="space-y-1.5 text-xs">
                    {summaryData.trendingIntelligence.emergingHazards.slice(0, 4).map((h) => (
                      <div key={h.hazard} className="flex items-center justify-between text-slate-300">
                        <span className="truncate pr-2">{h.hazard}</span>
                        <span className="font-mono tabular-nums text-slate-400">{h.count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 space-y-2.5">
                  <div className="text-xs font-extrabold text-sky-300">
                    Most Frequent Incident Types
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {summaryData.trendingIntelligence.mostFrequentIncidentTypes
                      .slice(0, 4)
                      .map((it) => (
                        <button
                          key={it.incidentType}
                          type="button"
                          onClick={() => setSelectedCategory(it.incidentType)}
                          className="w-full flex items-center justify-between text-left text-slate-300 hover:text-white cursor-pointer"
                        >
                          <span className="truncate pr-2">{it.incidentType}</span>
                          <span className="font-mono tabular-nums text-slate-400">{it.count}</span>
                        </button>
                      ))}
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 space-y-2.5">
                  <div className="text-xs font-extrabold text-emerald-300">
                    Recent Safety Alerts
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {summaryData.trendingIntelligence.recentSafetyAlerts.slice(0, 3).map((al) => (
                      <button
                        key={al.contentId}
                        type="button"
                        onClick={() => openArticle(al)}
                        className="w-full text-left text-slate-300 hover:text-emerald-300 line-clamp-1 cursor-pointer"
                      >
                        {al.title}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Recent Standards Updates & Featured Reports Strip */}
            {(featuredReports.length > 0 || (summaryData?.recentStandardsUpdates?.length || 0) > 0) && (
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {featuredReports.length > 0 && (
                  <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                    <div className="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
                      Featured Intelligence Reports
                    </div>
                    <div className="space-y-3">
                      {featuredReports.map((f) => (
                        <button
                          key={f.contentId}
                          type="button"
                          onClick={() => openArticle(f)}
                          className="w-full text-left p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 cursor-pointer space-y-1"
                        >
                          <div className="text-[11px] text-slate-400">
                            {f.country || 'Global'} · {f.contentType} · {f.industry || 'HSE'}
                          </div>
                          <div className="text-sm font-extrabold text-white line-clamp-1">
                            {f.title}
                          </div>
                          <div className="text-xs text-slate-300 line-clamp-2">{f.summary}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
                  <div className="text-xs font-extrabold text-emerald-300 uppercase tracking-wider">
                    Recent Standards Updates
                  </div>
                  <div className="space-y-3">
                    {(summaryData?.recentStandardsUpdates || [])
                      .slice(0, 2)
                      .map((st) => (
                        <button
                          key={st.contentId}
                          type="button"
                          onClick={() => openArticle(st)}
                          className="w-full text-left p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 cursor-pointer space-y-1"
                        >
                          <div className="text-[11px] text-slate-400">
                            {st.contentType} · {String(st.createdAt || '').slice(0, 10)}
                          </div>
                          <div className="text-sm font-extrabold text-white line-clamp-1">
                            {st.title}
                          </div>
                          <div className="text-xs text-slate-300 line-clamp-2">{st.summary}</div>
                        </button>
                      ))}
                  </div>
                </div>
              </section>
            )}

            {/* Category Tabs & Multi-Dimensional Intelligence Filters */}
            <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-white flex items-center gap-2">
                  <Compass className="w-4 h-4 text-emerald-400" />
                  <span>Filter Global Safety Intelligence</span>
                </div>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-emerald-400 hover:underline cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>

              {/* Category Filter Buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                {PHASE81_CATEGORIES.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedCategory(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      selectedCategory === tab.id
                        ? 'bg-[#0B5D4B] text-white font-bold'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search + Country + Industry + Incident Type + Date Range + Severity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                <div className="relative sm:col-span-2 lg:col-span-2">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    aria-label="Search news feed"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search incidents, root causes, ISO 45001, controls..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <select
                  aria-label="Filter by country"
                  value={countryFilter}
                  onChange={(e) => setCountryFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Countries</option>
                  {SAFETY_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by industry"
                  value={industryFilter}
                  onChange={(e) => setIndustryFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Industries</option>
                  {SAFETY_INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by incident type"
                  value={incidentTypeFilter}
                  onChange={(e) => setIncidentTypeFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">All Incident Environments</option>
                  {INCIDENT_COVERAGE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Filter by severity"
                    value={severityFilter}
                    onChange={(e) => setSeverityFilter(e.target.value)}
                    className="px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="all">Severity</option>
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Advisory">Advisory</option>
                  </select>

                  <select
                    aria-label="Filter by date range"
                    value={dateRangeFilter}
                    onChange={(e) => setDateRangeFilter(e.target.value)}
                    className="px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="all">All Dates</option>
                    <option value="7d">7 Days</option>
                    <option value="30d">30 Days</option>
                    <option value="90d">90 Days</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Intelligence Feed Results Grid */}
            {loading ? (
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
                Loading Global Safety Intelligence Center...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-12 text-center space-y-3">
                <div className="text-sm font-bold text-white">
                  No matching safety intelligence reports found
                </div>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-4 py-2 rounded-lg bg-[#0B5D4B] text-xs font-bold text-white cursor-pointer"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredItems.map((item) => {
                  const typeIcon =
                    item.contentType === 'Course' ? (
                      <BookOpen className="w-4 h-4 text-emerald-400" />
                    ) : item.contentType === 'Podcast' ? (
                      <Headphones className="w-4 h-4 text-amber-400" />
                    ) : item.contentType.includes('Incident') ||
                      item.contentType.includes('Fire') ||
                      item.contentType === 'Safety Alert' ? (
                      <ShieldAlert className="w-4 h-4 text-amber-400" />
                    ) : (
                      <TrendingUp className="w-4 h-4 text-sky-400" />
                    );

                  return (
                    <article
                      key={item.contentId}
                      data-testid="intelligence-report-card"
                      className="rounded-2xl bg-[#0F172A] border border-slate-800 hover:border-emerald-500/40 p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
                      onClick={() => openArticle(item)}
                    >
                      <div className="space-y-3">
                        {/* Quiet unboxed metadata line */}
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300 truncate">
                            {typeIcon}
                            <span className="truncate">{item.contentType}</span>
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            {String(item.createdAt || '').slice(0, 10)}
                          </span>
                        </div>

                        <h2 className="text-base font-extrabold text-white line-clamp-2 leading-snug">
                          {item.title}
                        </h2>

                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                          {item.summary}
                        </p>

                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5 truncate">
                          <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="truncate">
                            {item.country || 'Global'} ·{' '}
                            {item.industry || item.incidentDetails?.industry || 'HSE'} ·{' '}
                            {item.incidentType || item.incidentDetails?.incidentType || 'General'}
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="text-emerald-400 font-bold hover:underline">
                          Read Educational Analysis &rarr;
                        </span>
                        <span className="font-mono tabular-nums">
                          {item.platformViews} views
                        </span>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}

            {/* Automated Content Source Ingestion Architecture Footer Section */}
            {summaryData?.automatedSources && (
              <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4">
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    Automated Safety Intelligence Source Architecture
                  </h2>
                  <p className="text-xs text-slate-400">
                    Structured ingestion pipelines supporting verified safety authorities, standards bodies, and technical publications with strict non-graphic educational curation.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {summaryData.automatedSources.map((src) => (
                    <div
                      key={src.sourceId}
                      className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5"
                    >
                      <div className="font-bold text-emerald-300 text-[11px]">
                        {src.authorityCategory}
                      </div>
                      <div className="font-semibold text-white line-clamp-1">{src.name}</div>
                      <div className="text-[11px] text-slate-400 line-clamp-2">
                        {src.focusAreas.join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
