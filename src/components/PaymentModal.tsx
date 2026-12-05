import { useState, type FormEvent } from 'react';
import { BookOpen, Check, Copy, CreditCard, Smartphone, Video, X } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import {
  PAYMENT_CHANNELS,
  type CatalogItem,
  type PaymentMethodKey,
} from '../data/seedCatalog';
import type { EnrollmentMode } from '../types/platform';
import {
  db,
  handleFirestoreError,
  OperationType,
  serverTimestamp,
  type User,
} from '../lib/firebase';

interface PaymentModalProps {
  item: CatalogItem;
  user: User;
  userName: string;
  initialMode?: EnrollmentMode;
  onClose: () => void;
  onSubmitted: () => void;
}

export function PaymentModal({
  item,
  user,
  userName,
  initialMode = 'self_paced',
  onClose,
  onSubmitted,
}: PaymentModalProps) {
  const isCourse = item.category === 'advanced_course';
  const hasLiveTier = isCourse && typeof item.livePriceEgp === 'number' && item.livePriceEgp > 0;
  const [enrollmentMode, setEnrollmentMode] = useState<EnrollmentMode>(
    hasLiveTier ? initialMode : 'self_paced',
  );
  const [method, setMethod] = useState<PaymentMethodKey>('instapay');
  const [senderAccount, setSenderAccount] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [preferredSchedule, setPreferredSchedule] = useState('مساءً (٧:٠٠ م - ٩:٠٠ م بتوقيت القاهرة)');
  const [notes, setNotes] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const livePrice = item.livePriceEgp ?? item.priceEgp;
  const amountEgp = isCourse
    ? enrollmentMode === 'live_instructor'
      ? livePrice
      : item.priceEgp
    : item.credentialFeeEgp;
  const activeChannel = PAYMENT_CHANNELS[method];

  function copyValue(text: string, key: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (senderAccount.trim().length < 3 || referenceNumber.trim().length < 3) {
      setErrorMsg('يرجى إدخال رقم الهاتف أو حساب InstaPay والرقم المرجعي للتحويل بدقة.');
      return;
    }
    if (isCourse && enrollmentMode === 'live_instructor' && bookingPhone.trim().length < 8) {
      setErrorMsg('يرجى إدخال رقم الهاتف أو الواتساب للتنسيق مع المدرب على موعد الجلسات الأونلاين.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        userId: user.uid,
        userName: userName.slice(0, 120),
        userEmail: (user.email || '').slice(0, 160),
        itemId: item.id,
        itemTitle: item.title.slice(0, 200),
        amountEgp,
        paymentMethod: method,
        senderAccount: senderAccount.trim().slice(0, 120),
        referenceNumber: referenceNumber.trim().slice(0, 120),
        enrollmentMode,
        notes: notes.trim().slice(0, 500),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (isCourse && enrollmentMode === 'live_instructor') {
        payload.bookingPhone = bookingPhone.trim().slice(0, 40);
        payload.preferredSchedule = preferredSchedule.trim().slice(0, 160);
      }

      await addDoc(collection(db, 'paymentRequests'), payload);

      await addDoc(collection(db, 'notifications'), {
        userId: user.uid,
        title:
          enrollmentMode === 'live_instructor'
            ? 'تم استلام طلب حجز الكورس الأونلاين مع المدرب'
            : 'تم استلام طلب الدفع بنجاح',
        body:
          enrollmentMode === 'live_instructor'
            ? `طلب حجز الكورس التفاعلي مع المدرب لبرنامج "${item.title}" (${amountEgp} ج.م) قيد المراجعة والتنسيق.`
            : `طلب سداد ${amountEgp} ج.م لبرنامج "${item.title}" قيد المراجعة وسيتم تفعيل الشهادة والكارنيه واستيكر الخوذة فور التأكيد.`,
        type: 'payment',
        read: false,
        createdAt: serverTimestamp(),
      });

      onSubmitted();
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'paymentRequests');
      } catch (wrapped) {
        setErrorMsg(
          wrapped instanceof Error ? wrapped.message : 'تعذر تسجيل طلب الدفع.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 my-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              الدفع الإلكتروني — كاش وإنستا باي
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              {isCourse
                ? 'اختر نظام الدراسة المناسب لك (القراءة والاستماع الذاتي أو الكورس الأونلاين التفاعلي مع المدرب شخصياً)'
                : 'الاستماع والاختبار مجانيان؛ يشمل هذا السداد إصدار الشهادة المعتمدة وكارنيه الاعتماد واستيكر الخوذة معاً'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الدفع"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dual Mode Tier Selector for Technical Courses */}
        {isCourse && (
          <div className="mt-4 space-y-2">
            <div className="text-xs font-semibold text-slate-700">
              اختر مسار الاشتراك في الكورس الفني:
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEnrollmentMode('self_paced')}
                className={`p-3.5 rounded-xl border text-right transition-colors space-y-1.5 ${
                  enrollmentMode === 'self_paced'
                    ? 'border-[#064E3B] bg-[#064E3B]/5'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <BookOpen className="w-4 h-4 text-[#064E3B]" />
                    <span>القراءة والاستماع الذاتي</span>
                  </span>
                  <span className="font-mono-num text-xs font-bold text-[#064E3B]">
                    {item.priceEgp} ج.م
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  المادة العلمية PDF والبطاقات المصورة والملخص الصوتي والاختبار والاعتماد الثلاثي.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setEnrollmentMode('live_instructor')}
                className={`p-3.5 rounded-xl border text-right transition-colors space-y-1.5 ${
                  enrollmentMode === 'live_instructor'
                    ? 'border-[#C59B38] bg-[#C59B38]/10'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Video className="w-4 h-4 text-[#064E3B]" />
                    <span>أونلاين تفاعلي مع المدرب</span>
                  </span>
                  <span className="font-mono-num text-xs font-bold text-[#064E3B]">
                    {livePrice} ج.م
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {item.liveSessionsLabel || 'حجز جلسات مباشرة أونلاين وتطبيق عملي مع المدرب شخصياً'} + كامل المحتوى والشهادات.
                </p>
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 bg-[#EEF1F4] rounded-lg p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              {isCourse
                ? enrollmentMode === 'live_instructor'
                  ? 'حجز كورس أونلاين تفاعلي مع المدرب شخصياً'
                  : 'باقة القراءة والاستماع الذاتي'
                : 'البند المطلوب'}
            </div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">{item.title}</div>
          </div>
          <div className="text-left shrink-0">
            <div className="text-xs text-slate-500">المبلغ المطلوب</div>
            <div className="text-xl font-bold text-[#064E3B] font-mono-num">
              {amountEgp} ج.م
            </div>
          </div>
        </div>

        {/* Payment Method Selector */}
        <div className="mt-5">
          <label className="block text-xs font-semibold text-slate-700 mb-2">
            اختر قناة التحويل المناسبة
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {(Object.keys(PAYMENT_CHANNELS) as PaymentMethodKey[]).map((key) => {
              const info = PAYMENT_CHANNELS[key];
              const isSelected = method === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setMethod(key)}
                  className={`px-3 py-2.5 rounded-lg border text-xs font-semibold text-right transition-colors flex items-center gap-2 ${
                    isSelected
                      ? 'border-[#064E3B] bg-[#064E3B]/5 text-[#064E3B]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {key === 'instapay' ? (
                    <CreditCard className="w-4 h-4 shrink-0" />
                  ) : (
                    <Smartphone className="w-4 h-4 shrink-0" />
                  )}
                  <span className="truncate">{info.label.split(' (')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Account Info Box */}
        <div className="mt-4 border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">اسم الحساب المستلم:</span>
            <span className="font-semibold text-slate-900">{activeChannel.accountName}</span>
          </div>
          {'handle' in activeChannel && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">عنوان InstaPay (IPA):</span>
              <div className="flex items-center gap-2">
                <span className="font-mono-num font-bold text-[#064E3B] ltr-inline">
                  {activeChannel.handle}
                </span>
                <button
                  type="button"
                  onClick={() => copyValue(activeChannel.handle, 'ipa')}
                  className="p-1 rounded hover:bg-slate-200 text-slate-600"
                  title="نسخ عنوان إنستا باي"
                >
                  {copiedKey === 'ipa' ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">رقم المحفظة / التحويل:</span>
            <div className="flex items-center gap-2">
              <span className="font-mono-num font-bold text-slate-900 ltr-inline">
                {activeChannel.phone}
              </span>
              <button
                type="button"
                onClick={() => copyValue(activeChannel.phone, 'phone')}
                className="p-1 rounded hover:bg-slate-200 text-slate-600"
                title="نسخ الرقم"
              >
                {copiedKey === 'phone' ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {isCourse && enrollmentMode === 'live_instructor' && (
            <div className="p-3.5 rounded-lg border border-[#C59B38]/40 bg-[#C59B38]/5 space-y-3">
              <div className="text-xs font-bold text-slate-900">
                بيانات التنسيق للحضور المباشر مع المدرب ({item.instructor})
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    رقم الواتساب / الهاتف للتنسيق
                  </label>
                  <input
                    type="tel"
                    required
                    value={bookingPhone}
                    onChange={(e) => setBookingPhone(e.target.value)}
                    placeholder="010..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono-num focus:outline-none focus:border-[#064E3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    الفترة المفضلة للجلسات الأونلاين
                  </label>
                  <select
                    value={preferredSchedule}
                    onChange={(e) => setPreferredSchedule(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-[#064E3B]"
                  >
                    <option value="مساءً (٧:٠٠ م - ٩:٠٠ م بتوقيت القاهرة)">
                      مساءً (٧:٠٠ م - ٩:٠٠ م بتوقيت القاهرة)
                    </option>
                    <option value="نهاية الأسبوع (الجمعة والسبت)">
                      نهاية الأسبوع (الجمعة والسبت)
                    </option>
                    <option value="صباحاً (١٠:٠٠ ص - ١٢:٠٠ م بتوقيت القاهرة)">
                      صباحاً (١٠:٠٠ ص - ١٢:٠٠ م بتوقيت القاهرة)
                    </option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {method === 'instapay'
                ? 'حساب InstaPay أو رقم الهاتف المحوَّل منه'
                : 'رقم المحفظة المحوَّل منها'}
            </label>
            <input
              type="text"
              required
              value={senderAccount}
              onChange={(e) => setSenderAccount(e.target.value)}
              placeholder={method === 'instapay' ? 'مثال: ahmed@instapay أو 010...' : 'مثال: 01012345678'}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              الرقم المرجعي للعملية (Transaction Reference)
            </label>
            <input
              type="text"
              required
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="مثال: IPN-4829103 أو رقم إيصال الكاش"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono-num focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ملاحظات إضافية (اختياري)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="وقت التحويل أو اسم صاحب الحساب"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#064E3B]"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'جارٍ إرسال التأكيد...'
                : enrollmentMode === 'live_instructor'
                  ? 'تأكيد الحجز الأونلاين وإرسال التحويل'
                  : 'تأكيد وإرسال طلب الدفع'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
