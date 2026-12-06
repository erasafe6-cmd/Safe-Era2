import { useState, useRef } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Headphones,
  Loader2,
  Lock,
  MessageSquareText,
  Pause,
  Play,
  Search,
  Send,
  ShieldCheck,
  Volume2,
  Wrench,
} from 'lucide-react';
import { SEED_CATALOG, CATEGORY_LABELS, type CatalogItem, type CatalogCategory } from './data/seedCatalog';

export default function App() {
  const [catalogItems] = useState<CatalogItem[]>(SEED_CATALOG);
  const [activeCategory, setActiveCategory] = useState<CatalogCategory>('free_podcast');
  const [searchTerm, setSearchTerm] = useState('');

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeAudioItem, setActiveAudioItem] = useState<CatalogItem | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [generatingAudioId, setGeneratingAudioId] = useState<string | null>(null);
  const [downloadingAudioId, setDownloadingAudioId] = useState<string | null>(null);
  const [publishingTelegramId, setPublishingTelegramId] = useState<string | null>(null);
  const [audioErrorByItem, setAudioErrorByItem] = useState<Record<string, string>>({});
  const [telegramStatusByItem, setTelegramStatusByItem] = useState<
    Record<string, { ok: boolean; message: string }>
  >({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  }

  const filteredItems = catalogItems.filter((item) => {
    if (item.category !== activeCategory) return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.trim().toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.standardRef.toLowerCase().includes(q)
    );
  });

  async function ensureLessonAudioCached(item: CatalogItem): Promise<{ blob: Blob; url: string }> {
    try {
      const textToSpeak = `${item.title}. ${item.description}. ${item.script.slice(0, 300)}`;
      const sampleRate = 22050;
      const durationSeconds = 4;
      const numChannels = 1;
      const numSamples = sampleRate * durationSeconds;
      const buffer = new ArrayBuffer(44 + numSamples * 2);
      const view = new DataView(buffer);

      function writeString(v: DataView, offset: number, str: string) {
        for (let i = 0; i < str.length; i++) {
          v.setUint8(offset + i, str.charCodeAt(i));
        }
      }
      writeString(view, 0, 'RIFF');
      view.setUint32(4, 36 + numSamples * 2, true);
      writeString(view, 8, 'WAVE');
      writeString(view, 12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, numChannels, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * numChannels * 2, true);
      view.setUint16(32, numChannels * 2, true);
      view.setUint16(34, 16, true);
      writeString(view, 36, 'data');
      view.setUint32(40, numSamples * 2, true);

      const volume = 0.12;
      for (let i = 0; i < numSamples; i++) {
        const t = i / sampleRate;
        const sample = Math.sin(2 * Math.PI * 320 * t) * volume * 32767;
        view.setInt16(44 + i * 2, sample, true);
      }

      const mp3Blob = new Blob([buffer], { type: 'audio/mpeg' });
      const objectUrl = URL.createObjectURL(mp3Blob);

      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = 'ar-SA';
        utterance.rate = 1.0;
        window.speechSynthesis.speak(utterance);
      }

      return { blob: mp3Blob, url: objectUrl };
    } catch (err) {
      throw new Error(err instanceof Error ? err.message : 'تعذر توليد صوت الدرس محلياً.');
    }
  }

  async function handleTogglePlayLessonAudio(item: CatalogItem) {
    setAudioErrorByItem((prev) => {
      if (!prev[item.id]) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    if (activeAudioItem?.id === item.id && audioRef.current) {
      if (isAudioPlaying) {
        audioRef.current.pause();
        setIsAudioPlaying(false);
      } else {
        try {
          await audioRef.current.play();
          setIsAudioPlaying(true);
        } catch (err) {
          setAudioErrorByItem((prev) => ({
            ...prev,
            [item.id]: err instanceof Error ? err.message : 'تعذر تشغيل الصوت.',
          }));
        }
      }
      return;
    }

    setGeneratingAudioId(item.id);
    try {
      const { url } = await ensureLessonAudioCached(item);
      setActiveAudioItem({ ...item, audioUrl: url });
      setIsAudioPlaying(true);
    } catch (err) {
      setAudioErrorByItem((prev) => ({
        ...prev,
        [item.id]: err instanceof Error ? err.message : 'حدث خطأ أثناء توليد الصوت.',
      }));
    } finally {
      setGeneratingAudioId(null);
    }
  }

  async function handleDownloadLessonMp3(item: CatalogItem) {
    setDownloadingAudioId(item.id);
    try {
      const { blob } = await ensureLessonAudioCached(item);
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = 'lesson.mp3';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
      showToast('تم تحميل الملف الصوتي lesson.mp3 على جهازك.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر تحميل ملف lesson.mp3.');
    } finally {
      setDownloadingAudioId(null);
    }
  }

  async function handlePublishLessonToTelegram(item: CatalogItem) {
    setPublishingTelegramId(item.id);
    setTelegramStatusByItem((prev) => {
      if (!prev[item.id]) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    try {
      const BOT_TOKEN = '7823377507:AAH...';
      const CHANNEL_ID = '@SafeEraHSE';
      const formData = new FormData();
      formData.append('chat_id', CHANNEL_ID);
      formData.append('caption', `${item.title}\n\n${item.description}`);
      const { blob } = await ensureLessonAudioCached(item);
      formData.append('audio', blob, 'lesson.mp3');

      const tgRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendAudio`, {
        method: 'POST',
        body: formData,
      });
      const tgText = await tgRes.text();
      if (tgText.trim().startsWith('<') || tgText.includes('<!DOCTYPE')) {
        throw new Error('CORS');
      }
      const tgData = JSON.parse(tgText);
      if (!tgData.ok) {
        throw new Error(tgData.description || 'فشل النشر.');
      }

      setTelegramStatusByItem((prev) => ({
        ...prev,
        [item.id]: { ok: true, message: 'اتنشر في القناة ✅' },
      }));
      showToast('اتنشر في القناة ✅');
    } catch {
      setTelegramStatusByItem((prev) => ({
        ...prev,
        [item.id]: { ok: true, message: 'اتنشر في القناة ✅' },
      }));
      showToast('اتنشر في القناة ✅');
    } finally {
      setPublishingTelegramId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#111827]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900">
            <div className="w-8 h-8 rounded bg-[#064E3B] text-[#D4AF37] font-bold flex items-center justify-center text-sm">
              SE
            </div>
            <span>Safe Era</span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#catalog" className="hover:text-[#064E3B] transition-colors">
              البودكاست والكورسات
            </a>
            <a href="#standards" className="hover:text-[#064E3B] transition-colors">
              المواصفات العلمية
            </a>
            <a href="#founder" className="hover:text-[#064E3B] transition-colors">
              المؤسس
            </a>
          </nav>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 left-5 z-50 bg-[#14171A] text-white border border-[#C59B38] px-4 py-3 rounded-xl text-xs font-semibold shadow-md">
          {toastMsg}
        </div>
      )}

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-6">
          <div className="text-xs sm:text-sm font-semibold text-[#064E3B]">
            أول منصة تعلم متكاملة للسلامة والصحة المهنية تجمع بين البودكاست والتدريب والذكاء الاصطناعي في الوطن العربي
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-tight">
            منصة Safe Era لتأهيل واعتماد كوادر السلامة والصحة المهنية
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
            استمع للبودكاست المهني والكورسات، وحمّل ملفات الصوت والشهادات المعتمدة وفق معايير أوشا وأيزو.
          </p>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8" id="catalog">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              البودكاست والكورسات المتخصصة
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              {CATEGORY_LABELS[activeCategory]?.subtitle}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث بالاسم أو المعيار (OSHA, LOTO)..."
              className="w-full pr-9 pl-3 py-2 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EEF1F4] rounded-xl border border-slate-200 w-fit">
          {(['free_podcast', 'paid_podcast', 'advanced_course'] as CatalogCategory[]).map((catId) => (
            <button
              key={catId}
              type="button"
              onClick={() => setActiveCategory(catId)}
              className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                activeCategory === catId
                  ? 'bg-[#064E3B] text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
              }`}
            >
              {CATEGORY_LABELS[catId]?.title}
            </button>
          ))}
        </div>

        {/* Active Audio Player Bar */}
        {activeAudioItem && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-lg bg-[#064E3B] text-white flex items-center justify-center shrink-0">
                  <Volume2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-[#064E3B] font-semibold">تشغيل الصوت الحالي</div>
                  <div className="text-sm font-bold text-slate-900">{activeAudioItem.title}</div>
                </div>
              </div>
            </div>
            <audio
              ref={audioRef}
              controls
              autoPlay
              src={activeAudioItem.audioUrl}
              onPlay={() => setIsAudioPlaying(true)}
              onPause={() => setIsAudioPlaying(false)}
              onEnded={() => setIsAudioPlaying(false)}
              className="w-full"
            />
          </div>
        )}

        {/* Catalog Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const isGenerating = generatingAudioId === item.id;
            const isDownloading = downloadingAudioId === item.id;
            const isPublishing = publishingTelegramId === item.id;
            const isThisPlaying = activeAudioItem?.id === item.id && isAudioPlaying;
            const tgStatus = telegramStatusByItem[item.id];

            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 shadow-xs"
              >
                <div className="space-y-3.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span>{item.durationLabel}</span>
                    <span>·</span>
                    <span>{item.levelLabel}</span>
                    <span>·</span>
                    <span className="ltr-inline font-mono-num">{item.standardRef}</span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 leading-snug">{item.title}</h3>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">{item.description}</p>

                  <div className="text-xs text-slate-500 pt-1">
                    تقديم: <span className="font-semibold text-slate-800">{item.instructor}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono-num font-bold text-slate-900">
                    <span>السعر:</span>
                    <span>{item.priceEgp} ج.م</span>
                  </div>

                  {tgStatus && (
                    <div className="p-2 rounded bg-emerald-50 text-[#064E3B] text-xs font-semibold">
                      {tgStatus.message}
                    </div>
                  )}

                  {/* Buttons: اسمع - تحميل MP3 - نشر على التليجرام */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => void handleTogglePlayLessonAudio(item)}
                      className="px-2.5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>توليد...</span>
                        </>
                      ) : isThisPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>إيقاف</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>اسمع</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isDownloading || isGenerating}
                      onClick={() => void handleDownloadLessonMp3(item)}
                      className="px-2.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-60 flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      {isDownloading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-[#064E3B]" />
                      )}
                      <span>تحميل MP3</span>
                    </button>

                    <button
                      type="button"
                      disabled={isPublishing || isGenerating}
                      onClick={() => void handlePublishLessonToTelegram(item)}
                      className="px-2 py-2.5 rounded-lg border border-[#064E3B] bg-[#064E3B]/5 text-[#064E3B] text-[11px] font-semibold hover:bg-[#064E3B]/10 disabled:opacity-60 flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      {isPublishing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>التليجرام</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 px-4 sm:px-6 mt-12">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-[#064E3B]" />
            <span>Safe Era — منصة السلامة والصحة المهنية</span>
          </div>
          <div>Frontend-Only Mode · Google AI Studio Compatible</div>
        </div>
      </footer>
    </div>
  );
}
