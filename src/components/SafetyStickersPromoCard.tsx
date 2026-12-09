import { Award, Sparkles } from 'lucide-react';
import { STICKER_CATALOG } from '../services/stickerAssetService';

interface SafetyStickersPromoCardProps {
  onOpenStickersPage: () => void;
}

export function SafetyStickersPromoCard({ onOpenStickersPage }: SafetyStickersPromoCardProps) {
  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 my-12 no-print">
      <div className="bg-gradient-to-br from-[#0F172A] via-[#0B1120] to-[#0B5D4B] border border-[#C89B3C]/50 rounded-2xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#C89B3C]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#C89B3C]/50 text-xs font-bold text-[#F3DF99]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>نظام الاعتماد الميداني واستيكرات الخوذة (9 Official Stickers)</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
              🦺 Earn Recognized Safety Stickers
            </h3>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Complete training programs, collect the 9 official Safe Era Safety Skills Stickers,
              build your helmet Skill Passport, and showcase verified competencies across industrial
              workplaces.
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

          <div className="lg:col-span-6">
            <div className="grid grid-cols-3 gap-3 p-4 bg-slate-950/70 border border-slate-800 rounded-xl shadow-inner">
              {STICKER_CATALOG.map((stk) => (
                <button
                  key={stk.id}
                  type="button"
                  onClick={onOpenStickersPage}
                  className="flex flex-col items-center text-center gap-1.5 p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer bg-transparent border-0"
                  title={stk.name}
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden shadow-md">
                    <img
                      src={stk.assetPath}
                      alt={stk.name}
                      className="w-full h-full object-cover object-center scale-[1.06] block"
                    />
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-semibold text-slate-200 leading-tight line-clamp-2">
                    {stk.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
