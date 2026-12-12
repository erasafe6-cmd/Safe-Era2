import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Facebook,
  FileText,
  Globe,
  Layers,
  Megaphone,
  PlusCircle,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type { ContentType, PublishTarget, PublishedContentItem } from '../types/platform';

interface AdminContentCenterPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function AdminContentCenterPage({ user: _user, onNavigate }: AdminContentCenterPageProps) {
  const [items, setItems] = useState<PublishedContentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form state
  const [title, setTitle] = useState<string>('');
  const [contentType, setContentType] = useState<ContentType>('Standard Update');
  const [publishTarget, setPublishTarget] = useState<PublishTarget>('Both');
  const [summary, setSummary] = useState<string>('');
  const [contentBody, setContentBody] = useState<string>('');
  const [bannerTheme, setBannerTheme] = useState<string>('emerald');
  const [externalUrl, setExternalUrl] = useState<string>('');

  async function loadFeed() {
    setLoading(true);
    try {
      const res = await fetch('/api/content/feed');
      const data = (await res.json()) as { ok?: boolean; items?: PublishedContentItem[] };
      if (data.ok && Array.isArray(data.items)) {
        setItems(data.items);
      }
    } catch (err) {
      console.warn('Content feed load notice:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadFeed();
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!title.trim() || !summary.trim() || !contentBody.trim()) {
      setFeedback({ type: 'error', text: 'Please fill in title, summary, and content body.' });
      return;
    }

    setPublishing(true);
    try {
      const currentUser = _user;
      let token = '';
      if (currentUser) {
        token = await currentUser.getIdToken();
      }

      const res = await fetch('/api/content/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          title: title.trim(),
          contentType,
          publishTarget,
          summary: summary.trim(),
          contentBody: contentBody.trim(),
          bannerTheme,
          externalUrl: externalUrl.trim() || undefined,
          status: 'published',
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        item?: PublishedContentItem;
        fbResult?: { success: boolean; postId?: string; error?: string };
      };

      if (!res.ok || !data.ok) {
        throw new Error(data?.error || 'Failed to publish content.');
      }

      await loadFeed();
      setTitle('');
      setSummary('');
      setContentBody('');
      setExternalUrl('');
      setFeedback({
        type: 'success',
        text: `Successfully published "${data.item?.title}" to Platform Feed${
          data.item?.facebookPosted ? ' & Facebook Page (' + data.item.facebookPostId + ')' : ''
        }!`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to publish content.',
      });
    } finally {
      setPublishing(false);
    }
  }

  const totals = {
    views: items.reduce((acc, i) => acc + i.platformViews, 0),
    clicks: items.reduce((acc, i) => acc + i.platformClicks, 0),
    fbShares: items.reduce((acc, i) => acc + i.facebookEngagement.shares, 0),
    fbReactions: items.reduce((acc, i) => acc + i.facebookEngagement.reactions, 0),
  };

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/admin/jobs-monitor')}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Back to Admin Monitor"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-sm font-extrabold text-white">
                Admin Content Center &amp; Facebook Integration Hub
              </div>
              <div className="text-[11px] text-slate-400">
                Course, Podcast &amp; Safety Incident Publishing · Branded Banners · Meta Graph API
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-bold text-emerald-300 flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>View Public /news Feed</span>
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
                : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Analytics KPI Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Total Platform Views</div>
            <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
              {totals.views}
            </div>
          </div>
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Total Platform Clicks</div>
            <div className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums">
              {totals.clicks}
            </div>
          </div>
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Facebook Shares</div>
            <div className="text-2xl font-extrabold font-mono text-sky-400 tabular-nums">
              {totals.fbShares}
            </div>
          </div>
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Facebook Reactions</div>
            <div className="text-2xl font-extrabold font-mono text-amber-300 tabular-nums">
              {totals.fbReactions}
            </div>
          </div>
        </section>

        {/* Create Content & Branded Banner Generator Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Content Creation Form */}
          <div className="lg:col-span-7 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-4">
              <PlusCircle className="w-5 h-5 text-emerald-400" />
              <h2 className="text-sm font-extrabold text-white">Create &amp; Publish Content</h2>
            </div>

            <form onSubmit={handlePublish} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-300">Content Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. New ISO 45001 Internal Auditor Certification Cohort Live"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-300">Content Type</label>
                  <select
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value as ContentType)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Course">Course Announcement</option>
                    <option value="Podcast">Podcast Episode</option>
                    <option value="News">Platform News</option>
                    <option value="Safety Incident">Safety Incident Alert</option>
                    <option value="Standard Update">Standard Update (ISO 45001/OSHA)</option>
                    <option value="Safety Alert">Urgent Safety Alert</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-300">Publish Target</label>
                  <select
                    value={publishTarget}
                    onChange={(e) => setPublishTarget(e.target.value as PublishTarget)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Both">Both (Platform Feed &amp; Facebook Page)</option>
                    <option value="Platform Feed">Platform Feed Only</option>
                    <option value="Facebook Page">Facebook Page Only</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300">Short Summary (Preview Card)</label>
                <textarea
                  required
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Brief 1-2 sentence overview for platform news feed and Facebook caption..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300">Full Content Body</label>
                <textarea
                  required
                  rows={5}
                  value={contentBody}
                  onChange={(e) => setContentBody(e.target.value)}
                  placeholder="Full article, course details, incident breakdown, or standard requirements..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-300">Branded Banner Theme</label>
                  <select
                    value={bannerTheme}
                    onChange={(e) => setBannerTheme(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="emerald">Emerald Safety Green</option>
                    <option value="amber">Amber Compliance Gold</option>
                    <option value="navy">Navy Enterprise Slate</option>
                    <option value="crimson">Crimson Emergency Alert</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-300">External / Action URL (Optional)</label>
                  <input
                    type="text"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://safe-era.com/... or /#catalog"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={publishing}
                className="w-full py-3 px-4 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 text-xs font-extrabold text-white flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Megaphone className={`w-4 h-4 ${publishing ? 'animate-bounce' : ''}`} />
                <span>{publishing ? 'Publishing & Broadcasting...' : 'Publish Content & Sync Facebook'}</span>
              </button>
            </form>
          </div>

          {/* Right: Automatic Branded Banner Generator Preview */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Automatic Branded Banner Preview</span>
                </div>
                <span className="text-[10px] font-mono uppercase bg-slate-800 px-2 py-0.5 rounded text-emerald-300">
                  Safe Era Studio
                </span>
              </div>

              {/* Dynamic Banner Card */}
              <div
                className={`rounded-xl p-6 text-white space-y-4 shadow-xl border ${
                  bannerTheme === 'emerald'
                    ? 'bg-gradient-to-br from-[#0B3D30] via-[#0F2420] to-[#0B1120] border-emerald-500/40'
                    : bannerTheme === 'amber'
                      ? 'bg-gradient-to-br from-[#4D3809] via-[#2A1F05] to-[#0B1120] border-amber-500/40'
                      : bannerTheme === 'crimson'
                        ? 'bg-gradient-to-br from-[#4D0D15] via-[#24060B] to-[#0B1120] border-rose-500/40'
                        : 'bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#0B1120] border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-extrabold uppercase tracking-widest text-emerald-400 inline-flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    {contentType}
                  </span>
                  <span className="font-mono text-slate-300">Safe Era Official</span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg font-extrabold leading-snug">
                    {title.trim() || 'Your Safety Announcement Title Appears Here...'}
                  </h3>
                  <p className="text-xs text-slate-300 line-clamp-3">
                    {summary.trim() || 'Provide a short summary to generate an engaging social and platform announcement banner.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-semibold text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Facebook className="w-3.5 h-3.5 text-sky-400" />
                    <span>Facebook &amp; Platform Feed Ready</span>
                  </span>
                  <span className="text-amber-300">safe-era.com</span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Safe Era automatically generates high-impact announcement graphics and Meta Graph API payloads optimized for mobile feeds and professional engagement.
              </p>
            </div>
          </div>
        </section>

        {/* Published Content Feed & Analytics Management Table */}
        <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Published Content &amp; Engagement Analytics</span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Track views, platform clicks, Facebook shares, and Meta Page publishing status.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadFeed()}
              className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Feed</span>
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-400">Loading published content...</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">No content published yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-2.5 pr-3 font-semibold">Title &amp; Type</th>
                    <th className="py-2.5 pr-3 font-semibold">Publish Target</th>
                    <th className="py-2.5 pr-3 font-semibold">Facebook Status</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Views</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">Clicks</th>
                    <th className="py-2.5 pr-3 font-semibold text-right">FB Shares</th>
                    <th className="py-2.5 font-semibold text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {items.map((item) => (
                    <tr key={item.contentId} className="hover:bg-slate-900/50">
                      <td className="py-3 pr-3 space-y-0.5">
                        <div className="font-extrabold text-white line-clamp-1">{item.title}</div>
                        <div className="text-[10px] text-emerald-400 font-semibold">{item.contentType}</div>
                      </td>
                      <td className="py-3 pr-3 text-slate-300 font-medium whitespace-nowrap">
                        {item.publishTarget}
                      </td>
                      <td className="py-3 pr-3">
                        {item.facebookPosted ? (
                          <span className="inline-flex items-center gap-1 text-sky-400 font-semibold text-[11px]">
                            <Facebook className="w-3.5 h-3.5" />
                            <span>Synced ({item.facebookPostId || 'Published'})</span>
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">Platform Only</span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-white">
                        {item.platformViews}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-emerald-300">
                        {item.platformClicks}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-sky-300">
                        {item.facebookEngagement.shares}
                      </td>
                      <td className="py-3 text-right font-mono text-slate-400 text-[11px] whitespace-nowrap">
                        {String(item.createdAt || '').slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
