import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Award, CheckCircle2, CreditCard, RefreshCw, UserCog, X } from 'lucide-react';
import { addDoc, collection, doc, getDoc, increment, setDoc, updateDoc } from 'firebase/firestore';
import {
  getEnglishCourseTitle,
  getEnglishLevelLabel,
  getTrainingHoursValue,
  type CatalogItem,
} from '../data/seedCatalog';
import type { EnrollmentMode, IssuedCredential, QuizAttempt, UserProfile } from '../types/platform';
import {
  db,
  handleFirestoreError,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';
import { syncIssuedCredentialAcrossCollections } from '../utils/memberDirectory';

interface QuizModalProps {
  item: CatalogItem;
  user: User;
  userName: string;
  userProfile?: UserProfile | null;
  existingAttempt?: QuizAttempt;
  hasEntitlement: boolean;
  existingCredential?: IssuedCredential;
  onClose: () => void;
  onOpenProfile?: () => void;
  onOpenPayment: (item: CatalogItem, mode?: EnrollmentMode) => void;
  onCredentialIssued: (credential: IssuedCredential) => void;
}

export function QuizModal({
  item,
  user,
  userName,
  userProfile,
  existingAttempt,
  hasEntitlement,
  existingCredential,
  onClose,
  onOpenProfile,
  onOpenPayment,
  onCredentialIssued,
}: QuizModalProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(
    existingAttempt?.selectedAnswers || {},
  );
  const [fixOnlyWrong, setFixOnlyWrong] = useState<boolean>(
    Boolean(existingAttempt && !existingAttempt.passed && existingAttempt.wrongQuestionIds.length > 0),
  );
  const [wrongIds, setWrongIds] = useState<string[]>(existingAttempt?.wrongQuestionIds || []);
  const [submittedResult, setSubmittedResult] = useState<{
    score: number;
    wrongQuestionIds: string[];
    passed: boolean;
  } | null>(
    existingAttempt
      ? {
          score: existingAttempt.score,
          wrongQuestionIds: existingAttempt.wrongQuestionIds,
          passed: existingAttempt.passed,
        }
      : null,
  );
  const [showReviewMode, setShowReviewMode] = useState<boolean>(
    Boolean(existingAttempt && !existingAttempt.passed && existingAttempt.wrongQuestionIds.length > 0),
  );
  const [saving, setSaving] = useState(false);
  const [issuingAuto, setIssuingAuto] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const autoIssuedRef = useRef(false);

  useEffect(() => {
    if (existingAttempt) {
      setSelectedAnswers(existingAttempt.selectedAnswers || {});
      setWrongIds(existingAttempt.wrongQuestionIds || []);
    }
  }, [existingAttempt]);

  const questionsToRender =
    fixOnlyWrong && wrongIds.length > 0 && !showReviewMode
      ? item.quizQuestions.filter((q) => wrongIds.includes(q.id))
      : item.quizQuestions;

  const [englishNameInput, setEnglishNameInput] = useState<string>(() => {
    return (
      userProfile?.englishName ||
      localStorage.getItem('safe_era_english_name') ||
      ''
    );
  });

  useEffect(() => {
    if (userProfile?.englishName && !englishNameInput) {
      setEnglishNameInput(userProfile.englishName);
    }
  }, [userProfile?.englishName]);

  const isFreeAutoCert =
    item.category === 'free_podcast' ||
    (Number(item.priceEgp || 0) === 0 && Number(item.credentialFeeEgp || 0) === 0);

  // Automatic workflow catch-up: if user passed previously (or just unlocked entitlement) and lacks credential, issue automatically
  useEffect(() => {
    if (
      existingAttempt?.passed &&
      (isFreeAutoCert || hasEntitlement) &&
      !existingCredential &&
      !autoIssuedRef.current
    ) {
      autoIssuedRef.current = true;
      void issueCredentialAutomatically(existingAttempt.score).catch(() => {
        autoIssuedRef.current = false;
      });
    }
  }, [existingAttempt?.passed, isFreeAutoCert, hasEntitlement, existingCredential]);

  async function issueCredentialAutomatically(scoreOverride?: number) {
    const credId = `${user.uid}_${item.id}`;
    const rawSerial = `${item.id}`.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
    const serialNumber = `SE-${new Date().getFullYear()}-${rawSerial}-${user.uid.slice(0, 4).toUpperCase()}`;
    const rawStudent =
      (
        userProfile?.studentCode ||
        localStorage.getItem('safe_era_student_code') ||
        user.uid.slice(0, 3)
      )
        .replace(/[^a-zA-Z0-9]/g, '')
        .toUpperCase()
        .slice(0, 3) || user.uid.slice(0, 3).toUpperCase();
    const rawCourseCode =
      item.credentialCode.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 3) || 'SE';
    const compositeCode = `${rawCourseCode}-${rawStudent}`;
    const resolvedArabic = (userProfile?.displayName || userName).trim().slice(0, 120);
    const resolvedEnglish = (
      englishNameInput ||
      userProfile?.englishName ||
      localStorage.getItem('safe_era_english_name') ||
      ''
    )
      .trim()
      .slice(0, 120);
    const resolvedPhoto = (
      userProfile?.photoUrl ||
      localStorage.getItem('safe_era_user_photo') ||
      ''
    ).trim();

    const courseEnglishTitle = getEnglishCourseTitle(item).slice(0, 200);
    const trainingHours = getTrainingHoursValue(item);
    const assessmentScore = Math.min(
      100,
      Math.max(80, Math.round(scoreOverride ?? submittedResult?.score ?? existingAttempt?.score ?? 95)),
    );
    const certificateLevel = getEnglishLevelLabel(item).slice(0, 80);

    const credPayload: IssuedCredential = {
      id: credId,
      userId: user.uid,
      userName: resolvedArabic,
      certEnglishName: resolvedEnglish || undefined,
      userPhotoUrl: resolvedPhoto || undefined,
      studentCode: rawStudent,
      compositeCode,
      itemId: item.id,
      itemTitle: item.title.slice(0, 200),
      courseEnglishTitle,
      trainingHours,
      assessmentScore,
      certificateLevel,
      category: item.category,
      credentialCode: rawCourseCode,
      specialtyTitle: item.specialtyTitle,
      serialNumber,
    };

    setIssuingAuto(true);
    setErrorMsg(null);
    try {
      // 1. Issue Certificate Credential Record
      await setDoc(doc(db, 'issuedCredentials', credId), {
        userId: credPayload.userId,
        userName: credPayload.userName,
        certEnglishName: resolvedEnglish || null,
        userPhotoUrl: resolvedPhoto || null,
        studentCode: rawStudent,
        compositeCode,
        itemId: credPayload.itemId,
        itemTitle: credPayload.itemTitle,
        courseEnglishTitle,
        trainingHours,
        assessmentScore,
        certificateLevel,
        category: credPayload.category,
        credentialCode: credPayload.credentialCode,
        specialtyTitle: credPayload.specialtyTitle,
        serialNumber: credPayload.serialNumber,
        createdAt: serverTimestamp(),
      });

      // 2. Create Verification Record + Grant Sticker + Update Helmet & Dashboard automatically
      const syncResult = await syncIssuedCredentialAcrossCollections({
        credential: credPayload,
        targetUser: user,
        targetUserProfile: userProfile,
        course: item,
      });

      // 3. Increment live platform stats
      try {
        const statsRef = doc(db, 'platformStats', 'public');
        const statsSnap = await getDoc(statsRef);
        if (statsSnap.exists()) {
          await updateDoc(statsRef, {
            certificatesCount: increment(1),
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking stats counter update
      }

      // 4. Send automated completion notification
      try {
        await addDoc(collection(db, 'notifications'), {
          userId: user.uid,
          title: 'تم إصدار وتوثيق شهادتك تلقائياً',
          body: `تم اجتياز التقييم لبرنامج "${item.title}" وإصدار الشهادة (${syncResult.certificateId || credPayload.serialNumber})، وتفعيل سجل التحقق العام، وإضافة الاستيكر وتحديث خوذتك ولوحة العضوية فوراً.`,
          type: 'credential',
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking notification
      }

      // 5. Open issued bundle immediately
      onCredentialIssued(credPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `issuedCredentials/${credId}`);
    } finally {
      setIssuingAuto(false);
    }
  }

  async function handleSubmitQuiz() {
    setErrorMsg(null);
    const missing = questionsToRender.some((q) => selectedAnswers[q.id] === undefined);
    if (missing) {
      setErrorMsg('يرجى الإجابة على جميع الأسئلة المعروضة قبل إرسال التقييم.');
      return;
    }

    const total = item.quizQuestions.length;
    const nextWrongIds = item.quizQuestions
      .filter((q) => selectedAnswers[q.id] !== q.correctIndex)
      .map((q) => q.id);
    const correctCount = total - nextWrongIds.length;
    const score = Math.round((correctCount / total) * 100);
    const passed = isFreeAutoCert ? score >= 80 : nextWrongIds.length === 0;

    setSaving(true);
    const attemptId = `${user.uid}_${item.id}`;
    try {
      if (existingAttempt) {
        await updateDoc(doc(db, 'quizAttempts', attemptId), {
          selectedAnswers,
          wrongQuestionIds: nextWrongIds,
          score,
          totalQuestions: total,
          passed,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'quizAttempts', attemptId), {
          userId: user.uid,
          itemId: item.id,
          selectedAnswers,
          wrongQuestionIds: nextWrongIds,
          score,
          totalQuestions: total,
          passed,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setWrongIds(nextWrongIds);
      setSubmittedResult({ score, wrongQuestionIds: nextWrongIds, passed });
      setShowReviewMode(!passed);

      if (passed && (hasEntitlement || isFreeAutoCert) && !existingCredential) {
        await issueCredentialAutomatically(score);
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `quizAttempts/${attemptId}`);
      } catch (wrapped) {
        setErrorMsg(
          wrapped instanceof Error ? wrapped.message : 'تعذر حفظ نتيجة الاختبار.',
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 my-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">التقييم التطبيقي — {item.title}</h3>
            <p className="text-xs text-slate-600 mt-1">
              الاختبار مجاني بالكامل · في حال وجود أخطاء سيتم تعريفك بالسؤال وإتاحة تصحيحه لاحقاً
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الاختبار"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Passed State */}
        {submittedResult?.passed && (
          <div className="mt-5 space-y-5">
            <div className="p-5 rounded-xl bg-[#064E3B]/5 border border-[#064E3B]/20 flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#064E3B] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-bold text-slate-900">
                  تم اجتياز التقييم بنسبة{' '}
                  <span className="font-mono-num">{submittedResult.score}%</span>
                </h4>
                <p className="text-sm text-slate-600">
                  {isFreeAutoCert
                    ? 'حققت نسبة ٨٠٪ أو أكثر — تم تأهيلك لإصدار الشهادة والكارنيه واستيكر الخوذة مجاناً فوراً.'
                    : 'أجبت على جميع نقاط السلامة المهنية بشكل صحيح.'}
                </p>
              </div>
            </div>

            {/* Auto-Populated Profile Data & Optional Quick Adjustment */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="quiz-english-name-input" className="text-xs font-bold text-slate-800">
                  اسمك الكامل باللغة الإنجليزية للشهادة (مربوط بملفك الشخصي):
                </label>
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={onOpenProfile}
                    className="text-[11px] font-semibold text-[#064E3B] hover:underline flex items-center gap-1"
                  >
                    <UserCog className="w-3.5 h-3.5" />
                    <span>تعديل الملف الشخصي والصورة</span>
                  </button>
                )}
              </div>
              <input
                id="quiz-english-name-input"
                type="text"
                dir="ltr"
                value={englishNameInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setEnglishNameInput(val);
                  localStorage.setItem('safe_era_english_name', val);
                }}
                placeholder="اكتب اسمك بالإنجليزية مثل: MOHAMED ZEIN ABDELRAHMAN"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white font-semibold text-slate-900 uppercase focus:outline-none focus:border-[#064E3B]"
              />
              <span className="text-[11px] text-slate-500 block">
                يُطبع الاسم العربي ({userProfile?.displayName || userName}) والاسم الإنجليزي والصورة الشخصية المحفوظة في ملفك تلقائياً على الشهادة والكارنيه.
              </span>
            </div>

            {existingCredential ? (
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-slate-200 bg-slate-50">
                <div className="text-sm text-slate-800 font-medium">
                  حزمة الاعتماد (الشهادة + الكارنيه + استيكر الخوذة) جاهزة في حسابك.
                </div>
                <button
                  type="button"
                  onClick={() => onCredentialIssued(existingCredential)}
                  className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] flex items-center gap-1.5"
                >
                  <Award className="w-4 h-4" />
                  <span>عرض وتحميل الحزمة</span>
                </button>
              </div>
            ) : hasEntitlement || isFreeAutoCert ? (
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-[#064E3B]/30 bg-emerald-50">
                <span className="text-sm text-slate-800 font-medium">
                  {issuingAuto
                    ? 'جارٍ الإصدار التلقائي: الشهادة ← سجل التحقق ← استيكر الخوذة ← تحديث اللوحة...'
                    : isFreeAutoCert
                      ? 'شهادة مجانية تلقائية! جاهزة للإصدار والتوثيق الفوري.'
                      : 'الدفع معتمد! جاهز للإصدار والتوثيق الفوري.'}
                </span>
                <button
                  type="button"
                  disabled={issuingAuto}
                  onClick={() => void issueCredentialAutomatically()}
                  className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60"
                >
                  {issuingAuto ? 'جارٍ الإصدار التلقائي...' : 'إصدار وعرض الحزمة الآن'}
                </button>
              </div>
            ) : (
              <div className="p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="font-bold text-sm text-slate-900">
                  الخطوة الأخيرة: تفعيل إصدار الشهادة وكارنيه Safe Era واستيكر الخوذة
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  تم حفظ نجاحك في الاختبار بشكل دائم. أتمم سداد رسوم الاعتماد (
                  <span className="font-mono-num font-semibold">
                    {item.category === 'advanced_course' ? item.priceEgp : item.credentialFeeEgp} ج.م
                  </span>
                  ) عبر إنستا باي أو فودافون/أورنج/اتصالات كاش لتوليد الوثائق الثلاث معاً تلقائياً.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPayment(item);
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] flex items-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>الدفع عبر كاش أو إنستا باي وإصدار الشهادات</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Mistakes Identified & Remediation Prompt */}
        {showReviewMode && submittedResult && !submittedResult.passed && (
          <div className="mt-5 space-y-4">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold text-sm text-slate-900">
                  تحتاج لتصحيح{' '}
                  <span className="font-mono-num">{submittedResult.wrongQuestionIds.length}</span>{' '}
                  نقاط لاستكمال الاجتياز (النتيجة الحالية:{' '}
                  <span className="font-mono-num">{submittedResult.score}%</span>)
                </div>
                <p className="text-xs text-slate-700">
                  تم حفظ إجاباتك الصحيحة. فيما يلي الأسئلة التي أخطأت فيها لتتمكن من مراجعتها وتصحيحها الآن أو لاحقاً:
                </p>
              </div>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {item.quizQuestions.map((q, idx) => {
                if (!submittedResult.wrongQuestionIds.includes(q.id)) return null;
                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-lg border border-red-200 bg-red-50/50 space-y-1.5"
                  >
                    <div className="text-xs font-bold text-red-800">
                      السؤال رقم <span className="font-mono-num">{idx + 1}</span> — إجابة غير صحيحة
                    </div>
                    <div className="text-sm font-semibold text-slate-900">{q.question}</div>
                    <div className="text-xs text-slate-700">
                      <span className="font-semibold">نقطة المراجعة:</span> {q.referencePoint}
                    </div>
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold">توجيه إرشادي:</span> {q.explanation}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                حفظ والعودة للتصحيح لاحقاً
              </button>
              <button
                type="button"
                onClick={() => {
                  setFixOnlyWrong(true);
                  setShowReviewMode(false);
                }}
                className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] flex items-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                <span>تصحيح الأخطاء الآن</span>
              </button>
            </div>
          </div>
        )}

        {/* Active Quiz Questions */}
        {!submittedResult?.passed && !showReviewMode && (
          <div className="mt-5 space-y-5">
            {fixOnlyWrong && wrongIds.length > 0 && (
              <div className="p-3 rounded-lg bg-slate-100 text-xs text-slate-700 font-medium">
                وضع تصحيح الأخطاء: يتم عرض الأسئلة التي تحتاج لتصحيحها فقط (
                <span className="font-mono-num">{questionsToRender.length}</span> أسئلة).
              </div>
            )}

            <div className="space-y-5 max-h-[56vh] overflow-y-auto pl-1">
              {questionsToRender.map((q) => {
                const qIndex = item.quizQuestions.findIndex((itemQ) => itemQ.id === q.id);
                return (
                  <div key={q.id} className="p-4 rounded-xl border border-slate-200 bg-[#F9FAFB] space-y-3">
                    <div className="text-sm font-bold text-slate-900">
                      <span className="font-mono-num text-[#064E3B] ml-1.5">
                        {qIndex + 1}.
                      </span>
                      {q.question}
                    </div>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const checked = selectedAnswers[q.id] === optIdx;
                        return (
                          <label
                            key={optIdx}
                            className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer text-xs transition-colors ${
                              checked
                                ? 'border-[#064E3B] bg-[#064E3B]/5 text-slate-900 font-semibold'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`quiz-${q.id}`}
                              checked={checked}
                              onChange={() =>
                                setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className="mt-0.5 accent-[#064E3B]"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {errorMsg}
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
              <span className="text-xs text-slate-500">
                الدرجة المطلوبة للاعتماد:{' '}
                <span className="font-mono-num font-semibold">
                  {isFreeAutoCert ? '80% (شهادة فورية مجانية)' : '100%'}
                </span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  إغلاق
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmitQuiz()}
                  className="px-5 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 transition-colors"
                >
                  {saving ? 'جارٍ التصحيح والحفظ...' : 'إرسال الإجابات والتحقق'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
