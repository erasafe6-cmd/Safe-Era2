import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Facebook,
  FileText,
  Languages,
  Megaphone,
  Save,
  Sparkles,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type {
  AiWriterContentMode,
  AiWriterDraftRecord,
  AiWriterGeneratedPackage,
  ContentLanguage,
  ContentType,
  PublishTarget,
  SafetyCountry,
  SafetyIndustry,
} from '../types/platform';
import { SAFETY_COUNTRIES, SAFETY_INDUSTRIES } from '../services/safetyIntelligenceService';
import { BrandedBannerPreview } from '../components/BrandedBannerPreview';

interface AdminAiWriterPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

const AI_WRITER_CATEGORIES: ContentType[] = [
  'Course Announcement',
  'Podcast Announcement',
  'Safety Incident',
  'Safety Alert',
  'Standards Update',
  'News Article',
  'Job Opportunity',
  'Learning Article',
  'Lessons Learned',
  'Risk Awareness Campaign',
];

const AI_MODES: AiWriterContentMode[] = [
  'Professional',
  'Educational',
  'Awareness',
  'Executive Brief',
  'Technical Analysis',
];

export default function AdminAiWriterPage({ user: _user, onNavigate }: AdminAiWriterPageProps) {
  // Inputs
  const [title, setTitle] = useState<string>('');
  const [category, setCategory] = useState<ContentType>('Safety Incident');
  const [country, setCountry] = useState<SafetyCountry>('Egypt');
  const [industry, setIndustry] = useState<SafetyIndustry>('Construction');
  const [summary, setSummary] = useState<string>('');
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [keywords, setKeywords] = useState<string>('LOTO, ISO 45001, PPE, Working at Height');
  const [mode, setMode] = useState<AiWriterContentMode>('Educational');
  const [language, setLanguage] = useState<ContentLanguage>('bilingual');

  // State
  const [generating, setGenerating] = useState<boolean>(false);
  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [generated, setGenerated] = useState<AiWriterGeneratedPackage | null>(null);
  const [activeDraft, setActiveDraft] = useState<AiWriterDraftRecord | null>(null);
  const [drafts, setDrafts] = useState<AiWriterDraftRecord[]>([]);
  const [publishTarget, setPublishTarget] = useState<PublishTarget>('Platform Only');
  const [outputTab, setOutputTab] = useState<'en' | 'ar' | 'teaser' | 'workflow' | 'seo'>('en');
  const [analytics, setAnalytics] = useState<{
    contentGenerated: number;
    contentPublished: number;
    facebookClicks: number;
    articleReads: number;
    courseConversions: number;
  }>({
    contentGenerated: 0,
    contentPublished: 0,
    facebookClicks: 0,
    articleReads: 0,
    courseConversions: 0,
  });

  async function authHeaders() {
    let token = '';
    if (_user) token = await _user.getIdToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async function loadDraftsAndAnalytics() {
    try {
      const headers = await authHeaders();
      const [draftRes, statsRes] = await Promise.all([
        fetch('/api/ai-writer/drafts', { headers }),
        fetch('/api/ai-writer/analytics'),
      ]);
      const dJson = (await draftRes.json()) as { ok?: boolean; drafts?: AiWriterDraftRecord[] };
      const sJson = (await statsRes.json()) as { ok?: boolean; analytics?: typeof analytics };
      if (dJson.ok && Array.isArray(dJson.drafts)) {
        setDrafts(dJson.drafts);
      }
      if (sJson.ok && sJson.analytics) {
        setAnalytics(sJson.analytics);
      }
    } catch {
      // Ignore initial fetch errors
    }
  }

  useEffect(() => {
    void loadDraftsAndAnalytics();
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!title.trim() || !summary.trim()) {
      setFeedback({ type: 'error', text: 'Please provide both Title and Summary before generating.' });
      return;
    }

    setGenerating(true);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/ai-writer/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          category,
          country,
          industry,
          summary: summary.trim(),
          sourceUrl: sourceUrl.trim() || undefined,
          keywords: keywords.trim(),
          mode,
          language,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        generated?: AiWriterGeneratedPackage;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.generated) {
        throw new Error(data.error || 'AI generation failed.');
      }
      setGenerated(data.generated);
      setActiveDraft(null);
      setFeedback({
        type: 'success',
        text: 'Generated bilingual HSE package (Arabic & English articles, Facebook teaser, SEO metadata, and workflow insights).',
      });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Unable to generate AI content.';
      const cleanMsg =
        rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')
          ? 'Gemini AI rate/quota limit reached (429 RESOURCE_EXHAUSTED). Please retry shortly or manage saved drafts below.'
          : rawMsg;
      setFeedback({
        type: 'error',
        text: cleanMsg,
      });
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveDraft() {
    if (!generated) return;
    setSavingDraft(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/ai-writer/drafts', {
        method: 'POST',
        headers,
        body: JSON.stringify({ payload: generated }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        draft?: AiWriterDraftRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.draft) {
        throw new Error(data.error || 'Failed to save draft.');
      }
      setActiveDraft(data.draft);
      await loadDraftsAndAnalytics();
      setFeedback({
        type: 'success',
        text: `Draft saved (${data.draft.draftId}). Admin approval is required before publishing.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save draft.',
      });
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleApproveDraft(draftId: string, approved: boolean) {
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/ai-writer/drafts/${encodeURIComponent(draftId)}/approve`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ approved }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        draft?: AiWriterDraftRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.draft) {
        throw new Error(data.error || 'Approval update failed.');
      }
      setActiveDraft(data.draft);
      await loadDraftsAndAnalytics();
      setFeedback({
        type: 'success',
        text: approved ? 'Draft approved for publishing.' : 'Draft returned to review.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to approve draft.',
      });
    }
  }

  async function handlePublishDraft() {
    if (!activeDraft) return;
    setPublishing(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(
        `/api/ai-writer/drafts/${encodeURIComponent(activeDraft.draftId)}/publish`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            publishTarget,
            overridePayload: generated,
          }),
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        draft?: AiWriterDraftRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.draft) {
        throw new Error(data.error || 'Publish failed.');
      }
      setActiveDraft(data.draft);
      await loadDraftsAndAnalytics();
      setFeedback({
        type: 'success',
        text: `Published "${generated?.input.title}" to Content Center & /news!`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Publish failed.',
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
            <span>Safe Era AI Content Writer</span>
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
              onClick={() => onNavigate('/admin/template-library')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Templates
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
              onClick={() => onNavigate('/news')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              News Feed
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
            >
              View /news Feed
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

        {/* AI Writer Analytics KPI Row */}
        <section
          data-testid="ai-writer-analytics-strip"
          className="grid grid-cols-2 sm:grid-cols-5 gap-3"
        >
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Content Generated</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-white">
              {analytics.contentGenerated}
            </div>
          </div>
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Content Published</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-emerald-400">
              {analytics.contentPublished}
            </div>
          </div>
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Facebook Clicks</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-sky-400">
              {analytics.facebookClicks}
            </div>
          </div>
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Article Reads</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-white">
              {analytics.articleReads}
            </div>
          </div>
          <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
            <div className="text-[11px] text-slate-400">Course Conversions</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-amber-300">
              {analytics.courseConversions}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Prompt & Configuration Form */}
          <section className="lg:col-span-5 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h1 className="text-sm font-extrabold text-white">
                AI Safety Content Generator
              </h1>
            </div>

            <form onSubmit={handleGenerate} className="space-y-3.5">
              <div className="space-y-1">
                <label className="font-bold text-slate-300">Topic / Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Zero-Energy LOTO Verification in Petrochemical Maintenance"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ContentType)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    {AI_WRITER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Writing Mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as AiWriterContentMode)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    {AI_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Country</label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value as SafetyCountry)}
                    className="w-full px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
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
                    className="w-full px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    {SAFETY_INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Language</label>
                  <select
                    aria-label="Output language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as ContentLanguage)}
                    className="w-full px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="bilingual">Arabic + English</option>
                    <option value="en">English</option>
                    <option value="ar">Arabic</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-300">Summary / Field Brief</label>
                <textarea
                  required
                  rows={4}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Provide factual summary, key regulatory point, or course brief..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Source URL (Optional)</label>
                  <input
                    type="text"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://www.osha.gov/..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Keywords</label>
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={generating}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-60 font-extrabold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{generating ? 'Generating Bilingual HSE Package...' : 'Generate AI Content Package'}</span>
              </button>
            </form>

            {/* Saved Drafts Queue */}
            {drafts.length > 0 && (
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <div className="font-extrabold text-white">Saved Review Drafts ({drafts.length})</div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {drafts.map((d) => (
                    <button
                      key={d.draftId}
                      type="button"
                      onClick={() => {
                        setActiveDraft(d);
                        setGenerated(d.payload);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border cursor-pointer ${
                        activeDraft?.draftId === d.draftId
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="font-bold line-clamp-1">{d.payload.input.title}</div>
                      <div className="text-[10px] text-slate-400">
                        {d.status.toUpperCase()} · {d.adminApproved ? 'Admin Approved' : 'Pending Approval'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Right: Generated Outputs, Edit Before Publish, Banner & Review Controls */}
          <section className="lg:col-span-7 space-y-6">
            {!generated ? (
              <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center space-y-3">
                <FileText className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-bold text-white">
                  Ready to generate bilingual Arabic &amp; English HSE content
                </div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Select a content type and writing mode, enter a safety summary, and generate full educational articles, Facebook teasers, SEO tags, and branded Safe Era banners.
                </p>
              </div>
            ) : (
              <div
                data-testid="ai-writer-output-panel"
                className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5 text-xs"
              >
                {/* Output Mode Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
                    {(
                      [
                        { id: 'en', label: 'English Article' },
                        { id: 'ar', label: 'Arabic Article' },
                        { id: 'teaser', label: 'Facebook Teaser' },
                        { id: 'workflow', label: 'Workflow & Courses' },
                        { id: 'seo', label: 'SEO & Banner' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setOutputTab(t.id)}
                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer whitespace-nowrap ${
                          outputTab === t.id
                            ? 'bg-[#0B5D4B] text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <span className="font-mono text-[11px] text-emerald-400 font-bold tabular-nums">
                    Quality: {generated.qualityCheck.score}/100 · Non-Graphic
                  </span>
                </div>

                {outputTab === 'en' && (
                  <div className="space-y-3" data-testid="ai-writer-english-panel">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">News Feed Summary (Editable)</label>
                      <textarea
                        rows={2}
                        value={generated.newsFeedSummary}
                        onChange={(e) =>
                          setGenerated({ ...generated, newsFeedSummary: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">English Full Article (Editable)</label>
                      <textarea
                        rows={9}
                        value={generated.englishFullArticle}
                        onChange={(e) =>
                          setGenerated({ ...generated, englishFullArticle: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white leading-relaxed"
                      />
                    </div>
                  </div>
                )}

                {outputTab === 'ar' && (
                  <div className="space-y-3" dir="rtl" data-testid="ai-writer-arabic-panel">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300 inline-flex items-center gap-1.5">
                        <Languages className="w-3.5 h-3.5 text-emerald-400" />
                        <span>ملخص النشرة بالعربية (قابل للتعديل)</span>
                      </label>
                      <textarea
                        rows={2}
                        value={generated.newsFeedSummaryAr}
                        onChange={(e) =>
                          setGenerated({ ...generated, newsFeedSummaryAr: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">المقال العربي الكامل (قابل للتعديل)</label>
                      <textarea
                        rows={9}
                        value={generated.arabicFullArticle}
                        onChange={(e) =>
                          setGenerated({ ...generated, arabicFullArticle: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white leading-relaxed"
                      />
                    </div>
                  </div>
                )}

                {outputTab === 'teaser' && (
                  <div className="space-y-4" data-testid="ai-writer-teaser-panel">
                    <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-sky-400 font-bold">
                        <Facebook className="w-4 h-4" />
                        <span>Facebook Traffic Funnel Teaser Only (Full Article Kept in Safe Era)</span>
                      </div>
                      <div className="font-bold text-white">{generated.facebookTeaserPreview.headline}</div>
                      <textarea
                        rows={3}
                        value={generated.englishFacebookTeaser}
                        onChange={(e) =>
                          setGenerated({ ...generated, englishFacebookTeaser: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200"
                      />
                      <div dir="rtl">
                        <textarea
                          rows={3}
                          value={generated.arabicFacebookTeaser}
                          onChange={(e) =>
                            setGenerated({ ...generated, arabicFacebookTeaser: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200"
                        />
                      </div>
                      <div className="text-[11px] font-mono text-emerald-400 break-all">
                        CTA: {generated.facebookTeaserPreview.ctaLabel} &rarr;{' '}
                        {generated.facebookTeaserPreview.trackingUrl}
                      </div>
                    </div>
                  </div>
                )}

                {outputTab === 'workflow' && (
                  <div className="space-y-4">
                    {generated.incidentWorkflow && (
                      <div className="space-y-2 border-b border-slate-800 pb-4">
                        <div className="font-extrabold text-amber-300">Safety Incident Workflow</div>
                        <p className="text-slate-300">{generated.incidentWorkflow.whatHappened}</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <div className="font-bold text-white">Lessons Learned</div>
                            <ul className="list-disc pl-4 text-slate-300">
                              {generated.incidentWorkflow.lessonsLearned.map((l, i) => (
                                <li key={i}>{l}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="font-bold text-white">Recommended Controls</div>
                            <ul className="list-disc pl-4 text-slate-300">
                              {generated.incidentWorkflow.recommendedControls.map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}

                    {generated.standardsWorkflow && (
                      <div className="space-y-2 border-b border-slate-800 pb-4">
                        <div className="font-extrabold text-emerald-300">Standards Update Workflow</div>
                        <p className="text-slate-300">{generated.standardsWorkflow.whyItMatters}</p>
                        <p className="text-slate-400">{generated.standardsWorkflow.operationalImpact}</p>
                      </div>
                    )}

                    {generated.courseWorkflow && (
                      <div className="space-y-2 border-b border-slate-800 pb-4">
                        <div className="font-extrabold text-emerald-300">Course Workflow Benefits</div>
                        <p className="text-slate-300">{generated.courseWorkflow.certificateBenefits}</p>
                        <p className="text-amber-300">{generated.courseWorkflow.stickerBenefits}</p>
                      </div>
                    )}

                    {generated.podcastWorkflow && (
                      <div className="space-y-2 border-b border-slate-800 pb-4">
                        <div className="font-extrabold text-sky-300">Podcast Workflow</div>
                        <p className="text-slate-300">{generated.podcastWorkflow.episodeSummary}</p>
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="font-bold text-white">Linked Safe Era Courses &amp; Career Paths</div>
                      <div className="text-emerald-300">
                        {generated.knowledgeEnrichment.linkedCourses.map((c) => c.title).join(' · ')}
                      </div>
                      <div className="text-slate-400">
                        Career Paths: {(generated.knowledgeEnrichment.careerPaths || []).join(' · ')}
                      </div>
                    </div>
                  </div>
                )}

                {outputTab === 'seo' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="font-bold text-white">SEO &amp; OpenGraph Optimization</div>
                      <div className="text-emerald-300 font-semibold">{generated.seoMetaTitle}</div>
                      <p className="text-slate-300">{generated.seoMetaDescription}</p>
                      <div className="text-slate-400">
                        Keywords: {generated.seoKeywords.join(', ')}
                      </div>
                    </div>

                    <BrandedBannerPreview
                      title={generated.bannerHeadline}
                      titleAr={generated.bannerHeadlineAr}
                      summary={generated.bannerSubheadline}
                      summaryAr={generated.bannerSubheadlineAr}
                      contentType={generated.input.category}
                      bannerTheme="emerald"
                      ctaLabel={generated.facebookTeaserPreview.ctaLabel}
                      ctaLabelAr={generated.facebookTeaserPreview.ctaLabelAr}
                    />
                  </div>
                )}

                {/* Admin Content Review & Publishing Bar */}
                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={savingDraft}
                      onClick={() => void handleSaveDraft()}
                      className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{savingDraft ? 'Saving Draft...' : 'Save Draft'}</span>
                    </button>

                    {activeDraft && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleApproveDraft(activeDraft.draftId, !activeDraft.adminApproved)
                        }
                        className={`px-3.5 py-2 rounded-lg font-bold inline-flex items-center gap-1.5 cursor-pointer border ${
                          activeDraft.adminApproved
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-200'
                            : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {activeDraft.adminApproved
                            ? 'Admin Approved (Ready)'
                            : 'Approve Draft for Publishing'}
                        </span>
                      </button>
                    )}
                  </div>

                  {activeDraft && (
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <select
                        aria-label="AI Writer publish target"
                        value={publishTarget}
                        onChange={(e) => setPublishTarget(e.target.value as PublishTarget)}
                        className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      >
                        <option value="Platform Only">Platform Feed Only (/news)</option>
                        <option value="Both">Platform + Facebook Teaser</option>
                        <option value="Facebook Only">Facebook Teaser Only</option>
                      </select>

                      <button
                        type="button"
                        disabled={!activeDraft.adminApproved || publishing}
                        onClick={() => void handlePublishDraft()}
                        className="flex-1 py-2 px-4 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-50 font-extrabold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Megaphone className="w-3.5 h-3.5" />
                        <span>
                          {publishing
                            ? 'Publishing...'
                            : activeDraft.adminApproved
                              ? 'Publish Approved Content'
                              : 'Requires Admin Approval First'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
