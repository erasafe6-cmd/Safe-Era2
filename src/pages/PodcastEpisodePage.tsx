import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Play,
  Rss,
  Share2,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import { stickerAssets } from '../services/stickerAssetService';
import type { PodcastEpisodeRecord, PodcastVoiceSource } from '../types/platform';

interface PodcastEpisodePageProps {
  episodeId: string;
  user: User | null;
  onNavigate: (path: string) => void;
}

type DistributionTab = 'facebook' | 'telegram' | 'youtube' | 'rss';

export default function PodcastEpisodePage({
  episodeId,
  user: _user,
  onNavigate,
}: PodcastEpisodePageProps) {
  const [episode, setEpisode] = useState<PodcastEpisodeRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resolvedAudioUrl, setResolvedAudioUrl] = useState<string | null>(null);
  const [generatingAudio, setGeneratingAudio] = useState(false);
  const [voiceSource, setVoiceSource] = useState<PodcastVoiceSource>('elevenlabs');
  const [distTab, setDistTab] = useState<DistributionTab>('facebook');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(`/api/podcasts/episodes/${encodeURIComponent(episodeId)}`);
        const data = (await res.json()) as {
          ok?: boolean;
          episode?: PodcastEpisodeRecord;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.episode) {
          throw new Error(data.error || 'Podcast episode not found.');
        }
        setEpisode(data.episode);
        if (data.episode.audioUrl.startsWith('http')) {
          setResolvedAudioUrl(data.episode.audioUrl);
        } else {
          const headRes = await fetch(data.episode.audioUrl, { method: 'HEAD' });
          if (headRes.ok) {
            setResolvedAudioUrl(data.episode.audioUrl);
          }
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load episode.');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [episodeId]);

  async function handleGenerateAudio() {
    if (!episode) return;
    setGeneratingAudio(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/podcast/generate-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          episodeId: episode.episodeId,
          title: episode.title,
          script: episode.transcript,
          description: episode.summary,
          categoryLabel: episode.categoryLabel,
          voiceSource,
          hostVoice: 'Charon',
          coHostVoice: 'Aoede',
        }),
      });
      const data = (await res.json()) as { audioUrl?: string; error?: string };
      if (!res.ok || !data.audioUrl) {
        throw new Error(data.error || 'Audio synthesis failed.');
      }
      setResolvedAudioUrl(`${data.audioUrl}?t=${Date.now()}`);
      void fetch(`/api/podcasts/episodes/${encodeURIComponent(episode.episodeId)}/play`, {
        method: 'POST',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate audio.';
      setErrorMsg(
        msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')
          ? 'Gemini TTS quota reached (429 RESOURCE_EXHAUSTED). Full transcript, article summary, courses, stickers, and quiz remain active.'
          : msg,
      );
    } finally {
      setGeneratingAudio(false);
    }
  }

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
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
            onClick={() => onNavigate('/podcast')}
            className="inline-flex items-center gap-2 text-sm font-extrabold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-400" />
            <span>Safe Era Podcast Hub</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/podcast')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              All Episodes
            </button>
            <a
              href="/podcast/rss.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 text-emerald-300"
            >
              RSS Feed
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/news')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Safety News
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/#catalog')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Courses
            </button>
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
        {errorMsg && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Loading podcast episode details, transcript, and distribution assets...
          </div>
        ) : !episode ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center space-y-4">
            <div className="text-lg font-extrabold text-white">Episode Not Found</div>
            <button
              type="button"
              onClick={() => onNavigate('/podcast')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] text-xs font-bold text-white cursor-pointer"
            >
              Return to Podcast Hub
            </button>
          </div>
        ) : (
          <>
            {/* Episode Hero & Player */}
            <section
              data-testid="podcast-episode-detail"
              className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
            >
              <div className="lg:col-span-3 flex items-center justify-center">
                <div className="w-full max-w-[220px] aspect-square rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                  <img
                    src={episode.artworkUrl || '/media/podcast-cover.jpg'}
                    alt={episode.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover block"
                  />
                </div>
              </div>

              <div className="lg:col-span-9 flex flex-col justify-between gap-5">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                    <span className="text-emerald-400 font-bold">
                      Season {episode.seasonNumber} · Episode {episode.episodeNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{episode.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{episode.durationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{episode.standardRef}</span>
                    <span aria-hidden="true">·</span>
                    <span>{episode.host}</span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white text-balance">
                    {episode.englishTitle}
                  </h1>
                  <div dir="rtl" className="text-lg font-bold text-emerald-300">
                    {episode.title}
                  </div>
                  <p dir="rtl" className="text-sm text-slate-300 leading-relaxed">
                    {episode.summary}
                  </p>
                </div>

                {/* Audio Controls */}
                <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4">
                  {resolvedAudioUrl ? (
                    <>
                      <audio
                        controls
                        src={resolvedAudioUrl}
                        className="w-full sm:w-80 h-10"
                      />
                      <a
                        href={`/api/podcasts/episodes/${encodeURIComponent(episode.episodeId)}/download-audio`}
                        download={`SafeEra-${episode.episodeId}.mp3`}
                        className="px-3.5 py-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-bold text-emerald-200 inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download MP3</span>
                      </a>
                    </>
                  ) : (
                    <>
                      <select
                        aria-label="Podcast voice engine"
                        value={voiceSource}
                        onChange={(e) => setVoiceSource(e.target.value as PodcastVoiceSource)}
                        className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="elevenlabs">Cloned Voice (ElevenLabs + Gemini Fallback)</option>
                        <option value="gemini">Studio Human AI Voice (Free Gemini Audio)</option>
                      </select>
                      <button
                        type="button"
                        disabled={generatingAudio}
                        onClick={() => void handleGenerateAudio()}
                        className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <Play className="w-4 h-4" />
                        <span>
                          {generatingAudio
                            ? 'Synthesizing Studio MP3...'
                            : 'Generate & Play Studio Audio'}
                        </span>
                      </button>
                    </>
                  )}

                  <a
                    href={`/podcast/${encodeURIComponent(episode.episodeId)}/transcript.txt`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Plain Transcript (.txt)</span>
                  </a>

                  <a
                    href="/podcast/rss.xml"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <Rss className="w-3.5 h-3.5 text-amber-400" />
                    <span>Master RSS Feed</span>
                  </a>
                </div>
              </div>
            </section>

            {/* Article Summary + Transcript */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4">
                <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>Generated Article Summary (Arabic &amp; English)</span>
                </h2>
                <div
                  dir="rtl"
                  className="text-xs text-slate-200 leading-relaxed whitespace-pre-line border-b border-slate-800 pb-4"
                >
                  {episode.distribution.articleSummary}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {episode.distribution.articleSummaryEn}
                </p>
              </div>

              <div
                data-testid="podcast-transcript-section"
                className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-white">Full Episode Transcript</h2>
                  <button
                    type="button"
                    onClick={() => void copyText('transcript', episode.transcript)}
                    className="px-3 py-1 rounded border border-slate-700 bg-slate-900 text-xs font-semibold text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedKey === 'transcript' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div
                  dir="rtl"
                  className="text-xs text-slate-200 leading-relaxed whitespace-pre-line max-h-80 overflow-y-auto pr-2"
                >
                  {episode.transcript}
                </div>
              </div>
            </section>

            {/* Related Courses, Stickers & Quiz */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Courses & Stickers */}
              <div
                data-testid="podcast-related-ecosystem"
                className="lg:col-span-5 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5 text-xs"
              >
                <div className="space-y-3">
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-sky-400" />
                    <span>Related Safe Era Courses</span>
                  </h2>
                  <div className="space-y-2">
                    {episode.relatedCourses.map((course) => (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => onNavigate(course.route)}
                        className="w-full text-left p-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/40 space-y-1 cursor-pointer"
                      >
                        <div className="font-bold text-white flex items-center justify-between gap-2">
                          <span className="truncate">{course.englishTitle}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        </div>
                        <div className="text-slate-400 font-mono tabular-nums">
                          {course.credentialCode} · {course.standardRef}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-800 pt-4">
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Related Helmet Safety Stickers</span>
                  </h2>
                  <div className="flex flex-wrap gap-2.5">
                    {episode.relatedStickers.map((st) => (
                      <div
                        key={st.key}
                        className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-900 border border-slate-800"
                      >
                        {stickerAssets[st.key] ? (
                          <img
                            src={stickerAssets[st.key]}
                            alt={st.name}
                            className="w-8 h-8 rounded object-contain"
                          />
                        ) : (
                          <Award className="w-5 h-5 text-amber-400" />
                        )}
                        <div>
                          <div className="font-mono text-[11px] text-amber-300">{st.code}</div>
                          <div className="font-bold text-white">{st.name}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive Episode Knowledge Quiz */}
              <div
                data-testid="podcast-related-quiz"
                className="lg:col-span-7 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Related Episode Competency Quiz</span>
                  </h2>
                  <span className="font-mono tabular-nums text-slate-400">
                    {episode.relatedQuizzes[0]?.questionCount || 0} Questions
                  </span>
                </div>

                {(episode.relatedQuizzes[0]?.questions || []).map((q, qIdx) => {
                  const chosen = quizAnswers[q.id];
                  const isAnswered = typeof chosen === 'number';
                  const isCorrect = chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      dir="rtl"
                      className="space-y-2.5 border-b border-slate-800/70 pb-4 last:border-b-0 last:pb-0"
                    >
                      <div className="font-bold text-white text-sm">
                        {qIdx + 1}. {q.question}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`text-right p-2.5 rounded-lg border transition-colors cursor-pointer ${
                              chosen === optIdx
                                ? optIdx === q.correctIndex
                                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
                                  : 'border-rose-500 bg-rose-500/15 text-rose-200'
                                : 'border-slate-800 bg-slate-900 hover:border-slate-700 text-slate-300'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                      {isAnswered && (
                        <div
                          className={`text-xs font-semibold ${
                            isCorrect ? 'text-emerald-400' : 'text-amber-300'
                          }`}
                        >
                          {isCorrect ? 'إجابة صحيحة — ' : 'توضيح: '}
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Distribution Assets Inspector (Facebook Teaser / Telegram / YouTube / RSS Entry XML) */}
            <section
              data-testid="podcast-distribution-outputs"
              className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <Share2 className="w-4 h-4 text-emerald-400" />
                  <span>Generated Distribution Outputs for This Episode</span>
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
                  {[
                    { id: 'facebook', label: 'Facebook Teaser' },
                    { id: 'telegram', label: 'Telegram Post' },
                    { id: 'youtube', label: 'YouTube Description' },
                    { id: 'rss', label: 'RSS Entry XML' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDistTab(t.id as DistributionTab)}
                      className={`px-3 py-1 rounded-md font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                        distTab === t.id
                          ? 'bg-[#0B5D4B] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {distTab === 'facebook' && (
                <div className="space-y-2">
                  <div className="font-extrabold text-white text-sm">
                    {episode.distribution.facebookTeaser.headline}
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {episode.distribution.facebookTeaser.summary}
                  </p>
                  <div className="text-emerald-300 font-semibold">
                    {episode.distribution.facebookTeaser.curiosityTrigger}
                  </div>
                  <div className="text-slate-400 font-mono">
                    CTA: {episode.distribution.facebookTeaser.ctaLabel} &rarr;{' '}
                    {episode.distribution.facebookTeaser.targetUrl}
                  </div>
                </div>
              )}

              {distTab === 'telegram' && (
                <pre
                  dir="rtl"
                  className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-200 whitespace-pre-wrap font-sans leading-relaxed"
                >
                  {episode.distribution.telegramPost}
                </pre>
              )}

              {distTab === 'youtube' && (
                <pre className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
                  {episode.distribution.youtubeDescription}
                </pre>
              )}

              {distTab === 'rss' && (
                <pre className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-emerald-300 whitespace-pre-wrap font-mono text-[11px] overflow-x-auto">
                  {episode.distribution.rssEntryXml}
                </pre>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
