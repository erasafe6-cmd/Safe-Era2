import { useEffect, useState, type ChangeEvent } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  Award,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  PenTool,
  Printer,
  RotateCcw,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  UserCog,
  X,
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import type { CatalogItem } from '../data/seedCatalog';
import { db, serverTimestamp } from '../lib/firebase';
import type { IssuedCredential, UserProfile } from '../types/platform';
import {
  downloadCertificatePdf,
  downloadCertificatePng,
  downloadHelmetStickerPng,
  FOUNDER_SIGNATURE_STORAGE_KEY,
  resolveCertificateData,
} from '../utils/credentialRenderer';
import {
  downloadMembershipBackPng,
  downloadMembershipCardPdf,
  downloadMembershipFrontPng,
  MEMBERSHIP_TIER_META,
  resolveMembershipCardData,
} from '../utils/membershipCardRenderer';
import { MembershipCardVisual } from './MembershipCardVisual';

interface CredentialStudioModalProps {
  credential: IssuedCredential;
  allCredentials?: IssuedCredential[];
  userProfile?: UserProfile | null;
  catalogItem?: CatalogItem | null;
  attemptScore?: number;
  founderSignatureUrl?: string | null;
  isAdmin?: boolean;
  onFounderSignatureUpdated?: (nextUrl: string | null) => void;
  onClose: () => void;
  onOpenProfile?: () => void;
}

const USER_PHOTO_KEY = 'safe_era_user_photo';

export function CredentialStudioModal({
  credential,
  allCredentials,
  userProfile,
  catalogItem,
  attemptScore,
  founderSignatureUrl,
  isAdmin = false,
  onFounderSignatureUpdated,
  onClose,
  onOpenProfile,
}: CredentialStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'certificate' | 'id_card' | 'helmet_sticker'>(
    'certificate',
  );
  const [membershipSide, setMembershipSide] = useState<'front' | 'back'>('front');
  const [downloading, setDownloading] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('');
  const [copiedVerify, setCopiedVerify] = useState(false);
  const [savingSignature, setSavingSignature] = useState(false);

  const [localSignatureUrl, setLocalSignatureUrl] = useState<string | null>(() => {
    if (founderSignatureUrl) return founderSignatureUrl;
    try {
      return localStorage.getItem(FOUNDER_SIGNATURE_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (founderSignatureUrl !== undefined) {
      setLocalSignatureUrl(founderSignatureUrl);
    }
  }, [founderSignatureUrl]);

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

  const effectiveCredential: IssuedCredential = {
    ...credential,
    userName: resolvedArabicName,
    studentCode,
    compositeCode,
    certEnglishName: englishName.trim() || undefined,
    userPhotoUrl: userPhotoUrl || undefined,
  };

  const renderOptions = {
    catalogItem,
    assessmentScore: attemptScore,
    founderSignatureUrl: localSignatureUrl,
  };

  const certData = resolveCertificateData(effectiveCredential, renderOptions);
  const membershipData = resolveMembershipCardData({
    userProfile,
    credentials: allCredentials && allCredentials.length > 0 ? allCredentials : [effectiveCredential],
    overrideEnglishName: englishName.trim() || undefined,
    overridePhotoUrl: userPhotoUrl || null,
  });

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(certData.verifyUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0B5D4B',
        light: '#FCFBF7',
      },
    })
      .then((url) => {
        if (active) setQrPreviewUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [certData.verifyUrl]);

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
          // Ignore storage quota errors cleanly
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

  async function handleSignatureUpload(e: ChangeEvent<HTMLInputElement>) {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('يرجى اختيار صورة توقيع صالحة (PNG / JPG / SVG).');
      return;
    }

    setSavingSignature(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('تعذر قراءة ملف التوقيع.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('صيغة صورة التوقيع غير مدعومة.'));
          img.onload = () => {
            // Preserve transparency using PNG at clean resolution up to 640px wide
            const maxW = 640;
            const maxH = 260;
            const scale = Math.min(1, maxW / img.width, maxH / img.height);
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('تعذر معالجة صورة التوقيع.'));
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/png'));
          };
          img.src = String(reader.result || '');
        };
        reader.readAsDataURL(file);
      });

      setLocalSignatureUrl(dataUrl);
      try {
        localStorage.setItem(FOUNDER_SIGNATURE_STORAGE_KEY, dataUrl);
      } catch {
        // Ignore storage errors
      }

      if (isAdmin) {
        await setDoc(
          doc(db, 'platformSettings', 'certificate'),
          {
            founderSignatureUrl: dataUrl.slice(0, 240000),
            founderName: 'Mohamed Zain Alabedin',
            founderTitle: 'Founder & Lead HSE Instructor',
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
        onFounderSignatureUpdated?.(dataUrl);
      }
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'تعذر تحديث صورة التوقيع.');
    } finally {
      setSavingSignature(false);
    }
  }

  async function handleResetSignature() {
    setLocalSignatureUrl(null);
    try {
      localStorage.removeItem(FOUNDER_SIGNATURE_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    if (isAdmin) {
      setSavingSignature(true);
      try {
        await setDoc(
          doc(db, 'platformSettings', 'certificate'),
          {
            founderSignatureUrl: null,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
        onFounderSignatureUpdated?.(null);
      } finally {
        setSavingSignature(false);
      }
    }
  }

  async function handleDownload(
    kind:
      | 'certificate_pdf'
      | 'certificate_png'
      | 'id_card'
      | 'id_card_back'
      | 'id_card_pdf'
      | 'helmet_sticker'
      | 'all',
  ) {
    setPhotoError(null);
    setDownloading(kind);
    try {
      if (kind === 'certificate_pdf') {
        await downloadCertificatePdf(effectiveCredential, renderOptions);
      }
      if (kind === 'certificate_png' || kind === 'all') {
        await downloadCertificatePng(effectiveCredential, renderOptions);
      }
      if (kind === 'id_card' || kind === 'all') {
        await downloadMembershipFrontPng(membershipData);
      }
      if (kind === 'id_card_back') {
        await downloadMembershipBackPng(membershipData);
      }
      if (kind === 'id_card_pdf') {
        await downloadMembershipCardPdf(membershipData);
      }
      if (kind === 'helmet_sticker' || kind === 'all') {
        await downloadHelmetStickerPng(effectiveCredential);
      }
    } finally {
      setDownloading(null);
    }
  }

  function handleCopyLinkedInCredential() {
    const shareText = `Earned Safe Era Occupational Safety & Health Academy Professional Certificate in ${certData.courseEnglishTitle} | Credential ID: ${certData.certificateId} | Serial: ${certData.serialNumber} | Verify: ${certData.verifyUrl}`;
    navigator.clipboard?.writeText(shareText).catch(() => {});
    setCopiedVerify(true);
    setTimeout(() => setCopiedVerify(false), 3000);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-5xl w-full p-5 sm:p-6 my-6 print-container">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 no-print">
          <div>
            <h3 className="text-xl font-bold text-slate-900">
              استوديو الشهادات الدولية والاعتماد المهني — Safe Era Academy
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              شهادة أكاديمية دولية باللغة الإنجليزية (A4 Landscape · 300 DPI) مع بطاقة العضوية المهنية واستيكر الخوذة · الكود:{' '}
              <span className="font-mono-num font-bold text-[#0B5D4B] ltr-inline">
                {certData.certificateId}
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

        {/* English Name, Photo & Optional Founder Signature Settings */}
        <div className="bg-[#EEF1F4] border border-slate-200 rounded-xl p-4 my-3 no-print space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label
                htmlFor="cert-english-name-input"
                className="text-xs font-bold text-slate-900 block"
              >
                الاسم الكامل بالإنجليزية المطبوع على الشهادة الدولية (Full Name on Certificate):
              </label>
              <span className="text-[11px] text-slate-600">
                تُصدر الشهادة بالكامل باللغة الإنجليزية وفق المعايير الأكاديمية العالمية (كود المشترك: {studentCode}).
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
              <span className="text-[#0B5D4B]">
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
                dir="ltr"
                value={englishName}
                onChange={(e) => {
                  const val = e.target.value;
                  setEnglishName(val);
                  localStorage.setItem('safe_era_english_name', val);
                }}
                placeholder="e.g. Mohamed Zain Alabedin"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 bg-white font-semibold text-slate-900 placeholder:font-normal focus:outline-none focus:border-[#0B5D4B]"
              />
            </div>

            <div className="sm:col-span-5 flex items-center justify-between gap-2.5 bg-white border border-slate-300 rounded-lg px-3 py-1.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt="الصورة الشخصية للكارنيه"
                    className="w-9 h-9 rounded-full object-cover border border-[#C89B3C] shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-amber-50 border border-amber-300 text-amber-700 flex items-center justify-center shrink-0">
                    <Camera className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {userPhotoUrl ? 'صورة العضوية جاهزة' : 'صورة العضوية الشخصية'}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {userPhotoUrl
                      ? 'تظهر داخل الإطار الذهبي ببطاقة العضوية'
                      : 'يُنصح برفع صورتك لبطاقة العضوية المهنية'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <label className="px-2.5 py-1.5 rounded-md bg-[#0B5D4B] text-white text-[11px] font-semibold hover:bg-[#094a3c] cursor-pointer whitespace-nowrap">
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

          {/* Owner / Admin Dynamic Founder Signature Replacement Control */}
          {isAdmin && (
            <div className="pt-2 border-t border-slate-300/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-800">
                <PenTool className="w-4 h-4 text-[#0B5D4B] shrink-0" />
                <span className="font-bold">توقيع المؤسس الرسمي (Mohamed Zain Alabedin):</span>
                <span className="text-slate-600">
                  {localSignatureUrl
                    ? 'تم رفع صورة التوقيع المخصصة وتطبيقها على كل الشهادات'
                    : 'يتم استخدام التوقيع الخطي الافتراضي للأكاديمية'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label className="px-3 py-1.5 rounded-lg bg-[#0B5D4B] text-white text-[11px] font-semibold hover:bg-[#094a3c] cursor-pointer flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {savingSignature
                      ? 'جارٍ الحفظ...'
                      : localSignatureUrl
                        ? 'تبديل صورة التوقيع'
                        : 'رفع صورة التوقيع'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleSignatureUpload(e)}
                    className="hidden"
                  />
                </label>
                {localSignatureUrl && (
                  <button
                    type="button"
                    disabled={savingSignature}
                    onClick={() => void handleResetSignature()}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-[11px] font-semibold hover:bg-slate-50 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>استعادة الافتراضي</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {photoError && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{photoError}</span>
            </div>
          )}
        </div>

        {/* Segmented Preview Switcher & Export CTAs */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 no-print">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('certificate')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'certificate'
                  ? 'bg-white text-[#0B5D4B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>الشهادة الأكاديمية الدولية</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('id_card')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'id_card'
                  ? 'bg-white text-[#0B5D4B] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BadgeCheck className="w-4 h-4" />
              <span>بطاقة العضوية المهنية</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('helmet_sticker')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'helmet_sticker'
                  ? 'bg-white text-[#0B5D4B] shadow-xs'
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
              disabled={downloading !== null}
              onClick={() => void handleDownload('certificate_pdf')}
              className="px-4 py-2 rounded-lg bg-[#0B5D4B] text-white text-xs font-semibold hover:bg-[#094a3c] disabled:opacity-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4 text-[#E7C873]" />
              <span>
                {downloading === 'certificate_pdf'
                  ? 'جارٍ التصدير 300 DPI...'
                  : 'تصدير PDF للطباعة (A4 · 300 DPI)'}
              </span>
            </button>
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('certificate_png')}
              className="px-3.5 py-2 rounded-lg border border-[#C89B3C] bg-[#FCFBF7] text-[#0B5D4B] text-xs font-semibold hover:bg-amber-50/70 disabled:opacity-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>
                {downloading === 'certificate_png' ? 'جارٍ التحميل...' : 'صورة LinkedIn (PNG)'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        {/* Live Preview Stage */}
        <div className="bg-[#EEF1F4] rounded-xl p-3 sm:p-5 flex flex-col items-center justify-center border border-slate-200 gap-4">
          {activeTab === 'id_card' && !userPhotoUrl && (
            <div className="w-full max-w-2xl p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900 flex items-center justify-between gap-3">
              <span>ارفع صورتك الشخصية لتظهر داخل الإطار الذهبي في بطاقة العضوية المهنية.</span>
              <label className="px-3 py-1.5 rounded bg-[#0B5D4B] text-white font-semibold cursor-pointer shrink-0">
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
            /* Strictly English-only A4 Landscape Ivory Certificate Preview */
            <div
              dir="ltr"
              className="certificate-ivory-sheet font-cert-sans w-full max-w-[890px] aspect-[297/210] bg-[#FCFBF7] text-[#111827] relative overflow-hidden shadow-xl select-none p-2 sm:p-3"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, #FDFCF8 0%, #FCFBF7 66%, #F5F1E5 100%)',
              }}
            >
              {/* Subtle 3%-5% opacity Vector Engineering Line-Art & Center Logo Watermark */}
              <svg
                viewBox="0 0 1122 794"
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                {/* Left tower crane & vessel line-art */}
                <g
                  stroke="#0B5D4B"
                  strokeWidth="1.2"
                  fill="none"
                  opacity="0.045"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="76" y="182" width="22" height="482" />
                  <path d="M76 196 L98 220 M98 196 L76 220 M76 236 L98 260 M98 236 L76 260 M76 276 L98 300 M98 276 L76 300 M76 316 L98 340 M98 316 L76 340" />
                  <path d="M36 182 L245 182 L245 168 L87 152 L36 182" />
                  <path d="M87 128 L44 182 M87 128 L205 177 M208 182 L208 265" />
                  <circle cx="208" cy="272" r="6" />
                  <rect x="116" y="570" width="38" height="94" rx="19" />
                  <path d="M154 598 H182 V638" />
                </g>

                {/* Right structural steel framework & hard-hat line-art */}
                <g stroke="#C89B3C" strokeWidth="1.2" fill="none" opacity="0.052">
                  <path d="M915 198 V660 M952 198 V660 M989 198 V660 M1026 198 V660" />
                  <path d="M915 246 H1026 M915 304 H1026 M915 362 H1026 M915 420 H1026 M915 478 H1026" />
                </g>
                <g stroke="#0B5D4B" strokeWidth="1.2" fill="none" opacity="0.045">
                  <path d="M948 156 A38 38 0 0 1 1024 156" />
                  <ellipse cx="986" cy="158" rx="48" ry="7" />
                </g>
              </svg>

              {/* Subtle centered Safe Era watermark logo (4% opacity) */}
              <img
                src="/assets/aistudio/logo_b3db4c48.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[38%] max-w-[330px] aspect-square object-contain opacity-[0.042]"
              />

              {/* Outer Dark Green Border */}
              <div className="relative z-10 w-full h-full border-[5px] sm:border-[6px] border-[#0B5D4B] p-1">
                {/* Secondary Dark Green Hairline */}
                <div className="w-full h-full border border-[#0B5D4B] p-1">
                  {/* Inner Gold Border */}
                  <div className="relative w-full h-full border-2 border-[#C89B3C] px-5 sm:px-9 py-3.5 sm:py-5 flex flex-col justify-between">
                    {/* Refined Corner Geometric Brackets */}
                    <span className="pointer-events-none absolute top-2 left-2 w-5 h-5 border-t-2 border-l-2 border-[#0B5D4B]" />
                    <span className="pointer-events-none absolute top-2 right-2 w-5 h-5 border-t-2 border-r-2 border-[#0B5D4B]" />
                    <span className="pointer-events-none absolute bottom-2 left-2 w-5 h-5 border-b-2 border-l-2 border-[#0B5D4B]" />
                    <span className="pointer-events-none absolute bottom-2 right-2 w-5 h-5 border-b-2 border-r-2 border-[#0B5D4B]" />

                    {/* Top Center Academy Masthead */}
                    <div className="text-center flex flex-col items-center">
                      <img
                        src="/assets/aistudio/logo_b3db4c48.png"
                        alt="Safe Era Logo"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 sm:w-12 sm:h-12 object-contain mb-1"
                      />
                      <div className="text-[11px] sm:text-xs font-bold tracking-[0.32em] text-[#0B5D4B] uppercase">
                        SAFE ERA
                      </div>
                      <div className="text-[8px] sm:text-[9px] font-bold tracking-[0.22em] text-[#111827] uppercase mt-0.5">
                        OCCUPATIONAL SAFETY &amp; HEALTH ACADEMY
                      </div>
                      <div className="text-[7px] sm:text-[8px] font-semibold tracking-[0.26em] text-[#C89B3C] uppercase mt-0.5">
                        A SAFER TOMORROW TOGETHER
                      </div>
                      <div className="w-56 sm:w-72 h-px bg-[#C89B3C]/70 mt-1.5" />
                    </div>

                    {/* Main Title */}
                    <div className="text-center">
                      <h4 className="text-lg sm:text-[26px] font-bold tracking-[0.06em] text-[#0B5D4B] leading-none uppercase">
                        PROFESSIONAL CERTIFICATE
                      </h4>
                      <div className="text-[10px] sm:text-xs font-bold tracking-[0.34em] text-[#C89B3C] uppercase mt-1">
                        OF COMPLETION
                      </div>
                      <div className="flex items-center justify-center gap-2 mt-1.5">
                        <span className="w-24 sm:w-36 h-px bg-[#C89B3C]" />
                        <span className="w-1.5 h-1.5 bg-[#0B5D4B] rotate-45 inline-block" />
                        <span className="w-24 sm:w-36 h-px bg-[#C89B3C]" />
                      </div>
                    </div>

                    {/* Recipient & Course Core Body */}
                    <div className="text-center space-y-1.5 sm:space-y-2 my-auto">
                      <div className="text-[8px] sm:text-[9.5px] font-semibold tracking-[0.22em] text-slate-600 uppercase">
                        THIS CERTIFICATE IS PROUDLY PRESENTED TO
                      </div>

                      <div className="inline-block border-b-2 border-[#C89B3C] px-4 sm:px-8 pb-1">
                        <div className="font-cert-serif font-bold text-2xl sm:text-[38px] leading-tight text-[#111827]">
                          {certData.studentEnglishName}
                        </div>
                      </div>

                      <div className="text-[8px] sm:text-[9px] font-semibold tracking-[0.18em] text-slate-600 uppercase pt-0.5">
                        FOR SUCCESSFULLY COMPLETING THE PROFESSIONAL TRAINING PROGRAM
                      </div>

                      <div className="text-xs sm:text-[15px] font-bold text-[#0B5D4B] max-w-xl mx-auto leading-snug">
                        {certData.courseEnglishTitle}
                      </div>

                      <p className="text-[7px] sm:text-[8.5px] font-medium tracking-[0.05em] text-slate-700 max-w-2xl mx-auto leading-relaxed uppercase">
                        AND DEMONSTRATING THE REQUIRED KNOWLEDGE, COMPETENCY, AND COMMITMENT TO
                        WORKPLACE SAFETY STANDARDS ESTABLISHED BY SAFE ERA OCCUPATIONAL SAFETY
                        &amp; HEALTH ACADEMY.
                      </p>

                      {/* Three Certificate Metrics */}
                      <div className="max-w-xl mx-auto rounded-lg border border-[#C89B3C]/45 bg-[#0B5D4B]/[0.03] px-3 py-1.5 sm:py-2 grid grid-cols-3 divide-x divide-[#C89B3C]/35">
                        <div className="flex items-center justify-center gap-1.5 px-2">
                          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0B5D4B] shrink-0" />
                          <div className="text-left">
                            <div className="text-[6.5px] sm:text-[7.5px] font-semibold text-slate-500 tracking-wider uppercase">
                              TRAINING HOURS
                            </div>
                            <div className="text-[9.5px] sm:text-xs font-bold text-[#111827]">
                              {certData.trainingHoursLabel}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-center gap-1.5 px-2">
                          <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0B5D4B] shrink-0" />
                          <div className="text-left">
                            <div className="text-[6.5px] sm:text-[7.5px] font-semibold text-slate-500 tracking-wider uppercase">
                              ASSESSMENT SCORE
                            </div>
                            <div className="text-[9.5px] sm:text-xs font-bold text-[#111827]">
                              {certData.assessmentScoreLabel}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-center gap-1.5 px-2">
                          <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0B5D4B] shrink-0" />
                          <div className="text-left">
                            <div className="text-[6.5px] sm:text-[7.5px] font-semibold text-slate-500 tracking-wider uppercase">
                              CERTIFICATE LEVEL
                            </div>
                            <div className="text-[9.5px] sm:text-xs font-bold text-[#111827]">
                              {certData.certificateLevel}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom 3-Column Row: Verification | Gold Seal | Founder Signature */}
                    <div className="grid grid-cols-12 items-end gap-2 pt-1">
                      {/* Bottom Left: Verification + Real QR */}
                      <div className="col-span-5 flex items-center gap-2.5 text-left">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded border border-[#C89B3C] bg-[#FCFBF7] p-0.5 shrink-0 flex items-center justify-center">
                          {qrPreviewUrl ? (
                            <img
                              src={qrPreviewUrl}
                              alt="Certificate Verification QR Code"
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-[8px] font-mono text-slate-400">QR</span>
                          )}
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-[7px] sm:text-[8px] font-bold tracking-wider text-[#0B5D4B] uppercase">
                            CREDENTIAL VERIFICATION
                          </div>
                          <div className="font-mono-num text-[7.5px] sm:text-[8.5px] text-[#111827] truncate">
                            Certificate ID: {certData.certificateId}
                          </div>
                          <div className="font-mono-num text-[7.5px] sm:text-[8.5px] text-[#111827] truncate">
                            Serial Number: {certData.serialNumber}
                          </div>
                          <div className="font-mono-num text-[7.5px] sm:text-[8.5px] text-[#111827]">
                            Issue Date: {certData.issueDateEnglish}
                          </div>
                          <div className="text-[7.5px] sm:text-[8.5px] font-bold text-[#0B5D4B]">
                            Verify: verify.safe-era.com
                          </div>
                        </div>
                      </div>

                      {/* Bottom Center: Embossed Gold Metallic Seal */}
                      <div className="col-span-2 flex justify-center">
                        <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center shadow-md border-2 border-[#9A7422]"
                          style={{
                            background:
                              'linear-gradient(135deg, #F3DF99 0%, #C89B3C 45%, #8C661A 100%)',
                          }}
                        >
                          <div className="w-[82%] h-[82%] rounded-full bg-[#0B5D4B] border border-[#F3DF99] flex items-center justify-center p-1">
                            <div
                              className="w-full h-full rounded-full border border-[#FCFBF7] flex flex-col items-center justify-center text-center"
                              style={{
                                background:
                                  'radial-gradient(circle at 35% 30%, #F8E9B0 0%, #C89B3C 62%, #9A7422 100%)',
                              }}
                            >
                              <span className="text-[5.5px] sm:text-[6.5px] font-extrabold tracking-tight text-[#0B5D4B] leading-none">
                                SAFE ERA
                              </span>
                              <span className="text-[5px] sm:text-[5.8px] font-bold tracking-wider text-[#111827] leading-tight mt-0.5">
                                CERTIFIED
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Bottom Right: Dynamic Founder Signature */}
                      <div className="col-span-5 text-center flex flex-col items-center">
                        <div className="h-9 sm:h-11 flex items-end justify-center w-36 sm:w-44 pb-0.5">
                          {localSignatureUrl ? (
                            <img
                              src={localSignatureUrl}
                              alt="Mohamed Zain Alabedin Official Signature"
                              className="max-h-full max-w-full object-contain mix-blend-multiply"
                            />
                          ) : (
                            <svg
                              viewBox="0 0 260 72"
                              className="h-full w-auto overflow-visible"
                              aria-label="Founder Signature"
                            >
                              <path
                                d="M18 50 C30 8, 46 14, 54 46 C64 14, 84 14, 92 46 C106 20, 122 56, 140 38 C156 22, 174 14, 188 42 C202 52, 224 24, 246 30"
                                fill="none"
                                stroke="#0F172A"
                                strokeWidth="3.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <path
                                d="M36 60 Q132 48 232 56"
                                fill="none"
                                stroke="#0B5D4B"
                                strokeWidth="2"
                                strokeLinecap="round"
                              />
                            </svg>
                          )}
                        </div>
                        <div className="w-40 sm:w-48 h-px bg-[#0B5D4B] mb-1" />
                        <div className="text-[8.5px] sm:text-[10px] font-bold text-[#111827] leading-tight">
                          {certData.founderName}
                        </div>
                        <div className="text-[7px] sm:text-[8px] font-bold text-[#0B5D4B] leading-tight">
                          {certData.founderTitle}
                        </div>
                        <div className="text-[6.5px] sm:text-[7.5px] font-medium text-slate-600 leading-tight">
                          {certData.academyName}
                        </div>
                      </div>
                    </div>

                    {/* Footer Motto */}
                    <div className="border-t border-[#C89B3C]/45 pt-1 text-center text-[7px] sm:text-[8.5px] font-bold tracking-[0.22em] text-[#0B5D4B] uppercase">
                      SAFER PEOPLE &bull; STRONGER BUSINESSES &bull; BRIGHTER TOMORROWS
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'id_card' && (
            <div className="w-full flex flex-col items-center gap-3">
              <MembershipCardVisual
                data={membershipData}
                side={membershipSide}
                onSideChange={setMembershipSide}
                showFlipToggle
              />
              <div className="w-full max-w-[780px] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-1">
                <span>
                  فئة العضوية:{' '}
                  <strong className="text-[#0B5D4B]">
                    {MEMBERSHIP_TIER_META[membershipData.tierId].arabicTitle}
                  </strong>
                </span>
                <span className="font-mono-num ltr-inline font-semibold text-slate-700">
                  Member ID: {membershipData.memberId} · Unified Academy Card
                </span>
              </div>
            </div>
          )}

          {activeTab === 'helmet_sticker' && (
            <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-[#14171A] border-[8px] border-[#C89B3C] p-2 flex items-center justify-center shadow-sm">
              <div className="w-full h-full rounded-full border-4 border-[#0B5D4B] flex flex-col items-center justify-center text-center p-5 gap-1.5">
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
                <div className="bg-[#0B5D4B] border border-[#C89B3C] px-3 py-1 rounded text-white text-[11px] font-semibold max-w-full truncate">
                  {credential.itemTitle}
                </div>
                <div className="text-[#D4AF37] font-mono-num text-xs ltr-inline font-bold pt-0.5">
                  {compositeCode} · {studentCode}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Actions: LinkedIn Share + Bundle & Individual Downloads */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLinkedInCredential}
              className="px-3.5 py-2 rounded-lg bg-[#0F172A] text-[#E5C158] text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>
                {copiedVerify
                  ? 'تم نسخ بيانات الاعتماد لـ LinkedIn ✅'
                  : 'نسخ بيانات الشهادة لـ LinkedIn'}
              </span>
            </button>

            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('all')}
              className="px-3.5 py-2 rounded-lg bg-[#0B5D4B]/10 border border-[#0B5D4B]/30 text-[#0B5D4B] text-xs font-semibold hover:bg-[#0B5D4B]/15 disabled:opacity-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {downloading === 'all' ? 'جارٍ التجهيز...' : 'تحميل الحزمة الكاملة (٣ ملفات PNG)'}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('id_card')}
              className="px-3 py-2 rounded-lg border border-[#C89B3C] bg-[#FCFBF7] text-[#0B5D4B] text-xs font-semibold hover:bg-amber-50/70 disabled:opacity-45 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>عضوية (أمام PNG)</span>
            </button>
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('id_card_back')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-45 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>عضوية (خلف PNG)</span>
            </button>
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('id_card_pdf')}
              className="px-3 py-2 rounded-lg border border-[#0B5D4B]/40 text-[#0B5D4B] text-xs font-semibold hover:bg-[#0B5D4B]/5 disabled:opacity-45 transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>بطاقة العضوية PDF</span>
            </button>
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('helmet_sticker')}
              className="px-3 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>استيكر الخوذة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
