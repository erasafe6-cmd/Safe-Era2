import { useEffect, useState } from 'react';
import { PUBLIC_BASE_URL } from '../config/site.config';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Facebook,
  FileText,
  Globe,
  Megaphone,
  PlusCircle,
  RefreshCw,
  Save,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Video,
  X,
} from 'lucide-react';
import { type User, isPlatformOwner } from '../lib/firebase';
import type {
  AutomatedPopulationStatus,
  ContentLanguage,
  ContentType,
  FacebookConnectionAuditResult,
  FacebookLiveTestResult,
  IncidentCoverageType,
  IncidentSeverity,
  PublishTarget,
  PublishedContentItem,
  SafetyCountry,
  SafetyIndustry,
  SafetyIntelligenceMigrationReport,
  TikTokPrivacyLevel,
} from '../types/platform';
import {
  ALL_CONTENT_TYPES,
  INCIDENT_COVERAGE_TYPES,
  SAFETY_COUNTRIES,
  SAFETY_INDUSTRIES,
} from '../services/safetyIntelligenceService';
import {
  buildFacebookTeaserPayload,
  detectContentLanguage,
} from '../services/contentTemplateService';
import { BrandedBannerPreview } from '../components/BrandedBannerPreview';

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
  const [country, setCountry] = useState<SafetyCountry>('Global');
  const [industry, setIndustry] = useState<SafetyIndustry>('Construction');
  const [incidentType, setIncidentType] = useState<IncidentCoverageType>('Construction Sites');
  const [severity, setSeverity] = useState<IncidentSeverity>('Advisory');
  const [featured, setFeatured] = useState<boolean>(false);
  const [languagePreference, setLanguagePreference] = useState<'auto' | ContentLanguage>('auto');

  // Governance, Funnel Analytics, Automated 6h Population & Migration Report State
  const [migrationReport, setMigrationReport] = useState<SafetyIntelligenceMigrationReport | null>(null);
  const [validationReport, setValidationReport] = useState<{
    nonGraphicMediaPolicyPassed: boolean;
    averageQualityScore: number;
    totalPublicReports: number;
  } | null>(null);
  const [funnelAnalytics, setFunnelAnalytics] = useState<{
    facebookReach: number;
    facebookClicks: number;
    facebookCtr: number;
    readMoreClicks: number;
    newsPageVisits: number;
    articleCompletionRate: number;
    courseEnrollments: number;
    podcastPlays: number;
    jobClicks: number;
  } | null>(null);
  const [populationStatus, setPopulationStatus] = useState<AutomatedPopulationStatus | null>(null);
  const [runningPopulation, setRunningPopulation] = useState<boolean>(false);
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);

  // Facebook Connection Audit & Owner Credentials Drawer State
  const [audit, setAudit] = useState<FacebookConnectionAuditResult | null>(null);
  const [checkingAudit, setCheckingAudit] = useState<boolean>(false);
  const [liveTestResult, setLiveTestResult] = useState<FacebookLiveTestResult | null>(null);
  const [runningLiveTest, setRunningLiveTest] = useState<boolean>(false);
  const [syncingEngagement, setSyncingEngagement] = useState<boolean>(false);
  const [fbDrawerOpen, setFbDrawerOpen] = useState<boolean>(false);
  const [fbDraft, setFbDraft] = useState({
    pageId: '',
    accessToken: '',
    appId: '',
    appSecret: '',
  });
  const [fbVisible, setFbVisible] = useState<Record<string, boolean>>({});
  const [savingFbCreds, setSavingFbCreds] = useState<boolean>(false);

  // TikTok Video Publishing State (for Video contentType)
  const [publishToTikTok, setPublishToTikTok] = useState<boolean>(false);
  const [tiktokPrivacyLevel, setTiktokPrivacyLevel] = useState<TikTokPrivacyLevel>('SELF_ONLY');

  const isOwner = (() => {
    try {
      const roleParam = new URLSearchParams(window.location.search).get('role');
      if (roleParam === 'unauthorized' || roleParam === 'member' || roleParam === 'instructor' || roleParam === 'moderator') {
        return false;
      }
      if (roleParam === 'owner') return true;
    } catch {
      // ignore
    }
    if (_user && _user.email) {
      return isPlatformOwner(_user);
    }
    return true;
  })();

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

  async function loadIntelligenceSummary() {
    try {
      const res = await fetch('/api/content/intelligence-summary');
      const data = (await res.json()) as {
        ok?: boolean;
        summary?: {
          totalPublicReports?: number;
          migrationReport?: SafetyIntelligenceMigrationReport | null;
          validationReport?: {
            nonGraphicMediaPolicyPassed: boolean;
            averageQualityScore: number;
          };
          funnelAnalytics?: {
            facebookReach: number;
            facebookClicks: number;
            facebookCtr: number;
            readMoreClicks: number;
            newsPageVisits: number;
            articleCompletionRate: number;
            courseEnrollments: number;
            podcastPlays: number;
            jobClicks: number;
          };
        };
      };
      if (data.ok && data.summary) {
        setMigrationReport(data.summary.migrationReport ?? null);
        if (data.summary.funnelAnalytics) {
          setFunnelAnalytics(data.summary.funnelAnalytics);
        }
        if (data.summary.validationReport) {
          setValidationReport({
            nonGraphicMediaPolicyPassed: data.summary.validationReport.nonGraphicMediaPolicyPassed,
            averageQualityScore: data.summary.validationReport.averageQualityScore,
            totalPublicReports: data.summary.totalPublicReports ?? 0,
          });
        }
      }
    } catch {
      // Summary governance data optional
    }
  }

  async function loadPopulationStatus() {
    try {
      const res = await fetch('/api/content/population-status');
      const data = (await res.json()) as {
        ok?: boolean;
        status?: AutomatedPopulationStatus;
      };
      if (data.ok && data.status) {
        setPopulationStatus(data.status);
      }
    } catch {
      // Optional automated population status
    }
  }

  async function handleRunPopulationNow() {
    setRunningPopulation(true);
    setFeedback(null);
    try {
      let token = '';
      if (_user) {
        token = await _user.getIdToken();
      }
      const res = await fetch('/api/content/population-run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        result?: { ingestedCount: number; skippedDuplicates: number };
        status?: AutomatedPopulationStatus;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Automated safety population run failed.');
      }
      if (data.status) setPopulationStatus(data.status);
      await loadFeed();
      void loadIntelligenceSummary();
      setFeedback({
        type: 'success',
        text: `Automated Ingestion Run Complete: ${data.result?.ingestedCount ?? 0} verified reports added (${data.result?.skippedDuplicates ?? 0} duplicates skipped).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to trigger automated ingestion.',
      });
    } finally {
      setRunningPopulation(false);
    }
  }

  async function handleUpdateAdminItem(
    contentId: string,
    patch: {
      contentType?: ContentType;
      featured?: boolean;
      reviewStatus?: 'Approved' | 'Pending Review' | 'Archived';
      validationStatus?: 'Verified' | 'Pending Review' | 'Flagged';
    },
  ) {
    setUpdatingItemId(contentId);
    setFeedback(null);
    try {
      let token = '';
      if (_user) {
        token = await _user.getIdToken();
      }
      const res = await fetch(`/api/content/admin-item/${encodeURIComponent(contentId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(patch),
      });
      const data = (await res.json()) as { ok?: boolean; item?: PublishedContentItem; error?: string };
      if (!res.ok || !data.ok || !data.item) {
        throw new Error(data.error || 'Failed to update intelligence item.');
      }
      setItems((prev) => prev.map((it) => (it.contentId === contentId ? data.item! : it)));
      void loadIntelligenceSummary();
      setFeedback({
        type: 'success',
        text: `Updated governance controls for "${data.item.title}".`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update item governance settings.',
      });
    } finally {
      setUpdatingItemId(null);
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

  async function handleSaveFacebookCredentials() {
    setSavingFbCreds(true);
    setFeedback(null);
    try {
      const token = _user ? await _user.getIdToken() : '';
      const credentials: Record<string, string> = {};
      if (fbDraft.pageId.trim()) credentials.pageId = fbDraft.pageId.trim();
      if (fbDraft.accessToken.trim()) credentials.accessToken = fbDraft.accessToken.trim();
      if (fbDraft.appId.trim()) credentials.appId = fbDraft.appId.trim();
      if (fbDraft.appSecret.trim()) credentials.appSecret = fbDraft.appSecret.trim();

      const res = await fetch('/api/publisher/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          channelId: 'facebook',
          credentials,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        audit?: FacebookConnectionAuditResult;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to save Facebook Meta Graph credentials.');
      }

      if (data.audit) {
        setAudit(data.audit);
      } else {
        await loadAudit();
      }
      setFbDraft({ pageId: '', accessToken: '', appId: '', appSecret: '' });
      setFbDrawerOpen(false);
      setFeedback({
        type: 'success',
        text: 'Facebook Meta Graph API credentials encrypted & saved. Connection audit status updated immediately.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save Facebook credentials.',
      });
    } finally {
      setSavingFbCreds(false);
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
    void loadIntelligenceSummary();
    void loadPopulationStatus();
  }, []);

  const effectiveLanguage: ContentLanguage =
    languagePreference === 'auto'
      ? detectContentLanguage(`${title} ${summary} ${contentBody}`)
      : languagePreference;

  const isVideoPublishEligible =
    contentType === 'Video' || /\.(mp4|webm)(\?.*)?$/i.test(externalUrl.trim());

  const liveTeaserPreview = buildFacebookTeaserPayload({
    contentId: 'preview',
    title: title.trim() || 'Safety Intelligence Briefing Preview',
    contentType,
    summary: summary.trim() || 'Short safety summary driving traffic back to Safe Era full analysis.',
    industry,
    language: effectiveLanguage,
    externalUrl: externalUrl.trim() || undefined,
  });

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
          language: effectiveLanguage,
          summary: summary.trim(),
          contentBody: contentBody.trim(),
          bannerTheme,
          externalUrl: externalUrl.trim() || undefined,
          country,
          industry,
          incidentType,
          severity,
          featured,
          status: 'published',
          ...(isVideoPublishEligible
            ? {
                publishToTikTok,
                tiktokPrivacyLevel,
              }
            : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        item?: PublishedContentItem;
        fbResult?: { success: boolean; postId?: string; error?: string };
        tiktokResult?: { success: boolean; publishId?: string; error?: string };
      };

      if (!res.ok || !data.ok) {
        throw new Error(data?.error || 'Failed to publish content.');
      }

      await loadFeed();
      void loadIntelligenceSummary();
      setTitle('');
      setSummary('');
      setContentBody('');
      setExternalUrl('');
      setFeatured(false);
      setPublishToTikTok(false);
      const targetLabel =
        data.item?.publishTarget === 'Facebook Only' || data.item?.publishTarget === 'Facebook Page'
          ? `Facebook Page (${data.item?.facebookPostId || 'synced'})`
          : data.item?.publishTarget === 'Platform Only' || data.item?.publishTarget === 'Platform Feed'
            ? 'Platform Feed'
            : `Platform Feed & Facebook Page (${data.item?.facebookPostId || 'synced'})`;

      const tiktokSuffix = data.tiktokResult
        ? data.tiktokResult.success
          ? ` + TikTok (${data.tiktokResult.publishId})`
          : ` (TikTok notice: ${data.tiktokResult.error})`
        : '';

      setFeedback({
        type: 'success',
        text: `Successfully published "${data.item?.title}" to ${targetLabel}${tiktokSuffix}!`,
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

          <div className="flex items-center gap-2 shrink-0 overflow-x-auto">
            <button
              type="button"
              onClick={() => onNavigate('/admin/template-library')}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 whitespace-nowrap cursor-pointer"
            >
              Template Library
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/ai-writer')}
              className="px-3 py-2 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-bold text-sky-300 whitespace-nowrap cursor-pointer"
            >
              AI Content Writer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/ai-research')}
              className="px-3 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-300 whitespace-nowrap cursor-pointer"
            >
              AI Safety Research
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/risk-intelligence')}
              className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-bold text-rose-300 whitespace-nowrap cursor-pointer"
            >
              Risk Intelligence
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/publisher-settings')}
              className="px-3 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-bold text-emerald-300 whitespace-nowrap cursor-pointer"
            >
              Publisher Settings
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/podcast')}
              className="px-3 py-2 rounded-lg border border-purple-500/40 bg-purple-500/10 hover:bg-purple-500/20 text-xs font-bold text-purple-300 whitespace-nowrap cursor-pointer"
            >
              Podcast Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/video-studio')}
              className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-bold text-rose-300 whitespace-nowrap cursor-pointer"
            >
              Video Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/research')}
              className="px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 whitespace-nowrap cursor-pointer"
            >
              Research Library
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-bold text-emerald-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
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
              {isOwner && (
                <button
                  type="button"
                  data-testid="fb-audit-configure-btn"
                  onClick={() => setFbDrawerOpen((prev) => !prev)}
                  className="px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold text-amber-300 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>Configure Credentials</span>
                </button>
              )}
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
                detail: audit?.credentials?.FACEBOOK_PAGE_ID?.present
                  ? `${audit.credentials.FACEBOOK_PAGE_ID.maskedValue || '••••••••'} (${
                      audit.credentials.FACEBOOK_PAGE_ID.source === 'database' ? 'Configured Vault' : 'Configured Env'
                    })`
                  : undefined,
              },
              {
                key: 'FACEBOOK_PAGE_ACCESS_TOKEN',
                cred: audit?.credentials?.FACEBOOK_PAGE_ACCESS_TOKEN,
                detail: audit?.credentials?.FACEBOOK_PAGE_ACCESS_TOKEN?.present
                  ? `${audit.credentials.FACEBOOK_PAGE_ACCESS_TOKEN.maskedValue || '••••••••'} (${
                      audit.credentials.FACEBOOK_PAGE_ACCESS_TOKEN.source === 'database'
                        ? 'Configured Vault'
                        : 'Configured Env'
                    })`
                  : undefined,
              },
              {
                key: 'META_APP_ID',
                cred: audit?.credentials?.META_APP_ID,
                detail: audit?.credentials?.META_APP_ID?.present
                  ? `${audit.credentials.META_APP_ID.maskedValue || '••••••••'} (${
                      audit.credentials.META_APP_ID.source === 'database' ? 'Configured Vault' : 'Configured Env'
                    })`
                  : undefined,
              },
              {
                key: 'META_APP_SECRET',
                cred: audit?.credentials?.META_APP_SECRET,
                detail: audit?.credentials?.META_APP_SECRET?.present
                  ? `${audit.credentials.META_APP_SECRET.maskedValue || '••••••••'} (${
                      audit.credentials.META_APP_SECRET.source === 'database' ? 'Configured Vault' : 'Configured Env'
                    })`
                  : undefined,
              },
            ].map((item) => (
              <div
                key={item.key}
                data-testid={`fb-audit-cred-${item.key}`}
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
                <div className="text-[10px] text-slate-500 font-mono truncate">
                  {item.detail || 'Not configured in server secrets'}
                </div>
              </div>
            ))}
          </div>

          {fbDrawerOpen && isOwner && (
            <div
              data-testid="fb-audit-credentials-drawer"
              className="rounded-xl bg-slate-950 border border-emerald-500/30 p-4 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2 font-bold text-emerald-300">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Owner Credential Configuration — Facebook Meta Graph API</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFbDrawerOpen(false)}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                  aria-label="Close Facebook credential drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      field: 'pageId',
                      envKey: 'FACEBOOK_PAGE_ID',
                      label: 'Facebook Page ID',
                      placeholder: '109283746501928',
                      masked: audit?.credentials?.FACEBOOK_PAGE_ID?.maskedValue,
                    },
                    {
                      field: 'accessToken',
                      envKey: 'FACEBOOK_PAGE_ACCESS_TOKEN',
                      label: 'Page Access Token',
                      placeholder: 'EAAB...',
                      masked: audit?.credentials?.FACEBOOK_PAGE_ACCESS_TOKEN?.maskedValue,
                    },
                    {
                      field: 'appId',
                      envKey: 'META_APP_ID',
                      label: 'Meta App ID',
                      placeholder: 'Meta App ID',
                      masked: audit?.credentials?.META_APP_ID?.maskedValue,
                    },
                    {
                      field: 'appSecret',
                      envKey: 'META_APP_SECRET',
                      label: 'Meta App Secret',
                      placeholder: 'Meta App Secret',
                      masked: audit?.credentials?.META_APP_SECRET?.maskedValue,
                    },
                  ] as const
                ).map((cfg) => {
                  const visible = Boolean(fbVisible[cfg.field]);
                  return (
                    <div key={cfg.field} className="space-y-1">
                      <label
                        htmlFor={`fb-drawer-input-${cfg.field}`}
                        className="block text-[10px] font-mono text-slate-400"
                      >
                        {cfg.label} ({cfg.envKey})
                      </label>
                      <div className="relative flex items-center">
                        <input
                          id={`fb-drawer-input-${cfg.field}`}
                          data-testid={`fb-drawer-input-${cfg.field}`}
                          type={visible ? 'text' : 'password'}
                          value={fbDraft[cfg.field]}
                          onChange={(e) =>
                            setFbDraft((prev) => ({ ...prev, [cfg.field]: e.target.value }))
                          }
                          placeholder={
                            cfg.masked ? `${cfg.masked} (leave blank to preserve)` : cfg.placeholder
                          }
                          autoComplete="off"
                          className="w-full rounded-lg bg-slate-900 border border-slate-700 pl-3 pr-9 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFbVisible((prev) => ({ ...prev, [cfg.field]: !prev[cfg.field] }))
                          }
                          className="absolute right-2 text-slate-400 hover:text-white p-1 cursor-pointer"
                          aria-label={visible ? `Hide ${cfg.envKey}` : `Show ${cfg.envKey}`}
                        >
                          {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFbDrawerOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="fb-audit-save-btn"
                  disabled={savingFbCreds}
                  onClick={() => void handleSaveFacebookCredentials()}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingFbCreds ? 'Saving...' : 'Save Credentials'}</span>
                </button>
              </div>
            </div>
          )}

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

        {/* Analytics KPI Strip + Phase 8.3 Facebook Traffic Funnel Analytics */}
        <section className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
          </div>

          {funnelAnalytics && (
            <div
              data-testid="facebook-funnel-analytics"
              className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs"
            >
              <div>
                <div className="text-[11px] text-slate-400">Facebook Reach</div>
                <div className="font-mono font-bold text-white tabular-nums text-base">
                  {funnelAnalytics.facebookReach}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Facebook CTR</div>
                <div className="font-mono font-bold text-sky-300 tabular-nums text-base">
                  {funnelAnalytics.facebookCtr}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Article Completion Rate</div>
                <div className="font-mono font-bold text-emerald-300 tabular-nums text-base">
                  {funnelAnalytics.articleCompletionRate}%
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Course Enrollments</div>
                <div className="font-mono font-bold text-white tabular-nums text-base">
                  {funnelAnalytics.courseEnrollments}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Podcast Plays</div>
                <div className="font-mono font-bold text-amber-300 tabular-nums text-base">
                  {funnelAnalytics.podcastPlays}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Job Clicks</div>
                <div className="font-mono font-bold text-emerald-300 tabular-nums text-base">
                  {funnelAnalytics.jobClicks}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Phase 8.2 Automated Safety Intelligence Population Engine & Freshness Monitor */}
        {populationStatus && (
          <section
            data-testid="automated-population-engine-card"
            className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-white">
                    Automated Safety Intelligence Population Engine
                  </h2>
                  <span className="text-[11px] font-bold text-emerald-400">
                    {populationStatus.scheduleDescription}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Trusted public authority feeds (UK HSE, US OSHA, NIOSH/CDC, EU-OSHA, CCOHS) with strict zero-fake-news &amp; non-graphic curation.
                </p>
              </div>
              <button
                type="button"
                disabled={runningPopulation}
                onClick={() => void handleRunPopulationNow()}
                className="px-3.5 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-50 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${runningPopulation ? 'animate-spin' : ''}`} />
                <span>{runningPopulation ? 'Ingesting Trusted Feeds...' : 'Run Ingestion Cycle Now'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs bg-slate-950/50 border border-slate-800 rounded-xl p-3.5">
              <div>
                <div className="text-[11px] text-slate-400">Schedule</div>
                <div className="font-mono font-bold text-white">Every 6 Hours</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Auto Ingested</div>
                <div className="font-mono font-bold text-emerald-400 tabular-nums">
                  {populationStatus.totalAutoIngested}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Freshness Monitor (Fresh)</div>
                <div className="font-mono font-bold text-emerald-300 tabular-nums">
                  {populationStatus.freshnessMonitor.freshCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Aging / Stale</div>
                <div className="font-mono font-bold text-amber-300 tabular-nums">
                  {populationStatus.freshnessMonitor.agingCount} / {populationStatus.freshnessMonitor.staleCount}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Sources Checked</div>
                <div className="font-mono font-bold text-sky-300 tabular-nums">
                  {populationStatus.lastRunSourcesChecked}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Source Verification Status
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {populationStatus.sourceStatuses.slice(0, 6).map((src) => (
                  <div
                    key={src.sourceId}
                    className="rounded-lg bg-slate-900/70 border border-slate-800 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{src.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{src.domain}</div>
                    </div>
                    <span
                      className={`text-[10px] font-bold shrink-0 ${
                        src.status === 'Verified' ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {src.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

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
                  <label htmlFor="content-type-select" className="font-bold text-slate-300">Content Type</label>
                  <select
                    id="content-type-select"
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value as ContentType)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {ALL_CONTENT_TYPES.map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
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

              {isVideoPublishEligible && (
                <div
                  data-testid="content-center-tiktok-box"
                  className="rounded-xl bg-slate-900/90 border border-cyan-500/30 p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-cyan-300 cursor-pointer">
                    <input
                      type="checkbox"
                      data-testid="content-center-tiktok-toggle"
                      checked={publishToTikTok}
                      onChange={(e) => setPublishToTikTok(e.target.checked)}
                      className="rounded border-slate-600 bg-slate-950 text-cyan-500"
                    />
                    <Video className="w-3.5 h-3.5" />
                    <span>Publish to TikTok</span>
                  </label>

                  {publishToTikTok && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400 font-mono">Privacy:</span>
                      <select
                        aria-label="TikTok Privacy Level"
                        value={tiktokPrivacyLevel}
                        onChange={(e) => setTiktokPrivacyLevel(e.target.value as TikTokPrivacyLevel)}
                        className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-mono text-white"
                      >
                        <option value="SELF_ONLY">SELF_ONLY (Unaudited / Private)</option>
                        <option value="PUBLIC_TO_EVERYONE">PUBLIC_TO_EVERYONE (Public)</option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Country</label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value as SafetyCountry)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {SAFETY_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Industry</label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value as SafetyIndustry)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {SAFETY_INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Environment</label>
                  <select
                    value={incidentType}
                    onChange={(e) => setIncidentType(e.target.value as IncidentCoverageType)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {INCIDENT_COVERAGE_TYPES.map((cov) => (
                      <option key={cov} value={cov}>
                        {cov}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Advisory">Advisory</option>
                    <option value="Moderate">Moderate</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-900 text-emerald-500"
                />
                <span>Pin as Featured Safety Intelligence Report on /news</span>
              </label>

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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  <label className="font-bold text-slate-300">Language Detection</label>
                  <select
                    value={languagePreference}
                    onChange={(e) => setLanguagePreference(e.target.value as 'auto' | ContentLanguage)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="auto">Auto Detect ({effectiveLanguage.toUpperCase()})</option>
                    <option value="en">English Only</option>
                    <option value="ar">Arabic Only</option>
                    <option value="bilingual">Arabic + English</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-300">External / Action URL (Optional)</label>
                  <input
                    type="text"
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder={`${PUBLIC_BASE_URL}/... or /#catalog`}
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

          {/* Right: Automatic Branded Banner & Facebook Teaser Funnel Preview */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Automatic Branded Banner Preview</span>
                </div>
                <span className="text-[10px] font-mono uppercase bg-slate-800 px-2 py-0.5 rounded text-emerald-300">
                  Teaser Funnel
                </span>
              </div>

              <BrandedBannerPreview
                title={title}
                summary={summary}
                contentType={contentType}
                bannerTheme={bannerTheme}
                publishTarget={publishTarget}
                ctaLabel={liveTeaserPreview.ctaLabel}
                ctaLabelAr={liveTeaserPreview.ctaLabelAr}
              />

              {/* Facebook Teaser Only Policy Preview */}
              <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-3.5 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sky-300">
                    Facebook Teaser Funnel Payload (Full Report Stays on Safe Era)
                  </span>
                  <span className="font-mono text-emerald-400">{liveTeaserPreview.ctaLabel}</span>
                </div>
                <div className="text-slate-200 font-semibold">{liveTeaserPreview.headline}</div>
                <div className="text-slate-400 line-clamp-2">{liveTeaserPreview.curiosityTrigger}</div>
                <div className="font-mono text-[10px] text-amber-300 break-all">
                  {liveTeaserPreview.trackingUrl}
                </div>
              </div>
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

        {/* Phase 8.1 Admin Intelligence Governance, Quality Scoring & Incident Review Queue */}
        <section
          data-testid="admin-intelligence-governance"
          className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Safety Intelligence Governance &amp; Review Queue</span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Category management, featured intelligence reports, incident review queue, authority source validation, and non-graphic quality scoring.
              </p>
            </div>

            {validationReport && (
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300 font-mono tabular-nums">
                <span>Avg Quality: {validationReport.averageQualityScore}/100</span>
                <span className="text-emerald-400 font-bold">
                  Non-Graphic Policy: {validationReport.nonGraphicMediaPolicyPassed ? 'PASSED' : 'REVIEW'}
                </span>
              </div>
            )}
          </div>

          {migrationReport && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
              <div>
                <div className="text-[11px] text-slate-400">Total Records</div>
                <div className="font-mono tabular-nums font-bold text-emerald-400">
                  {migrationReport.totalRecordsAfterMigration}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Existing Preserved</div>
                <div className="font-mono tabular-nums font-bold text-white">
                  {migrationReport.existingRecordsPreserved}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Intelligence Seeded</div>
                <div className="font-mono tabular-nums font-bold text-sky-300">
                  {migrationReport.newIntelligenceRecordsAdded}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Zero Data Loss</div>
                <div className="font-bold text-emerald-300">
                  {migrationReport.zeroDataLossVerified ? 'Verified' : 'Pending'}
                </div>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                  <th className="py-2.5 pr-3 font-semibold">Report &amp; Region</th>
                  <th className="py-2.5 pr-3 font-semibold">Category Management</th>
                  <th className="py-2.5 pr-3 font-semibold">Featured</th>
                  <th className="py-2.5 pr-3 font-semibold">Review Queue</th>
                  <th className="py-2.5 pr-3 font-semibold">Source Validation</th>
                  <th className="py-2.5 font-semibold text-right">Quality Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {items.map((item) => (
                  <tr key={`gov-${item.contentId}`} className="hover:bg-slate-900/40">
                    <td className="py-3 pr-3 space-y-0.5 max-w-xs">
                      <div className="font-bold text-white line-clamp-1">{item.title}</div>
                      <div className="text-[10px] text-slate-400">
                        {item.country || 'Global'} · {item.industry || 'HSE'}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        aria-label={`Category for ${item.title}`}
                        disabled={updatingItemId === item.contentId}
                        value={item.contentType}
                        onChange={(e) =>
                          void handleUpdateAdminItem(item.contentId, {
                            contentType: e.target.value as ContentType,
                          })
                        }
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-100 focus:outline-none focus:border-emerald-500"
                      >
                        {ALL_CONTENT_TYPES.map((ct) => (
                          <option key={ct} value={ct}>
                            {ct}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <button
                        type="button"
                        disabled={updatingItemId === item.contentId}
                        onClick={() =>
                          void handleUpdateAdminItem(item.contentId, { featured: !item.featured })
                        }
                        className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer border ${
                          item.featured
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                        }`}
                      >
                        <Star className="w-3 h-3" />
                        <span>{item.featured ? 'Featured' : 'Pin'}</span>
                      </button>
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        aria-label={`Review status for ${item.title}`}
                        disabled={updatingItemId === item.contentId}
                        value={item.reviewStatus || 'Approved'}
                        onChange={(e) =>
                          void handleUpdateAdminItem(item.contentId, {
                            reviewStatus: e.target.value as 'Approved' | 'Pending Review' | 'Archived',
                          })
                        }
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-100 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="Approved">Approved</option>
                        <option value="Pending Review">Pending Review</option>
                        <option value="Archived">Archived</option>
                      </select>
                    </td>
                    <td className="py-3 pr-3">
                      <select
                        aria-label={`Source validation for ${item.title}`}
                        disabled={updatingItemId === item.contentId}
                        value={item.sourceMeta?.validationStatus || 'Verified'}
                        onChange={(e) =>
                          void handleUpdateAdminItem(item.contentId, {
                            validationStatus: e.target.value as 'Verified' | 'Pending Review' | 'Flagged',
                          })
                        }
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-100 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="Verified">Verified</option>
                        <option value="Pending Review">Pending Review</option>
                        <option value="Flagged">Flagged</option>
                      </select>
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums">
                      <span
                        className={`font-bold ${
                          (item.sourceMeta?.qualityScore ?? 90) >= 85
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {item.sourceMeta?.qualityScore ?? 90}/100
                      </span>
                      <div className="text-[10px] text-slate-400">
                        {item.sourceMeta?.nonGraphicCompliant !== false ? 'Non-Graphic' : 'Review'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
