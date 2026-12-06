import { useState } from 'react';
import { Award, CheckCircle2, Shield, Sparkles, Wrench } from 'lucide-react';
import { SAFETY_SKILLS_REGISTRY, SafetySkillDefinition } from '../data/safetySkillsRegistry';
import { SafetySkillStickerView } from './SafetySkillStickerView';

interface HelmetMockupSectionProps {
  earnedSkillIds?: string[];
  onSelectSkill?: (skill: SafetySkillDefinition) => void;
}

export function HelmetMockupSection({
  earnedSkillIds = ['gs-2', 'fs-1', 'cs-1', 'es-2', 'cse-1', 'hro-1'],
  onSelectSkill,
}: HelmetMockupSectionProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'earned'>('all');

  const earnedSkills = SAFETY_SKILLS_REGISTRY.filter((s) => earnedSkillIds.includes(s.id));
  const displaySkills = activeTab === 'all' ? SAFETY_SKILLS_REGISTRY : earnedSkills;

  return (
    <section className="bg-slate-900 border-y border-[#C89B3C]/40 py-16 px-4 sm:px-6 text-white relative overflow-hidden">
      {/* Background industrial glow & grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#0B5D4B]/30 via-slate-900 to-slate-950 pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10 space-y-12">
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0B5D4B]/50 border border-[#C89B3C]/50 text-xs font-bold text-[#F3DF99]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>SAFE ERA SKILLS RECOGNITION</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Train Today. Work Safer Tomorrow.
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Complete training programs, earn verified Safety Skills Stickers, demonstrate your
            competencies, and gain professional recognition across industrial workplaces.
          </p>
        </div>

        {/* 3D Professional Hard Hat Presentation Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-center bg-slate-950/70 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
          {/* Left / Center: Professional White Helmet Visual Mockup with Applied Stickers */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center relative min-h-[380px] p-6 bg-gradient-to-b from-slate-900 to-slate-950 rounded-xl border border-slate-800/80">
            <div className="absolute top-4 right-4 bg-[#0B5D4B]/80 text-[#F3DF99] px-3 py-1 rounded-lg text-xs font-bold border border-[#C89B3C]/40 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>خوذة السلامة الميدانية المعتمدة (White Hard Hat)</span>
            </div>

            {/* SVG 3D-styled White Safety Helmet with Safe Era Logo & Applied Stickers */}
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center my-6">
              {/* Helmet Dome Silhouette */}
              <div
                className="absolute inset-0 rounded-t-full shadow-2xl border-4 border-slate-300 overflow-hidden flex flex-col items-center justify-start pt-8"
                style={{
                  background:
                    'radial-gradient(circle at 45% 35%, #FFFFFF 0%, #E2E8F0 60%, #94A3B8 100%)',
                }}
              >
                {/* Safe Era Hard Hat Center Front Branding */}
                <div className="flex flex-col items-center bg-[#0B5D4B] text-white px-3 py-1.5 rounded-lg border border-[#C89B3C] shadow-md z-20">
                  <img
                    src="/assets/aistudio/logo_b3db4c48.png"
                    alt="Safe Era"
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 object-contain"
                  />
                  <span className="text-[9px] font-extrabold tracking-widest mt-0.5">SAFE ERA</span>
                </div>

                {/* Helmet Brim */}
                <div className="absolute bottom-0 w-[118%] h-12 bg-gradient-to-r from-slate-300 via-white to-slate-300 rounded-full border-t-2 border-slate-400 shadow-lg" />
              </div>

              {/* Applied Stickers around the helmet */}
              <div className="absolute -left-6 top-16 transform -rotate-12 scale-50 z-30 shadow-xl">
                <SafetySkillStickerView skill={SAFETY_SKILLS_REGISTRY[1]} size="sm" />
              </div>
              <div className="absolute -right-6 top-20 transform rotate-12 scale-50 z-30 shadow-xl">
                <SafetySkillStickerView skill={SAFETY_SKILLS_REGISTRY[3]} size="sm" />
              </div>
              <div className="absolute -left-2 bottom-10 transform -rotate-6 scale-50 z-30 shadow-xl">
                <SafetySkillStickerView skill={SAFETY_SKILLS_REGISTRY[15]} size="sm" />
              </div>
              <div className="absolute -right-2 bottom-12 transform rotate-6 scale-50 z-30 shadow-xl">
                <SafetySkillStickerView skill={SAFETY_SKILLS_REGISTRY[12]} size="sm" />
              </div>
            </div>

            <div className="text-center space-y-1 z-20">
              <div className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>٦ استيكرات معتمدة مثبتة على خوذة العمل</span>
              </div>
              <p className="text-[11px] text-slate-400">
                تتيح للمفتشين والعملاء التحقق الفوري من كفاءتك الميدانية عبر مسح رمز الـ QR.
              </p>
            </div>
          </div>

          {/* Right: Interactive Skills Showcase Grid & Filter */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-white">معرض استيكرات السلامة المهنية</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  ٨ تصنيفات تخصصية معتمدة وفق معايير OSHA و NFPA و ISO.
                </p>
              </div>

              <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                    activeTab === 'all'
                      ? 'bg-[#0B5D4B] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  جميع الاستيكرات ({SAFETY_SKILLS_REGISTRY.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('earned')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                    activeTab === 'earned'
                      ? 'bg-[#0B5D4B] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  المجتازة ({earnedSkills.length})
                </button>
              </div>
            </div>

            {/* Scrollable Mini Stickers Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 max-h-[360px] overflow-y-auto pr-1">
              {displaySkills.map((sk) => {
                const isEarned = earnedSkillIds.includes(sk.id);
                return (
                  <div
                    key={sk.id}
                    onClick={() => onSelectSkill?.(sk)}
                    className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col items-center text-center gap-2 hover:border-[#C89B3C]/50 transition-all cursor-pointer group"
                  >
                    <div className="scale-75 origin-top transform group-hover:scale-80 transition-transform">
                      <SafetySkillStickerView skill={sk} size="sm" statusLabel={isEarned ? 'COMPLETED' : 'TRAINED'} />
                    </div>
                    <div className="space-y-0.5 w-full">
                      <div className="text-[11px] font-bold text-white truncate">{sk.skillName}</div>
                      <div className="text-[9px] text-[#C89B3C] font-mono">{sk.code}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
