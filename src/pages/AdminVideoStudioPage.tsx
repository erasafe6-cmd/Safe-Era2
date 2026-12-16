import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Film,
  Headphones,
  Plus,
  Rss,
  Sparkles,
  Trash2,
  Video,
  Youtube,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import { SEED_CATALOG } from '../data/seedCatalog';
import { STICKER_CATALOG } from '../services/stickerAssetService';
import type { TikTokPrivacyLevel, VideoAssetRecord, VideoCenterSummary } from '../types/platform';

interface AdminVideoStudioPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function AdminVideoStudioPage({
  user: _user,
  onNavigate,
}: AdminVideoStudioPageProps) {
  const [summary, setSummary] = useState<VideoCenterSummary | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<VideoAssetRecord | null>(null);
  const [loading, setLoading] = useState(true);

  // Upload & Pipeline Form State
  const [title, setTitle] = useState('');
  const [englishTitle, setEnglishTitle] = useState('');
  const [category, setCategory] = useState('Working At Height');
  const [industry, setIndustry] = useState('Construction');
  const [standardRef, setStandardRef] = useState('OSHA · ISO 45001');
  const [durationLabel, setDurationLabel] = useState('10:00');
  const [summaryText, setSummaryText] = useState('');
  const [transcript, setTranscript] = useState('');
  const [videoBase64, setVideoBase64] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(['crs-adv-01']);
  const [selectedStickerKeys, setSelectedStickerKeys] = useState<string[]>(['working-at-height']);
  const [publishToTikTok, setPublishToTikTok] = useState<boolean>(false);
  const [tiktokPrivacyLevel, setTiktokPrivacyLevel] = useState<TikTokPrivacyLevel>('SELF_ONLY');

  const [processing, setProcessing] = useState(false);
  const [enrichingAi, setEnrichingAi] = useState(false);
  const [publishingYtId, setPublishingYtId] = useState<string | null>(null);
  const [publishingTtId, setPublishingTtId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function authHeaders() {
    let token = '';
    if (_user) token = await _user.getIdToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  async function loadCenter(focusId?: string) {
    setLoading(true);
    try {
      const res = await fetch('/api/videos/center');
      const data = (await res.json()) as { ok?: boolean } & Partial<VideoCenterSummary>;
      if (data.ok && Array.isArray(data.videos) && data.totals) {
        setSummary({ videos: data.videos, totals: data.totals });
        const focus =
          (focusId ? data.videos.find((v) => v.videoId === focusId) : null) ||
          selectedVideo ||
          data.videos[0] ||
          null;
        setSelectedVideo(focus);
      }
    } catch {
      // Ignore network load errors
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCenter();
  }, []);

  function handleVideoFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setVideoBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAiEnrich() {
    if (!title.trim() || !summaryText.trim()) {
      setFeedback({
        type: 'error',
        text: 'Enter a Video Title and Summary first to run Gemini AI enrichment.',
      });
      return;
    }
    setEnrichingAi(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/videos/ai-enrich', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          summary: summaryText.trim(),
          transcript: transcript.trim(),
          category,
          standardRef,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        enrichment?: { englishTitle?: string; transcript?: string; learningSummary?: string };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.enrichment) {
        throw new Error(data.error || 'AI enrichment unavailable.');
      }
      if (data.enrichment.englishTitle && !englishTitle.trim()) {
        setEnglishTitle(data.enrichment.englishTitle);
      }
      if (data.enrichment.transcript && !transcript.trim()) {
        setTranscript(data.enrichment.transcript);
      }
      setFeedback({
        type: 'success',
        text: 'AI Video Intelligence transcript and English metadata applied.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI enrichment failed.';
      setFeedback({
        type: 'error',
        text:
          msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')
            ? 'Gemini AI quota reached (429 RESOURCE_EXHAUSTED). Full 10-stage deterministic video-to-podcast & RSS processing continues without interruption.'
            : msg,
      });
    } finally {
      setEnrichingAi(false);
    }
  }

  async function handleUploadPipeline(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !summaryText.trim() || !transcript.trim()) {
      setFeedback({
        type: 'error',
        text: 'Video Title, Summary, and Transcript are required to run the pipeline.',
      });
      return;
    }
    setProcessing(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/videos/upload', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          englishTitle: englishTitle.trim() || undefined,
          category,
          industry,
          standardRef: standardRef.trim(),
          durationLabel: durationLabel.trim(),
          summary: summaryText.trim(),
          transcript: transcript.trim(),
          videoBase64: videoBase64 || undefined,
          relatedCourseIds: selectedCourseIds,
          relatedStickerKeys: selectedStickerKeys,
          publishNewsFeed: true,
          publishToTikTok,
          tiktokPrivacyLevel,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        video?: VideoAssetRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.video) {
        throw new Error(data.error || 'Video pipeline execution failed.');
      }
      setSelectedVideo(data.video);
      setTitle('');
      setEnglishTitle('');
      setSummaryText('');
      setTranscript('');
      setVideoBase64('');
      setUploadedFileName('');
      setPublishToTikTok(false);
      await loadCenter(data.video.videoId);
      setFeedback({
        type: 'success',
        text: `Processed "${data.video.englishTitle}" — extracted audio, created Podcast Episode (${data.video.podcastIntegration.episodeId}), updated /podcast/rss.xml, generated Article, Social Posts & Quiz!`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to process video.',
      });
    } finally {
      setProcessing(false);
    }
  }

  async function handlePublishToYouTube(videoId: string) {
    setPublishingYtId(videoId);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}/youtube-publish`, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        video?: VideoAssetRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.video) {
        throw new Error(data.error || 'YouTube publish confirmation failed.');
      }
      setSelectedVideo(data.video);
      await loadCenter(data.video.videoId);
      setFeedback({
        type: 'success',
        text: `YouTube distribution marked Published (${data.video.youtubeIntegration.youtubeVideoId}) with Safe Era backlinks embedded.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update YouTube publish state.',
      });
    } finally {
      setPublishingYtId(null);
    }
  }

  async function handlePublishToTikTok(videoId: string) {
    setPublishingTtId(videoId);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}/tiktok-publish`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ privacyLevel: tiktokPrivacyLevel }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        video?: VideoAssetRecord;
        tiktokResult?: { success: boolean; publishId?: string; privacyLevel?: string; error?: string };
        error?: string;
      };
      if (data.video) {
        setSelectedVideo(data.video);
        await loadCenter(data.video.videoId);
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || data.tiktokResult?.error || 'TikTok publish failed.');
      }
      setFeedback({
        type: 'success',
        text: `Published video to TikTok Content Posting API v2 (publish_id: ${data.tiktokResult?.publishId || 'synced'}, privacy: ${data.tiktokResult?.privacyLevel || tiktokPrivacyLevel}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to publish video to TikTok.',
      });
    } finally {
      setPublishingTtId(null);
    }
  }

  async function handleDeleteVideo(videoId: string) {
    try {
      const headers = await authHeaders();
      await fetch(`/api/videos/${encodeURIComponent(videoId)}`, {
        method: 'DELETE',
        headers,
      });
      if (selectedVideo?.videoId === videoId) setSelectedVideo(null);
      await loadCenter();
    } catch {
      // ignore delete errors
    }
  }

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col font-['Plus_Jakarta_Sans',sans-serif]"
    >
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/admin/content-center')}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Back to Content Center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="text-sm font-extrabold text-white whitespace-nowrap">
              Admin Video Intelligence Studio
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/video-center')}
              className="hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              Video Center
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/podcast')}
              className="hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              Podcast Studio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/publisher-settings')}
              className="hover:text-white hover:underline whitespace-nowrap text-emerald-300 cursor-pointer"
            >
              Publisher Settings
            </button>
            <a
              href="/podcast/rss.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white hover:underline whitespace-nowrap text-emerald-300"
            >
              RSS Feed
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/video-center')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white whitespace-nowrap cursor-pointer"
            >
              View Public Center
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

        {/* Studio KPIs */}
        <section data-testid="admin-video-kpis" className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Videos Processed', value: summary?.totals.totalVideos ?? 0 },
            { label: 'Total Video Views', value: summary?.totals.videoViews ?? 0 },
            { label: 'Linked Podcast Plays', value: summary?.totals.podcastPlays ?? 0 },
            { label: 'Certificates Issued', value: summary?.totals.certificatesIssued ?? 0 },
          ].map((k) => (
            <div key={k.label} className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-[11px] font-semibold text-slate-400">{k.label}</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                {loading ? '—' : k.value.toLocaleString()}
              </div>
            </div>
          ))}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Upload & Processing Pipeline Form */}
          <form
            id="admin-video-upload-form"
            data-testid="admin-video-upload-form"
            onSubmit={(e) => void handleUploadPipeline(e)}
            className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Film className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-extrabold text-white">
                  Upload Video &amp; Auto-Generate Learning Ecosystem
                </h2>
              </div>
              <button
                type="button"
                disabled={enrichingAi}
                onClick={() => void handleAiEnrich()}
                className="px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-[11px] font-bold text-sky-300 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{enrichingAi ? 'Enriching...' : 'AI Enrich Copy'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="video-title-input" className="block text-xs font-bold text-slate-300 mb-1">
                  Video Title (Arabic / Bilingual)
                </label>
                <input
                  id="video-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: فحص الأماكن المغلقة وقياس الغازات"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label htmlFor="video-en-title-input" className="block text-xs font-bold text-slate-300 mb-1">
                  English Title (YouTube &amp; RSS)
                </label>
                <input
                  id="video-en-title-input"
                  type="text"
                  value={englishTitle}
                  onChange={(e) => setEnglishTitle(e.target.value)}
                  placeholder="Confined Space Entry & Gas Testing"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="video-category-select" className="block text-xs font-bold text-slate-300 mb-1">
                  Category
                </label>
                <input
                  id="video-category-select"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="video-industry-select" className="block text-xs font-bold text-slate-300 mb-1">
                  Industry
                </label>
                <input
                  id="video-industry-select"
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="video-standard-input" className="block text-xs font-bold text-slate-300 mb-1">
                  Standard Ref
                </label>
                <input
                  id="video-standard-input"
                  type="text"
                  value={standardRef}
                  onChange={(e) => setStandardRef(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor="video-duration-input" className="block text-xs font-bold text-slate-300 mb-1">
                  Duration
                </label>
                <input
                  id="video-duration-input"
                  type="text"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="video-file-input" className="block text-xs font-bold text-slate-300 mb-1">
                Optional Video File (.mp4 / .webm — auto-synthesizes MP4 &amp; extracts WAV if omitted)
              </label>
              <input
                id="video-file-input"
                type="file"
                accept="video/mp4,video/webm"
                onChange={handleVideoFileSelect}
                className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
              />
              {uploadedFileName && (
                <div className="mt-1 text-[11px] text-emerald-400">
                  Loaded file: {uploadedFileName}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="video-summary-input" className="block text-xs font-bold text-slate-300 mb-1">
                Lesson Summary
              </label>
              <textarea
                id="video-summary-input"
                rows={2}
                value={summaryText}
                onChange={(e) => setSummaryText(e.target.value)}
                placeholder="Core hazards, standards compliance, and practical objectives..."
                className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="video-transcript-input" className="block text-xs font-bold text-slate-300 mb-1">
                Video Transcript / Field Narration Script
              </label>
              <textarea
                id="video-transcript-input"
                rows={4}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Full training transcript used to build extracted podcast audio, summary takeaways, and articles..."
                className="w-full px-3 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold text-slate-300 mb-1.5">Related Courses</div>
                <div className="max-h-28 overflow-y-auto space-y-1 rounded-lg bg-[#0B1120] border border-slate-800 p-2.5 text-[11px]">
                  {SEED_CATALOG.filter((c) => c.category === 'advanced_course').map((c) => (
                    <label key={c.id} className="flex items-center gap-2 cursor-pointer text-slate-300">
                      <input
                        type="checkbox"
                        checked={selectedCourseIds.includes(c.id)}
                        onChange={(ev) =>
                          setSelectedCourseIds((prev) =>
                            ev.target.checked
                              ? [...prev, c.id]
                              : prev.filter((id) => id !== c.id),
                          )
                        }
                      />
                      <span className="truncate">{c.title}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-300 mb-1.5">Helmet Safety Stickers</div>
                <div className="max-h-28 overflow-y-auto space-y-1 rounded-lg bg-[#0B1120] border border-slate-800 p-2.5 text-[11px]">
                  {STICKER_CATALOG.map((s) => (
                    <label key={s.key} className="flex items-center gap-2 cursor-pointer text-slate-300">
                      <input
                        type="checkbox"
                        checked={selectedStickerKeys.includes(s.key)}
                        onChange={(ev) =>
                          setSelectedStickerKeys((prev) =>
                            ev.target.checked
                              ? [...prev, s.key]
                              : prev.filter((k) => k !== s.key),
                          )
                        }
                      />
                      <span className="truncate">
                        {s.code} · {s.name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div
              data-testid="video-studio-tiktok-panel"
              className="rounded-xl bg-[#0B1120] border border-cyan-500/30 p-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <label className="inline-flex items-center gap-2 text-xs font-bold text-cyan-300 cursor-pointer">
                <input
                  id="video-tiktok-toggle"
                  data-testid="video-studio-tiktok-toggle"
                  type="checkbox"
                  checked={publishToTikTok}
                  onChange={(e) => setPublishToTikTok(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-900 text-cyan-500"
                />
                <Video className="w-4 h-4" />
                <span>Publish to TikTok</span>
              </label>

              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-slate-400 font-mono">Privacy:</span>
                <select
                  aria-label="TikTok Privacy Level"
                  data-testid="video-studio-tiktok-privacy"
                  value={tiktokPrivacyLevel}
                  onChange={(e) => setTiktokPrivacyLevel(e.target.value as TikTokPrivacyLevel)}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                >
                  <option value="SELF_ONLY">SELF_ONLY (Unaudited / Private)</option>
                  <option value="PUBLIC_TO_EVERYONE">PUBLIC_TO_EVERYONE (Public)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="w-full py-3 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-extrabold text-white inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>
                {processing
                  ? 'Executing 10-Stage Video Pipeline...'
                  : 'Upload Video & Run 10-Stage Ecosystem Pipeline'}
              </span>
            </button>
          </form>

          {/* 10-Stage Workflow Visualizer & Output Inspector */}
          <section
            data-testid="video-pipeline-inspector"
            className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5"
          >
            {!selectedVideo ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Select or upload a video to inspect its 10-stage pipeline and multi-channel outputs.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono text-emerald-400">
                      Active Ecosystem: {selectedVideo.videoId}
                    </div>
                    <h3 className="text-base font-extrabold text-white">
                      {selectedVideo.englishTitle}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/video/${selectedVideo.videoId}`)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Open Video Page</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        publishingYtId === selectedVideo.videoId ||
                        selectedVideo.youtubeIntegration.publishStatus === 'Published'
                      }
                      onClick={() => void handlePublishToYouTube(selectedVideo.videoId)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600/20 border border-rose-500/40 hover:bg-rose-600/30 text-[11px] font-bold text-rose-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Youtube className="w-3.5 h-3.5" />
                      <span>
                        {selectedVideo.youtubeIntegration.publishStatus === 'Published'
                          ? `YouTube Published (${selectedVideo.youtubeIntegration.youtubeVideoId})`
                          : publishingYtId === selectedVideo.videoId
                            ? 'Publishing...'
                            : 'Publish To YouTube'}
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="video-inspector-tiktok-publish-btn"
                      disabled={publishingTtId === selectedVideo.videoId}
                      onClick={() => void handlePublishToTikTok(selectedVideo.videoId)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600/20 border border-cyan-500/40 hover:bg-cyan-600/30 text-[11px] font-bold text-cyan-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>
                        {selectedVideo.tiktokIntegration?.publishStatus === 'Published'
                          ? `TikTok Published (${selectedVideo.tiktokIntegration.tiktokPublishId})`
                          : publishingTtId === selectedVideo.videoId
                            ? 'Publishing TikTok...'
                            : 'Publish To TikTok'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 10-Stage Pipeline Tracker */}
                <div className="space-y-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    10-Stage Automated Video Processing Workflow
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedVideo.pipelineSteps.map((st, idx) => (
                      <div
                        key={st.step}
                        className="rounded-lg bg-[#0B1120] border border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              st.status === 'Completed' ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          />
                          <span className="font-bold text-slate-200 truncate">
                            {idx + 1}. {st.step}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-400 truncate max-w-[130px]">
                          {st.outputRef}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Multi-Channel Output Summary */}
                <div className="space-y-3 border-t border-slate-800 pt-4 text-xs">
                  <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-3.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-purple-300 flex items-center gap-1.5">
                        <Headphones className="w-3.5 h-3.5" />
                        Podcast Integration &amp; RSS Entry
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate(selectedVideo.podcastIntegration.episodePath)}
                        className="text-[11px] font-bold text-emerald-400 hover:underline cursor-pointer"
                      >
                        {selectedVideo.podcastIntegration.episodePath}
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      RSS: {selectedVideo.podcastIntegration.rssFeedUrl} · Status:{' '}
                      {selectedVideo.podcastIntegration.spotifyStatus}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-3.5 space-y-1">
                    <div className="font-bold text-sky-300">Facebook Funnel Teaser</div>
                    <div className="text-slate-200 font-semibold">
                      {selectedVideo.contentGeneration.facebookPost.headline}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {selectedVideo.contentGeneration.facebookPost.ctaLabel} →{' '}
                      {selectedVideo.contentGeneration.facebookPost.targetUrl}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-3.5 space-y-1">
                    <div className="font-bold text-rose-300">YouTube Distribution Metadata</div>
                    <div className="text-slate-200 font-semibold">
                      {selectedVideo.youtubeIntegration.title}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Tags: {selectedVideo.youtubeIntegration.tags.join(', ')}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-3.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-cyan-300">TikTok Video Channel Distribution</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {selectedVideo.tiktokIntegration?.publishStatus || 'Metadata Ready'} (
                        {selectedVideo.tiktokIntegration?.privacyLevel || tiktokPrivacyLevel})
                      </span>
                    </div>
                    <div className="text-slate-200 font-semibold">
                      {selectedVideo.tiktokIntegration?.title || `${selectedVideo.englishTitle} | Safe Era Safety`}
                    </div>
                    {selectedVideo.tiktokIntegration?.lastError && (
                      <div className="text-[11px] text-rose-400">
                        {selectedVideo.tiktokIntegration.lastError}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>

        {/* Processed Video Assets Library */}
        <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-white">Processed Video Assets Library</h2>
            <a
              href="/podcast/rss.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              <Rss className="w-3.5 h-3.5" />
              <span>Verify Podcast RSS Feed</span>
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4">Lesson</th>
                  <th className="py-2.5 pr-4">Linked Podcast</th>
                  <th className="py-2.5 pr-4">YouTube Status</th>
                  <th className="py-2.5 pr-4">Views / Certs</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(summary?.videos || []).map((v) => (
                  <tr
                    key={v.videoId}
                    className={`hover:bg-slate-900/60 ${
                      selectedVideo?.videoId === v.videoId ? 'bg-slate-900/70' : ''
                    }`}
                  >
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => setSelectedVideo(v)}
                        className="font-bold text-white hover:text-emerald-400 text-left cursor-pointer"
                      >
                        {v.englishTitle}
                      </button>
                      <div className="text-[11px] text-slate-400">
                        {v.category} · {v.standardRef}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => onNavigate(v.podcastIntegration.episodePath)}
                        className="text-purple-300 hover:underline font-mono text-[11px] cursor-pointer"
                      >
                        {v.podcastIntegration.episodeId}
                      </button>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px]">
                      <span
                        className={
                          v.youtubeIntegration.publishStatus === 'Published'
                            ? 'text-emerald-400 font-bold'
                            : 'text-amber-300'
                        }
                      >
                        {v.youtubeIntegration.publishStatus}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">
                      {v.analytics.videoViews} / {v.analytics.certificatesIssued}
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/video/${v.videoId}`)}
                        className="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-bold text-slate-200 cursor-pointer"
                      >
                        Player
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteVideo(v.videoId)}
                        aria-label={`Delete ${v.videoId}`}
                        className="p-1.5 rounded border border-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
