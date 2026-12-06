import { useEffect, useState, type ChangeEvent } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  Award,
  Download,
  FileText,
  PenTool,
  Printer,
  RotateCcw,
  Share2,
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
  FOUNDER_SIGNATURE_STORAGE_KEY,
  resolveCertificateData,
} from '../utils/credentialRenderer';

interface CredentialStudioModalProps {
  credential: IssuedCredential;
  userProfile?: UserProfile | null;
  catalogItem?: CatalogItem | null;
  attemptScore?: number;
  founderSignatureUrl?: string | null;
  isAdmin?: boolean;
  onFounderSignatureUpdated?: (nextUrl: string | null) => void;
  onClose: () => void;
  onOpenProfile?: () => void;
}

export function CredentialStudioModal({
  credential,
  userProfile,
  catalogItem,
  attemptScore,
  founderSignatureUrl,
  isAdmin = false,
  onFounderSignatureUpdated,
  onClose,
  onOpenProfile,
}: CredentialStudioModalProps) {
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

  useEffect(() => {
    const nextEnglish =
      credential.certEnglishName ||
      userProfile?.englishName ||
      localStorage.getItem('safe_era_english_name') ||
      '';
    setEnglishName(nextEnglish);
  }, [credential.certEnglishName, userProfile?.englishName]);

  const effectiveCredential: IssuedCredential = {
    ...credential,
    userName: resolvedArabicName,
    studentCode,
    compositeCode,
    certEnglishName: englishName.trim() || undefined,
  };

  const renderOptions = {
    catalogItem,
    assessmentScore: attemptScore,
    founderSignatureUrl: localSignatureUrl,
  };

  const certData = resolveCertificateData(effectiveCredential, renderOptions);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(certData.verifyUrl, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#E8C46A',
        light: '#0B0F17',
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

  async function handleDownload(kind: 'certificate_pdf' | 'certificate_png') {
    setPhotoError(null);
    setDownloading(kind);
    try {
      if (kind === 'certificate_pdf') {
        await downloadCertificatePdf(effectiveCredential, renderOptions);
      } else if (kind === 'certificate_png') {
        await downloadCertificatePng(effectiveCredential, renderOptions);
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
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full p-5 sm:p-6 my-6 shadow-2xl print-container text-white">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800 no-print">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E8C46A]/10 text-[#E8C46A] text-[11px] font-bold mb-1">
              <Award className="w-3.5 h-3.5" />
              <span>Official Safe Era Certificate Studio</span>
            </div>
            <h3 className="text-xl font-bold text-white">
              استوديو الشهادة الرسمية — Safe Era Academy
            </h3>
            <p className="text-sm text-slate-300 mt-0.5">
              توليد الشهادة باستخدام الخلفية الرسمية الثابتة مع إدراج البيانات تلقائياً · كود الشهادة:{' '}
              <span className="font-mono-num font-bold text-[#E8C46A] ltr-inline">
                {certData.certificateId}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الشهادة"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* English Name Controls */}
        <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 my-3 no-print space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label
                htmlFor="cert-english-name-input"
                className="text-xs font-bold text-slate-200 block"
              >
                الاسم الكامل بالإنجليزية (student_name):
              </label>
              <span className="text-[11px] text-slate-400">
                يتم إسقاط الاسم وتنسيقه تلقائياً في منتصف الشهادة بالخط الرسمي.
              </span>
            </div>
            {onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                className="px-2.5 py-1 rounded-lg bg-slate-700 text-[#E8C46A] text-xs font-semibold hover:bg-slate-600 transition-colors flex items-center gap-1 shrink-0"
              >
                <UserCog className="w-3.5 h-3.5" />
                <span>تعديل الملف الشخصي</span>
              </button>
            )}
          </div>

          <div className="max-w-xl">
            <input
              id="cert-english-name-input"
              type="text"
              dir="ltr"
              value={englishName}
              onChange={(e) => {
                const val = e.target.value;
                setEnglishName(val);
                try {
                  localStorage.setItem('safe_era_english_name', val);
                } catch {
                  // Ignore
                }
              }}
              placeholder="e.g. Mohamed Ali Zain Alabedin"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-600 bg-slate-900 font-semibold text-white placeholder:font-normal focus:outline-none focus:border-[#E8C46A]"
            />
          </div>

          {isAdmin && (
            <div className="pt-2 border-t border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <PenTool className="w-4 h-4 text-[#E8C46A] shrink-0" />
                <span className="font-bold">توقيع المؤسس المدمج:</span>
                <span className="text-slate-400">التوقيع والختم والإطار ثابتة تماماً في الخلفية الرسمية.</span>
              </div>
            </div>
          )}

          {photoError && (
            <div className="p-2.5 rounded-lg bg-amber-950 border border-amber-800 text-xs font-semibold text-amber-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{photoError}</span>
            </div>
          )}
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3 no-print">
          <div className="text-xs font-bold text-[#E8C46A] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#E8C46A]" />
            <span>معاينة الشهادة الرسمية بخلفية Safe Era الثابتة</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('certificate_pdf')}
              className="px-4 py-2 rounded-lg bg-[#E8C46A] text-slate-950 text-xs font-bold hover:bg-[#d8b45a] disabled:opacity-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-md"
            >
              <FileText className="w-4 h-4" />
              <span>
                {downloading === 'certificate_pdf'
                  ? 'جارٍ التصدير PDF...'
                  : 'طباعة / تحميل PDF'}
              </span>
            </button>
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('certificate_png')}
              className="px-3.5 py-2 rounded-lg border border-[#E8C46A]/50 bg-slate-800 text-[#E8C46A] text-xs font-bold hover:bg-slate-700 disabled:opacity-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>
                {downloading === 'certificate_png' ? 'جارٍ التحميل...' : 'تحميل PNG'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-lg border border-slate-600 text-slate-200 text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة</span>
            </button>
          </div>
        </div>

        {/* Certificate Preview Stage (Fixed Official Background + Absolute Positioned Variables) */}
        <div className="bg-slate-950 rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center border border-slate-800">
          <div
            dir="ltr"
            className="relative w-full max-w-[890px] aspect-[297/210] overflow-hidden shadow-2xl select-none"
            style={{
              backgroundImage: 'url(/assets/aistudio/certificate-bg.png)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            {/* 1. {{student_name}} */}
            <div
              className="absolute font-cert-serif uppercase tracking-[2px] font-bold text-center text-white"
              style={{
                top: '46%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: 'clamp(20px, 4.2vw, 38px)',
                width: '80%',
                textShadow: '0 2px 8px rgba(0,0,0,0.6)',
              }}
            >
              {certData.studentEnglishName}
            </div>

            {/* 2. {{course_name}} */}
            <div
              className="absolute font-cert-serif tracking-[1px] font-semibold text-center text-[#E8C46A]"
              style={{
                top: '58%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: 'clamp(14px, 2.6vw, 22px)',
                width: '80%',
                textShadow: '0 2px 6px rgba(0,0,0,0.6)',
              }}
            >
              {certData.courseEnglishTitle}
            </div>

            {/* 6. {{assessment_score}} & {{certificate_level}} */}
            <div
              className="absolute font-sans text-center text-[#C9C9C9]"
              style={{
                top: '63%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                fontSize: 'clamp(9px, 1.4vw, 12px)',
                letterSpacing: '0.5px',
              }}
            >
              Score: {certData.assessmentScoreLabel} &nbsp;|&nbsp; Level: {certData.certificateLevel}
            </div>

            {/* 3. {{certificate_id}} */}
            <div
              className="absolute text-center"
              style={{
                top: '80.5%',
                left: '21%',
                transform: 'translateX(-50%)',
              }}
            >
              <div
                style={{
                  color: '#E8C46A',
                  fontSize: '8px',
                  fontWeight: 700,
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase',
                  marginBottom: '2px',
                }}
              >
                CERTIFICATE ID
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#FFFFFF',
                }}
              >
                {certData.certificateId}
              </div>
            </div>

            {/* 4. {{issue_date}} */}
            <div
              className="absolute text-center"
              style={{
                top: '80.5%',
                left: '50%',
                transform: 'translateX(-50%)',
              }}
            >
              <div
                style={{
                  color: '#E8C46A',
                  fontSize: '8px',
                  fontWeight: 700,
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase',
                  marginBottom: '2px',
                }}
              >
                ISSUE DATE
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#FFFFFF',
                }}
              >
                {certData.issueDateEnglish}
              </div>
            </div>

            {/* 5. {{training_hours}} */}
            <div
              className="absolute text-center"
              style={{
                top: '80.5%',
                left: '78%',
                transform: 'translateX(-50%)',
              }}
            >
              <div
                style={{
                  color: '#E8C46A',
                  fontSize: '8px',
                  fontWeight: 700,
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase',
                  marginBottom: '2px',
                }}
              >
                TRAINING HOURS
              </div>
              <div
                style={{
                  fontFamily: "'Inter', sans-serif",
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#FFFFFF',
                }}
              >
                {certData.trainingHoursLabel}
              </div>
            </div>

            {/* 7. QR Code */}
            <div
              className="absolute flex flex-col items-center"
              style={{
                bottom: '8%',
                left: '5%',
              }}
            >
              <a
                href={certData.verifyUrl}
                target="_blank"
                rel="noreferrer"
                title="Verify Certificate"
                className="block bg-slate-950 p-1 rounded border border-[#E8C46A]/40 shadow-md"
              >
                {qrPreviewUrl ? (
                  <img
                    src={qrPreviewUrl}
                    alt="Verification QR"
                    style={{ width: '70px', height: '70px', display: 'block' }}
                  />
                ) : (
                  <div style={{ width: '70px', height: '70px' }} />
                )}
              </a>
              <div
                style={{
                  color: '#C9C9C9',
                  fontSize: '7px',
                  marginTop: '3px',
                  textAlign: 'center',
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                Verify at: verify.safe-era.com
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={handleCopyLinkedInCredential}
            className="px-4 py-2 rounded-lg bg-slate-800 text-[#E8C46A] text-xs font-semibold hover:bg-slate-700 transition-colors flex items-center gap-1.5 border border-[#E8C46A]/30"
          >
            <Share2 className="w-4 h-4" />
            <span>
              {copiedVerify
                ? 'تم نسخ بيانات الاعتماد لـ LinkedIn ✅'
                : 'نسخ بيانات الشهادة لـ LinkedIn'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-slate-600 text-slate-300 text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
}
