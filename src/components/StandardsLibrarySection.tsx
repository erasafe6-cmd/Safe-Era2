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
import type { AppLang } from '../i18n/types';
import {
  getLocalizedStandardCategory,
  getLocalizedStandardClause,
} from '../i18n/standardsTranslations';
import {
  SEED_STANDARD_CLAUSES,
  STANDARD_CATEGORIES,
  type StandardCategoryId,
  type StandardClause,
} from '../data/standardsLibrary';

interface StandardsLibrarySectionProps {
  user: User | null;
  lang?: AppLang;
  onSignInPrompt: () => void;
}

const STANDARDS_UI: Record<
  AppLang,
  {
    kicker: string;
    heading: string;
    subtitle: string;
    memberActive: string;
    signInGateLink: string;
    clausesSuffix: string;
    clausesSingle: string;
    filterPlaceholder: (code: string) => string;
    researcherLabel: (code: string) => string;
    researcherPlaceholder: string;
    researchingBtn: string;
    researchBtnAuth: string;
    researchBtnGuest: string;
    researchMinError: string;
    researchFailError: string;
    researchConnError: string;
    indexTitle: string;
    emptyIndex1: string;
    emptyIndex2: string;
    aiAddedBadge: string;
    audioReadyBadge: string;
    previewTitle: string;
    gateTitle: string;
    gateDesc: string;
    gateBtn: string;
    audioHeader: string;
    audioCachedSub: string;
    audioGenerateSub: string;
    audioGenerating: string;
    audioPause: string;
    audioPlay: string;
    audioGenerateAndPlay: string;
    audioErrorFallback: string;
    translationHeader: string;
    simpleHeader: string;
    technicalHeader: string;
    checklistHeader: string;
  }
> = {
  ar: {
    kicker: 'البحث العلمي والتأصيل المرجعي · العربية الفصحى',
    heading: 'مكتبة المواصفات العالمية للسلامة والصحة المهنية',
    subtitle:
      'موسوعة بحثية مقسمة وفق أشهر المعايير الدولية، مترجمة بدقة إلى العربية الفصحى، وتقدّم كل بندٍ بشرحٍ مكتوب مزدوج (مبسط لغير المتخصصين وفني للمتخصصين) مع شرح صوتي فصيح متاح مجاناً لجميع الأعضاء المسجلين.',
    memberActive: 'عضوية مفعّلة — وصول مجاني كامل للمواصفات والشرح الصوتي والباحث الذكي',
    signInGateLink: 'متاحة مجاناً للأعضاء — سجّل الدخول لفتح النصوص والصوتيات',
    clausesSuffix: 'بنود',
    clausesSingle: 'بند',
    filterPlaceholder: (code) => `تصفية بنود ${code}...`,
    researcherLabel: (code) => `باحث البنود الذكي في ${code}:`,
    researcherPlaceholder:
      'اطلب ترجمة وشرح أي بند إضافي (مثال: 1926.502 أو 1910.146 الأماكن المغلقة أو ISO 45001 9.1 أو NFPA 13)...',
    researchingBtn: 'جارٍ البحث والترجمة بالفصحى...',
    researchBtnAuth: 'ترجمة وشرح البند فورياً',
    researchBtnGuest: 'سجّل لاستخدام الباحث الذكي',
    researchMinError: 'يرجى إدخال رقم البند أو اسم الموضوع المطلوب ترجمته وشرحه.',
    researchFailError: 'تعذر تحليل وترجمة البند المطلوب.',
    researchConnError: 'تعذر الاتصال بخدمة البحث العلمي الذكي.',
    indexTitle: 'فهرس البنود البحثية',
    emptyIndex1: 'لم يتم العثور على بند مطابق لبحثك في الفهرس الحالي.',
    emptyIndex2: 'استخدم «باحث البنود الذكي» أعلاه لتوليد ترجمة وشرح البند المطلوب فوراً.',
    aiAddedBadge: '· بحث مضاف',
    audioReadyBadge: 'صوتي جاهز',
    previewTitle: 'معاينة سريعة من الترجمة العربية الفصحى',
    gateTitle: 'مكتبة المواصفات العالمية مجانية بالكامل للأعضاء المسجلين',
    gateDesc:
      'سجّل دخولك مجاناً لقراءة النص الكامل المترجم بالفصحى، واستعراض الشرح المبسط لغير المتخصصين والتطبيق الهندسي للمتخصصين، والاستماع للشرح الصوتي، واستخدام باحث البنود الذكي.',
    gateBtn: 'تسجيل الدخول مجاناً وفتح المكتبة',
    audioHeader: 'الشرح الصوتي المبسّط والفني بالعربية الفصحى',
    audioCachedSub: 'ملف صوتي محفوظ ومجهز للاستماع الفوري لجميع المشتركين',
    audioGenerateSub: 'اضغط للاستماع وسيتم توليد الشرح الصوتي وحفظه دائماً',
    audioGenerating: 'جارٍ تجهيز الصوت الفصيح...',
    audioPause: 'إيقاف مؤقت',
    audioPlay: 'تشغيل الشرح الصوتي',
    audioGenerateAndPlay: 'توليد واستماع الشرح الصوتي',
    audioErrorFallback: 'تعذر تشغيل الشرح الصوتي للبند.',
    translationHeader: 'الترجمة العلمية لنص البند باللغة العربية الفصحى',
    simpleHeader: 'الشرح المبسط — لغير المتخصصين ومن خارج المجال',
    technicalHeader: 'التطبيق الفني والهندسي — للمتخصصين والمدققين',
    checklistHeader: 'نقاط التحقق والتفتيش الميداني للبند',
  },
  en: {
    kicker: 'Standards Research & Regulatory Reference · OSHA · ISO · NFPA',
    heading: 'Global Occupational Safety & Health Standards Library',
    subtitle:
      'A structured technical library covering major international HSE standards, featuring accurate clause wording, dual written guidance (simplified for non-specialists and engineering depth for auditors), and instant voice narration free for registered members.',
    memberActive: 'Active Membership — Full free access to standards, audio briefings & AI researcher',
    signInGateLink: 'Free for members — Sign in to unlock full clauses and audio briefings',
    clausesSuffix: 'clauses',
    clausesSingle: 'clause',
    filterPlaceholder: (code) => `Filter ${code} clauses...`,
    researcherLabel: (code) => `AI Clause Researcher in ${code}:`,
    researcherPlaceholder:
      'Ask for any additional clause analysis (e.g., 1926.502, 1910.146 Confined Spaces, ISO 45001 9.1, or NFPA 13)...',
    researchingBtn: 'Researching & analyzing clause...',
    researchBtnAuth: 'Explain & Translate Clause Instantly',
    researchBtnGuest: 'Sign in to use AI Researcher',
    researchMinError: 'Please enter a clause number or safety topic to research.',
    researchFailError: 'Unable to analyze the requested standard clause.',
    researchConnError: 'Unable to reach the AI Standards Researcher service.',
    indexTitle: 'Standards Clause Index',
    emptyIndex1: 'No matching clauses found in the current standard index.',
    emptyIndex2: 'Use the AI Clause Researcher above to generate an instant technical breakdown.',
    aiAddedBadge: '· AI Added',
    audioReadyBadge: 'Audio Ready',
    previewTitle: 'Quick Preview of Standard Clause Summary',
    gateTitle: 'The Global Standards Library is 100% Free for Registered Members',
    gateDesc:
      'Sign in for free to read full standard clauses, review both simplified non-specialist explanations and engineering controls, play audio narration, and query the AI Clause Researcher.',
    gateBtn: 'Sign In Free & Unlock Library',
    audioHeader: 'Audio Narration (Simplified & Technical Overview)',
    audioCachedSub: 'Saved audio file ready for instant playback across all members',
    audioGenerateSub: 'Click Listen to generate and permanently save the audio briefing',
    audioGenerating: 'Preparing audio briefing...',
    audioPause: 'Pause',
    audioPlay: 'Play Audio Explanation',
    audioGenerateAndPlay: 'Generate & Play Audio',
    audioErrorFallback: 'Unable to play clause audio briefing.',
    translationHeader: 'Official Standard Clause Summary & Requirement',
    simpleHeader: 'Simplified Explanation — For Non-Specialists & Site Workers',
    technicalHeader: 'Technical & Engineering Application — For HSE Specialists & Auditors',
    checklistHeader: 'Field Audit & Inspection Checklist',
  },
  fr: {
    kicker: 'Recherche Normative & Référentiel Officiel · OSHA · ISO · NFPA',
    heading: 'Bibliothèque Mondiale des Normes Santé & Sécurité au Travail',
    subtitle:
      'Une encyclopédie structurée selon les principales normes HSE internationales, proposant chaque clause avec une double explication (simplifiée pour tous et technique pour auditeurs) et une narration audio gratuite pour les membres.',
    memberActive: 'Adhésion Active — Accès gratuit complet aux normes, audio & chercheur IA',
    signInGateLink: 'Gratuit pour les membres — Connectez-vous pour débloquer les textes et audios',
    clausesSuffix: 'clauses',
    clausesSingle: 'clause',
    filterPlaceholder: (code) => `Filtrer les clauses ${code}...`,
    researcherLabel: (code) => `Chercheur IA de Clauses (${code}) :`,
    researcherPlaceholder:
      'Demandez toute clause supplémentaire (ex: 1926.502, 1910.146 Espaces Confinés, ISO 45001 9.1, NFPA 13)...',
    researchingBtn: 'Analyse et traduction en cours...',
    researchBtnAuth: 'Expliquer la Clause Instantanément',
    researchBtnGuest: 'Connectez-vous pour le Chercheur IA',
    researchMinError: 'Veuillez saisir un numéro de clause ou un sujet sécurité à analyser.',
    researchFailError: 'Impossible d’analyser la clause demandée.',
    researchConnError: 'Erreur de connexion au service Chercheur IA.',
    indexTitle: 'Index des Clauses Normatives',
    emptyIndex1: 'Aucune clause ne correspond à votre recherche actuelle.',
    emptyIndex2: 'Utilisez le Chercheur IA ci-dessus pour analyser la clause souhaitée.',
    aiAddedBadge: '· Ajout IA',
    audioReadyBadge: 'Audio Prêt',
    previewTitle: 'Aperçu Rapide de la Clause Normative',
    gateTitle: 'La Bibliothèque des Normes est 100 % Gratuite pour les Membres Inscrits',
    gateDesc:
      'Connectez-vous gratuitement pour consulter le texte complet, les explications simplifiées et techniques, écouter le briefing audio et interroger le Chercheur IA.',
    gateBtn: 'Connexion Gratuite & Accès Complet',
    audioHeader: 'Briefing Audio (Explication Simplifiée & Technique)',
    audioCachedSub: 'Fichier audio archivé prêt pour une écoute immédiate',
    audioGenerateSub: 'Cliquez pour générer et sauvegarder le briefing audio de cette clause',
    audioGenerating: 'Préparation de l’audio...',
    audioPause: 'Pause',
    audioPlay: 'Lire le Briefing Audio',
    audioGenerateAndPlay: 'Générer & Écouter l’Audio',
    audioErrorFallback: 'Impossible de lire l’audio de la clause.',
    translationHeader: 'Texte et Exigence de Référence de la Clause',
    simpleHeader: 'Explication Simplifiée — Pour Non-Spécialistes & Opérateurs',
    technicalHeader: 'Application Technique & Ingénierie — Pour Spécialistes & Auditeurs',
    checklistHeader: 'Points de Contrôle & Inspection Terrain',
  },
};

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StandardsLibrarySection({
  user,
  lang = 'ar',
  onSignInPrompt,
}: StandardsLibrarySectionProps) {
  const t = STANDARDS_UI[lang] || STANDARDS_UI.ar;
  const isRtl = lang === 'ar';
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

  const localizedCategories = useMemo(() => {
    return STANDARD_CATEGORIES.map((cat) => getLocalizedStandardCategory(cat, lang));
  }, [lang]);

  const allClauses = useMemo(() => {
    return [...customClauses, ...SEED_STANDARD_CLAUSES];
  }, [customClauses]);

  const activeCategoryMeta = useMemo(() => {
    return (
      localizedCategories.find((cat) => cat.id === activeStandard) || localizedCategories[0]
    );
  }, [localizedCategories, activeStandard]);

  const filteredClauses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allClauses
      .filter((clause) => {
        if (clause.standardId !== activeStandard) return false;
        const loc = getLocalizedStandardClause(clause, lang);
        if (!q) return true;
        return (
          clause.clauseCode.toLowerCase().includes(q) ||
          clause.titleAr.toLowerCase().includes(q) ||
          loc.titleAr.toLowerCase().includes(q) ||
          loc.arabicTranslation.toLowerCase().includes(q) ||
          loc.simpleExplanation.toLowerCase().includes(q) ||
          loc.technicalExplanation.toLowerCase().includes(q)
        );
      })
      .map((clause) => getLocalizedStandardClause(clause, lang));
  }, [allClauses, activeStandard, searchQuery, lang]);

  const activeClause = useMemo(() => {
    const raw =
      filteredClauses.find((c) => c.id === selectedClauseId) ||
      filteredClauses[0] ||
      allClauses.find((c) => c.standardId === activeStandard) ||
      SEED_STANDARD_CLAUSES[0];
    return raw ? getLocalizedStandardClause(raw, lang) : raw;
  }, [filteredClauses, selectedClauseId, allClauses, activeStandard, lang]);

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
      setResearchError(t.researchMinError);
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
        throw new Error(data.error || t.researchFailError);
      }
      setCustomClauses((prev) => [data.clause!, ...prev]);
      setSelectedClauseId(data.clause.id);
      setAiQuery('');
      setSearchQuery('');
    } catch (err) {
      setResearchError(
        err instanceof Error ? err.message : t.researchConnError,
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
        throw new Error(data.error || t.audioErrorFallback);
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
        err instanceof Error ? err.message : t.audioErrorFallback,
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
            <span>{t.kicker}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.heading}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t.subtitle}
          </p>
        </div>

        <div className="text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 shrink-0">
          {user ? (
            <span className="text-[#064E3B] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.memberActive}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onSignInPrompt}
              className="text-[#064E3B] hover:underline inline-flex items-center gap-1.5 font-bold"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{t.signInGateLink}</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Standard Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {localizedCategories.map((cat) => {
          const isSelected = cat.id === activeStandard;
          const count = allClauses.filter((c) => c.standardId === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              className={`p-3 rounded-xl border ${
                isRtl ? 'text-right' : 'text-left'
              } transition-colors flex flex-col justify-between gap-1.5 ${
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
                  {count} {t.clausesSuffix}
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
            <Search
              className={`w-4 h-4 text-slate-400 absolute ${
                isRtl ? 'right-3' : 'left-3'
              } top-1/2 -translate-y-1/2`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.filterPlaceholder(activeCategoryMeta.shortCode)}
              className={`w-full ${
                isRtl ? 'pr-9 pl-3' : 'pl-9 pr-3'
              } py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-[#064E3B]`}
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
            <span>{t.researcherLabel(activeCategoryMeta.shortCode)}</span>
          </div>
          <input
            type="text"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            placeholder={t.researcherPlaceholder}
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
                <span>{t.researchingBtn}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
                <span>{user ? t.researchBtnAuth : t.researchBtnGuest}</span>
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
            <span>{t.indexTitle}</span>
            <span className="font-mono-num text-slate-500">
              {filteredClauses.length} {t.clausesSingle}
            </span>
          </div>

          {filteredClauses.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 space-y-2">
              <p>{t.emptyIndex1}</p>
              <p className="text-[#064E3B] font-semibold">
                {t.emptyIndex2}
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
                    className={`w-full ${
                      isRtl ? 'text-right' : 'text-left'
                    } p-4 transition-colors space-y-1.5 ${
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
                          <span className="text-[#064E3B] font-semibold">{t.aiAddedBadge}</span>
                        )}
                        {hasCachedAudio && (
                          <span className="inline-flex items-center gap-1 text-[#047857] font-semibold">
                            <Volume2 className="w-3 h-3" />
                            <span>{t.audioReadyBadge}</span>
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
                      <span>{t.previewTitle}</span>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {activeClause.arabicTranslation.slice(0, 140)}...
                    </p>
                  </div>

                  <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 text-center space-y-3">
                    <Lock className="w-7 h-7 text-[#064E3B] mx-auto" />
                    <div className="text-base font-bold text-slate-900">
                      {t.gateTitle}
                    </div>
                    <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
                      {t.gateDesc}
                    </p>
                    <button
                      type="button"
                      onClick={onSignInPrompt}
                      className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] transition-colors inline-flex items-center gap-2"
                    >
                      <span>{t.gateBtn}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Full Scientific Content + Audio Player for Registered Members */
                <div className="space-y-5">
                  {/* Persistent Voice Narration Bar */}
                  <div className="bg-[#0F172A] text-white rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Headphones className="w-4 h-4 text-[#E5C158] shrink-0" />
                        <div>
                          <div className="text-xs font-bold">
                            {t.audioHeader}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {activeAudioUrl ? t.audioCachedSub : t.audioGenerateSub}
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
                            <span>{t.audioGenerating}</span>
                          </>
                        ) : isPlaying ? (
                          <>
                            <Pause className="w-4 h-4" />
                            <span>{t.audioPause}</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            <span>{activeAudioUrl ? t.audioPlay : t.audioGenerateAndPlay}</span>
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

                  {/* Classical / Localized Standard Clause Translation */}
                  <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 sm:p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#064E3B]">
                      <BookOpen className="w-4 h-4" />
                      <span>{t.translationHeader}</span>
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
                        <span>{t.simpleHeader}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 leading-[1.8]">
                        {activeClause.simpleExplanation}
                      </p>
                    </div>

                    <div className="border border-slate-200 bg-slate-50 rounded-xl p-4 sm:p-5 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        <Wrench className="w-4 h-4 text-[#064E3B]" />
                        <span>{t.technicalHeader}</span>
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
                        <span>{t.checklistHeader}</span>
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
