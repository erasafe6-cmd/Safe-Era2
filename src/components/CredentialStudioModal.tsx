import { useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Award,
  BadgeCheck,
  Camera,
  Download,
  Printer,
  ShieldCheck,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import type { IssuedCredential, UserProfile } from '../types/platform';
import {
  downloadCertificatePng,
  downloadHelmetStickerPng,
  downloadIdCardPng,
} from '../utils/credentialRenderer';

interface CredentialStudioModalProps {
  credential: IssuedCredential;
  userProfile?: UserProfile | null;
  onClose: () => void;
  onOpenProfile?: () => void;
}

const USER_PHOTO_KEY = 'safe_era_user_photo';

export function CredentialStudioModal({
  credential,
  userProfile,
  onClose,
  onOpenProfile,
}: CredentialStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'certificate' | 'id_card' | 'helmet_sticker'>(
    'certificate',
  );
  const [downloading, setDownloading] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const studentCode = (
    userProfile?.studentCode ||
    credential.studentCode ||
    localStorage.getItem('safe_era_student_code') ||
    '821'
  )
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase();

  const courseShortCode = (credential.credentialCode || 'SE')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase();

  const compositeCode = `${courseShortCode}-${studentCode}`;
  const resolvedArabicName = (userProfile?.displayName || credential.userName || '').trim();

  const [englishName, setEnglishName] = useState<string>(() => {
    return (
      credential.certEnglishName ||
      userProfile?.englishName ||
      localStorage.getItem('safe_era_english_name') ||
      ''
    );
  });

  const [userPhotoUrl, setUserPhotoUrl] = useState<string>(() => {
    return (
      credential.userPhotoUrl ||
      userProfile?.photoUrl ||
      localStorage.getItem(USER_PHOTO_KEY) ||
      ''
    );
  });

  useEffect(() => {
    const nextEnglish =
      credential.certEnglishName ||
      userProfile?.englishName ||
      localStorage.getItem('safe_era_english_name') ||
      '';
    setEnglishName(nextEnglish);
  }, [credential.certEnglishName, userProfile?.englishName]);

  useEffect(() => {
    const nextPhoto =
      credential.userPhotoUrl ||
      userProfile?.photoUrl ||
      localStorage.getItem(USER_PHOTO_KEY) ||
      '';
    setUserPhotoUrl(nextPhoto);
  }, [credential.userPhotoUrl, userProfile?.photoUrl]);

  const issuedDate = (() => {
    const c = credential.createdAt as { toDate?: () => Date } | undefined;
    const d = c?.toDate ? c.toDate() : new Date();
    return d.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  })();

  const effectiveCredential: IssuedCredential = {
    ...credential,
    userName: resolvedArabicName,
    studentCode,
    compositeCode,
    certEnglishName: englishName.trim() || undefined,
    userPhotoUrl: userPhotoUrl || undefined,
  };

  function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('يرجى اختيار ملف صورة صالح (JPG / PNG).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize smoothly to crisp portrait max 480px to fit localStorage safely
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.88);
        setUserPhotoUrl(compressed);
        try {
          localStorage.setItem(USER_PHOTO_KEY, compressed);
        } catch {
          // Ignore quota issues cleanly while keeping active state
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function handleRemovePhoto() {
    setUserPhotoUrl('');
    try {
      localStorage.removeItem(USER_PHOTO_KEY);
    } catch {
      // Ignore storage error
    }
  }

  async function handleDownload(kind: 'certificate' | 'id_card' | 'helmet_sticker' | 'all') {
    setPhotoError(null);
    if ((kind === 'id_card' || kind === 'all') && !userPhotoUrl) {
      setActiveTab('id_card');
      setPhotoError('رفع صورتك الشخصية إجباري قبل فتح تحميل كارنيه التدريب.');
      return;
    }

    setDownloading(kind);
    try {
      if (kind === 'certificate' || kind === 'all') {
        await downloadCertificatePng(effectiveCredential);
      }
      if (kind === 'id_card' || kind === 'all') {
        await downloadIdCardPng(effectiveCredential);
      }
      if (kind === 'helmet_sticker' || kind === 'all') {
        await downloadHelmetStickerPng(effectiveCredential);
      }
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full p-6 my-8 print-container">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 no-print">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              حزمة الاعتماد المهني الموحدة — Safe Era
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              الشهادة المعتمدة وكارنيه التدريب واستيكر الخوذة الدائري بكود الشهادة المختصر:{' '}
              <span className="font-mono-num font-bold text-[#064E3B] ltr-inline">
                {compositeCode}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الشهادات"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* English Name & Mandatory ID Card Photo Settings */}
        <div className="bg-[#EEF1F4] border border-slate-200 rounded-xl p-4 my-3 no-print space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label
                htmlFor="cert-english-name-input"
                className="text-xs font-bold text-slate-900 block"
              >
                اسمك باللغة الإنجليزية للشهادة والاستيكر (Full Name in English):
              </label>
              <span className="text-[11px] text-slate-600">
                يُطبع رسمياً مع كود المشترك ({studentCode}) وكود الشهادة ({compositeCode}).
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs font-semibold">
              {onOpenProfile && (
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="px-2.5 py-1 rounded-lg bg-[#0F172A] text-[#E5C158] hover:bg-slate-800 transition-colors flex items-center gap-1"
                >
                  <UserCog className="w-3.5 h-3.5" />
                  <span>تعديل الملف الشخصي</span>
                </button>
              )}
              <span className="text-[#064E3B]">
                كود المشترك: <span className="font-mono-num font-bold ltr-inline">{studentCode}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-800">
                كود الشهادة:{' '}
                <span className="font-mono-num font-bold ltr-inline">{compositeCode}</span>
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-12 gap-3 items-center">
            <div className="sm:col-span-7">
              <input
                id="cert-english-name-input"
                type="text"
                value={englishName}
                onChange={(e) => {
                  const val = e.target.value;
                  setEnglishName(val);
                  localStorage.setItem('safe_era_english_name', val);
                }}
                placeholder="اكتب اسمك بالإنجليزية مثل: MOHAMED ZEIN ABDELRAHMAN"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white font-semibold text-slate-900 uppercase placeholder:normal-case placeholder:font-normal focus:outline-none focus:border-[#064E3B]"
              />
            </div>

            <div className="sm:col-span-5 flex items-center justify-between gap-2.5 bg-white border border-slate-300 rounded-lg px-3 py-1.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt="الصورة الشخصية للكارنيه"
                    className="w-9 h-9 rounded-full object-cover border border-[#C59B38] shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-amber-50 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0">
                    <Camera className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {userPhotoUrl ? 'صورة الكارنيه جاهزة' : 'صورة الكارنيه (إجبارية)'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {userPhotoUrl ? 'تم فتح تحميل الكارنيه' : 'مطلوبة لفتح تحميل الكارنيه'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <label className="px-2.5 py-1.5 rounded-md bg-[#064E3B] text-white text-[11px] font-semibold hover:bg-[#047857] cursor-pointer whitespace-nowrap">
                  <span>{userPhotoUrl ? 'تغيير' : 'رفع صورة'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {userPhotoUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    aria-label="حذف الصورة الشخصية"
                    className="p-1.5 rounded-md border border-slate-300 text-slate-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {photoError && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{photoError}</span>
            </div>
          )}
        </div>

        {/* Segmented Preview Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-4 no-print">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('certificate')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'certificate'
                  ? 'bg-white text-[#064E3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>الشهادة المعتمدة</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('id_card')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'id_card'
                  ? 'bg-white text-[#064E3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BadgeCheck className="w-4 h-4" />
              <span>كارنيه التدريب</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('helmet_sticker')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'helmet_sticker'
                  ? 'bg-white text-[#064E3B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>استيكر الخوذة الدائري</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloading !== null || !userPhotoUrl}
              title={!userPhotoUrl ? 'ارفع صورتك الشخصية أولاً لتضمين الكارنيه' : ''}
              onClick={() => void handleDownload('all')}
              className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>
                {downloading === 'all' ? 'جارٍ التجهيز...' : 'تحميل الحزمة الكاملة (٣ ملفات)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة PDF</span>
            </button>
          </div>
        </div>

        {/* Live Preview Stage */}
        <div className="bg-[#EEF1F4] rounded-xl p-6 flex flex-col items-center justify-center border border-slate-200 gap-4">
          {activeTab === 'id_card' && !userPhotoUrl && (
            <div className="w-full max-w-lg p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center justify-between gap-3">
              <span>يجب رفع صورتك الشخصية أولاً لظهورها على الكارنيه وفتح زر التحميل.</span>
              <label className="px-3 py-1.5 rounded bg-[#064E3B] text-white font-semibold cursor-pointer shrink-0">
                <span>اختر الصورة</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {activeTab === 'certificate' && (
            <div className="w-full max-w-3xl bg-[#FCFDFD] border-[6px] border-[#064E3B] p-1.5 rounded-lg">
              <div className="border-2 border-[#C59B38] bg-[#FCFDFD]">
                <div className="bg-[#14171A] px-6 py-4 flex items-center justify-between gap-4">
                  <div className="text-right">
                    <div className="text-white font-bold text-lg">
                      منصة Safe Era للسلامة والصحة المهنية
                    </div>
                    <div className="text-[#D4AF37] text-xs font-medium ltr-inline">
                      SAFE ERA HSE ACADEMY · A SAFER TOMORROW TOGETHER
                    </div>
                  </div>
                  <img
                    src="/assets/aistudio/logo_b3db4c48.png"
                    alt="شعار منصة Safe Era"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-contain rounded"
                  />
                </div>
                <div className="px-8 py-10 text-center space-y-4">
                  <div className="text-2xl font-bold text-[#064E3B]">شهادة إتمام واعتماد مهني</div>
                  <p className="text-sm text-slate-600">تشهد منصة Safe Era بأن المتدرب / المهندس:</p>
                  <div className="text-3xl font-bold text-slate-900 pb-1 max-w-md mx-auto">
                    {resolvedArabicName}
                  </div>
                  {englishName && (
                    <div className="text-lg font-bold text-[#064E3B] font-mono-num uppercase tracking-wider pb-2 border-b border-[#C59B38] max-w-md mx-auto">
                      {englishName}
                    </div>
                  )}
                  {!englishName && <div className="border-b border-[#C59B38] max-w-md mx-auto" />}
                  <p className="text-sm text-slate-600">
                    قد أتم بنجاح المتطلبات المعرفية والتقييم التطبيقي في:
                  </p>
                  <div className="text-xl font-bold text-[#064E3B]">{credential.itemTitle}</div>
                  <div className="text-xs text-slate-600">
                    التخصص المعتمد: {credential.specialtyTitle} · كود الشهادة المختصر:{' '}
                    <span className="font-mono-num font-bold text-[#064E3B] ltr-inline">
                      {compositeCode}
                    </span>
                  </div>
                  <div className="pt-6 mt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
                    <span>تاريخ الإصدار: {issuedDate}</span>
                    <span className="font-mono-num ltr-inline font-semibold text-slate-900">
                      Code: {compositeCode} · ID: {studentCode} · SN: {credential.serialNumber}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'id_card' && (
            <div className="w-full max-w-xl bg-white rounded-xl overflow-hidden border border-slate-300 shadow-sm">
              <div className="bg-[#14171A] px-5 py-4 border-b-4 border-[#C59B38] flex items-center justify-between gap-4">
                <div>
                  <div className="text-white font-bold text-base">كارنيه تدريب واعتماد — Safe Era</div>
                  <div className="text-[#D4AF37] text-[11px] font-semibold ltr-inline">
                    HSE TRAINING & ACCREDITATION ID CARD
                  </div>
                </div>
                <img
                  src="/assets/aistudio/logo_b3db4c48.png"
                  alt="شعار Safe Era"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain"
                />
              </div>

              <div className="p-6 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                <div className="w-28 h-32 rounded-xl border-2 border-[#C59B38] bg-slate-100 overflow-hidden flex flex-col items-center justify-center shrink-0">
                  {userPhotoUrl ? (
                    <img
                      src={userPhotoUrl}
                      alt={credential.userName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-2 text-slate-400 space-y-1">
                      <Camera className="w-6 h-6 mx-auto" />
                      <span className="text-[10px] block font-semibold">الصورة مطلوبة</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-3 text-right w-full">
                  <div>
                    <div className="text-xs text-slate-500">اسم المتدرب / Trainee Name</div>
                    <div className="text-xl font-bold text-slate-900 mt-0.5">
                      {resolvedArabicName}
                    </div>
                    {englishName && (
                      <div className="text-xs font-bold text-[#064E3B] uppercase mt-0.5">
                        {englishName}
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="text-xs text-slate-500">الكورس / البرنامج التدريبي</div>
                    <div className="text-sm font-bold text-[#064E3B] mt-0.5">
                      {credential.itemTitle}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {credential.specialtyTitle}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num font-bold text-slate-900 ltr-inline">
                      CERT: {compositeCode}
                    </span>
                    <span className="font-mono-num text-slate-600 ltr-inline">
                      ID: {studentCode}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-[#064E3B] text-white px-5 py-2.5 flex items-center justify-between text-xs">
                <span>تاريخ الاعتماد: {issuedDate}</span>
                <span className="ltr-inline text-slate-200">SAFE ERA CERTIFIED</span>
              </div>
            </div>
          )}

          {activeTab === 'helmet_sticker' && (
            <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-[#14171A] border-[8px] border-[#C59B38] p-2 flex items-center justify-center shadow-sm">
              <div className="w-full h-full rounded-full border-4 border-[#065F46] flex flex-col items-center justify-center text-center p-5 gap-1.5">
                <img
                  src="/assets/aistudio/logo_b3db4c48.png"
                  alt="استيكر خوذة Safe Era"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 object-contain"
                />
                <div className="text-[#D4AF37] font-bold text-[11px] tracking-wider ltr-inline">
                  SAFE ERA CERTIFIED
                </div>
                <div className="text-white text-sm font-bold leading-tight">
                  {resolvedArabicName}
                </div>
                {englishName && (
                  <div className="text-slate-300 text-[10px] font-semibold uppercase">
                    {englishName}
                  </div>
                )}
                <div className="bg-[#064E3B] border border-[#C59B38] px-3 py-1 rounded text-white text-[11px] font-semibold max-w-full truncate">
                  {credential.itemTitle}
                </div>
                <div className="text-[#D4AF37] font-mono-num text-xs ltr-inline font-bold pt-0.5">
                  {compositeCode} · {studentCode}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Individual Download Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 no-print">
          <p className="text-xs text-slate-500">
            حمل الشهادة والكارنيه (بعد رفع الصورة) واستيكر الخوذة الدائري بصيغة PNG عالية الدقة.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('certificate')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل الشهادة</span>
            </button>
            <button
              type="button"
              disabled={downloading !== null || !userPhotoUrl}
              title={!userPhotoUrl ? 'ارفع صورتك الشخصية أولاً لفتح التحميل' : ''}
              onClick={() => void handleDownload('id_card')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{userPhotoUrl ? 'تحميل الكارنيه' : 'ارفع الصورة لفتح الكارنيه'}</span>
            </button>
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('helmet_sticker')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل استيكر الخوذة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
