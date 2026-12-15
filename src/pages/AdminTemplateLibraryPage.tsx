import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Facebook,
  Globe,
  Languages,
  Layers,
  Save,
  Sparkles,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type { ContentLanguage, ContentTemplateRecord } from '../types/platform';
import { buildFacebookTeaserPayload } from '../services/contentTemplateService';
import { BrandedBannerPreview } from '../components/BrandedBannerPreview';

interface AdminTemplateLibraryPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function AdminTemplateLibraryPage({
  user: _user,
  onNavigate,
}: AdminTemplateLibraryPageProps) {
  const [templates, setTemplates] = useState<ContentTemplateRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Preview Before Publish State
  const [previewTab, setPreviewTab] = useState<'english' | 'arabic' | 'facebook' | 'news' | 'utm'>(
    'facebook',
  );
  const [sampleTitle, setSampleTitle] = useState<string>(
    'ISO 45001 Working-at-Height & Scaffold Verification Guidelines',
  );
  const [sampleTitleAr, setSampleTitleAr] = useState<string>(
    'إرشادات فحص السقالات والعمل على المرتفعات وفق ISO 45001',
  );
  const [sampleSummary, setSampleSummary] = useState<string>(
    'Key inspection controls and collective edge protection requirements for site supervisors.',
  );
  const [sampleSummaryAr, setSampleSummaryAr] = useState<string>(
    'أهم ضوابط الفحص الميداني والحماية الجماعية لمشرفي السلامة في المواقع الإنشائية.',
  );
  const [languageOverride, setLanguageOverride] = useState<ContentLanguage>('bilingual');

  async function loadTemplates() {
    setLoading(true);
    try {
      const res = await fetch('/api/content/templates');
      const data = (await res.json()) as { ok?: boolean; templates?: ContentTemplateRecord[] };
      if (data.ok && Array.isArray(data.templates) && data.templates.length > 0) {
        setTemplates(data.templates);
        setSelectedId((prev) => prev || data.templates![0].templateId);
      }
    } catch {
      // ignore load error
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTemplates();
  }, []);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.templateId === selectedId) || templates[0] || null,
    [templates, selectedId],
  );

  function updateLocalTemplate(patch: Partial<ContentTemplateRecord>) {
    if (!selectedTemplate) return;
    setTemplates((prev) =>
      prev.map((t) => (t.templateId === selectedTemplate.templateId ? { ...t, ...patch } : t)),
    );
  }

  async function handleSaveTemplate() {
    if (!selectedTemplate) return;
    setSaving(true);
    setFeedback(null);
    try {
      let token = '';
      if (_user) token = await _user.getIdToken();
      const res = await fetch(
        `/api/content/templates/${encodeURIComponent(selectedTemplate.templateId)}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(selectedTemplate),
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        template?: ContentTemplateRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.template) {
        throw new Error(data.error || 'Failed to save template.');
      }
      setTemplates((prev) =>
        prev.map((t) => (t.templateId === data.template!.templateId ? data.template! : t)),
      );
      setFeedback({
        type: 'success',
        text: `Saved template "${data.template.name}" to contentTemplates.json.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save template.',
      });
    } finally {
      setSaving(false);
    }
  }

  const teaserPreview = useMemo(() => {
    if (!selectedTemplate) return null;
    return buildFacebookTeaserPayload(
      {
        contentId: 'cnt_preview_demo',
        title: sampleTitle,
        titleAr: sampleTitleAr,
        contentType: selectedTemplate.contentType,
        summary: sampleSummary,
        summaryAr: sampleSummaryAr,
        industry: 'Construction',
        language: languageOverride,
        externalUrl: selectedTemplate.platformUrlPath.replace('{{contentId}}', 'cnt_preview_demo'),
      },
      {
        languageOverride,
        templates,
      },
    );
  }, [
    selectedTemplate,
    sampleTitle,
    sampleTitleAr,
    sampleSummary,
    sampleSummaryAr,
    languageOverride,
    templates,
  ]);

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
            <span>Safe Era Template Library</span>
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
              onClick={() => onNavigate('/admin/ai-writer')}
              className="hover:text-white hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              AI Writer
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
              onClick={() => void handleSaveTemplate()}
              disabled={saving || !selectedTemplate}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] disabled:opacity-50 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Template'}</span>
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

        <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-extrabold text-white text-balance">
              Multi-Language Content Templates &amp; Facebook Traffic Funnel
            </h1>
            <p className="text-xs text-slate-300">
              Manage Arabic and English teaser templates stored in contentTemplates.json. Facebook publishes only headlines, short summaries, branded banners, and UTM-tracked Safe Era links.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-300 font-mono tabular-nums shrink-0">
            <span>Mode: teaser</span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-400 font-bold">{templates.length} Templates</span>
          </div>
        </section>

        {loading ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Loading contentTemplates.json...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar: Template Library List */}
            <aside className="lg:col-span-4 rounded-2xl bg-[#0F172A] border border-slate-800 p-4 space-y-2">
              <div className="text-xs font-extrabold text-white px-2 pb-2 border-b border-slate-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Template Library</span>
              </div>

              <div className="space-y-1.5">
                {templates.map((tpl) => (
                  <button
                    key={tpl.templateId}
                    type="button"
                    data-testid={`template-item-${tpl.templateId}`}
                    onClick={() => setSelectedId(tpl.templateId)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      selectedTemplate?.templateId === tpl.templateId
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-[11px] text-emerald-400 font-bold">{tpl.contentType}</div>
                    <div className="text-xs font-bold line-clamp-1">{tpl.name}</div>
                    <div className="text-[11px] text-slate-400">
                      CTA: {tpl.ctaType} · {tpl.languageMode}
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            {/* Right: Template Editor & Preview Before Publish */}
            {selectedTemplate && (
              <div className="lg:col-span-8 space-y-6">
                {/* Editor Fields */}
                <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <h2 className="text-sm font-extrabold text-white">
                      Edit Template: {selectedTemplate.contentType}
                    </h2>
                    <div className="flex items-center gap-2">
                      <Languages className="w-3.5 h-3.5 text-emerald-400" />
                      <select
                        aria-label="Template language override"
                        value={languageOverride}
                        onChange={(e) => setLanguageOverride(e.target.value as ContentLanguage)}
                        className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-white"
                      >
                        <option value="bilingual">Arabic + English</option>
                        <option value="en">English Only</option>
                        <option value="ar">Arabic Only</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-300">English Headline Template</label>
                      <input
                        type="text"
                        value={selectedTemplate.headlineEn}
                        onChange={(e) => updateLocalTemplate({ headlineEn: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>
                    <div className="space-y-1.5" dir="rtl">
                      <label className="font-bold text-slate-300">قالب العنوان بالعربية</label>
                      <input
                        type="text"
                        value={selectedTemplate.headlineAr}
                        onChange={(e) => updateLocalTemplate({ headlineAr: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-300">English Summary Template</label>
                      <textarea
                        rows={2}
                        value={selectedTemplate.summaryEn}
                        onChange={(e) => updateLocalTemplate({ summaryEn: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>
                    <div className="space-y-1.5" dir="rtl">
                      <label className="font-bold text-slate-300">قالب الملخص بالعربية</label>
                      <textarea
                        rows={2}
                        value={selectedTemplate.summaryAr}
                        onChange={(e) => updateLocalTemplate({ summaryAr: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-300">English CTA</label>
                      <input
                        type="text"
                        value={selectedTemplate.ctaEn}
                        onChange={(e) => updateLocalTemplate({ ctaEn: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>
                    <div className="space-y-1.5" dir="rtl">
                      <label className="font-bold text-slate-300">دعوة الإجراء بالعربية CTA</label>
                      <input
                        type="text"
                        value={selectedTemplate.ctaAr}
                        onChange={(e) => updateLocalTemplate({ ctaAr: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                      />
                    </div>
                  </div>
                </section>

                {/* Preview Before Publish Studio */}
                <section
                  data-testid="template-preview-studio"
                  className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                      <Eye className="w-4 h-4 text-emerald-400" />
                      <span>Preview Before Publish</span>
                    </div>

                    <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
                      {(
                        [
                          { id: 'facebook', label: 'Facebook Preview' },
                          { id: 'english', label: 'English Preview' },
                          { id: 'arabic', label: 'Arabic Preview' },
                          { id: 'news', label: 'News Preview' },
                          { id: 'utm', label: 'UTM Preview' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPreviewTab(tab.id)}
                          className={`px-2.5 py-1 rounded-md font-bold cursor-pointer whitespace-nowrap ${
                            previewTab === tab.id
                              ? 'bg-[#0B5D4B] text-white'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sample Input Tester */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      aria-label="Sample English title"
                      value={sampleTitle}
                      onChange={(e) => setSampleTitle(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                    <input
                      type="text"
                      dir="rtl"
                      aria-label="Sample Arabic title"
                      value={sampleTitleAr}
                      onChange={(e) => setSampleTitleAr(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                    <input
                      type="text"
                      aria-label="Sample English summary"
                      value={sampleSummary}
                      onChange={(e) => setSampleSummary(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                    <input
                      type="text"
                      dir="rtl"
                      aria-label="Sample Arabic summary"
                      value={sampleSummaryAr}
                      onChange={(e) => setSampleSummaryAr(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                  </div>

                  {/* Active Preview Tab Body */}
                  {teaserPreview && previewTab === 'facebook' && (
                    <div
                      data-testid="facebook-teaser-preview-box"
                      className="rounded-xl bg-slate-950/70 border border-slate-800 p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between text-[11px] text-sky-400 font-bold">
                        <span className="inline-flex items-center gap-1.5">
                          <Facebook className="w-3.5 h-3.5" />
                          <span>Facebook Traffic Funnel Teaser (Full Body Excluded)</span>
                        </span>
                        <span className="font-mono text-slate-400">
                          mode={teaserPreview.mode}
                        </span>
                      </div>
                      <div className="text-base font-extrabold text-white">
                        {teaserPreview.headline}
                      </div>
                      <p className="text-xs text-slate-300">{teaserPreview.summary}</p>
                      <div className="text-xs font-semibold text-amber-300">
                        {teaserPreview.curiosityTrigger}
                      </div>
                      <div className="text-xs text-emerald-400 font-bold">
                        {teaserPreview.ctaLabel} &rarr; {teaserPreview.trackingUrl}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {teaserPreview.hashtags.join(' ')}
                      </div>
                    </div>
                  )}

                  {teaserPreview && previewTab === 'english' && (
                    <div
                      dir="ltr"
                      data-testid="english-template-preview"
                      className="rounded-xl bg-slate-950/70 border border-slate-800 p-5 space-y-2"
                    >
                      <div className="text-[11px] text-emerald-400 font-bold">
                        English Teaser Output
                      </div>
                      <div className="text-base font-extrabold text-white">
                        {teaserPreview.headline}
                      </div>
                      <p className="text-slate-300">{teaserPreview.summary}</p>
                      <div className="text-emerald-300 font-bold">{selectedTemplate.ctaEn}</div>
                    </div>
                  )}

                  {teaserPreview && previewTab === 'arabic' && (
                    <div
                      dir="rtl"
                      data-testid="arabic-template-preview"
                      className="rounded-xl bg-slate-950/70 border border-slate-800 p-5 space-y-2"
                    >
                      <div className="text-[11px] text-emerald-400 font-bold">
                        معاينة القالب باللغة العربية
                      </div>
                      <div className="text-base font-extrabold text-white">
                        {teaserPreview.headlineAr}
                      </div>
                      <p className="text-slate-300">{teaserPreview.summaryAr}</p>
                      <div className="text-emerald-300 font-bold">{selectedTemplate.ctaAr}</div>
                    </div>
                  )}

                  {teaserPreview && previewTab === 'news' && (
                    <div
                      data-testid="news-template-preview"
                      className="rounded-xl bg-slate-950/70 border border-slate-800 p-5 space-y-2"
                    >
                      <div className="flex items-center gap-2 text-[11px] text-emerald-400 font-bold">
                        <Globe className="w-3.5 h-3.5" />
                        <span>Safe Era /news Platform Card Preview</span>
                      </div>
                      <div className="text-base font-extrabold text-white">{sampleTitle}</div>
                      <p className="text-slate-300">{sampleSummary}</p>
                      <div className="text-[11px] text-slate-400">
                        Includes full non-graphic root cause analysis, lessons learned, linked courses, and stickers inside Safe Era.
                      </div>
                    </div>
                  )}

                  {teaserPreview && previewTab === 'utm' && (
                    <div
                      data-testid="utm-template-preview"
                      className="rounded-xl bg-slate-950/70 border border-slate-800 p-5 space-y-2 font-mono text-[11px]"
                    >
                      <div className="text-emerald-400 font-bold">UTM Traffic Attribution</div>
                      <div className="text-slate-200 break-all">
                        Canonical URL: {teaserPreview.canonicalUrl}
                      </div>
                      <div className="text-sky-300 break-all">
                        Tracking URL: {teaserPreview.trackingUrl}
                      </div>
                      <div className="text-slate-400 pt-1">
                        utm_source={teaserPreview.utm.source} · utm_medium={teaserPreview.utm.medium}{' '}
                        · utm_campaign={teaserPreview.utm.campaign} · utm_content=
                        {teaserPreview.utm.content}
                      </div>
                    </div>
                  )}

                  {/* Branded Banner Preview */}
                  <div className="pt-4 border-t border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <span>Automatic Safe Era Branded Banner</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Non-Graphic Policy Verified</span>
                      </span>
                    </div>

                    <BrandedBannerPreview
                      title={sampleTitle}
                      titleAr={sampleTitleAr}
                      summary={sampleSummary}
                      summaryAr={sampleSummaryAr}
                      contentType={selectedTemplate.contentType}
                      bannerTheme="emerald"
                      ctaLabel={selectedTemplate.ctaEn}
                      ctaLabelAr={selectedTemplate.ctaAr}
                    />
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
