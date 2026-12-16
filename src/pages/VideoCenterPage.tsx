import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Film,
  Headphones,
  PlayCircle,
  Rss,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type { VideoCenterSummary } from '../types/platform';

interface VideoCenterPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function VideoCenterPage({ user: _user, onNavigate }: VideoCenterPageProps) {
  const [summary, setSummary] = useState<VideoCenterSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  async function loadCenter() {
    setLoading(true);
    try {
      const res = await fetch('/api/videos/center');
      const data = (await res.json()) as { ok?: boolean } & Partial<VideoCenterSummary>;
      if (data.ok && Array.isArray(data.videos) && data.totals) {
        setSummary({
          videos: data.videos,
          totals: data.totals,
        });
      }
    } catch {
      // Handle gracefully
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCenter();
  }, []);

  const categories = useMemo(() => {
    if (!summary) return ['all'];
    const set = new Set<string>();
    for (const v of summary.videos) {
      if (v.category) set.add(v.category);
    }
    return ['all', ...Array.from(set)];
  }, [summary]);

  const filteredVideos = useMemo(() => {
    if (!summary) return [];
    const q = searchQuery.trim().toLowerCase();
    return summary.videos.filter((v) => {
      if (selectedCategory !== 'all' && v.category !== selectedCategory) return false;
      if (q) {
        const hay = [
          v.title,
          v.englishTitle,
          v.category,
          v.industry,
          v.standardRef,
          v.summary,
          v.transcript,
          ...v.relatedHelmetCompetencies,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [summary, selectedCategory, searchQuery]);

  const trafficBreakdown = useMemo(() => {
    const src = summary?.totals.trafficSources || {
      YouTube: 0,
      Spotify: 0,
      Facebook: 0,
      TikTok: 0,
      Telegram: 0,
      Direct: 0,
    };
    const entries = [
      { key: 'YouTube', label: 'YouTube → Safe Era', count: src.YouTube || 0, color: 'bg-rose-500' },
      { key: 'TikTok', label: 'TikTok → Safe Era', count: src.TikTok || 0, color: 'bg-cyan-500' },
      { key: 'Spotify', label: 'Spotify → Safe Era', count: src.Spotify || 0, color: 'bg-emerald-500' },
      { key: 'Facebook', label: 'Facebook → Safe Era', count: src.Facebook || 0, color: 'bg-sky-500' },
      { key: 'Telegram', label: 'Telegram → Safe Era', count: src.Telegram || 0, color: 'bg-indigo-500' },
      { key: 'Direct', label: 'Direct Platform', count: src.Direct || 0, color: 'bg-slate-400' },
    ];
    const maxVal = Math.max(1, ...entries.map((e) => e.count));
    return entries.map((e) => ({ ...e, pct: Math.round((e.count / maxVal) * 100) }));
  }, [summary]);

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="text-sm font-extrabold text-white tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            Safe Era Video Center
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              Platform
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/podcast')}
              className="hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              Podcast Hub
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              Safety News
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/risk-intelligence')}
              className="hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              Risk Intelligence
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/admin/video-studio')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white whitespace-nowrap cursor-pointer"
            >
              Video Studio
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {/* Hero Section */}
        <section
          data-testid="video-center-hero"
          className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
        >
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-400 font-semibold">
              <span>Multi-Channel HSE Video Ecosystem</span>
              <span aria-hidden="true">·</span>
              <span>Auto-Podcast RSS Extraction</span>
              <span aria-hidden="true">·</span>
              <span>Verified Competency Certificates</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight text-balance">
              Safe Era Video Intelligence &amp; Learning Ecosystem
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every uploaded safety training video automatically generates full transcripts, extracted podcast
              episodes, educational news articles, social teasers, competency quizzes, Helmet Stickers, and verifiable certificates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/podcast/rss.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Rss className="w-3.5 h-3.5 text-emerald-400" />
              <span>Podcast RSS Feed</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/admin/video-studio')}
              className="px-4 py-2.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Upload &amp; Process Video</span>
            </button>
          </div>
        </section>

        {/* Analytics KPI Strip */}
        <section data-testid="video-center-kpis" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            {
              label: 'Video Views',
              value: summary?.totals.videoViews ?? 0,
              icon: PlayCircle,
              accent: 'text-emerald-400',
            },
            {
              label: 'Podcast Plays',
              value: summary?.totals.podcastPlays ?? 0,
              icon: Headphones,
              accent: 'text-purple-400',
            },
            {
              label: 'Article Reads',
              value: summary?.totals.articleReads ?? 0,
              icon: BookOpen,
              accent: 'text-sky-400',
            },
            {
              label: 'Quiz Completions',
              value: summary?.totals.quizCompletions ?? 0,
              icon: CheckCircle2,
              accent: 'text-amber-400',
            },
            {
              label: 'Certificates Issued',
              value: summary?.totals.certificatesIssued ?? 0,
              icon: Award,
              accent: 'text-emerald-300',
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-400">{kpi.label}</span>
                  <Icon className={`w-4 h-4 ${kpi.accent}`} />
                </div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                  {loading ? '—' : kpi.value.toLocaleString()}
                </div>
              </div>
            );
          })}
        </section>

        {/* Multi-Channel Traffic Funnel Analytics */}
        <section
          data-testid="video-traffic-funnel"
          className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-extrabold text-white">
                Multi-Channel Traffic Funnel Into Safe Era
              </h2>
            </div>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {summary?.totals.totalVideos ?? 0} Active Video Learning Ecosystems
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {trafficBreakdown.map((item) => (
              <div key={item.key} className="rounded-xl bg-[#0B1120] border border-slate-800 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-200">{item.label}</span>
                  <span className="font-mono tabular-nums font-extrabold text-white">{item.count}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div className={`h-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Search & Category Filters */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[#0B5D4B] border-[#0B5D4B] text-white'
                    : 'bg-[#0F172A] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {cat === 'all' ? 'All Training Videos' : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search training videos"
              placeholder="Search videos, standards, skills..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0F172A] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </section>

        {/* Video Library Cards */}
        {loading ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Loading Safe Era Video Intelligence Center...
          </div>
        ) : filteredVideos.length === 0 ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            No training videos match the selected filter.
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVideos.map((vid) => (
              <article
                key={vid.videoId}
                data-testid="video-asset-card"
                className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 transition-colors"
              >
                <div>
                  <div className="relative aspect-video bg-slate-900 overflow-hidden">
                    <img
                      src={vid.thumbnailUrl}
                      alt={vid.englishTitle}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-slate-950/90 text-[11px] font-mono tabular-nums font-bold text-white border border-slate-700">
                      {vid.durationLabel}
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="text-[11px] font-semibold text-emerald-400 flex flex-wrap items-center gap-1.5">
                      <span>{vid.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{vid.industry}</span>
                      <span aria-hidden="true">·</span>
                      <span>{vid.standardRef}</span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-extrabold text-white leading-snug">
                        {vid.englishTitle}
                      </h3>
                      <p dir="rtl" className="text-xs font-semibold text-slate-300">
                        {vid.title}
                      </p>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                      {vid.summary}
                    </p>

                    <div className="pt-2 border-t border-slate-800/80 space-y-1.5 text-[11px] text-slate-300">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          Helmet Badge
                        </span>
                        <span className="font-mono font-bold text-slate-200">
                          {vid.learningSystem.completionBadge.badgeCode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 flex items-center gap-1">
                          <BarChart3 className="w-3.5 h-3.5 text-sky-400" />
                          Views · Quizzes · Certs
                        </span>
                        <span className="font-mono tabular-nums text-slate-200">
                          {vid.analytics.videoViews} · {vid.analytics.quizCompletions} ·{' '}
                          {vid.analytics.certificatesIssued}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/video/${vid.videoId}`)}
                    className="flex-1 px-4 py-2.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    <span>Watch Lesson &amp; Take Quiz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(vid.podcastIntegration.episodePath)}
                    title="Open Extracted Podcast Episode"
                    className="px-3 py-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Headphones className="w-3.5 h-3.5 text-purple-400" />
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
