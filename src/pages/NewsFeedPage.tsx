import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  ExternalLink,
  Facebook,
  FileText,
  Globe,
  Headphones,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type { ContentType, PublishedContentItem } from '../types/platform';
import { type User } from '../lib/firebase';

interface NewsFeedPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function NewsFeedPage({ user: _user, onNavigate }: NewsFeedPageProps) {
  const [items, setItems] = useState<PublishedContentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeItem, setActiveItem] = useState<PublishedContentItem | null>(null);

  async function loadFeed() {
    setLoading(true);
    try {
      const res = await fetch('/api/content/feed');
      const data = (await res.json()) as { ok?: boolean; items?: PublishedContentItem[] };
      if (data.ok && Array.isArray(data.items)) {
        setItems(
          data.items.filter(
            (i) =>
              i.status === 'published' &&
              i.publishTarget !== 'Facebook Page' &&
              i.publishTarget !== 'Facebook Only',
          ),
        );
      }
    } catch (err) {
      console.warn('News feed load notice:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadFeed();
  }, []);

  async function handleInteract(item: PublishedContentItem, type: 'view' | 'click') {
    try {
      await fetch('/api/content/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentId: item.contentId, type }),
      });
    } catch {
      // Ignore interaction error
    }
  }

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedType !== 'all' && item.contentType !== selectedType) return false;
      if (q) {
        const hay = [item.title, item.summary, item.contentBody, item.contentType].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedType, searchTerm]);

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3 text-left cursor-pointer shrink-0"
          >
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-9 h-9 rounded-lg object-cover border border-amber-400/30"
            />
            <div>
              <div className="text-sm font-extrabold text-white leading-tight">
                Safe Era News &amp; Safety Bulletins
              </div>
              <div className="text-[11px] text-slate-400 leading-tight">
                Courses · Podcasts · Safety Incidents · ISO 45001 Standards Updates
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/jobs')}
              className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              HSE Jobs Board
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/content-center')}
              className="px-3.5 py-2 rounded-lg border border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Admin Content Center</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6 flex-1">
        {activeItem ? (
          /* Article / Content Detail View */
          <section className="space-y-6 max-w-4xl mx-auto">
            <button
              type="button"
              onClick={() => setActiveItem(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to News &amp; Bulletins Feed</span>
            </button>

            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-8 space-y-6 shadow-2xl">
              <div className="space-y-3 border-b border-slate-800 pb-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="text-emerald-300 px-2.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/30">
                    {activeItem.contentType}
                  </span>
                  <span className="text-slate-400 font-mono inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {String(activeItem.createdAt || '').slice(0, 10)}
                  </span>
                  {activeItem.facebookPosted && (
                    <span className="text-sky-400 inline-flex items-center gap-1">
                      <Facebook className="w-3.5 h-3.5" />
                      <span>Facebook Synced</span>
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
                  {activeItem.title}
                </h1>

                <p className="text-sm font-semibold text-slate-300 leading-relaxed">
                  {activeItem.summary}
                </p>
              </div>

              {/* Branded Banner Display */}
              <div
                className={`rounded-xl p-8 text-white space-y-3 ${
                  activeItem.bannerTheme === 'emerald'
                    ? 'bg-gradient-to-br from-[#0B3D30] to-[#0F2420]'
                    : activeItem.bannerTheme === 'amber'
                      ? 'bg-gradient-to-br from-[#4D3809] to-[#2A1F05]'
                      : activeItem.bannerTheme === 'crimson'
                        ? 'bg-gradient-to-br from-[#4D0D15] to-[#24060B]'
                        : 'bg-gradient-to-br from-[#1E293B] to-[#0F172A]'
                }`}
              >
                <div className="text-[11px] font-mono text-emerald-300 uppercase tracking-widest">
                  Safe Era Branded Advisory
                </div>
                <div className="text-xl font-extrabold">{activeItem.title}</div>
                <div className="text-xs text-slate-300">Published by Safe Era Safety Leadership</div>
              </div>

              <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line space-y-4">
                {activeItem.contentBody}
              </div>

              {activeItem.externalUrl && (
                <div className="pt-4 border-t border-slate-800">
                  <a
                    href={activeItem.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => void handleInteract(activeItem, 'click')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-extrabold text-white transition-colors"
                  >
                    <span>Access Resource / Portal</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              )}
            </div>
          </section>
        ) : (
          /* News Feed Grid & Filters */
          <>
            <section className="rounded-2xl bg-gradient-to-br from-[#0F2420] via-[#0F172A] to-[#0B1120] border border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Safe Era Content Publishing &amp; Safety Intelligence Feed</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Official Courses, Podcasts, Incidents &amp; Standards
                </h1>
                <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                  Stay updated with verified regulatory standards, incident alerts, masterclasses, and safety leadership podcasts across Egypt and the Gulf.
                </p>
              </div>

              <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-5 py-4 shrink-0 space-y-1">
                <div className="text-[11px] text-slate-400">Total Published Bulletins</div>
                <div className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums">
                  {items.length}
                </div>
              </div>
            </section>

            {/* Filter Tabs & Search */}
            <section className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: 'All Updates' },
                  { id: 'Course', label: 'Courses' },
                  { id: 'Podcast', label: 'Podcasts' },
                  { id: 'News', label: 'News' },
                  { id: 'Safety Incident', label: 'Safety Incidents' },
                  { id: 'Standard Update', label: 'Standards' },
                  { id: 'Safety Alert', label: 'Safety Alerts' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSelectedType(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      selectedType === tab.id
                        ? 'bg-[#0B5D4B] text-white'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  aria-label="Search news feed"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search courses, podcasts, ISO 45001 standards, safety incidents..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </section>

            {/* Feed Cards Grid */}
            {loading ? (
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
                Loading official Safe Era news feed...
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
                No matching published bulletins found.
              </div>
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredItems.map((item) => {
                  const typeIcon =
                    item.contentType === 'Course' ? (
                      <BookOpen className="w-4 h-4 text-emerald-400" />
                    ) : item.contentType === 'Podcast' ? (
                      <Headphones className="w-4 h-4 text-amber-400" />
                    ) : item.contentType === 'Safety Alert' || item.contentType === 'Safety Incident' ? (
                      <ShieldAlert className="w-4 h-4 text-rose-400" />
                    ) : (
                      <TrendingUp className="w-4 h-4 text-sky-400" />
                    );

                  return (
                    <article
                      key={item.contentId}
                      className="rounded-2xl bg-[#0F172A] border border-slate-800 hover:border-emerald-500/40 p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
                      onClick={() => {
                        setActiveItem(item);
                        void handleInteract(item, 'view');
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                            {typeIcon}
                            <span>{item.contentType}</span>
                          </span>
                          <span className="font-mono text-slate-400 text-[11px]">
                            {String(item.createdAt || '').slice(0, 10)}
                          </span>
                        </div>

                        <h2 className="text-base font-extrabold text-white line-clamp-2">
                          {item.title}
                        </h2>

                        <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                          {item.summary}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="text-emerald-400 font-bold hover:underline">
                          Read Full Bulletin &rarr;
                        </span>
                        {item.facebookPosted && (
                          <span className="inline-flex items-center gap-1 text-sky-400">
                            <Facebook className="w-3 h-3" />
                            <span>Synced</span>
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
