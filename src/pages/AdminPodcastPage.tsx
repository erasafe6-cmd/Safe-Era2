import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Mic,
  Plus,
  Rss,
  Save,
  Send,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
  Youtube,
} from 'lucide-react';
import { isPlatformOwner, type User } from '../lib/firebase';
import { SEED_CATALOG } from '../data/seedCatalog';
import { STICKER_CATALOG } from '../services/stickerAssetService';
import type {
  ElevenLabsCredentialStatus,
  PodcastEpisodeRecord,
  PodcastGeminiVoiceName,
  PodcastHubSummary,
  PodcastVoiceSource,
  PublishTarget,
} from '../types/platform';

interface AdminPodcastPageProps {
  user: User | null;
  onNavigate: (path: string) => void;
}

export default function AdminPodcastPage({ user: _user, onNavigate }: AdminPodcastPageProps) {
  const isOwner = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const roleParam = params.get('role');
      if (roleParam === 'unauthorized' || roleParam === 'member' || roleParam === 'instructor' || roleParam === 'moderator') {
        return false;
      }
      if (roleParam === 'owner') return true;
    } catch {
      // ignore
    }
    try {
      const simRole = localStorage.getItem('safe_era_simulated_role');
      if (simRole === 'member' || simRole === 'moderator' || simRole === 'instructor' || simRole === 'unauthorized') {
        return false;
      }
      if (simRole === 'owner') return true;
    } catch {
      // ignore
    }
    if (_user && _user.email) {
      return isPlatformOwner(_user);
    }
    return true;
  })();

  const [hub, setHub] = useState<PodcastHubSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEpisode, setSelectedEpisode] = useState<PodcastEpisodeRecord | null>(null);

  // Voice Engine State (ElevenLabs Primary + Free Gemini Native Audio Fallback)
  const [voiceSource, setVoiceSource] = useState<PodcastVoiceSource>('gemini');
  const [hostVoice, setHostVoice] = useState<PodcastGeminiVoiceName>('Charon');
  const [coHostVoice, setCoHostVoice] = useState<PodcastGeminiVoiceName>('Aoede');
  const [voiceMode, setVoiceMode] = useState<'auto' | 'single' | 'dual'>('auto');
  const [autoGenerateAudio, setAutoGenerateAudio] = useState(false);

  // Owner-Only ElevenLabs Settings State
  const [elevenStatus, setElevenStatus] = useState<ElevenLabsCredentialStatus | null>(null);
  const [showElevenDrawer, setShowElevenDrawer] = useState(false);
  const [elevenApiKeyDraft, setElevenApiKeyDraft] = useState('');
  const [elevenVoiceIdDraft, setElevenVoiceIdDraft] = useState('');
  const [showElevenApiKey, setShowElevenApiKey] = useState(false);
  const [showElevenVoiceId, setShowElevenVoiceId] = useState(false);
  const [savingEleven, setSavingEleven] = useState(false);

  // Create Episode Form State
  const [title, setTitle] = useState('');
  const [englishTitle, setEnglishTitle] = useState('');
  const [category, setCategory] = useState<'free_podcast' | 'paid_podcast' | 'advanced_course'>(
    'free_podcast',
  );
  const [durationLabel, setDurationLabel] = useState('18 دقيقة');
  const [host, setHost] = useState('م. طارق المنشاوي');
  const [standardRef, setStandardRef] = useState('OSHA · ISO 45001');
  const [audioUrl, setAudioUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [transcript, setTranscript] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(['crs-adv-01']);
  const [selectedStickerKeys, setSelectedStickerKeys] = useState<string[]>(['working-at-height']);
  const [quizQuestion, setQuizQuestion] = useState('');
  const [quizCorrectAnswer, setQuizCorrectAnswer] = useState('');
  const [publishTarget, setPublishTarget] = useState<PublishTarget>('Platform Only');

  const [creating, setCreating] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);
  const [generatingAudioId, setGeneratingAudioId] = useState<string | null>(null);
  const [publishingYoutubeId, setPublishingYoutubeId] = useState<string | null>(null);
  const [distributingId, setDistributingId] = useState<string | null>(null);
  const [availableAudioUrl, setAvailableAudioUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function authHeaders() {
    let token = '';
    if (_user) token = await _user.getIdToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  function formatApiError(msg: string): string {
    if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      return 'Gemini AI rate/quota limit reached (429 RESOURCE_EXHAUSTED). Standard episode creation & RSS/social distribution generation continue working seamlessly.';
    }
    return msg;
  }

  async function loadElevenLabsStatus() {
    if (!isOwner) return;
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/publisher/elevenlabs', { headers });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; elevenlabs?: ElevenLabsCredentialStatus };
        if (data.ok && data.elevenlabs) {
          setElevenStatus(data.elevenlabs);
          if (data.elevenlabs.isConfigured) {
            setVoiceSource('elevenlabs');
          }
        }
      }
    } catch {
      // ignore load failure
    }
  }

  async function loadHub(focusId?: string) {
    setLoading(true);
    try {
      const res = await fetch('/api/podcasts/hub');
      const data = (await res.json()) as { ok?: boolean } & Partial<PodcastHubSummary>;
      if (data.ok && data.show && data.episodes && data.stats) {
        const nextHub: PodcastHubSummary = {
          show: data.show,
          episodes: data.episodes,
          stats: data.stats,
        };
        setHub(nextHub);
        const target =
          (focusId ? data.episodes.find((e) => e.episodeId === focusId) : null) ||
          (selectedEpisode
            ? data.episodes.find((e) => e.episodeId === selectedEpisode.episodeId)
            : null) ||
          data.episodes[0] ||
          null;
        setSelectedEpisode(target);
      }
    } catch {
      // ignore load error
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadHub();
    void loadElevenLabsStatus();
  }, [isOwner, _user]);

  useEffect(() => {
    let cancelled = false;
    async function checkAudioAvailability() {
      if (!selectedEpisode) {
        setAvailableAudioUrl(null);
        return;
      }
      if (selectedEpisode.audioUrl.startsWith('http')) {
        setAvailableAudioUrl(selectedEpisode.audioUrl);
        return;
      }
      try {
        const headRes = await fetch(selectedEpisode.audioUrl, { method: 'HEAD' });
        if (!cancelled) {
          setAvailableAudioUrl(headRes.ok ? selectedEpisode.audioUrl : null);
        }
      } catch {
        if (!cancelled) setAvailableAudioUrl(null);
      }
    }
    void checkAudioAvailability();
    return () => {
      cancelled = true;
    };
  }, [selectedEpisode?.episodeId, selectedEpisode?.audioUrl]);

  async function handleGenerateAiCopy() {
    if (!title.trim() || !summary.trim()) {
      setFeedback({
        type: 'error',
        text: 'Enter an Episode Title and Summary first to generate AI social & summary outputs.',
      });
      return;
    }
    setGeneratingAi(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/podcasts/ai-package', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          englishTitle: englishTitle.trim(),
          summary: summary.trim(),
          transcript: transcript.trim(),
          standardRef,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        package?: { englishTitle?: string; articleSummary?: string };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.package) {
        throw new Error(data.error || 'AI podcast copy generation failed.');
      }
      if (data.package.englishTitle && !englishTitle.trim()) {
        setEnglishTitle(data.package.englishTitle);
      }
      if (data.package.articleSummary && !transcript.trim()) {
        setTranscript(data.package.articleSummary);
      }
      setFeedback({
        type: 'success',
        text: 'AI Podcast Distribution Package synthesized and applied.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatApiError(err instanceof Error ? err.message : 'AI package failed.'),
      });
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handleCreateEpisode(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !transcript.trim()) {
      setFeedback({
        type: 'error',
        text: 'Episode Title, Summary, and Transcript are required.',
      });
      return;
    }
    setCreating(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const quizQuestions =
        quizQuestion.trim() && quizCorrectAnswer.trim()
          ? [
              {
                id: `pq-custom-${Date.now()}`,
                question: quizQuestion.trim(),
                options: [
                  quizCorrectAnswer.trim(),
                  'الاعتماد على الارتجال دون تقييم مخاطر',
                  'تأجيل فحص أدوات الحماية لبعد انتهاء الوردية',
                  'إلغاء تصاريح العمل الساخن',
                ],
                correctIndex: 0,
                explanation: `الإجابة المعتمدة وفق ${standardRef}.`,
                referencePoint: standardRef,
              },
            ]
          : undefined;

      const res = await fetch('/api/podcasts/episodes', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          englishTitle: englishTitle.trim() || undefined,
          category,
          durationLabel: durationLabel.trim(),
          host: host.trim(),
          standardRef: standardRef.trim(),
          audioUrl: audioUrl.trim() || undefined,
          summary: summary.trim(),
          transcript: transcript.trim(),
          relatedCourseIds: selectedCourseIds,
          relatedStickerKeys: selectedStickerKeys,
          quizQuestions,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        episode?: PodcastEpisodeRecord;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.episode) {
        throw new Error(data.error || 'Failed to create podcast episode.');
      }

      setSelectedEpisode(data.episode);
      let audioMsg = '';
      if (autoGenerateAudio) {
        try {
          const audioRes = await fetch(
            `/api/podcasts/episodes/${encodeURIComponent(data.episode.episodeId)}/generate-audio`,
            {
              method: 'POST',
              headers,
              body: JSON.stringify({
                voiceSource,
                hostVoice,
                coHostVoice,
                voiceMode,
                forceRegenerate: true,
              }),
            },
          );
          const audioJson = (await audioRes.json()) as {
            ok?: boolean;
            audioUrl?: string;
            voiceName?: string;
            fallbackReason?: string;
            error?: string;
          };
          if (audioRes.ok && audioJson.ok && audioJson.audioUrl) {
            setAvailableAudioUrl(`${audioJson.audioUrl}?t=${Date.now()}`);
            audioMsg = ` MP3 synthesized via ${audioJson.voiceName || voiceSource}.`;
            if (audioJson.fallbackReason) {
              audioMsg += ` (${audioJson.fallbackReason})`;
            }
          } else {
            audioMsg = ` Episode created, but MP3 generation failed: ${audioJson.error || 'Unknown error'}.`;
          }
        } catch {
          audioMsg = ' Episode created, but audio generation request failed.';
        }
      }
      await loadHub(data.episode.episodeId);
      setTitle('');
      setEnglishTitle('');
      setSummary('');
      setTranscript('');
      setAudioUrl('');
      setQuizQuestion('');
      setQuizCorrectAnswer('');
      setFeedback({
        type: 'success',
        text: `Episode "${data.episode.title}" published.${audioMsg} Episode Page, RSS Entry, Article Summary, Facebook Teaser & YouTube Description generated.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to create episode.',
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleSaveElevenLabsSettings() {
    setSavingEleven(true);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch('/api/publisher/elevenlabs', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...(elevenApiKeyDraft.trim() ? { apiKey: elevenApiKeyDraft.trim() } : {}),
          ...(elevenVoiceIdDraft.trim() ? { voiceId: elevenVoiceIdDraft.trim() } : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        elevenlabs?: ElevenLabsCredentialStatus;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.elevenlabs) {
        throw new Error(data.error || 'Failed to save ElevenLabs credentials.');
      }
      setElevenStatus(data.elevenlabs);
      setElevenApiKeyDraft('');
      setElevenVoiceIdDraft('');
      if (data.elevenlabs.isConfigured) {
        setVoiceSource('elevenlabs');
      }
      setFeedback({
        type: 'success',
        text: 'ElevenLabs voice cloning credentials saved securely (owner-only encrypted vault).',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save ElevenLabs credentials.',
      });
    } finally {
      setSavingEleven(false);
    }
  }

  async function handleGenerateEpisodeAudio(epId: string) {
    setGeneratingAudioId(epId);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/podcasts/episodes/${encodeURIComponent(epId)}/generate-audio`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          voiceSource,
          hostVoice,
          coHostVoice,
          voiceMode,
          forceRegenerate: true,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        audioUrl?: string;
        provider?: string;
        voiceName?: string;
        fallbackUsed?: boolean;
        fallbackReason?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.audioUrl) {
        throw new Error(data.error || 'Podcast audio synthesis failed.');
      }
      setAvailableAudioUrl(`${data.audioUrl}?t=${Date.now()}`);
      await loadHub(epId);
      setFeedback({
        type: 'success',
        text: data.fallbackUsed
          ? `Synthesized MP3 via ${data.voiceName || 'Gemini Studio Audio'} (${data.fallbackReason})`
          : `Synthesized high-quality MP3 via ${data.voiceName || data.provider}. Ready to play, download, or sync to RSS & YouTube.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatApiError(err instanceof Error ? err.message : 'Audio generation failed.'),
      });
    } finally {
      setGeneratingAudioId(null);
    }
  }

  async function handlePublishYouTube(epId: string) {
    setPublishingYoutubeId(epId);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`/api/podcasts/episodes/${encodeURIComponent(epId)}/publish-youtube`, {
        method: 'POST',
        headers,
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'YouTube podcast publish failed.');
      }
      await loadHub(epId);
      setFeedback({
        type: 'success',
        text: data.message || 'Episode synced with YouTube Podcasts & RSS feed.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to publish to YouTube.',
      });
    } finally {
      setPublishingYoutubeId(null);
    }
  }

  async function handlePublishDistribution(epId: string) {
    setDistributingId(epId);
    setFeedback(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(
        `/api/podcasts/episodes/${encodeURIComponent(epId)}/publish-distribution`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ publishTarget }),
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        contentItemId?: string;
        facebookPostId?: string | null;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Distribution publish failed.');
      }
      await loadHub(epId);
      setFeedback({
        type: 'success',
        text: `Podcast episode synced to Content Center (${data.contentItemId}) with target: ${publishTarget}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to distribute episode.',
      });
    } finally {
      setDistributingId(null);
    }
  }

  async function handleDeleteEpisode(epId: string) {
    try {
      const headers = await authHeaders();
      await fetch(`/api/podcasts/episodes/${encodeURIComponent(epId)}`, {
        method: 'DELETE',
        headers,
      });
      await loadHub();
      setFeedback({ type: 'success', text: `Deleted episode ${epId}.` });
    } catch {
      // ignore
    }
  }

  const advancedCourses = SEED_CATALOG.filter((c) => c.category === 'advanced_course');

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
            onClick={() => onNavigate('/admin/content-center')}
            className="inline-flex items-center gap-2 text-sm font-extrabold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-400" />
            <span>Safe Era Podcast Studio</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => onNavigate('/admin/content-center')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Content Center
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/ai-writer')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              AI Writer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin/publisher-settings')}
              className="hover:text-white hover:underline whitespace-nowrap shrink-0 text-emerald-300 cursor-pointer"
            >
              Publisher Settings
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
              onClick={() => onNavigate('/podcast')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              View /podcast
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

        {/* KPI Strip */}
        {hub && (
          <section
            data-testid="admin-podcast-kpis"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-xs text-slate-400">Master Episodes</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                {hub.stats.totalEpisodes}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-xs text-slate-400">RSS Valid Entries</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-400">
                {hub.stats.rssItemsCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-xs text-slate-400">Linked Stickers</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-amber-300">
                {hub.stats.linkedStickersCount}
              </div>
            </div>
            <div className="rounded-xl bg-[#0F172A] border border-slate-800 p-4 space-y-1">
              <div className="text-xs text-slate-400">Directories Ready</div>
              <div className="text-sm font-bold text-sky-300 pt-1">
                Spotify · Apple · Amazon · YouTube · Podcast Index
              </div>
            </div>
          </section>
        )}

        {/* Voice Engine Selector & Owner ElevenLabs Settings Bar */}
        <section
          data-testid="podcast-voice-source-selector"
          className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <h2 className="text-sm font-extrabold text-white">
                  Human-Grade Podcast Voice Engine (MP3)
                </h2>
                <p className="text-slate-400">
                  Choose personal voice cloning (ElevenLabs Multilingual v2) or natural free Gemini Studio Human Voices with automatic fallback.
                </p>
              </div>
            </div>

            {isOwner && (
              <button
                type="button"
                data-testid="podcast-studio-elevenlabs-toggle"
                onClick={() => setShowElevenDrawer((prev) => !prev)}
                className="px-3 py-1.5 rounded-lg border border-amber-500/30 bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Configure ElevenLabs Voice</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              data-testid="voice-source-option-elevenlabs"
              onClick={() => setVoiceSource('elevenlabs')}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                voiceSource === 'elevenlabs'
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-white text-sm">
                  My Cloned Voice (ElevenLabs)
                </span>
                <span
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                    elevenStatus?.isConfigured
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {elevenStatus?.isConfigured ? 'Cloned Voice Ready' : 'Auto-Fallback -> Gemini'}
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Uses your personal ElevenLabs voice clone (<span className="font-mono">eleven_multilingual_v2</span>) to output studio MP3. Falls back to Gemini Native Audio if unset or quota is reached.
              </p>
            </button>

            <button
              type="button"
              data-testid="voice-source-option-gemini"
              onClick={() => setVoiceSource('gemini')}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                voiceSource === 'gemini'
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-white text-sm">
                  Studio Human AI Voice (Free Gemini Audio)
                </span>
                <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  Built-in Free
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed">
                Natural studio hosts (<span className="font-mono">Charon</span>, <span className="font-mono">Puck</span>, <span className="font-mono">Aoede</span>) with human pacing, emotional inflection, and fluent Arabic/English pronunciation.
              </p>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="space-y-1">
              <label className="font-bold text-slate-300" htmlFor="gemini-host-voice-select">
                Primary Host Voice (Studio / Fallback)
              </label>
              <select
                id="gemini-host-voice-select"
                value={hostVoice}
                onChange={(e) => setHostVoice(e.target.value as PodcastGeminiVoiceName)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                <option value="Charon">Charon — Warm Authoritative Host</option>
                <option value="Puck">Puck — Crisp Energetic Host</option>
                <option value="Aoede">Aoede — Expressive Studio Voice</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-300" htmlFor="gemini-cohost-voice-select">
                Co-Host Voice (Dialogue Mode)
              </label>
              <select
                id="gemini-cohost-voice-select"
                value={coHostVoice}
                onChange={(e) => setCoHostVoice(e.target.value as PodcastGeminiVoiceName)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                <option value="Aoede">Aoede — Natural Co-Host</option>
                <option value="Charon">Charon — Technical Analyst</option>
                <option value="Puck">Puck — Field Interviewer</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-300" htmlFor="gemini-voice-mode-select">
                Narration Format
              </label>
              <select
                id="gemini-voice-mode-select"
                value={voiceMode}
                onChange={(e) => setVoiceMode(e.target.value as typeof voiceMode)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              >
                <option value="auto">Auto (Detect Dialogue Scripts)</option>
                <option value="single">Single Host Narration</option>
                <option value="dual">Dual-Host Conversation</option>
              </select>
            </div>
          </div>

          {/* Owner-Only ElevenLabs Credentials Drawer inside Podcast Studio */}
          {isOwner && showElevenDrawer && (
            <div
              data-testid="podcast-studio-elevenlabs-drawer"
              className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2 text-emerald-300 font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Owner ElevenLabs Voice Cloning Credentials</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Synced with /admin/publisher-settings
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <label htmlFor="studio-el-apikey" className="text-slate-300">
                      ELEVENLABS_API_KEY
                    </label>
                    <span className={elevenStatus?.apiKey.isConfigured ? 'text-emerald-400' : 'text-rose-400'}>
                      {elevenStatus?.apiKey.isConfigured ? elevenStatus.apiKey.maskedValue : 'MISSING'}
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id="studio-el-apikey"
                      data-testid="studio-el-apikey-input"
                      type={showElevenApiKey ? 'text' : 'password'}
                      value={elevenApiKeyDraft}
                      onChange={(e) => setElevenApiKeyDraft(e.target.value)}
                      placeholder={elevenStatus?.apiKey.isConfigured ? `${elevenStatus.apiKey.maskedValue} (unchanged)` : 'sk_...'}
                      autoComplete="off"
                      className="w-full px-3 pr-9 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowElevenApiKey((v) => !v)}
                      className="absolute right-2 text-slate-400 hover:text-white p-1 cursor-pointer"
                      aria-label={showElevenApiKey ? 'Hide ElevenLabs API Key' : 'Show ElevenLabs API Key'}
                    >
                      {showElevenApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <label htmlFor="studio-el-voiceid" className="text-slate-300">
                      ELEVENLABS_VOICE_ID
                    </label>
                    <span className={elevenStatus?.voiceId.isConfigured ? 'text-emerald-400' : 'text-rose-400'}>
                      {elevenStatus?.voiceId.isConfigured ? elevenStatus.voiceId.maskedValue : 'MISSING'}
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      id="studio-el-voiceid"
                      data-testid="studio-el-voiceid-input"
                      type={showElevenVoiceId ? 'text' : 'password'}
                      value={elevenVoiceIdDraft}
                      onChange={(e) => setElevenVoiceIdDraft(e.target.value)}
                      placeholder={elevenStatus?.voiceId.isConfigured ? `${elevenStatus.voiceId.maskedValue} (unchanged)` : 'Voice ID'}
                      autoComplete="off"
                      className="w-full px-3 pr-9 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowElevenVoiceId((v) => !v)}
                      className="absolute right-2 text-slate-400 hover:text-white p-1 cursor-pointer"
                      aria-label={showElevenVoiceId ? 'Hide ElevenLabs Voice ID' : 'Show ElevenLabs Voice ID'}
                    >
                      {showElevenVoiceId ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  data-testid="studio-el-save-btn"
                  disabled={savingEleven}
                  onClick={() => void handleSaveElevenLabsSettings()}
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingEleven ? 'Saving...' : 'Save Voice Credentials'}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Create Episode & Multi-Channel Distribution Output Studio */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateEpisode}
            data-testid="admin-podcast-create-form"
            className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Mic className="w-4 h-4 text-emerald-400" />
                <span>Create Master Podcast Episode</span>
              </div>
              <button
                type="button"
                disabled={generatingAi}
                onClick={() => void handleGenerateAiCopy()}
                className="px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{generatingAi ? 'Generating AI...' : 'AI Enrich Copy'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-title-input">
                  Episode Title (Arabic/Primary)
                </label>
                <input
                  id="ep-title-input"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: تأمين العمل على السقالات والمرتفعات"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-en-title-input">
                  English Episode Title
                </label>
                <input
                  id="ep-en-title-input"
                  type="text"
                  value={englishTitle}
                  onChange={(e) => setEnglishTitle(e.target.value)}
                  placeholder="e.g. Scaffolding & Working at Height Controls"
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-category-select">
                  Series
                </label>
                <select
                  id="ep-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as typeof category)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                >
                  <option value="free_podcast">Why Safety (Season 1)</option>
                  <option value="paid_podcast">Career Gateway (Season 2)</option>
                  <option value="advanced_course">Technical Masterclass</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-duration-input">
                  Duration
                </label>
                <input
                  id="ep-duration-input"
                  type="text"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-standard-input">
                  Standard Ref
                </label>
                <input
                  id="ep-standard-input"
                  type="text"
                  value={standardRef}
                  onChange={(e) => setStandardRef(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-host-input">
                  Host
                </label>
                <input
                  id="ep-host-input"
                  type="text"
                  value={host}
                  onChange={(e) => setHost(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-audio-url-input">
                  Audio URL (optional, auto-MP3 if blank)
                </label>
                <input
                  id="ep-audio-url-input"
                  type="text"
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  placeholder="/media/audio/episode_custom.mp3 or https://..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-300" htmlFor="ep-summary-input">
                Episode Summary
              </label>
              <textarea
                id="ep-summary-input"
                rows={2}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Key episode takeaway and field safety scope..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-300" htmlFor="ep-transcript-input">
                Full Episode Transcript / Script
              </label>
              <textarea
                id="ep-transcript-input"
                rows={4}
                required
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Complete episode transcript for SEO, article summary, and Podcast 2.0 transcript..."
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
              />
            </div>

            {/* Linked Courses, Stickers & Quiz */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-800 pt-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-course-select">
                  Related Course
                </label>
                <select
                  id="ep-course-select"
                  value={selectedCourseIds[0] || ''}
                  onChange={(e) => setSelectedCourseIds(e.target.value ? [e.target.value] : [])}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                >
                  {advancedCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.credentialCode} · {c.englishTitle || c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-sticker-select">
                  Related Helmet Sticker
                </label>
                <select
                  id="ep-sticker-select"
                  value={selectedStickerKeys[0] || ''}
                  onChange={(e) => setSelectedStickerKeys(e.target.value ? [e.target.value] : [])}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                >
                  {STICKER_CATALOG.map((st) => (
                    <option key={st.key} value={st.key}>
                      {st.code} · {st.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-quiz-q-input">
                  Related Quiz Question (optional)
                </label>
                <input
                  id="ep-quiz-q-input"
                  type="text"
                  value={quizQuestion}
                  onChange={(e) => setQuizQuestion(e.target.value)}
                  placeholder="Optional verification question..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-300" htmlFor="ep-quiz-a-input">
                  Correct Answer
                </label>
                <input
                  id="ep-quiz-a-input"
                  type="text"
                  value={quizCorrectAnswer}
                  onChange={(e) => setQuizCorrectAnswer(e.target.value)}
                  placeholder="Correct control measure..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                data-testid="auto-generate-mp3-checkbox"
                checked={autoGenerateAudio}
                onChange={(e) => setAutoGenerateAudio(e.target.checked)}
                className="accent-emerald-500 w-4 h-4 rounded"
              />
              <span className="text-slate-200 font-semibold">
                Synthesize MP3 podcast audio immediately using{' '}
                <span className="text-emerald-400">
                  {voiceSource === 'elevenlabs'
                    ? 'My Cloned Voice (ElevenLabs)'
                    : `Studio Human AI Voice (${hostVoice})`}
                </span>
              </span>
            </label>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-white font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>
                {creating
                  ? 'Creating Episode & Generating Distribution...'
                  : 'Create Episode & Auto-Generate Distribution Pack'}
              </span>
            </button>
          </form>

          {/* Auto-Generated Distribution Pack Inspector */}
          <div
            data-testid="admin-podcast-distribution-inspector"
            className="lg:col-span-6 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
          >
            {!selectedEpisode ? (
              <div className="text-slate-400 p-8 text-center">
                Select an episode from the master catalog or create a new episode to inspect its auto-generated RSS entry, Article Summary, Facebook Teaser, Telegram Post, and YouTube Description.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="text-emerald-400 font-mono font-bold">
                      {selectedEpisode.episodeId} · RSS GUID: {selectedEpisode.distribution.rssGuid}
                    </div>
                    <h2 className="text-base font-extrabold text-white mt-0.5">
                      {selectedEpisode.englishTitle}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/podcast/${selectedEpisode.episodeId}`)}
                    className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Open Episode Page</span>
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                  </button>
                </div>

                {/* Human MP3 Audio Production, Download & Direct YouTube + RSS Controls */}
                <div
                  data-testid="podcast-audio-studio-bar"
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-slate-200 flex items-center gap-1.5">
                      <Mic className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Podcast Audio &amp; Syndication</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {selectedEpisode.voiceName ||
                        (availableAudioUrl ? 'Studio Audio Ready' : 'Not Synthesized Yet')}
                    </span>
                  </div>

                  {availableAudioUrl && (
                    <audio
                      controls
                      data-testid="inspector-audio-player"
                      src={availableAudioUrl}
                      className="w-full h-9"
                    />
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="generate-episode-audio-btn"
                      disabled={generatingAudioId === selectedEpisode.episodeId}
                      onClick={() => void handleGenerateEpisodeAudio(selectedEpisode.episodeId)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>
                        {generatingAudioId === selectedEpisode.episodeId
                          ? 'Synthesizing MP3...'
                          : availableAudioUrl
                            ? 'Regenerate MP3 Audio'
                            : 'Generate Human Audio (MP3)'}
                      </span>
                    </button>

                    <a
                      href={`/api/podcasts/episodes/${encodeURIComponent(selectedEpisode.episodeId)}/download-audio`}
                      download={`SafeEra-${selectedEpisode.episodeId}.mp3`}
                      data-testid="download-episode-mp3-btn"
                      className={`px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold inline-flex items-center gap-1.5 ${
                        availableAudioUrl ? '' : 'opacity-60'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Download MP3</span>
                    </a>

                    <a
                      href="/podcast/rss.xml"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="inspector-rss-sync-link"
                      className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold inline-flex items-center gap-1.5"
                    >
                      <Rss className="w-3.5 h-3.5" />
                      <span>Publish / Inspect RSS Feed</span>
                    </a>

                    <button
                      type="button"
                      data-testid="publish-episode-youtube-btn"
                      disabled={publishingYoutubeId === selectedEpisode.episodeId}
                      onClick={() => void handlePublishYouTube(selectedEpisode.episodeId)}
                      className="px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Youtube className="w-3.5 h-3.5 text-rose-400" />
                      <span>
                        {publishingYoutubeId === selectedEpisode.episodeId
                          ? 'Syncing YouTube...'
                          : selectedEpisode.youtubePublishStatus === 'Published'
                            ? 'Synced to YouTube'
                            : 'Publish to YouTube'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Publish to Content Center / Facebook Teaser */}
                <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-800">
                  <select
                    aria-label="Distribution target"
                    value={publishTarget}
                    onChange={(e) => setPublishTarget(e.target.value as PublishTarget)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="Platform Only">Publish to /news Feed</option>
                    <option value="Both">Both (/news + Facebook Teaser)</option>
                  </select>
                  <button
                    type="button"
                    disabled={distributingId === selectedEpisode.episodeId}
                    onClick={() => void handlePublishDistribution(selectedEpisode.episodeId)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0B5D4B] hover:bg-[#094d3e] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {distributingId === selectedEpisode.episodeId
                        ? 'Distributing...'
                        : 'Publish Episode Announcement'}
                    </span>
                  </button>
                </div>

                {/* 5 Generated Outputs */}
                <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  <div className="space-y-1">
                    <div className="font-extrabold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>1. Article Summary</span>
                    </div>
                    <p dir="rtl" className="text-slate-300 whitespace-pre-line leading-relaxed">
                      {selectedEpisode.distribution.articleSummary}
                    </p>
                  </div>

                  <div className="space-y-1 border-t border-slate-800 pt-3">
                    <div className="font-extrabold text-sky-300">2. Facebook Teaser (Traffic Funnel Only)</div>
                    <div className="font-bold text-white">
                      {selectedEpisode.distribution.facebookTeaser.headline}
                    </div>
                    <p className="text-slate-300">
                      {selectedEpisode.distribution.facebookTeaser.summary}
                    </p>
                    <div className="text-slate-400 font-mono">
                      {selectedEpisode.distribution.facebookTeaser.targetUrl}
                    </div>
                  </div>

                  <div className="space-y-1 border-t border-slate-800 pt-3">
                    <div className="font-extrabold text-amber-300">3. Telegram Post</div>
                    <pre dir="rtl" className="text-slate-300 whitespace-pre-wrap font-sans">
                      {selectedEpisode.distribution.telegramPost}
                    </pre>
                  </div>

                  <div className="space-y-1 border-t border-slate-800 pt-3">
                    <div className="font-extrabold text-rose-300">4. YouTube Description</div>
                    <pre className="text-slate-300 whitespace-pre-wrap font-sans">
                      {selectedEpisode.distribution.youtubeDescription}
                    </pre>
                  </div>

                  <div className="space-y-1 border-t border-slate-800 pt-3">
                    <div className="font-extrabold text-emerald-400 flex items-center gap-1.5">
                      <Rss className="w-3.5 h-3.5" />
                      <span>5. RSS 2.0 Feed Entry XML (/podcast/rss.xml)</span>
                    </div>
                    <pre className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-x-auto">
                      {selectedEpisode.distribution.rssEntryXml}
                    </pre>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Master Episodes Catalog Table */}
        <section
          data-testid="admin-podcast-episodes-table"
          className="rounded-2xl bg-[#0F172A] border border-slate-800 p-6 space-y-4 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-white">
              Master Podcast Catalog &amp; Distribution Records
            </h2>
            <a
              href="/podcast/rss.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 font-bold hover:underline inline-flex items-center gap-1"
            >
              <Rss className="w-3.5 h-3.5" />
              <span>Inspect Live XML Feed</span>
            </a>
          </div>

          {loading || !hub ? (
            <div className="py-8 text-center text-slate-400">Loading master podcast records...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5 pr-4 font-bold">Episode</th>
                    <th className="py-2.5 px-3 font-bold">Title</th>
                    <th className="py-2.5 px-3 font-bold">Audio URL</th>
                    <th className="py-2.5 px-3 font-bold">Links</th>
                    <th className="py-2.5 px-3 font-bold text-right">Plays</th>
                    <th className="py-2.5 pl-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {hub.episodes.map((ep) => (
                    <tr
                      key={ep.episodeId}
                      className={`hover:bg-slate-900/60 ${
                        selectedEpisode?.episodeId === ep.episodeId ? 'bg-emerald-500/5' : ''
                      }`}
                    >
                      <td className="py-2.5 pr-4 font-mono tabular-nums text-emerald-400 whitespace-nowrap">
                        {ep.episodeId}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-white max-w-xs truncate">
                        {ep.englishTitle}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-400 max-w-[180px] truncate">
                        {ep.audioUrl}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">
                        {ep.relatedCourses.length}C · {ep.relatedStickers.length}S ·{' '}
                        {ep.relatedQuizzes.length}Q
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-slate-200">
                        {ep.playsCount}
                      </td>
                      <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedEpisode(ep)}
                          className="text-sky-300 hover:underline font-semibold cursor-pointer"
                        >
                          Inspect Pack
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/podcast/${ep.episodeId}`)}
                          className="text-emerald-400 hover:underline font-semibold cursor-pointer"
                        >
                          Page
                        </button>
                        {!ep.episodeId.startsWith('ep-free-') &&
                          !ep.episodeId.startsWith('ep-paid-') && (
                            <button
                              type="button"
                              aria-label={`Delete ${ep.episodeId}`}
                              onClick={() => void handleDeleteEpisode(ep.episodeId)}
                              className="text-rose-400 hover:text-rose-300 inline-flex items-center cursor-pointer align-middle"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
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
