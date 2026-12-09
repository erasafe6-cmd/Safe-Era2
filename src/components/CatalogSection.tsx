import { useState, type RefObject } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ClipboardCheck,
  CreditCard,
  Download,
  Headphones,
  Loader2,
  Lock,
  MessageSquare,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  Shield,
  Star,
  Volume2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  getCategoryLabel,
  type CatalogCategory,
  type CatalogItem,
} from '../data/seedCatalog';
import type {
  CourseReview,
  EnrollmentMode,
  Entitlement,
  IssuedCredential,
  ListeningLog,
  PaymentRequest,
  QuizAttempt,
} from '../types/platform';
import type { User } from '../lib/firebase';
import { ItemDetailsReviewsModal } from './ItemDetailsReviewsModal';
import { CourseStudyPackPanel } from './CourseStudyPackPanel';
import { PodcastAiBot } from './PodcastAiBot';
import { CatalogItemBanner } from './CatalogItemBanner';
import { CourseGatewayModal } from './CourseGatewayModal';

interface CatalogSectionProps {
  items: CatalogItem[];
  studentCode?: string;
  audioMap: Record<string, string>;
  audioObjectUrlMap: Record<string, string>;
  audioPlayerRef: RefObject<HTMLAudioElement | null>;
  activeAudioItem: CatalogItem | null;
  isAudioPlaying: boolean;
  generatingAudioId: string | null;
  downloadingAudioId: string | null;
  publishingTelegramId: string | null;
  audioErrorByItem: Record<string, string>;
  telegramStatusByItem: Record<string, { ok: boolean; message: string }>;
  user: User | null;
  userName: string;
  isAdmin: boolean;
  attemptsMap: Record<string, QuizAttempt>;
  entitlementsMap: Record<string, Entitlement>;
  paymentsByItem: Record<string, PaymentRequest>;
  credentialsMap: Record<string, IssuedCredential>;
  listeningLogsMap: Record<string, ListeningLog>;
  reviewsByItem: Record<string, CourseReview[]>;
  onSignInPrompt: () => void;
  onTogglePlayAudio: (item: CatalogItem) => void;
  onDownloadMp3: (item: CatalogItem) => void;
  onPublishTelegram: (item: CatalogItem) => void;
  onAudioPlayStateChange: (playing: boolean) => void;
  onRecordListening: (itemId: string) => void;
  onOpenQuiz: (item: CatalogItem) => void;
  onOpenPayment: (item: CatalogItem, mode?: EnrollmentMode) => void;
  onOpenCredential: (credential: IssuedCredential) => void;
}

const SECTION_TABS: Array<{ id: CatalogCategory; label: string; subtitle: string }> = [
  {
    id: 'free_podcast',
    label: CATEGORY_LABELS.free_podcast.title,
    subtitle: CATEGORY_LABELS.free_podcast.subtitle,
  },
  {
    id: 'paid_podcast',
    label: CATEGORY_LABELS.paid_podcast.title,
    subtitle: CATEGORY_LABELS.paid_podcast.subtitle,
  },
  {
    id: 'advanced_course',
    label: CATEGORY_LABELS.advanced_course.title,
    subtitle: CATEGORY_LABELS.advanced_course.subtitle,
  },
];

export function CatalogSection({
  items,
  audioMap,
  audioObjectUrlMap,
  audioPlayerRef,
  activeAudioItem,
  isAudioPlaying,
  generatingAudioId,
  downloadingAudioId,
  publishingTelegramId,
  audioErrorByItem,
  telegramStatusByItem,
  user,
  userName,
  isAdmin,
  attemptsMap,
  entitlementsMap,
  paymentsByItem,
  credentialsMap,
  listeningLogsMap,
  reviewsByItem,
  onSignInPrompt,
  onTogglePlayAudio,
  onDownloadMp3,
  onPublishTelegram,
  onAudioPlayStateChange,
  onRecordListening,
  studentCode,
  onOpenQuiz,
  onOpenPayment,
  onOpenCredential,
}: CatalogSectionProps) {
  const [activeCategory, setActiveCategory] = useState<CatalogCategory>('free_podcast');
  const [searchTerm, setSearchTerm] = useState('');
  const [gatewayItem, setGatewayItem] = useState<CatalogItem | null>(null);
  const [activeCourseDetail, setActiveCourseDetail] = useState<CatalogItem | null>(null);
  const [detailsModalItem, setDetailsModalItem] = useState<CatalogItem | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showTranscript, setShowTranscript] = useState(false);

  const activeTabInfo = SECTION_TABS.find((t) => t.id === activeCategory)!;
  const filteredItems = items.filter((item) => {
    if (item.category !== activeCategory) return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.trim().toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.standardRef.toLowerCase().includes(q)
    );
  });

  return (
    <section id="catalog" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            البودكاست والكورسات المتخصصة
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl">{activeTabInfo.subtitle}</p>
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

      {/* 3-Section Segmented Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EEF1F4] rounded-xl border border-slate-200 w-fit">
        {SECTION_TABS.map((tab) => {
          const isActive = tab.id === activeCategory;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveCategory(tab.id);
                setActiveCourseDetail(null);
              }}
              className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#064E3B] text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-white/70'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Persistent Audio Player Bar */}
      {activeAudioItem && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#064E3B] text-white flex items-center justify-center shrink-0">
                <Volume2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-[#064E3B] font-semibold">
                  ملف صوتي محفوظ في الجلسة والمنصة
                </div>
                <div className="text-sm font-bold text-slate-900">{activeAudioItem.title}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onTogglePlayAudio(activeAudioItem)}
                className="px-3 py-1.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] inline-flex items-center gap-1.5"
              >
                {isAudioPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>إيقاف مؤقت</span>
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
                disabled={downloadingAudioId === activeAudioItem.id}
                onClick={() => onDownloadMp3(activeAudioItem)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                {downloadingAudioId === activeAudioItem.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5 text-[#064E3B]" />
                )}
                <span>تحميل MP3</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  disabled={publishingTelegramId === activeAudioItem.id}
                  onClick={() => onPublishTelegram(activeAudioItem)}
                  className="px-3 py-1.5 rounded-lg border border-[#064E3B] text-[#064E3B] text-xs font-semibold hover:bg-[#064E3B]/5 disabled:opacity-60 inline-flex items-center gap-1.5"
                >
                  {publishingTelegramId === activeAudioItem.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>نشر على التليجرام</span>
                </button>
              )}

              {[1, 1.25, 1.5].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => {
                    setPlaybackRate(rate);
                    if (audioPlayerRef.current) {
                      audioPlayerRef.current.playbackRate = rate;
                    }
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-mono-num font-semibold border ${
                    playbackRate === rate
                      ? 'border-[#064E3B] bg-[#064E3B]/10 text-[#064E3B]'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {rate}x
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowTranscript((prev) => !prev)}
                className="px-3 py-1 rounded text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                {showTranscript ? 'إخفاء النص' : 'نص الحلقة'}
              </button>
            </div>
          </div>

          <audio
            ref={audioPlayerRef}
            id="safe-era-audio-player"
            key={activeAudioItem.audioUrl}
            controls
            autoPlay
            src={activeAudioItem.audioUrl}
            onPlay={(e) => {
              e.currentTarget.playbackRate = playbackRate;
              onAudioPlayStateChange(true);
              if (user) onRecordListening(activeAudioItem.id);
            }}
            onPause={() => onAudioPlayStateChange(false)}
            onEnded={() => onAudioPlayStateChange(false)}
            className="w-full"
          />

          {telegramStatusByItem[activeAudioItem.id] && (
            <div
              className={`p-3 rounded-lg border text-xs font-semibold ${
                telegramStatusByItem[activeAudioItem.id].ok
                  ? 'bg-emerald-50 border-emerald-200 text-[#064E3B]'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {telegramStatusByItem[activeAudioItem.id].message}
            </div>
          )}

          {showTranscript && (
            <div className="p-4 rounded-lg bg-[#F6F7F8] border border-slate-200 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {activeAudioItem.script}
            </div>
          )}

          <PodcastAiBot
            item={activeAudioItem}
            user={user}
            onSignInPrompt={onSignInPrompt}
          />
        </div>
      )}

      {/* Course Detail Drawer */}
      {activeCourseDetail && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs text-slate-500">
                منهج {getCategoryLabel(activeCourseDetail.category)} ·{' '}
                <span className="ltr-inline">{activeCourseDetail.standardRef}</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 mt-1">
                {activeCourseDetail.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveCourseDetail(null)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              إغلاق المنهج
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {(activeCourseDetail.modules || []).map((mod, idx) => (
              <div key={idx} className="p-4 rounded-lg bg-[#F6F7F8] border border-slate-200 space-y-2">
                <div className="text-xs text-[#064E3B] font-semibold">{mod.duration}</div>
                <div className="text-sm font-bold text-slate-900">{mod.title}</div>
                <ul className="space-y-1 text-xs text-slate-600">
                  {mod.topics.map((t, i) => (
                    <li key={i}>• {t}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <CourseStudyPackPanel
            item={activeCourseDetail}
            user={user}
            userName={userName}
            credential={credentialsMap[activeCourseDetail.id]}
            onSignInPrompt={onSignInPrompt}
          />
        </div>
      )}

      {/* Catalog Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
          لا توجد برامج مطابقة لبحثك حالياً.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const hasSavedAudio = Boolean(
              audioObjectUrlMap[item.id] || audioMap[item.id] || item.audioUrl,
            );
            const isThisPlaying = activeAudioItem?.id === item.id && isAudioPlaying;
            const isGeneratingThis = generatingAudioId === item.id;
            const isDownloadingThis = downloadingAudioId === item.id;
            const isPublishingThis = publishingTelegramId === item.id;
            const itemAudioError = audioErrorByItem[item.id];
            const itemTgStatus = telegramStatusByItem[item.id];
            const attempt = attemptsMap[item.id];
            const entitlement = entitlementsMap[item.id];
            const pendingPayment = paymentsByItem[item.id];
            const credential = credentialsMap[item.id];
            const isCourse = item.category === 'advanced_course';
            const isFreeAutoCert =
              item.category === 'free_podcast' ||
              (Number(item.priceEgp || 0) === 0 && Number(item.credentialFeeEgp || 0) === 0);
            const courseLocked = isCourse && !entitlement && !isFreeAutoCert;
            const wrongCount = attempt?.wrongQuestionIds?.length || 0;
            const itemReviews = reviewsByItem[item.id] || [];
            const avgRating =
              itemReviews.length > 0
                ? (
                    itemReviews.reduce((acc, r) => acc + r.rating, 0) / itemReviews.length
                  ).toFixed(1)
                : null;

            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 transition-all hover:border-[#064E3B]/40 hover:shadow-md"
              >
                <div className="space-y-3.5">
                  <div className="relative group">
                    <CatalogItemBanner
                      item={item}
                      user={user}
                      onSignInPrompt={onSignInPrompt}
                    />
                    <button
                      type="button"
                      onClick={() => setGatewayItem(item)}
                      className="absolute top-2.5 left-2.5 px-3 py-1.5 rounded-lg bg-[#064E3B]/90 hover:bg-[#064E3B] text-white text-xs font-bold backdrop-blur-xs shadow-md transition-all flex items-center gap-1.5"
                    >
                      <Shield className="w-3.5 h-3.5 text-[#F59E0B]" />
                      <span>بوابة الكورس التدريبية</span>
                    </button>
                  </div>

                  {/* Unboxed Zero-Pill Metadata */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span>{item.durationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.levelLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="ltr-inline font-mono-num">{item.standardRef}</span>
                  </div>

                  <h3
                    onClick={() => setGatewayItem(item)}
                    className="text-lg font-bold text-slate-900 leading-snug cursor-pointer hover:text-[#064E3B] transition-colors"
                  >
                    {item.title}
                  </h3>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {item.description}
                  </p>

                  {/* Course Gateway Direct Entry Button */}
                  <button
                    type="button"
                    onClick={() => setGatewayItem(item)}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-[#064E3B]/10 hover:bg-[#064E3B] text-[#064E3B] hover:text-white border border-[#064E3B]/30 font-bold text-xs transition-all flex items-center justify-between gap-2 shadow-xs group"
                  >
                    <span className="flex items-center gap-2">
                      <Headphones className="w-4 h-4 text-[#C59B38]" />
                      <span>دخول بوابة الكورس ومقاطعه الصوتية</span>
                    </span>
                    <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                  </button>

                  <div className="text-xs text-slate-500 pt-1">
                    تقديم: <span className="font-semibold text-slate-800">{item.instructor}</span>
                    {hasSavedAudio && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-[#064E3B] font-semibold">صوت محفوظ دائماً</span>
                      </>
                    )}
                    {item.telegramMessageId && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="text-slate-700 font-medium">منشور على تليغرام</span>
                      </>
                    )}
                  </div>

                  {/* Rating Summary Row */}
                  <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Star
                        className={`w-3.5 h-3.5 ${
                          avgRating ? 'text-[#C59B38] fill-[#C59B38]' : 'text-slate-300'
                        }`}
                      />
                      {avgRating ? (
                        <span className="font-mono-num font-semibold">
                          {avgRating} ({itemReviews.length} تقييم)
                        </span>
                      ) : (
                        <span className="text-slate-500">بدون تقييمات بعد</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailsModalItem(item)}
                      className="text-[#064E3B] font-semibold hover:underline flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>التفاصيل والتقييمات</span>
                    </button>
                  </div>
                </div>

                {/* Progress / Fee Row */}
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  {isFreeAutoCert ? (
                    <div className="flex items-center justify-between text-xs bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                      <span className="text-[#064E3B] font-semibold">
                        برنامج مجاني بالكامل:
                      </span>
                      <span className="font-bold text-[#064E3B]">
                        شهادة فورية مجاناً عند اجتياز ٨٠٪
                      </span>
                    </div>
                  ) : isCourse ? (
                    <div className="space-y-1.5 bg-[#F6F7F8] border border-slate-200 rounded-lg p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-600">باقة القراءة والاستماع الذاتي:</span>
                        <span className="font-mono-num font-bold text-slate-900">
                          {item.priceEgp} ج.م
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#064E3B] font-semibold">
                          كورس أونلاين تفاعلي مع المدرب:
                        </span>
                        <span className="font-mono-num font-bold text-[#064E3B]">
                          {item.livePriceEgp ?? item.priceEgp} ج.م
                        </span>
                      </div>
                      {item.liveSessionsLabel && (
                        <div className="text-[11px] text-slate-500 pt-0.5">
                          {item.liveSessionsLabel}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        رسوم الشهادة والكارنيه والاستيكر:
                      </span>
                      <span className="font-mono-num font-bold text-slate-900">
                        {item.credentialFeeEgp} ج.م
                      </span>
                    </div>
                  )}

                  {isCourse && entitlement && (
                    <div className="text-xs text-[#064E3B] bg-[#064E3B]/5 border border-[#064E3B]/20 rounded-lg px-3 py-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {entitlement.enrollmentMode === 'live_instructor'
                          ? 'مفعّل: كورس أونلاين تفاعلي مع المدرب شخصياً'
                          : 'مفعّل: باقة القراءة والاستماع الذاتي'}
                      </span>
                    </div>
                  )}

                  {/* Quiz/Credential Live Status */}
                  {attempt && !attempt.passed && (
                    <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      لديك <span className="font-mono-num font-bold">{wrongCount}</span> نقطة خطأ
                      محفوظة للتصحيح
                    </div>
                  )}

                  {attempt?.passed && !credential && !entitlement && !isFreeAutoCert && (
                    <div className="text-xs text-[#064E3B] bg-[#064E3B]/5 border border-[#064E3B]/20 rounded-lg px-3 py-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>تم اجتياز الاختبار — بانتظار سداد رسوم الاعتماد</span>
                    </div>
                  )}

                  {pendingPayment?.status === 'pending' && !entitlement && (
                    <div className="text-xs text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2">
                      طلب الدفع ({pendingPayment.referenceNumber}) قيد المراجعة
                    </div>
                  )}

                  {/* Clear Audio, MP3 Download & Telegram Error/Status Feedback */}
                  {itemAudioError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-2">
                      <div className="flex items-start gap-1.5">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{itemAudioError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onTogglePlayAudio(item)}
                        className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold hover:bg-red-800 shrink-0 inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>حاول تاني</span>
                      </button>
                    </div>
                  )}

                  {itemTgStatus && (
                    <div
                      className={`p-2.5 rounded-lg border text-xs font-semibold ${
                        itemTgStatus.ok
                          ? 'bg-emerald-50 border-emerald-200 text-[#064E3B]'
                          : 'bg-red-50 border-red-200 text-red-700'
                      }`}
                    >
                      {itemTgStatus.message}
                    </div>
                  )}

                  {/* Action Buttons: اسمع - تحميل MP3 (+ نشر على التليجرام للمالك فقط) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className={`w-full grid gap-1.5 ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      <button
                        type="button"
                        disabled={isGeneratingThis}
                        onClick={() => onTogglePlayAudio(item)}
                        className="px-2.5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        {isGeneratingThis ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                            <span>جاري التوليد...</span>
                          </>
                        ) : isThisPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5 shrink-0" />
                            <span>إيقاف مؤقت</span>
                          </>
                        ) : (
                          <>
                            {hasSavedAudio ? (
                              <Play className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Headphones className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>اسمع</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isDownloadingThis || isGeneratingThis}
                        onClick={() => onDownloadMp3(item)}
                        className="px-2.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-60 transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        {isDownloadingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Download className="w-3.5 h-3.5 text-[#064E3B] shrink-0" />
                        )}
                        <span>تحميل MP3</span>
                      </button>

                      {isAdmin && (
                        <button
                          type="button"
                          disabled={isPublishingThis || isGeneratingThis}
                          onClick={() => onPublishTelegram(item)}
                          className="px-2 py-2.5 rounded-lg border border-[#064E3B] bg-[#064E3B]/5 text-[#064E3B] text-[11px] font-semibold hover:bg-[#064E3B]/10 disabled:opacity-60 transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          {isPublishingThis ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <Send className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>نشر على التليجرام</span>
                        </button>
                      )}
                    </div>

                    {isCourse && (
                      <button
                        type="button"
                        onClick={() => setActiveCourseDetail(item)}
                        className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>عرض المنهج والمادة</span>
                      </button>
                    )}

                    {/* Quiz Button: Free on all Podcasts; unlocked on Paid Courses */}
                    {(!isCourse || !courseLocked) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            onSignInPrompt();
                            return;
                          }
                          onOpenQuiz(item);
                        }}
                        className="px-3.5 py-2.5 rounded-lg border border-[#064E3B] text-[#064E3B] text-xs font-semibold hover:bg-[#064E3B]/5 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <ClipboardCheck className="w-4 h-4" />
                        <span>
                          {attempt && !attempt.passed
                            ? 'تصحيح الأخطاء'
                            : attempt?.passed
                              ? 'نتيجة الاختبار'
                              : 'ابدأ الاختبار مجاناً'}
                        </span>
                      </button>
                    )}

                    {/* Credential or Payment Action */}
                    {credential ? (
                      <button
                        type="button"
                        onClick={() => onOpenCredential(credential)}
                        className="w-full px-4 py-2.5 rounded-lg bg-[#14171A] text-[#D4AF37] text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Award className="w-4 h-4" />
                        <span>تحميل الشهادة + الكارنيه + استيكر الخوذة</span>
                      </button>
                    ) : !entitlement && !isFreeAutoCert ? (
                      isCourse ? (
                        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!user) {
                                onSignInPrompt();
                                return;
                              }
                              onOpenPayment(item, 'self_paced');
                            }}
                            className="px-3 py-2 rounded-lg bg-[#EEF1F4] text-slate-900 text-[11px] font-semibold hover:bg-slate-200 transition-colors flex items-center justify-center gap-1"
                          >
                            <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                            <span>قراءة واستماع ({item.priceEgp} ج.م)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!user) {
                                onSignInPrompt();
                                return;
                              }
                              onOpenPayment(item, 'live_instructor');
                            }}
                            className="px-3 py-2 rounded-lg bg-[#064E3B] text-white text-[11px] font-semibold hover:bg-[#047857] transition-colors flex items-center justify-center gap-1"
                          >
                            <CreditCard className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />
                            <span>حجز مع المدرب ({item.livePriceEgp ?? item.priceEgp} ج.م)</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!user) {
                              onSignInPrompt();
                              return;
                            }
                            onOpenPayment(item, 'self_paced');
                          }}
                          className="w-full px-4 py-2 rounded-lg bg-[#EEF1F4] text-slate-900 text-xs font-semibold hover:bg-slate-200 transition-colors flex items-center justify-center gap-1.5"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#064E3B]" />
                          <span>تفعيل الشهادة والكارنيه (كاش / إنستا باي)</span>
                        </button>
                      )
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {detailsModalItem && (
        <ItemDetailsReviewsModal
          item={detailsModalItem}
          user={user}
          userName={userName}
          isAdmin={isAdmin}
          hasListened={Boolean(listeningLogsMap[detailsModalItem.id])}
          hasEntitlement={Boolean(entitlementsMap[detailsModalItem.id])}
          credential={credentialsMap[detailsModalItem.id]}
          reviews={reviewsByItem[detailsModalItem.id] || []}
          onClose={() => setDetailsModalItem(null)}
          onSignInPrompt={onSignInPrompt}
          onPlayEpisode={(it) => onTogglePlayAudio(it)}
          onOpenPayment={onOpenPayment}
        />
      )}

      {gatewayItem && (
        <CourseGatewayModal
          item={gatewayItem}
          user={user}
          isAdmin={isAdmin}
          userName={userName}
          studentCode={
            studentCode ||
            (user?.uid ? user.uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() : '')
          }
          credential={credentialsMap[gatewayItem.id]}
          attempt={attemptsMap[gatewayItem.id]}
          entitlement={entitlementsMap[gatewayItem.id]}
          onClose={() => setGatewayItem(null)}
          onOpenQuiz={onOpenQuiz}
          onOpenStudyPack={(it) => {
            setGatewayItem(null);
            setActiveCourseDetail(it);
          }}
          onOpenCredential={onOpenCredential}
          onSignInPrompt={onSignInPrompt}
        />
      )}
    </section>
  );
}
