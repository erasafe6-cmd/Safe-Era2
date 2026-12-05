import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  GraduationCap,
  Headphones,
  Loader2,
  Lock,
  Pause,
  Play,
  Search,
  Sparkles,
  Volume2,
  Wrench,
} from 'lucide-react';
import type { User } from '../lib/firebase';
import {
  SEED_STANDARD_CLAUSES,
  STANDARD_CATEGORIES,
  type StandardCategoryId,
  type StandardClause,
} from '../data/standardsLibrary';

interface StandardsLibrarySectionProps {
  user: User | null;
  onSignInPrompt: () => void;
}

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StandardsLibrarySection({
  user,
  onSignInPrompt,
}: StandardsLibrarySectionProps) {
  const [activeStandard, setActiveStandard] = useState<StandardCategoryId>('osha_1926');
  const [customClauses, setCustomClauses] = useState<StandardClause[]>([]);
  const [audioMap, setAudioMap] = useState<Record<string, string>>({});
  const [selectedClauseId, setSelectedClauseId] = useState<string>(SEED_STANDARD_CLAUSES[0].id);
  const [searchQuery, setSearchQuery] = useState('');

  // AI Smart Clause Researcher state
  const [aiQuery, setAiQuery] = useState('');
  const [researching, setResearching] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);

  // Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [generatingAudioId, setGeneratingAudioId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25 | 1.5>(1);

  // Load persisted AI-generated standard clauses and cached WAV URLs
  useEffect(() => {
    let active = true;
    async function loadStandardsState() {
      try {
        const res = await fetch('/api/standards/list');
        if (!res.ok) return;
        const data = (await res.json()) as {
          customClauses?: StandardClause[];
          audioMap?: Record<string, string>;
        };
        if (!active) return;
        if (Array.isArray(data.customClauses)) {
          setCustomClauses(data.customClauses);
        }
        if (data.audioMap) {
          setAudioMap(data.audioMap);
        }
      } catch {
        // Silent initial fetch fallback to seed clauses
      }
    }
    void loadStandardsState();
    return () => {
      active = false;
    };
  }, []);

  const allClauses = useMemo(() => {
    return [...customClauses, ...SEED_STANDARD_CLAUSES];
  }, [customClauses]);

  const activeCategoryMeta = useMemo(() => {
    return (
      STANDARD_CATEGORIES.find((cat) => cat.id === activeStandard) || STANDARD_CATEGORIES[0]
    );
  }, [activeStandard]);

  const filteredClauses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allClauses.filter((clause) => {
      if (clause.standardId !== activeStandard) return false;
      if (!q) return true;
      return (
        clause.clauseCode.toLowerCase().includes(q) ||
        clause.titleAr.toLowerCase().includes(q) ||
        clause.arabicTranslation.toLowerCase().includes(q) ||
        clause.simpleExplanation.toLowerCase().includes(q) ||
        clause.technicalExplanation.toLowerCase().includes(q)
      );
    });
  }, [allClauses, activeStandard, searchQuery]);

  const activeClause = useMemo(() => {
    return (
      filteredClauses.find((c) => c.id === selectedClauseId) ||
      filteredClauses[0] ||
      allClauses.find((c) => c.standardId === activeStandard) ||
      SEED_STANDARD_CLAUSES[0]
    );
  }, [filteredClauses, selectedClauseId, allClauses, activeStandard]);

  // Reset audio playback cleanly when switching clauses
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
  }, [activeClause?.id]);

  // Sync playback speed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  function handleSelectCategory(catId: StandardCategoryId) {
    setActiveStandard(catId);
    setSearchQuery('');
    const firstMatch = allClauses.find((c) => c.standardId === catId);
    if (firstMatch) {
      setSelectedClauseId(firstMatch.id);
    }
  }

  async function handleResearchClause(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      onSignInPrompt();
      return;
    }
    const clean = aiQuery.trim();
    if (clean.length < 2) {
      setResearchError('يرجى إدخال رقم البند أو اسم الموضوع المطلوب ترجمته وشرحه.');
      return;
    }
    setResearchError(null);
    setResearching(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/standards/explain-clause', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          standardId: activeStandard,
          queryText: clean,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        clause?: StandardClause;
        error?: string;
      };
      if (!res.ok || !data.clause) {
        throw new Error(data.error || 'تعذر تحليل وترجمة البند المطلوب.');
      }
      setCustomClauses((prev) => [data.clause!, ...prev]);
      setSelectedClauseId(data.clause.id);
      setAiQuery('');
      setSearchQuery('');
    } catch (err) {
      setResearchError(
        err instanceof Error ? err.message : 'تعذر الاتصال بخدمة البحث العلمي الذكي.',
      );
    } finally {
      setResearching(false);
    }
  }

  async function handlePlayOrGenerateAudio(clause: StandardClause) {
    if (!user) {
      onSignInPrompt();
      return;
    }
    setAudioError(null);

    const existingUrl = audioMap[clause.id];
    if (existingUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.playbackRate = playbackRate;
        await audioRef.current.play();
        setIsPlaying(true);
      }
      return;
    }

    setGeneratingAudioId(clause.id);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/standards/clause-audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          clauseId: clause.id,
          titleAr: clause.titleAr,
          audioScript: clause.audioScript,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        audioUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.audioUrl) {
        throw new Error(data.error || 'تعذر توليد الشرح الصوتي باللغة العربية الفصحى.');
      }
      setAudioMap((prev) => ({ ...prev, [clause.id]: data.audioUrl! }));
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.src = data.audioUrl!;
          audioRef.current.playbackRate = playbackRate;
          void audioRef.current.play().then(() => setIsPlaying(true));
        }
      }, 60);
    } catch (err) {
      setAudioError(
        err instanceof Error ? err.message : 'تعذر تشغيل الشرح الصوتي للبند.',
      );
    } finally {
      setGeneratingAudioId(null);
    }
  }

  const activeAudioUrl = activeClause ? audioMap[activeClause.id] : undefined;

  return (
    <section id="standards" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-6 no-print">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#064E3B]">
            <GraduationCap className="w-4 h-4" />
            <span>البحث العلمي والتأصيل المرجعي · العربية الفصحى</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            مكتبة المواصفات العالمية للسلامة والصحة المهنية
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            موسوعة بحثية مقسمة وفق أشهر المعايير الدولية، مترجمة بدقة إلى العربية الفصحى،
            وتقدّم كل بندٍ بشرحٍ مكتوب مزدوج (مبسط لغير المتخصصين وفني للمتخصصين) مع شرح
            صوتي فصيح متاح مجاناً لجميع الأعضاء المسجلين.
          </p>
        </div>

        <div className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shrink-0">
          {user ? (
            <span className="text-[#064E3B] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>عضوية مفعّلة — وصول مجاني كامل للمواصفات والشرح الصوتي والباحث الذكي</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onSignInPrompt}
              className="text-[#064E3B] hover:underline inline-flex items-center gap-1.5 font-bold"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>متاحة مجاناً للأعضاء — سجّل الدخول لفتح النصوص والصوتيات</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Standard Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {STANDARD_CATEGORIES.map((cat) => {
          const isSelected = cat.id === activeStandard;
          const count = allClauses.filter((c) => c.standardId === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              className={`p-3 rounded-xl border text-right transition-colors flex flex-col justify-between gap-1.5 ${
                isSelected
                  ? 'bg-[#064E3B] text-white border-[#064E3B] shadow-xs'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-[#064E3B]/50 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="font-mono-num text-xs font-bold ltr-inline">
                  {cat.shortCode}
                </span>
                <span
                  className={`font-mono-num text-[11px] font-semibold ${
                    isSelected ? 'text-[#E5C158]' : 'text-slate-500'
                  }`}
                >
                  {count} بنود
                </span>
              </div>
              <div
                className={`text-[11px] leading-snug line-clamp-2 ${
                  isSelected ? 'text-emerald-100' : 'text-slate-600'
                }`}
              >
                {cat.titleAr}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Standard Overview & Dual Search / AI Clause Researcher Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono-num font-bold text-[#064E3B] ltr-inline">
                {activeCategoryMeta.shortCode}
              </span>
              <span>·</span>
              <span>{activeCategoryMeta.issuingBody}</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              {activeCategoryMeta.titleAr} — {activeCategoryMeta.subtitleAr}
            </h3>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`تصفية بنود ${activeCategoryMeta.shortCode}...`}
              className="w-full pr-9 pl-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#064E3B]"
            />
          </div>
        </div>

        {/* AI Smart Clause Researcher */}
        <form
          onSubmit={(e) => void handleResearchClause(e)}
          className="bg-[#F6F7F8] border border-slate-200 rounded-lg p-3.5 flex flex-col lg:flex-row items-stretch lg:items-center gap-3"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 shrink-0">
            <FileSearch className="w-4 h-4 text-[#064E3B]" />
            <span>باحث البنود الذكي في {activeCategoryMeta.shortCode}:</span>
          </div>
          <input
            type="text"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder="اطلب ترجمة وشرح أي بند إضافي (مثال: 1926.502 أو 1910.146 الأماكن المغلقة أو ISO 45001 9.1 أو NFPA 13)..."
            className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-[#064E3B]"
          />
          <button
            type="submit"
            disabled={researching}
            className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {researching ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>جارٍ البحث والترجمة بالفصحى...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
                <span>{user ? 'ترجمة وشرح البند فورياً' : 'سجّل لاستخدام الباحث الذكي'}</span>
              </>
            )}
          </button>
        </form>

        {researchError && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {researchError}
          </div>
        )}
      </div>

      {/* Two-Zone Master-Detail Reading & Voice Stage */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left/Right Clause Index */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800">
            <span>فهرس البنود البحثية</span>
            <span className="font-mono-num text-slate-500">
              {filteredClauses.length} بند
            </span>
          </div>

          {filteredClauses.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 space-y-2">
              <p>لم يتم العثور على بند مطابق لبحثك في الفهرس الحالي.</p>
              <p className="text-[#064E3B] font-semibold">
                استخدم «باحث البنود الذكي» أعلاه لتوليد ترجمة وشرح البند المطلوب فوراً.
              </p>
            </div>
          ) : (
            <div className="max-h-[640px] overflow-y-auto divide-y divide-slate-100">
              {filteredClauses.map((clause) => {
                const isSelected = activeClause?.id === clause.id;
                const hasCachedAudio = Boolean(audioMap[clause.id]);
                return (
                  <button
                    key={clause.id}
                    type="button"
                    onClick={() => setSelectedClauseId(clause.id)}
                    className={`w-full text-right p-4 transition-colors space-y-1.5 ${
                      isSelected
                        ? 'bg-[#064E3B]/5'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`font-mono-num font-bold ltr-inline ${
                          isSelected ? 'text-[#064E3B]' : 'text-slate-700'
                        }`}
                      >
                        {clause.clauseCode}
                      </span>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        {clause.isAiGenerated && (
                          <span className="text-[#064E3B] font-semibold">· بحث مضاف</span>
                        )}
                        {hasCachedAudio && (
                          <span className="inline-flex items-center gap-1 text-[#047857] font-semibold">
                            <Volume2 className="w-3 h-3" />
                            <span>صوتي جاهز</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <div
                      className={`text-xs font-bold leading-snug ${
                        isSelected ? 'text-[#064E3B]' : 'text-slate-900'
                      }`}
                    >
                      {clause.titleAr}
                    </div>
                    <div className="text-[11px] text-slate-500">{clause.audienceTag}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail Stage */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          {activeClause && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-num font-bold text-[#064E3B] ltr-inline">
                      {activeCategoryMeta.shortCode}
                    </span>
                    <span>·</span>
                    <span className="font-mono-num font-semibold text-slate-800 ltr-inline">
                      {activeClause.clauseCode}
                    </span>
                    <span>·</span>
                    <span>{activeClause.audienceTag}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    {activeClause.titleAr}
                  </h3>
                </div>
              </div>

              {!user ? (
                /* Visitor Preview & Member Sign-in Gate */
                <div className="space-y-4">
                  <div className="bg-[#F6F7F8] border border-slate-200 rounded-lg p-4 space-y-2">
                    <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-[#064E3B]" />
                      <span>معاينة سريعة من الترجمة العربية الفصحى</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {activeClause.arabicTranslation.slice(0, 130)}...
                    </p>
                  </div>

                  <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 text-center space-y-3">
                    <Lock className="w-7 h-7 text-[#064E3B] mx-auto" />
                    <div className="text-base font-bold text-slate-900">
                      مكتبة المواصفات العالمية مجانية بالكامل للأعضاء المسجلين
                    </div>
                    <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
                      سجّل دخولك مجاناً لقراءة النص الكامل المترجم بالفصحى، واستعراض الشرح
                      المبسط لغير المتخصصين والتطبيق الهندسي للمتخصصين، والاستماع للشرح
                      الصوتي، واستخدام باحث البنود الذكي.
                    </p>
                    <button
                      type="button"
                      onClick={onSignInPrompt}
                      className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] transition-colors inline-flex items-center gap-2"
                    >
                      <span>تسجيل الدخول مجاناً وفتح المكتبة</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Full Scientific Content + Audio Player for Registered Members */
                <div className="space-y-5">
                  {/* Persistent Classical Arabic Voice Narration Bar */}
                  <div className="bg-[#0F172A] text-white rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Headphones className="w-4 h-4 text-[#E5C158] shrink-0" />
                        <div>
                          <div className="text-xs font-bold">
                            الشرح الصوتي المبسّط والفني بالعربية الفصحى
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {activeAudioUrl
                              ? 'ملف صوتي محفوظ ومجهز للاستماع الفوري لجميع المشتركين'
                              : 'اضغط للاستماع وسيتم توليد الشرح الصوتي وحفظه دائماً'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {([1, 1.25, 1.5] as const).map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => setPlaybackRate(rate)}
                            className={`px-2 py-1 rounded text-[11px] font-mono-num font-bold transition-colors ${
                              playbackRate === rate
                                ? 'bg-[#C59B38] text-[#0B1120]'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {rate}x
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={generatingAudioId === activeClause.id}
                        onClick={() => void handlePlayOrGenerateAudio(activeClause)}
                        className="px-4 py-2 rounded-lg bg-[#C59B38] text-[#0B1120] hover:bg-[#D9B14E] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
                      >
                        {generatingAudioId === activeClause.id ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>جارٍ تجهيز الصوت الفصيح...</span>
                          </>
                        ) : isPlaying ? (
                          <>
                            <Pause className="w-4 h-4" />
                            <span>إيقاف مؤقت</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            <span>{activeAudioUrl ? 'تشغيل الشرح الصوتي' : 'توليد واستماع الشرح الصوتي'}</span>
                          </>
                        )}
                      </button>

                      <input
                        type="range"
                        min={0}
                        max={duration || 1}
                        step={0.5}
                        value={Math.min(currentTime, duration || 1)}
                        disabled={!activeAudioUrl}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          setCurrentTime(next);
                          if (audioRef.current) {
                            audioRef.current.currentTime = next;
                          }
                        }}
                        className="flex-1 accent-[#C59B38] h-1.5 cursor-pointer disabled:opacity-40"
                      />

                      <span className="font-mono-num text-[11px] text-slate-300 ltr-inline shrink-0">
                        {formatAudioTime(currentTime)} / {formatAudioTime(duration)}
                      </span>
                    </div>

                    <audio
                      ref={audioRef}
                      src={activeAudioUrl}
                      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                      onLoadedMetadata={(e) => {
                        setDuration(e.currentTarget.duration || 0);
                        e.currentTarget.playbackRate = playbackRate;
                      }}
                      onEnded={() => setIsPlaying(false)}
                      className="hidden"
                    />

                    {audioError && (
                      <div className="text-[11px] text-red-300 bg-red-950/50 border border-red-800 rounded px-2.5 py-1.5">
                        {audioError}
                      </div>
                    )}
                  </div>

                  {/* Classical Arabic Translation */}
                  <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#064E3B]">
                      <BookOpen className="w-4 h-4" />
                      <span>الترجمة العلمية لنص البند باللغة العربية الفصحى</span>
                    </div>
                    <p className="text-sm text-slate-800 leading-[1.85]">
                      {activeClause.arabicTranslation}
                    </p>
                  </div>

                  {/* Dual Written Explanation (Simplified + Technical) */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="border border-emerald-200 bg-emerald-50/40 rounded-xl p-4 sm:p-5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#064E3B]">
                        <GraduationCap className="w-4 h-4" />
                        <span>الشرح المبسط — لغير المتخصصين ومن خارج المجال</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 leading-[1.8]">
                        {activeClause.simpleExplanation}
                      </p>
                    </div>

                    <div className="border border-slate-200 bg-slate-50 rounded-xl p-4 sm:p-5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        <Wrench className="w-4 h-4 text-[#064E3B]" />
                        <span>التطبيق الفني والهندسي — للمتخصصين والمدققين</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 leading-[1.8]">
                        {activeClause.technicalExplanation}
                      </p>
                    </div>
                  </div>

                  {/* Field Audit Checklist */}
                  {activeClause.fieldChecklist.length > 0 && (
                    <div className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        <ClipboardCheck className="w-4 h-4 text-[#064E3B]" />
                        <span>نقاط التحقق والتفتيش الميداني للبند</span>
                      </div>
                      <ol className="space-y-2">
                        {activeClause.fieldChecklist.map((point, idx) => (
                          <li
                            key={`${activeClause.id}-chk-${idx}`}
                            className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed"
                          >
                            <span className="font-mono-num font-bold text-[#064E3B] shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span>{point}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
