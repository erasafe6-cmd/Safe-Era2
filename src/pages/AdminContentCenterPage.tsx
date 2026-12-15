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
import type {
  ContentType,
  FacebookConnectionAuditResult,
  FacebookLiveTestResult,
  PublishTarget,
  PublishedContentItem,
} from '../types/platform';

interface ModuleSourceItem {
  id: string;
  contentType: ContentType;
  title: string;
  summary: string;
  contentBody: string;
  externalUrl: string;
  bannerTheme: string;
}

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

  // Facebook Connection Audit State
  const [audit, setAudit] = useState<FacebookConnectionAuditResult | null>(null);
  const [checkingAudit, setCheckingAudit] = useState<boolean>(false);
  const [liveTestResult, setLiveTestResult] = useState<FacebookLiveTestResult | null>(null);
  const [runningLiveTest, setRunningLiveTest] = useState<boolean>(false);
  const [syncingEngagement, setSyncingEngagement] = useState<boolean>(false);

  // Connected Module Sources (Courses, Podcasts, Safety Incidents, Standards)
  const [moduleSources, setModuleSources] = useState<{
    courses: ModuleSourceItem[];
    podcasts: ModuleSourceItem[];
    incidents: ModuleSourceItem[];
    standards: ModuleSourceItem[];
  } | null>(null);
  const [activeSourceTab, setActiveSourceTab] = useState<'courses' | 'podcasts' | 'incidents' | 'standards'>('courses');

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

  async function loadAudit() {
    setCheckingAudit(true);
    try {
      const res = await fetch('/api/content/facebook-audit');
      const data = (await res.json()) as { ok?: boolean; audit?: FacebookConnectionAuditResult };
      if (data.ok && data.audit) {
        setAudit(data.audit);
      }
    } catch (err) {
      console.warn('Facebook audit notice:', err);
    } finally {
      setCheckingAudit(false);
    }
  }

  async function loadModuleSources() {
    try {
      const res = await fetch('/api/content/module-sources');
      const data = (await res.json()) as {
        ok?: boolean;
        sources?: {
          courses: ModuleSourceItem[];
          podcasts: ModuleSourceItem[];
          incidents: ModuleSourceItem[];
          standards: ModuleSourceItem[];
        };
      };
      if (data.ok && data.sources) {
        setModuleSources(data.sources);
      }
    } catch {
      // Optional source discovery
    }
  }

  async function handleRunLiveTest() {
    setRunningLiveTest(true);
    setLiveTestResult(null);
    try {
      let token = '';
      if (_user) {
        token = await _user.getIdToken();
      }
      const res = await fetch('/api/content/facebook-live-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = (await res.json()) as FacebookLiveTestResult;
      setLiveTestResult(data);
    } catch (err) {
      setLiveTestResult({
        ok: false,
        outputStatus: 'Blocking Issue Report',
        publishingStatus: 'Blocked',
        facebookConnectionStatus: 'Network Error',
        simulationModeStatus: 'Disabled',
        livePublishingStatus: 'Failed',
        verifiedCreation: false,
        deletedAfterVerification: false,
        error: err instanceof Error ? err.message : 'Unable to execute live test.',
      });
    } finally {
      setRunningLiveTest(false);
    }
  }

  async function handleSyncEngagement() {
    setSyncingEngagement(true);
    try {
      let token = '';
      if (_user) {
        token = await _user.getIdToken();
      }
      const res = await fetch('/api/content/sync-engagement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = (await res.json()) as { ok?: boolean; syncedCount?: number; items?: PublishedContentItem[]; error?: string };
      if (data.items) {
        setItems(data.items);
      }
      setFeedback({
        type: data.ok ? 'success' : 'error',
        text: data.ok
          ? `Synced live Meta Graph API engagement for ${data.syncedCount ?? 0} post(s).`
          : data.error || 'Facebook metrics sync unavailable until credentials are configured.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Engagement sync failed.',
      });
    } finally {
      setSyncingEngagement(false);
    }
  }

  function applyModuleSource(src: ModuleSourceItem) {
    setTitle(src.title);
    setContentType(src.contentType);
    setSummary(src.summary);
    setContentBody(src.contentBody);
    setExternalUrl(src.externalUrl);
    setBannerTheme(src.bannerTheme);
    setPublishTarget('Both');
    setFeedback({
      type: 'success',
      text: `Loaded ${src.contentType} announcement "${src.title}" from connected platform module. Ready to publish.`,
    });
  }

  useEffect(() => {
    void loadFeed();
    void loadAudit();
    void loadModuleSources();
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
      const targetLabel =
        data.item?.publishTarget === 'Facebook Only' || data.item?.publishTarget === 'Facebook Page'
          ? `Facebook Page (${data.item?.facebookPostId || 'synced'})`
          : data.item?.publishTarget === 'Platform Only' || data.item?.publishTarget === 'Platform Feed'
            ? 'Platform Feed'
            : `Platform Feed & Facebook Page (${data.item?.facebookPostId || 'synced'})`;

      setFeedback({
        type: 'success',
        text: `Successfully published "${data.item?.title}" to ${targetLabel}!`,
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

        {/* Facebook Publishing Connection Audit Strip */}
        <section
          data-testid="facebook-connection-audit-card"
          className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
                <Facebook className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-white">Facebook Publishing Connection Audit</h2>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider border ${
                      audit?.mode === 'Live Publishing Mode'
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {audit?.mode || 'Checking Mode...'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Verify Meta Graph API credentials, live token connectivity, and simulation status.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={checkingAudit}
                onClick={() => void loadAudit()}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingAudit ? 'animate-spin' : ''}`} />
                <span>{checkingAudit ? 'Checking...' : 'Run Connection Test'}</span>
              </button>
              <button
                type="button"
                disabled={runningLiveTest}
                onClick={() => void handleRunLiveTest()}
                className="px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-bold text-sky-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{runningLiveTest ? 'Testing Live Post...' : 'Run Live Private Post Test'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              {
                key: 'FACEBOOK_PAGE_ID',
                cred: audit?.credentials?.FACEBOOK_PAGE_ID,
                detail: audit?.credentials?.FACEBOOK_PAGE_ID?.maskedValue,
              },
              {
                key: 'FACEBOOK_PAGE_ACCESS_TOKEN',
                cred: audit?.credentials?.FACEBOOK_PAGE_ACCESS_TOKEN,
                detail: audit?.credentials?.FACEBOOK_PAGE_ACCESS_TOKEN?.present ? 'Configured (Server Only)' : undefined,
              },
              {
                key: 'META_APP_ID',
                cred: audit?.credentials?.META_APP_ID,
                detail: audit?.credentials?.META_APP_ID?.maskedValue,
              },
              {
                key: 'META_APP_SECRET',
                cred: audit?.credentials?.META_APP_SECRET,
                detail: audit?.credentials?.META_APP_SECRET?.present ? 'Configured (Server Only)' : undefined,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 space-y-1"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono text-slate-400">{item.key}</span>
                  <span
                    className={`font-bold ${
                      item.cred?.present ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {item.cred?.present ? 'PRESENT' : 'MISSING'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  {item.detail || 'Not configured in server secrets'}
                </div>
              </div>
            ))}
          </div>

          {/* Connection & Simulation Disabled Status Summary */}
          <div className="rounded-xl bg-slate-950/50 border border-slate-800 p-3.5 space-y-2 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pb-2 border-b border-slate-800/80">
              <div>
                <span className="text-slate-500">Publishing Status:</span>{' '}
                <span className={audit?.publishingStatus === 'Ready' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                  {audit?.publishingStatus || 'Checking...'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Connection:</span>{' '}
                <span className={audit?.facebookConnectionStatus === 'Connected' ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                  {audit?.facebookConnectionStatus || 'Checking...'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Simulation Mode:</span>{' '}
                <span className="text-sky-300 font-bold">{audit?.simulationModeStatus || 'Disabled'}</span>
              </div>
              <div>
                <span className="text-slate-500">Live Publishing:</span>{' '}
                <span className={audit?.livePublishingStatus === 'Active' ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                  {audit?.livePublishingStatus || 'Checking...'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-300">Connection Probe Result:</span>
              <span className="text-slate-400">{audit?.connectionTest?.message || 'Ready to probe'}</span>
            </div>

            {audit?.mode === 'Live Publishing Mode' && audit.connectionTest?.success && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-500">Page ID:</span>{' '}
                  <span className="font-mono text-white">{audit.connectionTest.pageId}</span>
                </div>
                <div>
                  <span className="text-slate-500">Page Name:</span>{' '}
                  <span className="text-white font-semibold">{audit.connectionTest.pageName}</span>
                </div>
                <div>
                  <span className="text-slate-500">Page Status:</span>{' '}
                  <span className="text-emerald-400 font-bold">{audit.connectionTest.publishingStatus}</span>
                </div>
                <div>
                  <span className="text-slate-500">Tasks:</span>{' '}
                  <span className="text-sky-300">{audit.connectionTest.pageTasks?.join(', ')}</span>
                </div>
              </div>
            )}

            {audit?.missingCredentials && audit.missingCredentials.length > 0 && (
              <div className="text-[11px] text-rose-300/90 pt-1">
                Blocking Issue: Missing server secrets{' '}
                <span className="font-mono text-rose-200">{audit.missingCredentials.join(', ')}</span>. Simulation Mode is disabled; real Meta credentials are required in server environment variables.
              </div>
            )}

            {liveTestResult && (
              <div
                className={`mt-2 rounded-lg border p-3 text-[11px] space-y-1 ${
                  liveTestResult.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                }`}
              >
                <div className="font-extrabold">
                  Live Test Output: {liveTestResult.outputStatus}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-mono text-[10px]">
                  <span>Publishing Status: {liveTestResult.publishingStatus}</span>
                  <span>Connection: {liveTestResult.facebookConnectionStatus}</span>
                  <span>Simulation Mode: {liveTestResult.simulationModeStatus}</span>
                  <span>Live Publishing: {liveTestResult.livePublishingStatus}</span>
                  <span>FB Post ID: {liveTestResult.facebookPostId || 'N/A'}</span>
                  <span>Cleanup Deleted: {String(liveTestResult.deletedAfterVerification)}</span>
                </div>
                {liveTestResult.error && <div>Reason: {liveTestResult.error}</div>}
              </div>
            )}
          </div>
        </section>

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

        {/* Connected Platform Modules Quick-Load Bar */}
        {moduleSources && (
          <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-extrabold text-white uppercase tracking-wider">
                  Connected Platform Publishing Channels
                </h2>
                <p className="text-[11px] text-slate-400">
                  1-click load announcements from Courses, Podcasts, Safety Incidents, and Standards Updates.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {(
                  [
                    { key: 'courses', label: `Courses (${moduleSources.courses.length})` },
                    { key: 'podcasts', label: `Podcasts (${moduleSources.podcasts.length})` },
                    { key: 'incidents', label: `Safety Incidents (${moduleSources.incidents.length})` },
                    { key: 'standards', label: `Standards (${moduleSources.standards.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveSourceTab(tab.key)}
                    className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                      activeSourceTab === tab.key
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(moduleSources[activeSourceTab] || []).slice(0, 3).map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => applyModuleSource(src)}
                  className="text-left p-3 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 transition-colors cursor-pointer space-y-1"
                >
                  <div className="text-[10px] font-bold text-emerald-400 uppercase">{src.contentType}</div>
                  <div className="text-xs font-bold text-white line-clamp-1">{src.title}</div>
                  <div className="text-[11px] text-slate-400 line-clamp-1">{src.summary}</div>
                </button>
              ))}
            </div>
          </section>
        )}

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
                    <option value="Both">Both (Platform + Facebook)</option>
                    <option value="Facebook Only">Facebook Only</option>
                    <option value="Platform Only">Platform Only</option>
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
                    {publishTarget === 'Facebook Only' || publishTarget === 'Facebook Page' ? (
                      <>
                        <Facebook className="w-3.5 h-3.5 text-sky-400" />
                        <span>Facebook Only Broadcast Ready</span>
                      </>
                    ) : publishTarget === 'Platform Only' || publishTarget === 'Platform Feed' ? (
                      <>
                        <Globe className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Platform Feed Ready</span>
                      </>
                    ) : (
                      <>
                        <Facebook className="w-3.5 h-3.5 text-sky-400" />
                        <span>Facebook &amp; Platform Feed Ready</span>
                      </>
                    )}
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
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={syncingEngagement}
                onClick={() => void handleSyncEngagement()}
                className="px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-bold text-sky-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{syncingEngagement ? 'Syncing FB...' : 'Sync Live FB Metrics'}</span>
              </button>
              <button
                type="button"
                onClick={() => void loadFeed()}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Feed</span>
              </button>
            </div>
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
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.publishTarget === 'Facebook Only' || item.publishTarget === 'Facebook Page'
                              ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                              : item.publishTarget === 'Platform Only' || item.publishTarget === 'Platform Feed'
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                          }`}
                        >
                          {item.publishTarget}
                        </span>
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
