import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Download,
  FileDown,
  Images,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';
import type { CatalogItem } from '../data/seedCatalog';
import type { CourseStudyPack, IssuedCredential, StudyPackCard } from '../types/platform';
import type { User } from '../lib/firebase';
import { exportStudyPackPdf, renderStudyCardPng } from '../utils/studyPackRenderer';

interface CourseStudyPackPanelProps {
  item: CatalogItem;
  user: User | null;
  userName: string;
  credential?: IssuedCredential;
  onSignInPrompt: () => void;
  compact?: boolean;
}

export function CourseStudyPackPanel({
  item,
  user,
  userName,
  credential,
  onSignInPrompt,
  compact = false,
}: CourseStudyPackPanelProps) {
  const [studyPack, setStudyPack] = useState<CourseStudyPack | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cardPreviews, setCardPreviews] = useState<Record<number, string>>({});
  const [renderingCards, setRenderingCards] = useState(false);
  const [downloadingAll, setDownloadingAll] = useState(false);

  const hasCertificate = Boolean(credential);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/course/study-pack/${encodeURIComponent(item.id)}`)
      .then((r) => r.json())
      .then((d: { exists?: boolean; studyPack?: CourseStudyPack | null }) => {
        if (!active) return;
        if (d.exists && d.studyPack) {
          setStudyPack(d.studyPack);
        } else {
          setStudyPack(null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [item.id]);

  // Render crisp PNG thumbnails whenever studyPack is loaded
  useEffect(() => {
    if (!studyPack || studyPack.flashcards.length === 0) return;
    let cancelled = false;
    setRenderingCards(true);

    (async () => {
      const rendered: Record<number, string> = {};
      for (const card of studyPack.flashcards) {
        if (cancelled) return;
        try {
          rendered[card.cardNumber] = await renderStudyCardPng(
            card,
            studyPack.courseTitle,
            studyPack.internationalStandard,
          );
        } catch {
          // Skip broken frame safely
        }
      }
      if (!cancelled) {
        setCardPreviews(rendered);
        setRenderingCards(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [studyPack]);

  async function handleGenerateStudyPack() {
    if (!user) {
      onSignInPrompt();
      return;
    }
    setGenerating(true);
    setErrorMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/course/generate-study-pack', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courseId: item.id,
          title: item.title,
          standardRef: item.standardRef,
          description: item.description,
          modules: item.modules,
          script: item.script,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        studyPack?: CourseStudyPack;
        error?: string;
      };
      if (!res.ok || !data.studyPack) {
        throw new Error(data.error || 'تعذر توليد المادة العلمية والبطاقات.');
      }
      setStudyPack(data.studyPack);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر توليد الحزمة العلمية.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownloadSingleCard(card: StudyPackCard) {
    if (!hasCertificate || !studyPack) return;
    const url =
      cardPreviews[card.cardNumber] ||
      (await renderStudyCardPng(card, studyPack.courseTitle, studyPack.internationalStandard));
    const a = document.createElement('a');
    a.href = url;
    a.download = `safe-era-${item.id}-card-${card.cardNumber}.png`;
    a.click();
  }

  async function handleDownloadAllCards() {
    if (!hasCertificate || !studyPack) return;
    setDownloadingAll(true);
    try {
      for (const card of studyPack.flashcards) {
        await handleDownloadSingleCard(card);
        await new Promise((r) => setTimeout(r, 180));
      }
    } finally {
      setDownloadingAll(false);
    }
  }

  return (
    <div className={compact ? 'space-y-4' : 'border-t border-slate-200 pt-6 space-y-5'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-[#064E3B]" />
            <span>المادة العلمية والبطاقات المصورة المرجعية</span>
          </h4>
          <p className="text-xs text-slate-600 mt-0.5">
            مبنية على المواصفة الدولية:{' '}
            <span dir="ltr" className="font-mono-num font-semibold text-[#0F172A]">
              {item.standardRef}
            </span>{' '}
            · يُفتح التحميل فور استخراج الشهادة
          </p>
        </div>

        {!studyPack && !loading && (
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGenerateStudyPack()}
            className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center gap-1.5"
          >
            {generating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>جارٍ التأليف من المواصفة وتوليد البطاقات...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>توليد المادة العلمية والبطاقات (حتى ١٠ صور)</span>
              </>
            )}
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="p-6 rounded-xl bg-[#F6F7F8] border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#064E3B]" />
          <span>جارٍ فحص توفر الحزمة العلمية والبطاقات...</span>
        </div>
      ) : !studyPack ? (
        <div className="p-5 rounded-xl bg-[#F6F7F8] border border-slate-200 text-xs text-slate-600">
          لم تُولَّد الحزمة العلمية لهذا البرنامج بعد. اضغط على زر التوليد لحفظ ملف المادة العلمية
          وحتى ١٠ بطاقات مصورة مستندة إلى المواصفة الدولية على الخادم بشكل دائم.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Certificate Gate Banner & Action Bar */}
          <div
            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
              hasCertificate
                ? 'bg-[#064E3B]/5 border-[#064E3B]/30'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs">
              {hasCertificate ? (
                <CheckCircle2 className="w-4 h-4 text-[#064E3B] shrink-0" />
              ) : (
                <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              )}
              <div>
                <div className="font-bold text-slate-900">
                  {hasCertificate
                    ? 'تم التحقق من استخراج الشهادة — التحميل متاح بالكامل الآن'
                    : 'التحميل مقفول حتى استخراج الشهادة المعتمدة'}
                </div>
                <div className="text-slate-600 mt-0.5">
                  المادة العلمية ({studyPack.chapters.length} فصول مرجعية) +{' '}
                  <span className="font-mono-num font-semibold">
                    {studyPack.flashcards.length}
                  </span>{' '}
                  بطاقة مصورة PNG
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!hasCertificate}
                onClick={() => exportStudyPackPdf(studyPack, userName)}
                className="px-4 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] border border-[#C59B38]/60 text-xs font-semibold hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>تحميل المادة العلمية (PDF)</span>
              </button>

              <button
                type="button"
                disabled={!hasCertificate || downloadingAll}
                onClick={() => void handleDownloadAllCards()}
                className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {downloadingAll ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Images className="w-3.5 h-3.5" />
                )}
                <span>تحميل كل البطاقات المصورة (PNG)</span>
              </button>
            </div>
          </div>

          {/* Standard Clauses Index */}
          <div className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 space-y-2">
            <div className="text-xs font-bold text-slate-800">
              ملخص الفصول والمرجع العلمي ({studyPack.internationalStandard})
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{studyPack.executiveSummary}</p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-700">
              {studyPack.standardClauses.map((cl, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded bg-white border border-slate-200 font-medium"
                >
                  <strong className="text-[#064E3B]">{cl.clauseCode}:</strong> {cl.clauseTitle}
                </span>
              ))}
            </div>
          </div>

          {/* Up to 10 Illustrated PNG Flashcards Grid */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>
                البطاقات البصرية المصورة لأجزاء الكورس ({studyPack.flashcards.length} بطاقات)
              </span>
              {renderingCards && (
                <span className="text-[#064E3B] font-normal flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>جارٍ تجهيز صور البطاقات...</span>
                </span>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              {studyPack.flashcards.map((card) => {
                const previewUrl = cardPreviews[card.cardNumber];
                return (
                  <div
                    key={card.cardNumber}
                    className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between"
                  >
                    {previewUrl ? (
                      <div className="relative bg-[#0B1120] aspect-[3/2]">
                        <img
                          src={previewUrl}
                          alt={card.title}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-contain ${
                            !hasCertificate ? 'opacity-80' : ''
                          }`}
                        />
                        {!hasCertificate && (
                          <div className="absolute top-2 left-2 px-2 py-1 rounded bg-[#0B1120]/90 text-[#E5C158] text-[10px] font-semibold border border-[#C59B38]/50 flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            <span>يُفتح بعد الشهادة</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="aspect-[3/2] bg-[#0F172A] text-slate-300 p-4 flex flex-col justify-center items-center text-center text-xs gap-1">
                        <div className="text-[#E5C158] font-bold">{card.partLabel}</div>
                        <div className="font-bold text-white">{card.title}</div>
                      </div>
                    )}

                    <div className="p-3 flex items-center justify-between gap-2 border-t border-slate-100">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {card.cardNumber}. {card.title}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono-num truncate">
                          {card.standardRef}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!hasCertificate}
                        onClick={() => void handleDownloadSingleCard(card)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-800 text-[11px] font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>PNG</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
