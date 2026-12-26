import { useEffect, useRef, useState } from 'react';
import {
  BookmarkCheck,
  CheckCircle2,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Printer,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import type { GeneratedSafetyPlan, MeetingMessage, ToolPrefillContext } from '../types/platform';
import type { AppLang } from '../i18n/types';
import { UI_STRINGS } from '../i18n/ui';
import {
  db,
  handleFirestoreError,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';

interface AiMeetingRoomProps {
  user: User | null;
  prefillContext?: ToolPrefillContext | null;
  lang?: AppLang;
  onSignInPrompt: () => void;
}

export function AiMeetingRoom({
  user,
  prefillContext,
  lang = 'ar',
  onSignInPrompt,
}: AiMeetingRoomProps) {
  const t = UI_STRINGS[lang]?.aiMeeting || UI_STRINGS.ar.aiMeeting;

  const [planType, setPlanType] = useState<'safety_plan' | 'emergency_plan'>('safety_plan');
  const [facilityName, setFacilityName] = useState('');
  const [speakReply, setSpeakReply] = useState(true);
  const [messages, setMessages] = useState<MeetingMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: t.welcomeMsg,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [buildingPlan, setBuildingPlan] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<GeneratedSafetyPlan | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planSaved, setPlanSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!prefillContext || prefillContext.target !== 'emergency_plan') return;
    setPlanType('emergency_plan');
    setFacilityName(prefillContext.siteType);
    setInput(
      `نحتاج لإعداد خطة طوارئ واستجابة سريعة بخصوص: ${prefillContext.sourceTitle}.\nالموقع: ${prefillContext.siteType}.\n${prefillContext.notes}`,
    );
    setPlanSaved(false);
  }, [prefillContext]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  function playBase64Wav(base64: string) {
    const audio = new Audio(`data:audio/wav;base64,${base64}`);
    void audio.play();
  }

  async function sendMessage(textToSend?: string) {
    const text = (textToSend ?? input).trim();
    if (!text) return;
    if (!user) {
      onSignInPrompt();
      return;
    }

    setErrorMsg(null);
    const userMsg: MeetingMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textToSend) setInput('');
    setSending(true);

    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/ai/meeting-turn', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          planType,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          userMessage: text,
          speakReply,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        replyText?: string;
        audioBase64?: string | null;
        error?: string;
      };
      if (!res.ok || !data.replyText) {
        throw new Error(data.error || 'تعذر الرد في جلسة الاجتماع.');
      }

      const aiMsg: MeetingMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.replyText,
        audioBase64: data.audioBase64 ?? null,
      };
      setMessages((prev) => [...prev, aiMsg]);

      if (speakReply && data.audioBase64) {
        playBase64Wav(data.audioBase64);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر التواصل مع المستشار الذكي.');
    } finally {
      setSending(false);
    }
  }

  async function toggleMicRecording() {
    if (!user) {
      onSignInPrompt();
      return;
    }
    setErrorMsg(null);

    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUrl = reader.result as string;
          const base64 = dataUrl.split(',')[1];
          if (!base64) return;
          setTranscribing(true);
          try {
            const idToken = await user.getIdToken();
            const res = await fetch('/api/ai/transcribe', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: blob.type,
              }),
            });
            const data = (await res.json()) as {
              ok?: boolean;
              transcript?: string;
              error?: string;
            };
            if (!res.ok || !data.transcript) {
              throw new Error(data.error || 'تعذر تفريغ الصوت.');
            }
            await sendMessage(data.transcript);
          } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'فشل تفريغ التسجيل الصوتي.');
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setErrorMsg('يرجى السماح بالوصول إلى الميكروفون لاستخدام الاجتماع الصوتي.');
    }
  }

  async function handleGenerateFinalPlan() {
    if (!user) {
      onSignInPrompt();
      return;
    }
    setErrorMsg(null);
    setPlanSaved(false);
    setBuildingPlan(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/ai/generate-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          planType,
          facilityName: facilityName.trim() || 'المنشأة محل الدراسة',
          history: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        plan?: GeneratedSafetyPlan;
        error?: string;
      };
      if (!res.ok || !data.plan) {
        throw new Error(data.error || 'تعذر توليد الخطة النهائية.');
      }
      setGeneratedPlan(data.plan);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إعداد وثيقة الخطة.');
    } finally {
      setBuildingPlan(false);
    }
  }

  async function handleSavePlan() {
    if (!user || !generatedPlan) return;
    setSavingPlan(true);
    try {
      await addDoc(collection(db, 'safetyDocuments'), {
        userId: user.uid,
        docType: planType,
        title: generatedPlan.planTitle.slice(0, 220),
        payload: generatedPlan as unknown as Record<string, unknown>,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        title: 'تم حفظ وثيقة الخطة في حسابك',
        body: `تم حفظ "${generatedPlan.planTitle}" بنجاح في محفظة وثائق السلامة الخاصة بك.`,
        type: 'system',
        read: false,
        createdAt: serverTimestamp(),
      });
      setPlanSaved(true);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'safetyDocuments');
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'تعذر حفظ الخطة.');
      }
    } finally {
      setSavingPlan(false);
    }
  }

  return (
    <section id="ai-meeting" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[#064E3B]">{t.kicker}</div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{t.title}</h2>
          <p className="text-sm text-slate-600 max-w-2xl">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print max-w-full min-w-0">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF1F4] rounded-lg border border-slate-200 max-w-full">
            <button
              type="button"
              onClick={() => setPlanType('safety_plan')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                planType === 'safety_plan'
                  ? 'bg-[#064E3B] text-white'
                  : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              {t.safetyPlanBtn}
            </button>
            <button
              type="button"
              onClick={() => setPlanType('emergency_plan')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                planType === 'emergency_plan'
                  ? 'bg-[#064E3B] text-white'
                  : 'text-slate-700 hover:bg-white/70'
              }`}
            >
              {t.emergencyPlanBtn}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSpeakReply((v) => !v)}
            className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              speakReply
                ? 'border-[#064E3B] bg-[#064E3B]/5 text-[#064E3B]'
                : 'border-slate-300 bg-white text-slate-600'
            }`}
          >
            {speakReply ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{speakReply ? t.voiceOn : t.voiceOff}</span>
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start min-w-0">
        {/* Interactive Meeting Panel */}
        <div className="lg:col-span-6 min-w-0 w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col gap-4 no-print">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {t.facilityPlaceholder}
            </label>
            <input
              type="text"
              value={facilityName}
              onChange={(e) => setFacilityName(e.target.value)}
              placeholder={t.facilityPlaceholder}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          {/* Chat Transcript */}
          <div className="h-80 overflow-y-auto bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-3.5 rounded-xl text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-[#064E3B] text-white mr-8'
                    : 'bg-white border border-slate-200 text-slate-800 ml-8'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`text-[11px] font-semibold ${
                      m.role === 'user' ? 'text-emerald-100' : 'text-[#064E3B]'
                    }`}
                  >
                    {m.role === 'user'
                      ? lang === 'en'
                        ? 'Member'
                        : lang === 'fr'
                          ? 'Membre'
                          : 'المشترك'
                      : lang === 'en'
                        ? 'Safe Era Advisor'
                        : lang === 'fr'
                          ? 'Conseiller Safe Era'
                          : 'مستشار Safe Era'}
                  </span>
                  {m.audioBase64 && (
                    <button
                      type="button"
                      onClick={() => playBase64Wav(m.audioBase64!)}
                      className="text-[11px] text-[#064E3B] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Play' : lang === 'fr' ? 'Écouter' : 'استماع للرد'}</span>
                    </button>
                  )}
                </div>
                <div className="whitespace-pre-line">{m.text}</div>
              </div>
            ))}
            {(sending || transcribing) && (
              <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-600 flex items-center gap-2 ml-8">
                <Loader2 className="w-4 h-4 animate-spin text-[#064E3B]" />
                <span>
                  {transcribing
                    ? '...'
                    : lang === 'en'
                      ? 'Preparing advisor response...'
                      : lang === 'fr'
                        ? 'Préparation de la réponse...'
                        : 'جارٍ صياغة رد المستشار...'}
                </span>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Input Bar */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void toggleMicRecording()}
              disabled={sending || transcribing}
              title="Mic"
              className={`p-2.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                recording
                  ? 'border-red-600 bg-red-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder={recording ? '...' : t.inputPlaceholder}
              className="flex-1 min-w-0 w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />

            <button
              type="button"
              disabled={sending || !input.trim()}
              onClick={() => void sendMessage()}
              aria-label={t.sendBtn}
              className="p-2.5 rounded-lg bg-[#064E3B] text-white hover:bg-[#047857] disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={buildingPlan}
            onClick={() => void handleGenerateFinalPlan()}
            className="w-full px-4 py-2.5 rounded-lg bg-[#14171A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {buildingPlan ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 text-[#D4AF37]" />
                <span>{t.buildPlanBtn}</span>
              </>
            )}
          </button>
        </div>

        {/* Synthesized Plan Document */}
        <div className="lg:col-span-6 min-w-0 w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-6 print-container">
          {!generatedPlan ? (
            <div className="py-20 text-center space-y-2">
              <div className="text-base font-bold text-slate-800">{t.buildPlanBtn}</div>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">{t.subtitle}</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs text-[#064E3B] font-semibold">Safe Era HSE Advisor</div>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">
                    {generatedPlan.planTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">{generatedPlan.facilitySummary}</p>
                </div>

                <div className="flex items-center gap-2 no-print">
                  <button
                    type="button"
                    disabled={savingPlan || planSaved}
                    onClick={() => void handleSavePlan()}
                    className="px-3 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center gap-1.5 cursor-pointer"
                  >
                    {planSaved ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t.savedPlanBadge}</span>
                      </>
                    ) : (
                      <>
                        <BookmarkCheck className="w-4 h-4" />
                        <span>{savingPlan ? '...' : t.savePlanBtn}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{t.printBtn}</span>
                  </button>
                </div>
              </div>

              <div className="text-xs text-slate-600">
                <span className="font-bold text-slate-900">
                  {lang === 'en' ? 'Standards: ' : lang === 'fr' ? 'Normes : ' : 'المعايير المرجعية: '}
                </span>
                <span className="ltr-inline">
                  {generatedPlan.applicableStandards.join(' · ')}
                </span>
              </div>

              <div className="space-y-4">
                {generatedPlan.sections.map((sec, i) => (
                  <div key={i} className="p-4 rounded-lg bg-[#F6F7F8] border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900">{sec.heading}</h4>
                      <span className="text-[11px] font-semibold text-[#064E3B]">
                        المسؤول: {sec.responsibleRole}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{sec.objective}</p>
                    <ul className="space-y-1 text-xs text-slate-800">
                      {sec.actionItems.map((act, idx) => (
                        <li key={idx}>• {act}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {generatedPlan.emergencyContactsChecklist?.length > 0 && (
                <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-1.5">
                  <div className="text-xs font-bold text-slate-900">
                    قائمة التحقق وأرقام الطوارئ الأساسية
                  </div>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {generatedPlan.emergencyContactsChecklist.map((item, idx) => (
                      <li key={idx}>• {item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
