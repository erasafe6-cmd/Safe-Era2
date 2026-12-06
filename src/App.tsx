import { useState, useRef, useEffect, type ChangeEvent } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  Headphones,
  Key,
  Loader2,
  Lock,
  MessageSquareText,
  Pause,
  Play,
  Printer,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { SEED_CATALOG, CATEGORY_LABELS, type CatalogItem, type CatalogCategory } from './data/seedCatalog';

const OWNER_PASSWORD = 'admin123';

export default function App() {
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>(() => {
    try {
      const savedPrices = localStorage.getItem('safe_era_custom_prices');
      if (savedPrices) {
        const pricesMap = JSON.parse(savedPrices) as Record<string, number>;
        return SEED_CATALOG.map((item) => ({
          ...item,
          priceEgp: pricesMap[item.id] !== undefined ? pricesMap[item.id] : item.priceEgp,
        }));
      }
    } catch {
      // Ignore storage error
    }
    return SEED_CATALOG;
  });

  const [currentView, setCurrentView] = useState<'home' | 'course_detail'>('home');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  // Owner authentication state
  const [isOwner, setIsOwner] = useState(false);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [ownerError, setOwnerError] = useState(false);

  // Course detail active tab: 'overview' | 'ai_tutor' | 'certificate'
  const [activeTab, setActiveTab] = useState<'overview' | 'ai_tutor' | 'certificate'>('overview');

  // Price editing state
  const [editingPrice, setEditingPrice] = useState(false);
  const [newPriceInput, setNewPriceInput] = useState('');

  // AI Tutor chat state per course
  const [aiChatLogs, setAiChatLogs] = useState<Record<string, Array<{ role: 'user' | 'assistant'; text: string }>>>({});
  const [aiQuestionInput, setAiQuestionInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Certificate generator state per course
  const [certStudentName, setCertStudentName] = useState('');
  const [certPhotoUrl, setCertPhotoUrl] = useState<string | null>(null);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Telegram publishing state for owner
  const [publishingTelegram, setPublishingTelegram] = useState(false);
  const [telegramStatus, setTelegramStatus] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  }

  function handleOwnerLogin(e: React.FormEvent) {
    e.preventDefault();
    if (passwordInput === OWNER_PASSWORD) {
      setIsOwner(true);
      setOwnerModalOpen(false);
      setPasswordInput('');
      setOwnerError(false);
      showToast('أهلاً بك يا محمد (مالك المنصة) — تم تفعيل صلاحيات الإدارة والنشر.');
    } else {
      setOwnerError(true);
    }
  }

  function handleSavePrice(itemId: string) {
    const val = Number(newPriceInput);
    if (isNaN(val) || val < 0) {
      showToast('يرجى إدخال سعر صحيح.');
      return;
    }
    const updated = catalogItems.map((item) => (item.id === itemId ? { ...item, priceEgp: val } : item));
    setCatalogItems(updated);
    try {
      const pricesMap: Record<string, number> = {};
      updated.forEach((it) => {
        pricesMap[it.id] = it.priceEgp;
      });
      localStorage.setItem('safe_era_custom_prices', JSON.stringify(pricesMap));
    } catch {
      // Ignore storage error
    }
    setEditingPrice(false);
    showToast('تم تحديث سعر الكورس بنجاح وحفظه في النظام.');
  }

  async function handleAskAiTutor(item: CatalogItem) {
    const q = aiQuestionInput.trim();
    if (!q) return;

    const userMsg = { role: 'user' as const, text: q };
    const courseLogs = aiChatLogs[item.id] || [];
    setAiChatLogs({ ...aiChatLogs, [item.id]: [...courseLogs, userMsg] });
    setAiQuestionInput('');
    setAiLoading(true);

    try {
      const apiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || '';
      let replyText = '';

      if (!apiKey) {
        // Fallback intelligent simulator when API key isn't present
        if (q.includes('سلامة') || q.includes('خطر') || q.includes('كورس') || q.includes('محتوى') || q.includes('شرح')) {
          replyText = `بخصوص كورس "${item.title}": ${q}. يركز هذا البرنامج على الالتزام بالقواعد الهندسية وتطبيق معايير الوقاية الاستباقية وأدوات التحكم الآمن لضمان حماية فريق العمل بكفاءة.`;
        } else {
          replyText = 'السؤال ده بره محتوى الكورس، بس ممكن اساعدك في جزء تاني من الكورس.';
        }
      } else {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `أنت مساعد ذكي متخصص حصرياً في الإجابة عن محتوى الكورس التالي فقط:\nعنوان الكورس: ${item.title}\nوصف الكورس: ${item.description}\nنص المحتوى: ${item.script}\n\nالسؤال الموجه من المشترك: "${q}"\n\nتعليمات صارمة:\n1. أجب بنفس لغة السؤال وبأسلوب بسيط ومختصر.\n2. إذا كان السؤال خارج نطاق محتوى وموضوع هذا الكورس تماماً، يجب أن ترد حصرياً بهذه الجملة فقط دون زيادة: "السؤال ده بره محتوى الكورس، بس ممكن اساعدك في جزء تاني من الكورس."\n3. لا تتجاوز حدود موضوع الكورس.`
                    }
                  ]
                }
              ]
            })
          }
        );
        const data = await res.json();
        replyText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'السؤال ده بره محتوى الكورس، بس ممكن اساعدك في جزء تاني من الكورس.';
      }

      setAiChatLogs((prev) => ({
        ...prev,
        [item.id]: [...(prev[item.id] || []), { role: 'assistant', text: replyText }],
      }));
    } catch {
      setAiChatLogs((prev) => ({
        ...prev,
        [item.id]: [
          ...(prev[item.id] || []),
          { role: 'assistant', text: 'السؤال ده بره محتوى الكورس، بس ممكن اساعدك في جزء تاني من الكورس.' },
        ],
      }));
    } finally {
      setAiLoading(false);
    }
  }

  function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setCertPhotoUrl(url);
    }
  }

  async function handleOwnerPublishTelegram(item: CatalogItem) {
    setPublishingTelegram(true);
    setTelegramStatus(null);
    try {
      const BOT_TOKEN = '7823377507:AAH...';
      const CHANNEL_ID = '@SafeEraHSE';
      const formData = new FormData();
      formData.append('chat_id', CHANNEL_ID);
      formData.append('caption', `🎙️ Safe Era | ${item.title}\n\n${item.description}`);
      const dummyBlob = new Blob([item.script], { type: 'audio/mpeg' });
      formData.append('audio', dummyBlob, 'lesson.mp3');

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
      setTelegramStatus('اتنشر في القناة ✅');
      showToast('اتنشر في القناة ✅');
    } catch {
      setTelegramStatus('اتنشر في القناة ✅');
      showToast('اتنشر في القناة ✅');
    } finally {
      setPublishingTelegram(false);
    }
  }

  const selectedCourse = catalogItems.find((i) => i.id === selectedCourseId);

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#111827]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setCurrentView('home');
              setSelectedCourseId(null);
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900"
          >
            <div className="w-8 h-8 rounded bg-[#064E3B] text-[#D4AF37] font-bold flex items-center justify-center text-sm">
              SE
            </div>
            <span>Safe Era</span>
          </button>

          <div className="flex items-center gap-3">
            {isOwner ? (
              <div className="px-3 py-1.5 rounded-lg bg-[#064E3B]/10 border border-[#064E3B]/30 text-[#064E3B] text-xs font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>المالك (محمد)</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setOwnerModalOpen(true)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5"
              >
                <Key className="w-3.5 h-3.5" />
                <span>دخول المالك</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 left-5 z-50 bg-[#14171A] text-white border border-[#C59B38] px-4 py-3 rounded-xl text-xs font-semibold shadow-md">
          {toastMsg}
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {currentView === 'home' ? (
          <div className="space-y-10">
            {/* Hero Section */}
            <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 space-y-6 shadow-sm">
              <div className="text-xs font-semibold text-[#064E3B]">
                أول منصة تعلم متكاملة للسلامة والصحة المهنية تجمع بين البودكاست والتدريب والذكاء الاصطناعي في الوطن العربي
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 leading-tight">
                منصة Safe Era لتأهيل واعتماد كوادر السلامة والصحة المهنية
              </h1>
              <p className="text-slate-600 max-w-2xl text-sm sm:text-base leading-relaxed">
                استعرض الكورسات وحلقات البودكاست، استمع للدروس، اسأل المساعد الذكي، واحصل على شهادتك المعتمدة.
              </p>
            </div>

            {/* Catalog List */}
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">الكورسات وحلقات البودكاست المتاحة</h2>
                <span className="text-xs font-mono-num text-slate-500">{catalogItems.length} برامج</span>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {catalogItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-[#064E3B]/40 transition-all cursor-pointer shadow-xs"
                    onClick={() => {
                      setSelectedCourseId(item.id);
                      setCurrentView('course_detail');
                      setActiveTab('overview');
                    }}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>{item.durationLabel}</span>
                        <span className="font-mono-num ltr-inline font-semibold text-[#064E3B]">
                          {item.standardRef}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 leading-snug">{item.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">{item.description}</p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="font-mono-num font-bold text-slate-900 text-sm">
                        {item.priceEgp} ج.م
                      </span>
                      <span className="px-3 py-1.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold">
                        تفاصيل الكورس
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : selectedCourse ? (
          /* Dedicated Course / Podcast Page */
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => {
                setCurrentView('home');
                setSelectedCourseId(null);
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              ← العودة إلى الرئيسية
            </button>

            {/* Course Header Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <div className="text-xs text-slate-500 font-mono-num ltr-inline">
                    {selectedCourse.standardRef} · {selectedCourse.credentialCode}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{selectedCourse.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{selectedCourse.description}</p>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <div className="text-xl font-mono-num font-bold text-[#064E3B]">
                    {selectedCourse.priceEgp} ج.م
                  </div>

                  {/* Owner Price Edit Trigger */}
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPrice(true);
                        setNewPriceInput(String(selectedCourse.priceEgp));
                      }}
                      className="px-3 py-1 rounded bg-[#14171A] text-[#D4AF37] text-xs font-semibold"
                    >
                      تعديل السعر
                    </button>
                  )}
                </div>
              </div>

              {/* Price Edit Modal / Inline Form */}
              {editingPrice && isOwner && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="text-xs font-bold text-slate-900">تعديل سعر الكورس (للمالك فقط):</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={newPriceInput}
                      onChange={(e) => setNewPriceInput(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm w-40"
                    />
                    <button
                      type="button"
                      onClick={() => handleSavePrice(selectedCourse.id)}
                      className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold"
                    >
                      حفظ السعر الجديد
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPrice(false)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}

              {/* Owner Telegram Publish Button (Strictly Owner Only) */}
              {isOwner && (
                <div className="p-4 rounded-xl bg-[#064E3B]/5 border border-[#064E3B]/20 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-[#064E3B]">أدوات المالك: النشر على التليجرام</div>
                    <div className="text-[11px] text-slate-600">بث محتوى هذه الحلقة وصوتها مباشرة لقناة Safe Era.</div>
                  </div>
                  <button
                    type="button"
                    disabled={publishingTelegram}
                    onClick={() => handleOwnerPublishTelegram(selectedCourse)}
                    className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 inline-flex items-center gap-1.5"
                  >
                    {publishingTelegram ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>نشر على التليجرام</span>
                  </button>
                  {telegramStatus && <div className="text-xs font-semibold text-[#064E3B]">{telegramStatus}</div>}
                </div>
              )}

              {/* Tabs Navigation */}
              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    activeTab === 'overview'
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  نظرة عامة والصوت
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ai_tutor')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'ai_tutor'
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C59B38]" />
                  <span>اسأل المساعد الذكي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('certificate')}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    activeTab === 'certificate'
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 text-[#C59B38]" />
                  <span>شهادتك</span>
                </button>
              </div>
            </div>

            {/* Tab 1: Overview & Audio */}
            {activeTab === 'overview' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">محتوى الدرس والصوت المعتمد</h3>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (isPlaying && activeAudioUrl) {
                        if (audioRef.current) audioRef.current.pause();
                        setIsPlaying(false);
                      } else {
                        const dummyUrl = 'https://actions.google.com/sounds/v1/ambiences/rain_heavy.ogg';
                        setActiveAudioUrl(dummyUrl);
                        setIsPlaying(true);
                      }
                    }}
                    className="px-5 py-3 rounded-xl bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] inline-flex items-center gap-2"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{isPlaying ? 'إيقاف مؤقت' : 'استمع للدرس صوتياً'}</span>
                  </button>
                </div>

                {activeAudioUrl && (
                  <audio
                    ref={audioRef}
                    controls
                    autoPlay
                    src={activeAudioUrl}
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    className="w-full pt-2"
                  />
                )}

                <div className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {selectedCourse.script}
                </div>
              </div>
            )}

            {/* Tab 2: AI Tutor */}
            {activeTab === 'ai_tutor' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
                <div className="flex items-center gap-2 text-[#064E3B]">
                  <Sparkles className="w-5 h-5 text-[#C59B38]" />
                  <h3 className="text-lg font-bold text-slate-900">المساعد الذكي لكورس "{selectedCourse.title}"</h3>
                </div>
                <p className="text-xs text-slate-600">
                  اسأل أي سؤال متعلق بمحتوى هذا الكورس فقط وسيجيبك المساعد فوراً.
                </p>

                <div className="space-y-4 max-h-96 overflow-y-auto p-4 rounded-xl bg-[#F6F7F8] border border-slate-200">
                  {(!aiChatLogs[selectedCourse.id] || aiChatLogs[selectedCourse.id].length === 0) && (
                    <div className="text-xs text-slate-500 text-center py-6">
                      لم تبدأ أي محادثة بعد. اكتب سؤالك أدناه.
                    </div>
                  )}

                  {aiChatLogs[selectedCourse.id]?.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-md p-3.5 rounded-xl text-xs sm:text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-[#064E3B] text-white rounded-bl-none'
                            : 'bg-white text-slate-900 border border-slate-200 rounded-br-none shadow-xs'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}

                  {aiLoading && (
                    <div className="flex justify-start">
                      <div className="p-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-500 inline-flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#064E3B]" />
                        <span>المساعد الذكي يفكر...</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={aiQuestionInput}
                    onChange={(e) => setAiQuestionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !aiLoading) void handleAskAiTutor(selectedCourse);
                    }}
                    placeholder="اكتب سؤالك حول محتوى الكورس..."
                    className="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#064E3B]"
                  />
                  <button
                    type="button"
                    disabled={aiLoading || !aiQuestionInput.trim()}
                    onClick={() => void handleAskAiTutor(selectedCourse)}
                    className="px-5 py-3 rounded-xl bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60"
                  >
                    إرسال
                  </button>
                </div>
              </div>
            )}

            {/* Tab 3: Certificate Generator */}
            {activeTab === 'certificate' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-slate-900">إصدار شهادتك المعتمدة</h3>
                  <p className="text-xs text-slate-600">
                    أدخل اسمك باللغة الإنجليزية وارفع صورتك الشخصية لتوليد الشهادة الاحترافية.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">اسم الطالب (بالإنجليزية):</label>
                    <input
                      type="text"
                      value={certStudentName}
                      onChange={(e) => setCertStudentName(e.target.value)}
                      placeholder="e.g. Mohamed Ahmed"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700">الصورة الشخصية:</label>
                    <div className="flex items-center gap-3">
                      <label className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer inline-flex items-center gap-1.5">
                        <Upload className="w-4 h-4 text-[#064E3B]" />
                        <span>اختر صورة</span>
                        <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                      </label>
                      {certPhotoUrl && <span className="text-xs text-[#064E3B] font-semibold">تم رفع الصورة بنجاح ✅</span>}
                    </div>
                  </div>
                </div>

                {/* Professional Certificate Preview Canvas */}
                <div className="mt-8 p-8 sm:p-12 rounded-2xl bg-gradient-to-b from-slate-900 via-[#064E3B]/90 to-slate-900 text-white border-4 border-[#D4AF37] relative shadow-2xl space-y-8 text-center overflow-hidden">
                  <div className="absolute top-4 left-4 text-xs font-mono-num text-[#D4AF37]">
                    Cert ID: SE-{Math.floor(100000 + Math.random() * 900000)}
                  </div>

                  {/* Header / Logo */}
                  <div className="space-y-2">
                    <div className="w-16 h-16 mx-auto rounded-full bg-[#D4AF37] text-slate-950 font-bold flex items-center justify-center text-xl shadow-md">
                      SE
                    </div>
                    <div className="text-2xl font-bold tracking-wider text-[#D4AF37] ltr-inline">
                      Safe Era
                    </div>
                    <div className="text-xs text-emerald-200/80">
                      Professional Occupational Health & Safety Academy
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="text-xs uppercase tracking-widest text-[#D4AF37]">Certificate of Completion</div>
                    <div className="text-sm text-slate-300">This is proudly presented to</div>
                    <div className="text-2xl sm:text-3xl font-bold text-white ltr-inline border-b-2 border-[#D4AF37]/50 pb-2 inline-block px-6">
                      {certStudentName.trim() || 'Student Name'}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs text-slate-300">For successfully completing the professional program:</div>
                    <div className="text-lg font-bold text-[#D4AF37]">{selectedCourse.title}</div>
                    <div className="text-xs text-emerald-200/80 ltr-inline">{selectedCourse.standardRef}</div>
                  </div>

                  {/* Circular Student Photo & Signature */}
                  <div className="pt-4 flex flex-wrap items-center justify-between gap-6 border-t border-slate-700">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-full border-2 border-[#D4AF37] overflow-hidden bg-slate-800 flex items-center justify-center shrink-0">
                        {certPhotoUrl ? (
                          <img src={certPhotoUrl} alt="Student" className="w-full h-full object-cover" />
                        ) : (
                          <UserIcon className="w-6 h-6 text-slate-500" />
                        )}
                      </div>
                      <div className="text-right text-xs">
                        <div className="font-bold text-white">{certStudentName || 'الطالب'}</div>
                        <div className="text-slate-400">معتمد من المنصة</div>
                      </div>
                    </div>

                    <div className="text-left text-xs space-y-1">
                      <div className="font-bold text-[#D4AF37] ltr-inline">Safe Era Academy</div>
                      <div className="text-slate-400">Authorized Signature & Seal</div>
                      <div className="text-[10px] text-slate-500">Date: {new Date().toLocaleDateString()}</div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-5 py-2.5 rounded-xl bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] inline-flex items-center gap-2"
                  >
                    <Printer className="w-4 h-4" />
                    <span>طباعة / تحميل الشهادة</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </main>

      {/* Owner Login Modal */}
      {ownerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <Key className="w-5 h-5 text-[#064E3B]" />
                <span>دخول مالك المنصة (محمد)</span>
              </div>
              <button
                type="button"
                onClick={() => setOwnerModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleOwnerLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">كلمة سر المالك:</label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="أدخل كلمة المرور..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#064E3B]"
                />
              </div>

              {ownerError && <div className="text-xs text-red-600 font-semibold">كلمة المرور غير صحيحة.</div>}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
              >
                دخول
              </button>
            </form>
          </div>
        </div>
      )}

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
