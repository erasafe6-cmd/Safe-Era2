import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  Headphones,
  Loader2,
  Pause,
  Play,
  Send,
  X,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { CatalogItem } from '../data/seedCatalog';
import type { Entitlement, IssuedCredential, QuizAttempt } from '../types/platform';
import type { User } from '../lib/firebase';
import { CourseStudyPackPanel } from './CourseStudyPackPanel';

export interface CourseAudioTrack {
  id: string;
  trackIndex: number;
  title: string;
  durationLabel: string;
  focusPoint: string;
  scriptSnippet: string;
}

interface CourseGatewayModalProps {
  item: CatalogItem;
  user: User | null;
  isAdmin?: boolean;
  userName: string;
  studentCode: string;
  credential?: IssuedCredential;
  attempt?: QuizAttempt;
  entitlement?: Entitlement;
  onClose: () => void;
  onOpenQuiz: (item: CatalogItem) => void;
  onOpenStudyPack: (item: CatalogItem) => void;
  onOpenCredential?: (credential: IssuedCredential) => void;
  onSignInPrompt: () => void;
}

export function CourseGatewayModal({
  item,
  user,
  isAdmin = false,
  userName,
  studentCode,
  credential,
  attempt,
  entitlement,
  onClose,
  onOpenQuiz,
  onOpenStudyPack,
  onOpenCredential,
  onSignInPrompt,
}: CourseGatewayModalProps) {
  const tracks: CourseAudioTrack[] = useMemo(() => {
    if (item.modules && item.modules.length > 0) {
      return item.modules.map((m, idx) => ({
        id: `${item.id}_track_${idx + 1}`,
        trackIndex: idx,
        title: m.title,
        durationLabel: m.duration || '08:30 دقيقة',
        focusPoint: (m.topics || []).slice(0, 3).join(' · ') || 'المفاهيم الهندسية والتطبيق الميداني',
        scriptSnippet: `${item.title} - ${m.title}.\nالمحاور: ${(m.topics || []).join('، ')}.\nوفق المرجع القياسي: ${item.standardRef}.\n${item.script.slice(idx * 650, (idx + 1) * 650 + 450)}`,
      }));
    }

    return [
      {
        id: `${item.id}_track_1`,
        trackIndex: 0,
        title: 'المقطع الأول: المدخل التأسيسي والأهداف الحرجة',
        durationLabel: '07:45 دقيقة',
        focusPoint: 'فهم اشتراطات الكود وحماية الأرواح قبل بدء العمل',
        scriptSnippet: `المقطع الأول من ${item.title}: المدخل التأسيسي وأهداف السلامة الحرجة.\nتقديم: ${item.instructor}.\nالمرجع: ${item.standardRef}.\n${item.script.slice(0, 950)}`,
      },
      {
        id: `${item.id}_track_2`,
        trackIndex: 1,
        title: 'المقطع الثاني: تحليل المخاطر وتفكيك التصرفات غير الآمنة',
        durationLabel: '10:15 دقيقة',
        focusPoint: 'رصد الظروف الخطرة وتقييم احتمالية وشدة الحوادث',
        scriptSnippet: `المقطع الثاني من ${item.title}: تحليل المخاطر وتفكيك التصرفات غير الآمنة.\n${item.script.slice(950, 1950)}`,
      },
      {
        id: `${item.id}_track_3`,
        trackIndex: 2,
        title: 'المقطع الثالث: الضوابط الهندسية وتدابير الحماية الميدانية',
        durationLabel: '12:30 دقيقة',
        focusPoint: 'إجراءات السيطرة وفق هرم التحكم ومهمات الوقاية الشخصية',
        scriptSnippet: `المقطع الثالث من ${item.title}: الضوابط الهندسية وتدابير الحماية الميدانية وفق معايير ${item.standardRef}.\n${item.script.slice(1950, 3050)}`,
      },
      {
        id: `${item.id}_track_4`,
        trackIndex: 3,
        title: 'المقطع الرابع: خطة الطوارئ والمسؤوليات والعودة الآمنة',
        durationLabel: '08:20 دقيقة',
        focusPoint: 'بروتوكول الاستجابة الفورية والتبليغ لحماية الزملاء والمنشأة',
        scriptSnippet: `المقطع الرابع من ${item.title}: خطة الطوارئ والمسؤوليات العملية للعودة للبيت سالماً.\n${item.script.slice(3050, 4200)}`,
      },
    ];
  }, [item]);

  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [completedTracks, setCompletedTracks] = useState<Record<number, boolean>>({});
  const [cachedTrackUrls, setCachedTrackUrls] = useState<Record<string, string>>({});
  const [generatingTrack, setGeneratingTrack] = useState(false);
  const [trackAudioError, setTrackAudioError] = useState<string | null>(null);
  const [downloadingTrack, setDownloadingTrack] = useState(false);
  const [publishingTrack, setPublishingTrack] = useState(false);
  const [trackTgNotice, setTrackTgNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrack = tracks[activeTrackIndex] || tracks[0];
  const currentAudioUrl = cachedTrackUrls[currentTrack.id] || null;

  // Load persisted audio index on mount so cached tracks play instantaneously forever
  useEffect(() => {
    let active = true;
    fetch('/api/podcast/audio-index')
      .then((r) => r.json())
      .then((d: { audioMap?: Record<string, string> }) => {
        if (!active || !d?.audioMap) return;
        setCachedTrackUrls((prev) => ({ ...d.audioMap!, ...prev }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function ensureTrackAudio(track: CourseAudioTrack): Promise<string> {
    if (cachedTrackUrls[track.id]) {
      return cachedTrackUrls[track.id];
    }
    const res = await fetch('/api/podcast/generate-audio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        episodeId: track.id,
        title: `${item.title} — ${track.title}`,
        script: track.scriptSnippet,
        description: track.focusPoint,
        categoryLabel:
          item.category === 'paid_podcast'
            ? 'بوابتك للمجال'
            : item.category === 'advanced_course'
              ? 'التأهيل الفني'
              : 'لماذا السلامة',
      }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      audioUrl?: string;
      error?: string;
    };
    if (!res.ok || !data.audioUrl) {
      throw new Error(data.error || 'تعذر توليد الصوت الاحترافي للمقطع.');
    }
    setCachedTrackUrls((prev) => ({ ...prev, [track.id]: data.audioUrl! }));
    return data.audioUrl;
  }

  useEffect(() => {
    setTrackTgNotice(null);
    setTrackAudioError(null);
    if (cachedTrackUrls[currentTrack.id]) {
      setGeneratingTrack(false);
      return;
    }

    let active = true;
    setGeneratingTrack(true);
    ensureTrackAudio(currentTrack)
      .then(() => {
        if (!active) return;
        setGeneratingTrack(false);
      })
      .catch((err) => {
        if (!active) return;
        setGeneratingTrack(false);
        setTrackAudioError(err instanceof Error ? err.message : 'تعذر تجهيز الصوت.');
      });

    return () => {
      active = false;
    };
  }, [currentTrack.id]);

  async function handleTogglePlay() {
    setTrackAudioError(null);
    try {
      if (!cachedTrackUrls[currentTrack.id]) {
        setGeneratingTrack(true);
        await ensureTrackAudio(currentTrack);
        setGeneratingTrack(false);
      }
      if (!audioRef.current) return;
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.playbackRate = playbackRate;
        await audioRef.current.play();
        setIsPlaying(true);
      }
    } catch (err) {
      setGeneratingTrack(false);
      setIsPlaying(false);
      setTrackAudioError(err instanceof Error ? err.message : 'تعذر تشغيل المقطع الصوتي.');
    }
  }

  function handleNextTrack() {
    if (activeTrackIndex < tracks.length - 1) {
      setActiveTrackIndex((prev) => prev + 1);
      setIsPlaying(false);
    }
  }

  function handlePrevTrack() {
    if (activeTrackIndex > 0) {
      setActiveTrackIndex((prev) => prev - 1);
      setIsPlaying(false);
    }
  }

  async function handleDownloadCurrentTrackAudio() {
    setDownloadingTrack(true);
    try {
      const url = await ensureTrackAudio(currentTrack);
      const res = await fetch(url);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = `${item.id}-track-${activeTrackIndex + 1}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objUrl), 1500);
    } catch (err) {
      setTrackAudioError(err instanceof Error ? err.message : 'تعذر تحميل المقطع.');
    } finally {
      setDownloadingTrack(false);
    }
  }

  async function handlePublishCurrentTrackTelegram() {
    if (!user || !isAdmin) return;
    setPublishingTrack(true);
    setTrackTgNotice(null);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/telegram/publish-episode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          episodeId: currentTrack.id,
          title: `${item.title} — ${currentTrack.title}`,
          script: currentTrack.scriptSnippet,
          description: currentTrack.focusPoint,
          categoryLabel: item.standardRef,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        audioUrl?: string;
        error?: string;
      };
      if (data.audioUrl) {
        setCachedTrackUrls((prev) => ({ ...prev, [currentTrack.id]: data.audioUrl! }));
      }
      if (!res.ok || !data.ok) {
        setTrackTgNotice({
          ok: false,
          msg: data.error || 'تعذر إرسال المقطع للقناة.',
        });
      } else {
        setTrackTgNotice({
          ok: true,
          msg: `تم نشر ${currentTrack.title} بنجاح على قناة Safe Era في التليجرام ✅`,
        });
      }
    } catch (err) {
      setTrackTgNotice({
        ok: false,
        msg: err instanceof Error ? err.message : 'تعذر الاتصال بخدمة التليجرام.',
      });
    } finally {
      setPublishingTrack(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-start justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-6xl w-full my-4 overflow-hidden shadow-2xl flex flex-col">
        {/* Gateway Header Banner */}
        <div className="bg-gradient-to-r from-[#064E3B] via-[#047857] to-[#0F172A] text-white p-5 sm:p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(197,155,56,0.18),transparent_50%)] pointer-events-none" />

          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="bg-white/15 backdrop-blur-xs text-white px-2.5 py-1 rounded-md font-semibold flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-[#F59E0B]" />
                  بوابة الكورس التدريبية المعتمدة
                </span>
                <span className="bg-[#C59B38]/30 text-[#FDE68A] px-2 py-0.5 rounded font-mono-num font-semibold ltr-inline">
                  {item.standardRef}
                </span>
                <span className="text-white/80">
                  تقديم: <strong className="text-white">{item.instructor}</strong>
                </span>
                {entitlement && (
                  <span className="bg-emerald-500/25 text-emerald-100 px-2 py-0.5 rounded font-semibold">
                    مفعّل بالكامل
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-bold leading-snug">{item.title}</h2>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-2">
                {item.description}
              </p>
            </div>

            <div className="flex flex-col items-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق بوابة الكورس"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="bg-black/30 border border-white/15 rounded-lg px-3 py-1.5 text-right">
                <div className="text-[10px] text-slate-300">كود المشترك المعتمد:</div>
                <div className="font-mono-num font-bold text-[#FDE68A] text-xs ltr-inline">
                  {studentCode}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Flexible Side-by-Side Workspace: Audio Player + Study Pack & Illustrated Cards */}
        <div className="p-5 sm:p-6 grid lg:grid-cols-12 gap-6 items-start">
          {/* Column 1: Audio Player + Sequential Playlist */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-[#EEF1F4] border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#064E3B] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#064E3B]">
                      صوت مهندس سلامة شاب هادئ (توليد وحفظ دائم بالذكاء الاصطناعي)
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-[#C59B38]" />
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">
                    المقطع {activeTrackIndex + 1} من {tracks.length}: {currentTrack.title}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono-num">
                    المدة التقديرية: {currentTrack.durationLabel}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                {[1, 1.25, 1.5].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      setPlaybackRate(rate);
                      if (audioRef.current) audioRef.current.playbackRate = rate;
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-mono-num font-semibold border transition-colors ${
                      playbackRate === rate
                        ? 'border-[#064E3B] bg-[#064E3B] text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeTrackIndex === 0}
                    onClick={handlePrevTrack}
                    className="p-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                    title="المقطع السابق"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={generatingTrack}
                    onClick={() => void handleTogglePlay()}
                    className="px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                  >
                    {generatingTrack ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>تجهيز الصوت الدائم...</span>
                      </>
                    ) : isPlaying ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>إيقاف مؤقت</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>تشغيل المقطع</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={activeTrackIndex === tracks.length - 1}
                    onClick={handleNextTrack}
                    className="p-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                    title="المقطع التالي"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={downloadingTrack || generatingTrack}
                    onClick={() => void handleDownloadCurrentTrackAudio()}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 transition-colors flex items-center gap-1"
                  >
                    {downloadingTrack ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-[#064E3B]" />
                    )}
                    <span>تحميل الصوت</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      disabled={publishingTrack || generatingTrack}
                      onClick={() => void handlePublishCurrentTrackTelegram()}
                      className="px-3 py-1.5 rounded-lg border border-[#064E3B] bg-[#064E3B]/10 text-[#064E3B] text-xs font-semibold hover:bg-[#064E3B]/20 disabled:opacity-50 transition-colors flex items-center gap-1"
                    >
                      {publishingTrack ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>نشر تليجرام</span>
                    </button>
                  )}
                </div>
              </div>

              {currentAudioUrl && (
                <audio
                  ref={audioRef}
                  src={currentAudioUrl}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => {
                    setIsPlaying(false);
                    setCompletedTracks((prev) => ({ ...prev, [activeTrackIndex]: true }));
                    if (activeTrackIndex < tracks.length - 1) {
                      setActiveTrackIndex((prev) => prev + 1);
                    }
                  }}
                  className="w-full h-9"
                  controls
                />
              )}

              {trackAudioError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {trackAudioError}
                </div>
              )}

              {trackTgNotice && (
                <div
                  className={`p-3 rounded-lg text-xs font-semibold ${
                    trackTgNotice.ok
                      ? 'bg-emerald-50 border border-emerald-200 text-[#064E3B]'
                      : 'bg-red-50 border border-red-200 text-red-700'
                  }`}
                >
                  {trackTgNotice.msg}
                </div>
              )}
            </div>

            {/* Sequential Playlist */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">
                  قائمة المقاطع الصوتية المتسلسلة للكورس
                </h3>
                <span className="text-xs font-mono-num text-slate-500 font-semibold">
                  {tracks.length} مقاطع
                </span>
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {tracks.map((trk, idx) => {
                  const isSelected = idx === activeTrackIndex;
                  const isDone = Boolean(completedTracks[idx]);
                  const hasCached = Boolean(cachedTrackUrls[trk.id]);
                  return (
                    <div
                      key={trk.id}
                      onClick={() => {
                        setActiveTrackIndex(idx);
                        setIsPlaying(false);
                      }}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                        isSelected
                          ? 'border-[#064E3B] bg-[#064E3B]/5 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-mono-num font-bold text-xs ${
                            isSelected
                              ? 'bg-[#064E3B] text-white'
                              : isDone
                                ? 'bg-emerald-100 text-[#064E3B]'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                        </div>

                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
                            <span className="truncate">{trk.title}</span>
                            {hasCached && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-[#064E3B] border border-emerald-200">
                                جاهز دائماً
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">{trk.focusPoint}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-mono-num font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          {trk.durationLabel}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column 2: Side-by-Side Scientific Material & Illustrated Cards */}
          <div className="lg:col-span-6 bg-[#F6F7F8]/60 border border-slate-200 rounded-2xl p-4 sm:p-5 max-h-[650px] overflow-y-auto">
            <CourseStudyPackPanel
              item={item}
              user={user}
              userName={userName}
              credential={credential}
              onSignInPrompt={onSignInPrompt}
              compact
            />
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="bg-[#EEF1F4] border-t border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  onSignInPrompt();
                  return;
                }
                onOpenQuiz(item);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#047857] text-white text-xs font-bold transition-colors flex items-center gap-1.5"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>
                {attempt?.passed ? 'نتيجة الاختبار المعتمد' : 'بدء الاختبار المعتمد مجاناً'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenStudyPack(item)}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors flex items-center gap-1.5"
            >
              <BookOpen className="w-4 h-4" />
              <span>فتح تفاصيل الكورس الكاملة</span>
            </button>

            {credential && onOpenCredential && (
              <button
                type="button"
                onClick={() => onOpenCredential(credential)}
                className="px-4 py-2.5 rounded-xl bg-[#14171A] hover:bg-slate-800 text-[#D4AF37] text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <Award className="w-4 h-4" />
                <span>الشهادة والكارنيه والاستيكر</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors"
          >
            إغلاق البوابة
          </button>
        </div>
      </div>
    </div>
  );
}
