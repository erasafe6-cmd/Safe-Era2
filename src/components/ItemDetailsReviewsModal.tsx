import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Headphones,
  Loader2,
  MessageSquare,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { getCategoryLabel, type CatalogItem } from '../data/seedCatalog';
import type { CourseReview, EnrollmentMode, IssuedCredential } from '../types/platform';
import {
  db,
  handleFirestoreError,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';
import { CourseStudyPackPanel } from './CourseStudyPackPanel';
import { PodcastAiBot } from './PodcastAiBot';

interface ItemDetailsReviewsModalProps {
  item: CatalogItem;
  user: User | null;
  userName: string;
  isAdmin: boolean;
  hasListened: boolean;
  hasEntitlement: boolean;
  credential?: IssuedCredential;
  reviews: CourseReview[];
  onClose: () => void;
  onSignInPrompt: () => void;
  onPlayEpisode: (item: CatalogItem) => void;
  onOpenPayment: (item: CatalogItem, mode?: EnrollmentMode) => void;
}

export function ItemDetailsReviewsModal({
  item,
  user,
  userName,
  isAdmin,
  hasListened,
  hasEntitlement,
  credential,
  reviews,
  onClose,
  onSignInPrompt,
  onPlayEpisode,
  onOpenPayment,
}: ItemDetailsReviewsModalProps) {
  const isCourse = item.category === 'advanced_course';
  const isEligible = isCourse ? hasEntitlement : hasListened || hasEntitlement;

  const existingUserReview = useMemo(
    () => (user ? reviews.find((r) => r.userId === user.uid) ?? null : null),
    [reviews, user],
  );

  const [rating, setRating] = useState<number>(existingUserReview?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState<string>(existingUserReview?.comment ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (existingUserReview) {
      setRating(existingUserReview.rating);
      setComment(existingUserReview.comment);
    } else {
      setRating(5);
      setComment('');
    }
  }, [existingUserReview]);

  const stats = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const rev of reviews) {
      const r = Math.min(5, Math.max(1, Math.round(rev.rating)));
      counts[r] = (counts[r] || 0) + 1;
      sum += r;
    }
    const avg = reviews.length > 0 ? (sum / reviews.length).toFixed(1) : '0.0';
    return { counts, avg, total: reviews.length };
  }, [reviews]);

  async function handleSubmitReview(e: FormEvent) {
    e.preventDefault();
    if (!user) {
      onSignInPrompt();
      return;
    }
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setErrorMsg('يرجى كتابة تعليق لا يقل عن ٣ أحرف.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setFeedback(null);

    const reviewId = `${user.uid}_${item.id}`;
    const reviewRef = doc(db, 'courseReviews', reviewId);
    const cleanRating = Math.min(5, Math.max(1, Math.round(rating)));

    try {
      if (existingUserReview) {
        await updateDoc(reviewRef, {
          rating: cleanRating,
          comment: trimmed.slice(0, 800),
          edited: true,
          updatedAt: serverTimestamp(),
        });
        setFeedback('تم تحديث تقييمك وتعليقك بنجاح.');
      } else {
        await setDoc(reviewRef, {
          userId: user.uid,
          userName: (userName || user.displayName || 'مشترك Safe Era').slice(0, 120),
          itemId: item.id,
          itemTitle: item.title.slice(0, 200),
          category: item.category,
          rating: cleanRating,
          comment: trimmed.slice(0, 800),
          edited: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setFeedback('تم نشر تقييمك وتعليقك فوراً.');
      }
    } catch (err) {
      try {
        handleFirestoreError(
          err,
          existingUserReview ? OperationType.UPDATE : OperationType.CREATE,
          `courseReviews/${reviewId}`,
        );
      } catch (wrapped) {
        setErrorMsg(
          wrapped instanceof Error
            ? wrapped.message
            : 'تعذر حفظ التقييم. تأكد من الاستماع للحلقة أو الاشتراك أولاً.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteReview(rev: CourseReview) {
    setDeletingId(rev.id);
    setErrorMsg(null);
    try {
      await deleteDoc(doc(db, 'courseReviews', rev.id));
      setFeedback('تم حذف التعليق.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `courseReviews/${rev.id}`);
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'تعذر حذف التعليق.');
      }
    } finally {
      setDeletingId(null);
    }
  }

  const displayedStars = hoverRating ?? rating;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex items-start justify-between gap-4 bg-[#F6F7F8]">
          <div className="space-y-1">
            <div className="text-xs text-[#064E3B] font-semibold flex flex-wrap items-center gap-1.5">
              <span>تفاصيل {getCategoryLabel(item.category)}</span>
              <span aria-hidden="true">·</span>
              <span className="ltr-inline font-mono-num">{item.standardRef}</span>
              <span aria-hidden="true">·</span>
              <span>{item.durationLabel}</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
            <p className="text-xs text-slate-600">
              تقديم: <span className="font-semibold text-slate-800">{item.instructor}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التفاصيل"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-white border border-transparent hover:border-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-8">
          {/* Course Syllabus or Episode Overview */}
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">{item.description}</p>

            {isCourse && item.modules && item.modules.length > 0 ? (
              <div className="grid md:grid-cols-3 gap-3.5">
                {item.modules.map((mod, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 space-y-2"
                  >
                    <div className="text-xs font-semibold text-[#064E3B]">{mod.duration}</div>
                    <div className="text-sm font-bold text-slate-900">{mod.title}</div>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {mod.topics.map((t, i) => (
                        <li key={i}>• {t}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#F6F7F8] border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800">محاور الحلقة والنص التوعوي</div>
                  <div className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line max-h-40 overflow-y-auto">
                    {item.script}
                  </div>
                </div>

                <PodcastAiBot
                  item={item}
                  user={user}
                  onSignInPrompt={onSignInPrompt}
                />
              </div>
            )}
          </div>

          {isCourse && !hasEntitlement && (
            <div className="p-4 rounded-xl border border-[#064E3B]/20 bg-[#064E3B]/5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="font-bold text-slate-900">مسارات الاشتراك المتاحة في الكورس:</div>
                <div className="text-slate-700">
                  القراءة والاستماع الذاتي:{' '}
                  <span className="font-mono-num font-bold">{item.priceEgp} ج.م</span>
                  <span className="mx-2">·</span>
                  أونلاين تفاعلي مع المدرب شخصياً:{' '}
                  <span className="font-mono-num font-bold text-[#064E3B]">
                    {item.livePriceEgp ?? item.priceEgp} ج.م
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPayment(item, 'self_paced');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs font-semibold hover:bg-slate-50"
                >
                  قراءة واستماع ({item.priceEgp} ج.م)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPayment(item, 'live_instructor');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
                >
                  حجز أونلاين مع المدرب ({item.livePriceEgp ?? item.priceEgp} ج.م)
                </button>
              </div>
            </div>
          )}

          <CourseStudyPackPanel
            item={item}
            user={user}
            userName={userName}
            credential={credential}
            onSignInPrompt={onSignInPrompt}
          />

          {/* Ratings Summary & Distribution */}
          <div className="border-t border-slate-200 pt-6 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-4 bg-[#0F172A] text-white rounded-xl p-5 text-center space-y-2 border border-[#C59B38]/40">
              <div className="text-4xl font-bold font-mono-num text-[#E5C158]">{stats.avg}</div>
              <div className="flex items-center justify-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-4 h-4 ${
                      n <= Math.round(Number(stats.avg))
                        ? 'text-[#C59B38] fill-[#C59B38]'
                        : 'text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <div className="text-xs text-slate-300 font-mono-num">
                بناءً على {stats.total} تقييم
              </div>
            </div>

            <div className="md:col-span-8 space-y-2">
              {[5, 4, 3, 2, 1].map((starVal) => {
                const count = stats.counts[starVal] || 0;
                const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={starVal} className="flex items-center gap-3 text-xs">
                    <span className="w-12 font-mono-num font-semibold text-slate-700 flex items-center gap-1">
                      <span>{starVal}</span>
                      <Star className="w-3.5 h-3.5 text-[#C59B38] fill-[#C59B38]" />
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#C59B38] rounded-full transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-left font-mono-num text-slate-500">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add or Edit Subscriber Review */}
          <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#064E3B]" />
                <span>
                  {existingUserReview
                    ? 'تعديل تقييمك وتعليقك المنشور'
                    : 'أضف تقييمك وتعليقك على المحتوى'}
                </span>
              </h4>
              {existingUserReview && (
                <span className="text-[11px] font-semibold text-[#064E3B] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>لديك تقييم مسجل ويمكنك تعديله</span>
                </span>
              )}
            </div>

            {!user ? (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg p-4">
                <p className="text-xs text-slate-600">
                  سجّل الدخول بحسابك لتتمكن من إضافة تقييمك وتعليقك بعد الاستماع أو الاشتراك.
                </p>
                <button
                  type="button"
                  onClick={onSignInPrompt}
                  className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857]"
                >
                  تسجيل الدخول
                </button>
              </div>
            ) : !isEligible ? (
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-amber-200 rounded-lg p-4">
                <p className="text-xs text-slate-700">
                  {isCourse
                    ? 'لإضافة تقييمك وتعليقك، يرجى الاشتراك وتفعيل هذا الكورس المتقدم أولاً.'
                    : 'لإضافة تقييمك وتعليقك، استمع إلى هذه الحلقة أولاً (دون اشتراط أداء الاختبار).'}
                </p>
                {isCourse ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPayment(item);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] flex items-center gap-1.5"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>الاشتراك عبر كاش / إنستا باي</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPlayEpisode(item)}
                    className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] flex items-center gap-1.5"
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>استمع للحلقة الآن</span>
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700">تقييمك بالنجوم:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((starVal) => {
                      const active = starVal <= displayedStars;
                      return (
                        <button
                          key={starVal}
                          type="button"
                          onMouseEnter={() => setHoverRating(starVal)}
                          onMouseLeave={() => setHoverRating(null)}
                          onClick={() => setRating(starVal)}
                          aria-label={`${starVal} نجوم`}
                          className="p-1 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              active ? 'text-[#C59B38] fill-[#C59B38]' : 'text-slate-300'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs font-mono-num font-bold text-slate-800">
                    ({rating} / 5)
                  </span>
                </div>

                <textarea
                  required
                  minLength={3}
                  maxLength={800}
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="اكتب رأيك العملي حول استفادتك من المحتوى وجودة الشرح..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#064E3B]"
                />

                {errorMsg && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {errorMsg}
                  </div>
                )}

                {feedback && (
                  <div className="text-xs text-[#064E3B] bg-[#064E3B]/10 border border-[#064E3B]/20 rounded-lg px-3 py-2">
                    {feedback}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 flex items-center gap-2"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{existingUserReview ? 'حفظ تعديل التقييم' : 'نشر التقييم الآن'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Published Reviews List */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              آراء المشتركين ({reviews.length})
            </h4>

            {reviews.length === 0 ? (
              <div className="p-6 rounded-xl border border-slate-200 text-center text-xs text-slate-500">
                لا توجد تعليقات منشورة بعد. كن أول من يقيّم هذا المحتوى بعد الاستماع أو الاشتراك.
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => {
                  const canDelete = isAdmin || (user && rev.userId === user.uid);
                  return (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl bg-white border border-slate-200 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#0F172A] text-[#E5C158] flex items-center justify-center text-xs font-bold">
                            {rev.userName.slice(0, 1)}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                              <span>{rev.userName}</span>
                              {rev.edited && (
                                <span className="text-[11px] font-normal text-slate-500">
                                  (تم التعديل)
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-0.5 mt-0.5">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  className={`w-3.5 h-3.5 ${
                                    n <= rev.rating
                                      ? 'text-[#C59B38] fill-[#C59B38]'
                                      : 'text-slate-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingId === rev.id}
                            onClick={() => void handleDeleteReview(rev)}
                            className="px-2.5 py-1 rounded border border-red-200 text-red-700 text-[11px] font-semibold hover:bg-red-50 flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>إزالة</span>
                          </button>
                        )}
                      </div>

                      <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
