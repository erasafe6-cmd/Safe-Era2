import { useState } from 'react';
import { Award, BadgeCheck, Download, Printer, ShieldCheck, X } from 'lucide-react';
import type { IssuedCredential } from '../types/platform';
import {
  downloadCertificatePng,
  downloadHelmetStickerPng,
  downloadIdCardPng,
} from '../utils/credentialRenderer';

interface CredentialStudioModalProps {
  credential: IssuedCredential;
  onClose: () => void;
}

export function CredentialStudioModal({ credential, onClose }: CredentialStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'certificate' | 'id_card' | 'helmet_sticker'>(
    'certificate',
  );
  const [downloading, setDownloading] = useState<string | null>(null);

  // Subscriber Unique Code & Composite Certificate Code
  const studentCode =
    credential.studentCode ||
    localStorage.getItem('safe_era_student_code') ||
    'SE-USR-94821';
  const compositeCode =
    credential.compositeCode || `${credential.credentialCode}-${studentCode}`;

  const [englishName, setEnglishName] = useState<string>(() => {
    return (
      credential.certEnglishName ||
      localStorage.getItem('safe_era_english_name') ||
      ''
    );
  });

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
    studentCode,
    compositeCode,
    certEnglishName: englishName.trim() || undefined,
  };

  async function handleDownload(kind: 'certificate' | 'id_card' | 'helmet_sticker' | 'all') {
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
              تم توليد الشهادة المعتمدة وكارنيه الاعتماد واستيكر الخوذة بكود شهادة فريد مركب:{' '}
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

        {/* English Name Input & Codes Banner */}
        <div className="bg-[#EEF1F4] border border-slate-200 rounded-xl p-4 my-3 no-print space-y-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <label htmlFor="cert-english-name-input" className="text-xs font-bold text-slate-900 block">
                اسمك باللغة الإنجليزية للشهادة (Full Name in English):
              </label>
              <span className="text-[11px] text-slate-600">
                يُطبع هذا الاسم رسمياً بالخط اللاتيني على الشهادة المعتمدة، كارنيه الاعتماد، واستيكر الخوذة.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-[#064E3B] bg-[#064E3B]/10 border border-[#064E3B]/20 px-2.5 py-1 rounded-md">
                كود المشترك:{' '}
                <span className="font-mono-num font-bold ltr-inline">{studentCode}</span>
              </span>
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                كود الشهادة:{' '}
                <span className="font-mono-num font-bold ltr-inline">{compositeCode}</span>
              </span>
            </div>
          </div>
          <div className="relative">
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
              <span>كارنيه الاعتماد</span>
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
              <span>استيكر الخوذة</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => void handleDownload('all')}
              className="px-4 py-2 rounded-lg bg-[#064E3B] text-white text-xs font-semibold hover:bg-[#047857] disabled:opacity-60 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>{downloading === 'all' ? 'جارٍ التجهيز...' : 'تحميل الحزمة الكاملة (٣ ملفات)'}</span>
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
        <div className="bg-[#EEF1F4] rounded-xl p-6 flex items-center justify-center border border-slate-200">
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
                    {credential.userName}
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
                    التخصص المعتمد: {credential.specialtyTitle} · كود الشهادة الفريد:{' '}
                    <span className="font-mono-num font-bold text-[#064E3B] ltr-inline">
                      {compositeCode}
                    </span>
                  </div>
                  <div className="pt-6 mt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
                    <span>تاريخ الإصدار: {issuedDate}</span>
                    <span className="font-mono-num ltr-inline font-semibold text-slate-900">
                      Code: {compositeCode} · SN: {credential.serialNumber}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'id_card' && (
            <div className="w-full max-w-lg bg-white rounded-xl overflow-hidden border border-slate-300 shadow-sm">
              <div className="bg-[#14171A] px-5 py-4 border-b-4 border-[#C59B38] flex items-center justify-between gap-4">
                <div>
                  <div className="text-white font-bold text-base">كارنيه اعتماد مهني — Safe Era</div>
                  <div className="text-[#D4AF37] text-[11px] font-semibold ltr-inline">
                    HSE ACCREDITATION ID CARD
                  </div>
                </div>
                <img
                  src="/assets/aistudio/logo_b3db4c48.png"
                  alt="شعار Safe Era"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 object-contain"
                />
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <div className="text-xs text-slate-500">اسم المعتمد / Accredited Name</div>
                  <div className="text-2xl font-bold text-slate-900 mt-0.5">
                    {credential.userName}
                  </div>
                  {englishName && (
                    <div className="text-sm font-bold text-[#064E3B] uppercase mt-0.5">
                      {englishName}
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-xs text-slate-500">المسار / التخصص المعتمد</div>
                  <div className="text-base font-bold text-[#064E3B] mt-0.5">
                    {credential.specialtyTitle}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">{credential.itemTitle}</div>
                </div>
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono-num font-bold text-slate-900 ltr-inline">
                    CODE: {compositeCode}
                  </span>
                  <span className="font-mono-num text-slate-600 ltr-inline">
                    USR: {studentCode}
                  </span>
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
              <div className="w-full h-full rounded-full border-4 border-[#065F46] flex flex-col items-center justify-center text-center p-5 gap-2">
                <img
                  src="/assets/aistudio/logo_b3db4c48.png"
                  alt="استيكر خوذة Safe Era"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-contain"
                />
                <div className="text-[#D4AF37] font-bold text-xs tracking-wider ltr-inline">
                  SAFE ERA CERTIFIED
                </div>
                <div className="text-white font-bold text-sm">معتمد سلامة وصحة مهنية</div>
                <div className="bg-[#064E3B] border border-[#C59B38] px-3 py-1 rounded text-white text-xs font-semibold max-w-full truncate">
                  {credential.specialtyTitle}
                </div>
                <div className="text-slate-200 text-xs font-semibold">
                  {englishName ? `${credential.userName} (${englishName})` : credential.userName}
                </div>
                <div className="text-[#D4AF37] font-mono-num text-[11px] ltr-inline font-bold">
                  {compositeCode}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Individual Download Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 no-print">
          <p className="text-xs text-slate-500">
            يمكنك تحميل كل وثيقة بصيغة PNG عالية الدقة جاهزة للطباعة واللصق على خوذة السلامة.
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
              disabled={downloading !== null}
              onClick={() => void handleDownload('id_card')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تحميل الكارنيه</span>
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
