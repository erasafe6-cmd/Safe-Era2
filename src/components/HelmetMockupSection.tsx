import { useState } from 'react';
import { CheckCircle2, Shield, Sparkles } from 'lucide-react';
import { SAFETY_SKILLS_REGISTRY, SafetySkillDefinition } from '../data/safetySkillsRegistry';
import {
  HELMET_STICKER_POSITIONS,
  normalizeEarnedStickerKeys,
} from '../services/stickerAssetService';

interface HelmetMockupSectionProps {
  earnedSkillIds?: string[];
  onSelectSkill?: (skill: SafetySkillDefinition) => void;
}

export function HelmetMockupSection({
  earnedSkillIds = ['general-safety', 'fire-safety', 'working-at-height'],
  onSelectSkill,
}: HelmetMockupSectionProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'earned'>('all');

  const normalizedEarnedIds = normalizeEarnedStickerKeys(earnedSkillIds);
  const earnedSkills = SAFETY_SKILLS_REGISTRY.filter((s) =>
    normalizedEarnedIds.includes(s.id),
  );
  const displaySkills = activeTab === 'all' ? SAFETY_SKILLS_REGISTRY : earnedSkills;

  return (
    <section className="bg-slate-900 border-y border-[#C89B3C]/40 py-14 px-4 sm:px-6 text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#0B5D4B]/30 via-slate-900 to-slate-950 pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10 space-y-10">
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

        {/* Helmet Preview & Official 9 Approved Stickers Grid */}
        <div className="grid lg:grid-cols-12 gap-8 items-center bg-slate-950/70 border border-slate-800 rounded-2xl p-5 sm:p-8 shadow-2xl">
          {/* Left: Official Uploaded Helmet Base + Earned Uploaded Stickers */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center relative p-4 sm:p-6 bg-gradient-to-b from-slate-900 to-slate-950 rounded-xl border border-slate-800/80 space-y-4">
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F3DF99] flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-[#C89B3C]" />
                <span>خوذة السلامة الميدانية المعتمدة</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#0B5D4B]/80 text-[#F3DF99] text-[11px] font-bold border border-[#C89B3C]/40">
                {earnedSkills.length} / {SAFETY_SKILLS_REGISTRY.length} Applied
              </span>
            </div>

            <div className="relative w-full max-w-[540px] aspect-[2720/1536] rounded-xl overflow-hidden shadow-xl">
              <img
                src="/helmet-base.png"
                alt="Safe Era Field Safety Helmet"
                className="w-full h-full object-cover block select-none pointer-events-none"
              />

              {earnedSkills.map((stk) => {
                const pos = HELMET_STICKER_POSITIONS[stk.key] || {
                  left: '50%',
                  top: '50%',
                  label: 'Center',
                };
                return (
                  <button
                    key={stk.id}
                    type="button"
                    onClick={() => onSelectSkill?.(stk)}
                    style={{ left: pos.left, top: pos.top }}
                    title={`${stk.skillName} (${stk.code}) — ${pos.label}`}
                    className="absolute w-[9%] aspect-square rounded-full overflow-hidden -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform duration-200 hover:scale-125 hover:z-30 z-20 shadow-md border border-white/30 p-0 bg-transparent"
                  >
                    <img
                      src={stk.assetPath}
                      alt={stk.skillName}
                      className="w-full h-full object-cover object-center scale-[1.06] block"
                    />
                  </button>
                );
              })}
            </div>

            <div className="text-center space-y-1">
              <div className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {earnedSkills.length} استيكر معتمد مثبت على خوذة العمل
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                تتيح للمفتشين والعملاء التحقق الفوري من كفاءتك الميدانية.
              </p>
            </div>
          </div>

          {/* Right: 9 Approved Stickers Showcase */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-white">معرض استيكرات السلامة المعتمدة</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  9 استيكرات تخصصية معتمدة من Safe Era.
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
                  الكل ({SAFETY_SKILLS_REGISTRY.length})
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
                  المكتسبة ({earnedSkills.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {displaySkills.map((sk) => {
                const isEarned = normalizedEarnedIds.includes(sk.id);
                return (
                  <div
                    key={sk.id}
                    onClick={() => onSelectSkill?.(sk)}
                    className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col items-center text-center gap-2 hover:border-[#C89B3C]/60 transition-all cursor-pointer group"
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
                      <img
                        src={sk.assetPath}
                        alt={sk.skillName}
                        className={`w-full h-full object-cover object-center scale-[1.06] block ${
                          isEarned ? '' : 'grayscale opacity-50'
                        }`}
                      />
                    </div>
                    <div className="space-y-0.5 w-full">
                      <div className="text-[11px] font-bold text-white leading-tight line-clamp-2">
                        {sk.skillName}
                      </div>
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
