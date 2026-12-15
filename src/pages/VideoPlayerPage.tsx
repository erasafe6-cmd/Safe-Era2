import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Headphones,
  Radio,
  Rss,
  Share2,
  ShieldCheck,
  Youtube,
} from 'lucide-react';
import { type User } from '../lib/firebase';
import type { VideoAssetRecord, VideoIssuedCertificate } from '../types/platform';

interface VideoPlayerPageProps {
  videoId: string;
  user: User | null;
  onNavigate: (path: string) => void;
}

type OutputTab = 'learning' | 'article' | 'facebook' | 'telegram' | 'youtube';

export default function VideoPlayerPage({ videoId, user, onNavigate }: VideoPlayerPageProps) {
  const [video, setVideo] = useState<VideoAssetRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<OutputTab>('learning');

  // Quiz & Certificate State
  const [learnerName, setLearnerName] = useState<string>(user?.displayName || '');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<{
    passed: boolean;
    scorePct: number;
    correctCount: number;
    totalQuestions: number;
    certificate: VideoIssuedCertificate | null;
  } | null>(null);
  const [quizError, setQuizError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.displayName && !learnerName) {
      setLearnerName(user.displayName);
    }
  }, [user, learnerName]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      setQuizResult(null);
      setSelectedAnswers({});
      try {
        const res = await fetch(`/api/videos/${encodeURIComponent(videoId)}`);
        const data = (await res.json()) as {
          ok?: boolean;
          video?: VideoAssetRecord;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.video) {
          throw new Error(data.error || 'Video lesson not found.');
        }
        if (active) {
          setVideo(data.video);
        }
        const params = new URLSearchParams(window.location.search);
        const utmSource = params.get('utm_source') || 'direct';
        void fetch(`/api/videos/${encodeURIComponent(data.video.videoId)}/event`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ eventType: 'video_view', utmSource }),
        });
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load video lesson.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [videoId]);

  function trackEcosystemEvent(eventType: 'podcast_play' | 'article_read') {
    if (!video) return;
    void fetch(`/api/videos/${encodeURIComponent(video.videoId)}/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType }),
    });
  }

  async function handleSubmitQuiz() {
    if (!video) return;
    setQuizError(null);
    const total = video.learningSystem.questions.length;
    const answersArray = Array.from({ length: total }, (_, idx) =>
      typeof selectedAnswers[idx] === 'number' ? selectedAnswers[idx] : -1,
    );
    if (answersArray.some((a) => a < 0)) {
      setQuizError('Please select an answer for every quiz question before submitting.');
      return;
    }

    setSubmittingQuiz(true);
    try {
      const res = await fetch(`/api/videos/${encodeURIComponent(video.videoId)}/quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerName: learnerName.trim() || 'Safe Era Learner',
          answers: answersArray,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        passed?: boolean;
        scorePct?: number;
        correctCount?: number;
        totalQuestions?: number;
        certificate?: VideoIssuedCertificate | null;
        video?: VideoAssetRecord;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Quiz grading failed.');
      }
      if (data.video) setVideo(data.video);
      setQuizResult({
        passed: Boolean(data.passed),
        scorePct: data.scorePct ?? 0,
        correctCount: data.correctCount ?? 0,
        totalQuestions: data.totalQuestions ?? total,
        certificate: data.certificate ?? null,
      });
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Unable to grade quiz.');
    } finally {
      setSubmittingQuiz(false);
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
              onClick={() => onNavigate('/video-center')}
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Back to Video Center"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/video-center')}
              className="text-sm font-extrabold text-white whitespace-nowrap cursor-pointer"
            >
              Safe Era Video Intelligence
            </button>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/video-center')}
              className="hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              Video Center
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
              onClick={() => onNavigate('/admin/video-studio')}
              className="hover:text-white hover:underline whitespace-nowrap cursor-pointer"
            >
              Video Studio
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/video-center')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white whitespace-nowrap cursor-pointer"
            >
              All Lessons
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 flex-1">
        {loading ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-12 text-center text-xs text-slate-400">
            Loading Video Lesson &amp; Learning Ecosystem...
          </div>
        ) : errorMsg || !video ? (
          <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-10 text-center space-y-4">
            <p className="text-sm font-bold text-rose-300">{errorMsg || 'Video not found.'}</p>
            <button
              type="button"
              onClick={() => onNavigate('/video-center')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] text-xs font-bold text-white cursor-pointer"
            >
              Return to Video Center
            </button>
          </div>
        ) : (
          <div data-testid="video-player-detail" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left / Primary Column */}
            <div className="lg:col-span-8 space-y-6">
              {/* Video Player & Metadata */}
              <section className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden">
                <div className="bg-black aspect-video w-full">
                  <video
                    data-testid="html5-video-player"
                    controls
                    preload="metadata"
                    poster={video.thumbnailUrl}
                    className="w-full h-full object-contain"
                  >
                    <source src={video.videoUrl} type="video/mp4" />
                    Your browser does not support HTML5 video playback.
                  </video>
                </div>

                <div className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-400 font-semibold">
                    <span>{video.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{video.industry}</span>
                    <span aria-hidden="true">·</span>
                    <span>{video.standardRef}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{video.durationLabel}</span>
                  </div>

                  <div className="space-y-1.5">
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                      {video.englishTitle}
                    </h1>
                    <p dir="rtl" className="text-sm font-bold text-slate-300">
                      {video.title}
                    </p>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">{video.learningSummary}</p>

                  {/* Extracted Audio & Linked Podcast Bar */}
                  <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-purple-300">
                        <Headphones className="w-4 h-4" />
                        <span>Extracted Audio Track · Linked Podcast Episode ({video.podcastIntegration.spotifyStatus})</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate(video.podcastIntegration.episodePath)}
                          className="px-3 py-1.5 rounded-lg bg-purple-500/15 border border-purple-500/30 hover:bg-purple-500/25 text-[11px] font-bold text-purple-200 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Radio className="w-3.5 h-3.5" />
                          <span>Open Podcast Episode</span>
                        </button>
                        <a
                          href="/podcast/rss.xml"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1"
                        >
                          <Rss className="w-3 h-3 text-emerald-400" />
                          <span>RSS</span>
                        </a>
                        <a
                          href={video.audioUrl}
                          download={`${video.videoId}-audio.wav`}
                          className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-[11px] font-bold text-slate-200 inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>WAV</span>
                        </a>
                      </div>
                    </div>

                    <audio
                      controls
                      preload="none"
                      src={video.audioUrl}
                      onPlay={() => trackEcosystemEvent('podcast_play')}
                      className="w-full h-10"
                    />
                  </div>
                </div>
              </section>

              {/* Multi-Channel Learning Outputs Tabs */}
              <section
                data-testid="video-ecosystem-outputs"
                className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-4">
                  {[
                    { id: 'learning', label: 'Summary & Transcript', icon: FileText },
                    { id: 'article', label: 'Generated Article', icon: BookOpen },
                    { id: 'facebook', label: 'Facebook Teaser', icon: Share2 },
                    { id: 'telegram', label: 'Telegram Post', icon: ExternalLink },
                    { id: 'youtube', label: 'YouTube Metadata', icon: Youtube },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id as OutputTab);
                          if (tab.id === 'article') trackEcosystemEvent('article_read');
                        }}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          activeTab === tab.id
                            ? 'bg-[#0B5D4B] border-[#0B5D4B] text-white'
                            : 'bg-[#0B1120] border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {activeTab === 'learning' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 space-y-2.5">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                          Key Takeaways
                        </h3>
                        <ul className="space-y-2 text-xs text-slate-300">
                          {video.keyTakeaways.map((tk, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{tk}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 space-y-2.5">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-400">
                          Learning Objectives
                        </h3>
                        <ul className="space-y-2 text-xs text-slate-300">
                          {video.learningObjectives.map((obj, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                              <span>{obj}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                        Full Verified Video Transcript
                      </h3>
                      <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {video.transcript}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'article' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-white">
                        {video.contentGeneration.articleTitle}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/news/${video.contentGeneration.newsFeedContentId}`)}
                        className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        Open in /news Feed
                      </button>
                    </div>
                    <pre className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans">
                      {video.contentGeneration.articleBody}
                    </pre>
                  </div>
                )}

                {activeTab === 'facebook' && (
                  <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-5 space-y-3">
                    <div className="text-xs font-bold text-sky-400">
                      Facebook Traffic Funnel Teaser (Drives Learners to Safe Era)
                    </div>
                    <h4 className="text-base font-extrabold text-white">
                      {video.contentGeneration.facebookPost.headline}
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {video.contentGeneration.facebookPost.summary}
                    </p>
                    <p className="text-xs text-emerald-300 font-semibold">
                      {video.contentGeneration.facebookPost.curiosityTrigger}
                    </p>
                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800">
                      <span className="text-[11px] font-mono text-slate-400 break-all">
                        {video.contentGeneration.facebookPost.targetUrl}
                      </span>
                      <span className="px-3 py-1.5 rounded-lg bg-sky-600 text-xs font-bold text-white">
                        {video.contentGeneration.facebookPost.ctaLabel}
                      </span>
                    </div>
                  </div>
                )}

                {activeTab === 'telegram' && (
                  <div className="space-y-3">
                    <div className="text-xs font-bold text-indigo-300">
                      Automated Telegram Channel Alert
                    </div>
                    <pre
                      dir="auto"
                      className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 text-xs text-slate-200 leading-relaxed whitespace-pre-wrap font-sans"
                    >
                      {video.contentGeneration.telegramAlert}
                    </pre>
                  </div>
                )}

                {activeTab === 'youtube' && (
                  <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-white">
                        {video.youtubeIntegration.title}
                      </h4>
                      <span className="text-[11px] font-mono font-bold text-amber-300">
                        Status: {video.youtubeIntegration.publishStatus}
                        {video.youtubeIntegration.youtubeVideoId
                          ? ` (${video.youtubeIntegration.youtubeVideoId})`
                          : ''}
                      </span>
                    </div>
                    <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans leading-relaxed">
                      {video.youtubeIntegration.description}
                    </pre>
                    <div className="text-xs text-slate-400 space-y-1 border-t border-slate-800 pt-3">
                      <div>
                        <span className="font-bold text-slate-200">Tags: </span>
                        {video.youtubeIntegration.tags.join(', ')}
                      </div>
                      <div>
                        <span className="font-bold text-slate-200">Hashtags: </span>
                        {video.youtubeIntegration.hashtags.join(' ')}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Interactive Video Quiz & Certificate Generator */}
              <section
                data-testid="video-learning-quiz"
                className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <h2 className="text-base font-extrabold text-white">
                      {video.learningSystem.quizTitle}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Pass to unlock your {video.learningSystem.completionBadge.badgeName} &amp; Safe Era Learning Certificate.
                    </p>
                  </div>
                  <div className="text-xs font-mono font-bold text-emerald-400">
                    Badge: {video.learningSystem.completionBadge.badgeCode}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="video-learner-name"
                    className="block text-xs font-bold text-slate-300 mb-1.5"
                  >
                    Learner Full Name (for Certificate Issuance)
                  </label>
                  <input
                    id="video-learner-name"
                    type="text"
                    value={learnerName}
                    onChange={(e) => setLearnerName(e.target.value)}
                    placeholder="Enter your full name..."
                    className="w-full sm:w-96 px-3.5 py-2 rounded-lg bg-[#0B1120] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-4">
                  {video.learningSystem.questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 space-y-3"
                    >
                      <div className="text-xs font-bold text-white">
                        Q{qIdx + 1}. {q.question}
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const selected = selectedAnswers[qIdx] === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                              }
                              className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#0B5D4B]/30 border-emerald-500 text-white font-bold'
                                  : 'bg-[#0F172A] border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {quizError && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 font-semibold">
                    {quizError}
                  </div>
                )}

                <button
                  type="button"
                  disabled={submittingQuiz}
                  onClick={() => void handleSubmitQuiz()}
                  className="px-5 py-2.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  {submittingQuiz ? 'Grading Assessment...' : 'Submit Video Quiz & Claim Certificate'}
                </button>

                {quizResult && (
                  <div
                    data-testid="video-certificate-card"
                    className={`rounded-2xl border p-6 space-y-4 ${
                      quizResult.passed
                        ? 'bg-emerald-950/30 border-emerald-500/50'
                        : 'bg-amber-950/30 border-amber-500/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Award className="w-5 h-5 text-emerald-400" />
                        <span className="text-sm font-extrabold text-white">
                          {quizResult.passed
                            ? 'Assessment Passed — Completion Badge & Certificate Issued'
                            : 'Review Lesson & Retry Assessment'}
                        </span>
                      </div>
                      <span className="text-sm font-mono tabular-nums font-extrabold text-emerald-300">
                        Score: {quizResult.scorePct}% ({quizResult.correctCount}/
                        {quizResult.totalQuestions})
                      </span>
                    </div>

                    {quizResult.certificate && (
                      <div className="rounded-xl bg-[#0B1120] border border-emerald-500/40 p-5 space-y-2 text-xs">
                        <div className="text-[11px] uppercase tracking-wider font-extrabold text-emerald-400">
                          Safe Era Verified Learning Certificate
                        </div>
                        <div className="text-base font-extrabold text-white">
                          {quizResult.certificate.learnerName}
                        </div>
                        <div className="text-slate-300">
                          Completed:{' '}
                          <span className="font-bold text-white">
                            {quizResult.certificate.videoTitle}
                          </span>
                        </div>
                        <div className="text-slate-300">
                          Unlocked Completion Badge:{' '}
                          <span className="font-bold text-emerald-300">
                            {quizResult.certificate.badgeName} ({quizResult.certificate.badgeCode})
                          </span>
                        </div>
                        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                          <span>Certificate ID: {quizResult.certificate.certificateId}</span>
                          <span>
                            Issued: {new Date(quizResult.certificate.issuedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Right Sidebar: Related Safe Era Ecosystem */}
            <aside className="lg:col-span-4 space-y-6">
              {/* Completion Badge & Helmet Competencies */}
              <section
                data-testid="video-related-ecosystem"
                className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4"
              >
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Related Helmet Competencies</span>
                </div>
                <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-3.5 space-y-1">
                  <div className="text-[11px] text-slate-400">Completion Badge</div>
                  <div className="text-xs font-extrabold text-white">
                    {video.learningSystem.completionBadge.badgeName}
                  </div>
                  <div className="text-[11px] font-mono text-emerald-400">
                    Code: {video.learningSystem.completionBadge.badgeCode}
                  </div>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  {video.relatedHelmetCompetencies.map((comp) => (
                    <li
                      key={comp}
                      className="rounded-lg bg-[#0B1120] border border-slate-800 px-3 py-2 font-semibold"
                    >
                      {comp}
                    </li>
                  ))}
                </ul>
              </section>

              {/* Related Courses */}
              <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-400">
                  <BookOpen className="w-4 h-4" />
                  <span>Related Safe Era Courses</span>
                </div>
                <div className="space-y-2.5">
                  {video.relatedCourses.map((crs) => (
                    <button
                      key={crs.id}
                      type="button"
                      onClick={() => onNavigate(crs.route)}
                      className="w-full text-left rounded-xl bg-[#0B1120] border border-slate-800 hover:border-sky-500/40 p-3.5 space-y-1 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-white">{crs.englishTitle}</div>
                      <div className="text-[11px] text-slate-400">
                        {crs.credentialCode} · {crs.standardRef}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Related Helmet Stickers */}
              <section className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  <Award className="w-4 h-4" />
                  <span>Related Helmet Stickers</span>
                </div>
                <div className="space-y-2.5">
                  {video.relatedStickers.map((stk) => (
                    <div
                      key={stk.key}
                      className="rounded-xl bg-[#0B1120] border border-slate-800 p-3 flex items-center gap-3"
                    >
                      <img
                        src={stk.assetPath}
                        alt={stk.name}
                        className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{stk.name}</div>
                        <div className="text-[11px] font-mono text-amber-300">{stk.code}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
