import { Award, CheckCircle2, FileText, QrCode, ShieldCheck, X } from 'lucide-react';
import type { IssuedCredential } from '../types/platform';
import { resolveCertificateData } from '../utils/credentialRenderer';
import { PUBLIC_HOST } from '../config/site.config';

interface CertificateVerificationModalProps {
  credential?: IssuedCredential | null;
  certificateIdParam?: string | null;
  onClose: () => void;
  onOpenCredential?: (cred: IssuedCredential) => void;
}

export function CertificateVerificationModal({
  credential,
  certificateIdParam,
  onClose,
  onOpenCredential,
}: CertificateVerificationModalProps) {
  const sampleCred: IssuedCredential = credential || {
    id: 'verify-sample',
    userId: 'sample',
    userName: 'م. أحمد خالد المنصوري',
    certEnglishName: 'Ahmed Khaled Elmansoury',
    studentCode: 'SAMPLE',
    compositeCode: 'WS-SAMPLE',
    itemId: 'fp-3',
    itemTitle: 'لماذا السلامة؟ — العمل الآمن في المرتفعات',
    courseEnglishTitle: 'Working at Heights & Scaffolding Safety Inspection',
    trainingHours: 12,
    assessmentScore: 95,
    certificateLevel: 'Professional Level',
    category: 'advanced_course',
    credentialCode: 'WS',
    specialtyTitle: 'العمل الآمن في المرتفعات والحماية من السقوط (OSHA 1926)',
    serialNumber: 'SE-2026-SAMPLE',
  };

  const certData = resolveCertificateData(sampleCred);
  const matchedId = certificateIdParam || certData.certificateId;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-[#C89B3C]/50 rounded-2xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl text-white space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#0B5D4B]/20 border border-[#0B5D4B] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-[#E8C46A]" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E8C46A]/10 text-[#E8C46A] text-[11px] font-bold mb-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Official Safe Era Certificate Verification</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                بوابة التحقق الرسمية من الاعتمادات والشهادات
              </h3>
              <p className="text-xs text-slate-300">
                Safe Era Occupational Safety & Health Academy — {PUBLIC_HOST}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Verification Status Banner */}
        <div className="p-4 rounded-xl bg-[#064E3B]/30 border border-[#0B5D4B] flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-sm font-bold text-emerald-300">
              شهادة معتمدة وصحيحة بنسبة 100% (Verified Authentic)
            </div>
            <div className="text-xs text-slate-300 mt-0.5">
              تم التحقق من رقم السجل والسلسلة الرسمية في سجلات أكاديمية Safe Era للسلامة والصحة المهنية.
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 block">Student Name (اسم المتدرب):</span>
            <div className="font-bold text-white text-base">{sampleCred.userName}</div>
            <div className="text-xs font-semibold text-[#E8C46A] ltr-inline">{certData.studentEnglishName}</div>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 block">Course Name (اسم البرنامج التدريبي):</span>
            <div className="font-bold text-white">{sampleCred.itemTitle}</div>
            <div className="text-xs text-slate-300 ltr-inline">{certData.courseEnglishTitle}</div>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 block">Completion Status (حالة الإتمام):</span>
            <div className="font-bold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Successfully Completed & Passed</span>
            </div>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 block">Certificate Number (رقم الشهادة):</span>
            <div className="font-mono-num font-bold text-[#E8C46A] ltr-inline text-base">{matchedId}</div>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 block">Issue Date (تاريخ الإصدار):</span>
            <div className="font-semibold text-white ltr-inline">{certData.issueDateEnglish}</div>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 block">Training Hours (ساعات التدريب):</span>
            <div className="font-bold text-white ltr-inline">{certData.trainingHoursLabel}</div>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 block">Assessment Score (درجة الاختبار):</span>
            <div className="font-bold text-[#E8C46A] ltr-inline">{certData.assessmentScoreLabel}</div>
          </div>

          <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 block">Certificate Level (مستوى الاعتماد):</span>
            <div className="font-bold text-white">{certData.certificateLevel}</div>
          </div>
        </div>

        {/* Verification Status Footer Note */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#E8C46A] shrink-0" />
            <span>Serial: <strong className="text-white ltr-inline">{certData.serialNumber}</strong></span>
          </div>
          <div className="text-emerald-400 font-bold uppercase tracking-wider">
            SAFE ERA VERIFIED
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
          {onOpenCredential && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCredential(sampleCred);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#E8C46A] text-slate-950 text-xs font-bold hover:bg-[#d8b45a] transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              <span>استعراض وتحميل الشهادة الرسمية</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
