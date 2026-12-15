import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Copy,
  ExternalLink,
  Headphones,
  Pause,
  Play,
  Rss,
  Search,
  Volume2,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type { PodcastEpisodeRecord, PodcastHubSummary } from '../types/platform';

interface PodcastHubPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function PodcastHubPage({ user: _user, onNavigate }: PodcastHubPageProps) {
  const [hub, setHub] = useState<PodcastHubSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'free_podcast' | 'paid_podcast'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeAudioEpId, setActiveAudioEpId] = useState<string | null>(null);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [generatingAudioId, setGeneratingAudioId] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [copiedRss, setCopiedRss] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function loadHub() {
    setLoading(true);
    try {
      const res = await fetch('/api/podcasts/hub');
      const data = (await res.json()) as { ok?: boolean } & Partial<PodcastHubSummary>;
      if (data.ok && data.show && data.episodes && data.stats) {
        setHub({
          show: data.show,
          episodes: data.episodes,
          stats: data.stats,
        });
      }
    } catch {
      // Ignore network load errors gracefully
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadHub();
  }, []);

  const filteredEpisodes = useMemo(() => {
    if (!hub) return [];
    const q = searchQuery.trim().toLowerCase();
    return hub.episodes.filter((ep) => {
      if (categoryFilter !== 'all' && ep.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay = [
          ep.title,
          ep.englishTitle,
          ep.summary,
          ep.summaryEn,
          ep.standardRef,
          ep.host,
          ...ep.keywords,
          ...ep.relatedCourses.map((c) => c.title),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [hub, categoryFilter, searchQuery]);

  async function handleCopyRssUrl() {
    const rssFull = `${window.location.origin}/podcast/rss.xml`;
    try {
      await navigator.clipboard.writeText(rssFull);
      setCopiedRss(true);
      setTimeout(() => setCopiedRss(false), 2500);
    } catch {
      setAudioNotice(`Master RSS URL: ${rssFull}`);
    }
  }

  async function handleToggleEpisodeAudio(ep: PodcastEpisodeRecord) {
    setAudioNotice(null);
    if (activeAudioEpId === ep.episodeId && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        await audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
      return;
    }

    setGeneratingAudioId(ep.episodeId);
    try {
      let resolvedUrl = ep.audioUrl;
      if (resolvedUrl.startsWith('/media/audio/')) {
        const headRes = await fetch(resolvedUrl, { method: 'HEAD' });
        if (!headRes.ok) {
          const genRes = await fetch('/api/podcast/generate-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              episodeId: ep.episodeId,
              title: ep.title,
              script: ep.transcript,
              description: ep.summary,
              categoryLabel: ep.categoryLabel,
            }),
          });
          const genData = (await genRes.json()) as { audioUrl?: string; error?: string };
          if (!genRes.ok || !genData.audioUrl) {
            throw new Error(genData.error || 'Audio generation unavailable right now.');
          }
          resolvedUrl = genData.audioUrl;
        }
      }
      setActiveAudioEpId(ep.episodeId);
      setActiveAudioUrl(resolvedUrl);
      setIsPlaying(true);
      void fetch(`/api/podcasts/episodes/${encodeURIComponent(ep.episodeId)}/play`, {
        method: 'POST',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to stream episode audio.';
      setAudioNotice(
        msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')
          ? 'Gemini TTS quota reached (429 RESOURCE_EXHAUSTED). Full transcript and episode briefing remain available on the episode page.'
          : msg,
      );
    } finally {
      setGeneratingAudioId(null);
    }
  }

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="text-sm font-extrabold text-white tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
          >
            Safe Era Podcast Hub
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Platform
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Safety News
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/risk-intelligence')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Risk Intelligence
            </button>
            <a
              href="/podcast/rss.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 text-emerald-300"
            >
              RSS Feed
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/admin/podcast')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Podcast Studio
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8 flex-1">
        {audioNotice && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 font-semibold">
            {audioNotice}
          </div>
        )}

        {/* Editorial Show Hero */}
        <section
          data-testid="podcast-hub-hero"
          className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
        >
          <div className="lg:col-span-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-400 font-semibold">
                <span>Master Distribution Source</span>
                <span aria-hidden="true">·</span>
                <span>{hub?.show.author || 'Eng. Tarek El-Menshawy'}</span>
                <span aria-hidden="true">·</span>
                <span>Arabic &amp; English HSE Leadership</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white text-balance leading-tight">
                Safe Era Safety Leadership Podcast &amp; Master RSS Hub
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                {hub?.show.description ||
                  'Master occupational safety podcast network connecting field episodes, full searchable transcripts, related certifications, Helmet Safety Stickers, and interactive assessments.'}
              </p>
            </div>

            {/* RSS Feed & Directory Distribution Strip */}
            <div className="space-y-3 border-t border-slate-800 pt-5">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/podcast/rss.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="master-rss-link"
                  className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Rss className="w-3.5 h-3.5" />
                  <span>Open /podcast/rss.xml</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyRssUrl()}
                  className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{copiedRss ? 'RSS URL Copied' : 'Copy Master RSS URL'}</span>
                </button>
              </div>
              <div className="text-xs text-slate-400">
                RSS 2.0 + iTunes + Podcast 2.0 compatible with:{' '}
                <span className="text-slate-200 font-semibold">
                  {(
                    hub?.show.compatibleDirectories || [
                      'Spotify',
                      'Apple Podcasts',
                      'Amazon Music',
                      'YouTube Podcasts',
                      'Podcast Index',
                    ]
                  ).join(' · ')}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 flex items-center justify-center">
            <div className="w-full max-w-[290px] aspect-square rounded-xl overflow-hidden border border-slate-700 bg-slate-900 flex items-center justify-center relative">
              <img
                src="/media/podcast-cover.jpg"
                alt="Safe Era Safety Leadership Podcast Artwork"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover block"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column KPI Strip */}
        {hub && (
          <section
            data-testid="podcast-hub-kpis"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-xs text-slate-400">Published Episodes</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                {hub.stats.totalEpisodes}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-xs text-slate-400">RSS Feed Entries</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-400">
                {hub.stats.rssItemsCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-xs text-slate-400">Linked Safe Era Courses</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-sky-400">
                {hub.stats.linkedCoursesCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-xs text-slate-400">Cumulative Listens</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-amber-300">
                {hub.stats.totalPlays}
              </div>
            </div>
          </section>
        )}

        {/* Active Audio Player Bar (when listening) */}
        {activeAudioUrl && activeAudioEpId && (
          <section
            data-testid="podcast-audio-player-bar"
            className="rounded-xl bg-[#0F172A] border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Volume2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-emerald-400">Now Playing</div>
                <div className="text-sm font-bold text-white truncate">
                  {hub?.episodes.find((e) => e.episodeId === activeAudioEpId)?.title || activeAudioEpId}
                </div>
              </div>
            </div>
            <audio
              ref={audioRef}
              src={activeAudioUrl}
              controls
              autoPlay
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              className="w-full sm:w-80 h-9"
            />
          </section>
        )}

        {/* Filter & Search Bar */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#0F172A] border border-slate-800 rounded-lg w-fit">
            {[
              { id: 'all', label: 'All Episodes' },
              { id: 'free_podcast', label: 'Why Safety (Season 1)' },
              { id: 'paid_podcast', label: 'Career Gateway (Season 2)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id as typeof categoryFilter)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === tab.id
                    ? 'bg-[#0B5D4B] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              aria-label="Search podcast episodes"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search episode, standard, course..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#0F172A] border border-slate-700 text-xs text-white"
            />
          </div>
        </section>

        {/* Episodes Grid */}
        {loading ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Loading Master Safe Era Podcast Episodes...
          </div>
        ) : filteredEpisodes.length === 0 ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-300">
              No podcast episodes match your filter criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] text-xs font-bold text-white cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredEpisodes.map((ep) => {
              const isActive = activeAudioEpId === ep.episodeId && isPlaying;
              return (
                <article
                  key={ep.episodeId}
                  data-testid="podcast-episode-card"
                  className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                      <span className="text-emerald-400 font-semibold">
                        S{ep.seasonNumber} · E{ep.episodeNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ep.durationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ep.standardRef}</span>
                    </div>

                    <div className="space-y-1">
                      <h2 className="text-lg font-extrabold text-white text-balance">
                        {ep.englishTitle}
                      </h2>
                      <div dir="rtl" className="text-sm font-bold text-emerald-300">
                        {ep.title}
                      </div>
                    </div>

                    <p dir="rtl" className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                      {ep.summary}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800 text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                        <span>{ep.relatedCourses.length} Related Courses</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                        <span>
                          {ep.relatedStickers.map((s) => s.code).join(', ') || 'GS-01'} Sticker
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <Headphones className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{ep.playsCount} plays</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={generatingAudioId === ep.episodeId}
                      onClick={() => void handleToggleEpisodeAudio(ep)}
                      className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {isActive ? (
                        <Pause className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Play className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                      <span>
                        {generatingAudioId === ep.episodeId
                          ? 'Preparing Audio...'
                          : isActive
                            ? 'Pause Audio'
                            : 'Play Episode'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate(`/podcast/${ep.episodeId}`)}
                      className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Episode Page &amp; Transcript</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
