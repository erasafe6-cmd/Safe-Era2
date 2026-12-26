import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  CheckCircle2,
  FileSpreadsheet,
  HardHat,
  Loader2,
  Printer,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import type { GeneratedRiskReport, ToolPrefillContext } from '../types/platform';
import type { AppLang } from '../i18n/types';
import { UI_STRINGS } from '../i18n/ui';
import {
  db,
  handleFirestoreError,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';

interface GeneratorsHubProps {
  user: User | null;
  prefillContext?: ToolPrefillContext | null;
  lang?: AppLang;
  onSignInPrompt: () => void;
}

type GeneratorType = 'jsa' | 'ppe' | 'incident' | 'toolbox_talk';

function getRiskLabel(score: number, lang: AppLang = 'ar') {
  if (score >= 15) {
    return {
      text: lang === 'en' ? 'Critical' : lang === 'fr' ? 'Critique' : 'مرتفع جداً',
      cls: 'text-red-700 bg-red-50 border-red-200',
    };
  }
  if (score >= 8) {
    return {
      text: lang === 'en' ? 'Medium' : lang === 'fr' ? 'Moyen' : 'متوسط',
      cls: 'text-amber-800 bg-amber-50 border-amber-200',
    };
  }
  return {
    text: lang === 'en' ? 'Low' : lang === 'fr' ? 'Faible' : 'منخفض',
    cls: 'text-[#047857] bg-emerald-50 border-emerald-200',
  };
}

export function GeneratorsHub({
  user,
  prefillContext,
  lang = 'ar',
  onSignInPrompt,
}: GeneratorsHubProps) {
  const t = UI_STRINGS[lang]?.generators || UI_STRINGS.ar.generators;

  const [generatorType, setGeneratorType] = useState<GeneratorType>('jsa');
  const [activity, setActivity] = useState('');
  const [siteType, setSiteType] = useState(
    lang === 'en'
      ? 'Industrial Production Facility'
      : lang === 'fr'
        ? 'Site de Production Industrielle'
        : 'مصنع خطوط إنتاج صناعية',
  );
  const [equipment, setEquipment] = useState('');
  const [workforceCount, setWorkforceCount] = useState('12');
  const [extraNotes, setExtraNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<GeneratedRiskReport | null>(null);

  useEffect(() => {
    if (!prefillContext) return;
    if (prefillContext.target === 'ppe') {
      setGeneratorType('ppe');
    } else if (prefillContext.target === 'toolbox_talk') {
      setGeneratorType('toolbox_talk');
    } else if (prefillContext.target === 'jsa' || prefillContext.target === 'hira') {
      setGeneratorType('jsa');
    } else {
      return;
    }
    setActivity(prefillContext.activity);
    setSiteType(prefillContext.siteType);
    setEquipment(prefillContext.equipment);
    setExtraNotes(prefillContext.notes);
    setSavedSuccess(false);
    setErrorMsg(null);
  }, [prefillContext]);

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      onSignInPrompt();
      return;
    }
    setErrorMsg(null);
    setSavedSuccess(false);
    setLoading(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/ai/generator', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          generatorType,
          activity,
          siteType,
          equipment,
          workforceCount,
          extraNotes,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        result?: GeneratedRiskReport;
        error?: string;
      };
      if (!res.ok || !data.result) {
        throw new Error(data.error || 'تعذر توليد المصفوفة.');
      }
      setReport(data.result);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'حدث خطأ أثناء تشغيل المولد الذكي.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveReport() {
    if (!user || !report) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'safetyDocuments'), {
        userId: user.uid,
        docType: generatorType,
        title: report.documentTitle.slice(0, 220),
        payload: report as unknown as Record<string, unknown>,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSavedSuccess(true);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'safetyDocuments');
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'تعذر حفظ الوثيقة.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="generators" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="space-y-1.5">
        <div className="text-xs font-bold text-[#064E3B]">{t.kicker}</div>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{t.title}</h2>
        <p className="text-sm text-slate-600 max-w-2xl">{t.subtitle}</p>
      </div>

      {/* Generator Type Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EEF1F4] rounded-xl border border-slate-200 w-fit max-w-full">
        <button
          type="button"
          onClick={() => setGeneratorType('jsa')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            generatorType === 'jsa'
              ? 'bg-[#064E3B] text-white'
              : 'text-slate-700 hover:bg-white/70'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{t.types.jsa}</span>
        </button>
        <button
          type="button"
          onClick={() => setGeneratorType('ppe')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            generatorType === 'ppe'
              ? 'bg-[#064E3B] text-white'
              : 'text-slate-700 hover:bg-white/70'
          }`}
        >
          <HardHat className="w-4 h-4" />
          <span>{t.types.ppe}</span>
        </button>
        <button
          type="button"
          onClick={() => setGeneratorType('incident')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            generatorType === 'incident'
              ? 'bg-[#064E3B] text-white'
              : 'text-slate-700 hover:bg-white/70'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>{t.types.incident}</span>
        </button>
        <button
          type="button"
          onClick={() => setGeneratorType('toolbox_talk')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            generatorType === 'toolbox_talk'
              ? 'bg-[#064E3B] text-white'
              : 'text-slate-700 hover:bg-white/70'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>{t.types.toolbox_talk}</span>
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start min-w-0">
        {/* Input Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 min-w-0 w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 no-print"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.activityLabel}
            </label>
            <textarea
              required
              rows={3}
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              placeholder={t.activityPlaceholder}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.siteTypeLabel}
            </label>
            <input
              type="text"
              value={siteType}
              onChange={(e) => setSiteType(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.equipmentLabel}
              </label>
              <input
                type="text"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="Grinder, Scaffold, Gas..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t.workforceLabel}
              </label>
              <input
                type="text"
                value={workforceCount}
                onChange={(e) => setWorkforceCount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#064E3B]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.extraNotesLabel}
            </label>
            <input
              type="text"
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder="..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-2.5 rounded-lg bg-[#064E3B] text-white text-sm font-semibold hover:bg-[#047857] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.generatingBtn}</span>
              </>
            ) : (
              <span>{t.generateBtn}</span>
            )}
          </button>
          {!user && (
            <div className="text-[11px] text-center text-slate-500">{t.signInPrompt}</div>
          )}
        </form>

        {/* Output Table Stage */}
        <div className="lg:col-span-8 min-w-0 w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-6 print-container">
          {!report ? (
            <div className="py-16 text-center space-y-2">
              <div className="text-base font-bold text-slate-800">{t.title}</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">{t.subtitle}</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs text-[#064E3B] font-semibold ltr-inline">
                    {report.standardReference}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">
                    {report.documentTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">{report.summary}</p>
                </div>

                <div className="flex items-center gap-2 no-print">
                  <button
                    type="button"
                    disabled={saving || savedSuccess}
                    onClick={() => void handleSaveReport()}
                    className="px-3.5 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
                  >
                    {savedSuccess ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t.savedBadge}</span>
                      </>
                    ) : (
                      <>
                        <BookmarkCheck className="w-4 h-4" />
                        <span>{saving ? '...' : t.saveBtn}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{t.printBtn}</span>
                  </button>
                </div>
              </div>

              {report.requiredPermits?.length > 0 && (
                <div className="text-xs text-slate-700 bg-[#F6F7F8] border border-slate-200 rounded-lg p-3">
                  <span className="font-bold text-slate-900">
                    {lang === 'en'
                      ? 'Required Permits: '
                      : lang === 'fr'
                        ? 'Permis Requis : '
                        : 'التصاريح المطلوبة: '}
                  </span>
                  {report.requiredPermits.join(' · ')}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className={`w-full ${lang === 'ar' ? 'text-right' : 'text-left'} border-collapse text-xs`}>
                  <thead>
                    <tr className="bg-[#EEF1F4] text-slate-700 border-b border-slate-200">
                      <th className="p-3 font-semibold">
                        {lang === 'en' ? 'Step / Zone' : lang === 'fr' ? 'Étape / Zone' : 'الخطوة / النطاق'}
                      </th>
                      <th className="p-3 font-semibold">
                        {lang === 'en' ? 'Hazard & Consequence' : lang === 'fr' ? 'Danger & Conséquence' : 'الخطر والأثر المحتمل'}
                      </th>
                      <th className="p-3 font-semibold whitespace-nowrap">
                        {lang === 'en' ? 'Initial Risk' : lang === 'fr' ? 'Risque Initial' : 'الخطورة الأولية'}
                      </th>
                      <th className="p-3 font-semibold">
                        {lang === 'en' ? 'Controls & PPE' : lang === 'fr' ? 'Contrôles & EPI (PPE)' : 'إجراءات التحكم ومهمات الوقاية'}
                      </th>
                      <th className="p-3 font-semibold whitespace-nowrap">
                        {lang === 'en' ? 'Residual Risk' : lang === 'fr' ? 'Risque Résiduel' : 'المتبقية'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.rows.map((row, idx) => {
                      const initialScore = row.initialLikelihood * row.initialSeverity;
                      const residualScore = row.residualLikelihood * row.residualSeverity;
                      const initialStatus = getRiskLabel(initialScore, lang);
                      const residualStatus = getRiskLabel(residualScore, lang);
                      return (
                        <tr key={idx} className="hover:bg-slate-50 align-top">
                          <td className="p-3 font-semibold text-slate-900 min-w-[130px]">
                            {row.stepOrZone}
                          </td>
                          <td className="p-3 text-slate-700 min-w-[170px]">
                            <div className="font-semibold text-slate-900">{row.hazard}</div>
                            <div className="text-slate-500 mt-1">{row.potentialConsequence}</div>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-semibold ${initialStatus.cls}`}
                            >
                              <AlertTriangle className="w-3 h-3" />
                              <span className="font-mono-num">{initialScore}</span>
                              <span>({initialStatus.text})</span>
                            </span>
                          </td>
                          <td className="p-3 text-slate-700 min-w-[220px]">
                            <div>{row.controlMeasures}</div>
                            <div className="text-[11px] text-[#064E3B] font-semibold mt-1">
                              PPE: {row.requiredPpe}
                            </div>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-semibold ${residualStatus.cls}`}
                            >
                              <span className="font-mono-num">{residualScore}</span>
                              <span>({residualStatus.text})</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
