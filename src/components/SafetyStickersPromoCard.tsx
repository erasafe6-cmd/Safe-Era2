import { Shield, Sparkles, Award } from 'lucide-react';
import { SAFETY_SKILLS_REGISTRY } from '../data/safetySkillsRegistry';
import { SafetySkillStickerView } from './SafetySkillStickerView';

interface SafetyStickersPromoCardProps {
  onOpenStickersPage: () => void;
}

export function SafetyStickersPromoCard({ onOpenStickersPage }: SafetyStickersPromoCardProps) {
  const previewStickers = SAFETY_SKILLS_REGISTRY.slice(0, 4);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 my-12 no-print">
      <div className="bg-gradient-to-br from-[#0F172A] via-[#0B1120] to-[#0B5D4B] border border-[#C89B3C]/50 rounded-2xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#C89B3C]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#C89B3C]/50 text-xs font-bold text-[#F3DF99]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>نظام الاعتماد الميداني واستيكرات الخوذة</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
              🦺 Earn Recognized Safety Stickers
            </h3>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Complete training programs, collect verified Safety Skills Stickers, build your professional
              profile, and showcase your achievements in the workplace with instant QR verification.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenStickersPage}
                className="px-6 py-3 rounded-xl bg-[#C89B3C] text-[#0F172A] text-sm font-bold hover:bg-[#d4a842] transition-colors shadow-md flex items-center gap-2"
              >
                <Award className="w-4 h-4" />
                <span>عرض استيكراتي المهنية (My Safety Stickers)</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-950/60 border border-slate-800 rounded-xl shadow-inner">
              {previewStickers.map((sk) => (
                <div key={sk.id} className="transform scale-80 hover:scale-85 transition-transform">
                  <SafetySkillStickerView skill={sk} size="sm" statusLabel="COMPLETED" />
                </div>
              ))}
            </div>
            <div className="text-[11px] text-[#F3DF99] font-semibold mt-2">
              + 12 استيكراً تخصصياً آخر متاحاً للاكتساب
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
