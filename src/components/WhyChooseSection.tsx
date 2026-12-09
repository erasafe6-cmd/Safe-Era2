import {
  Award,
  BriefcaseBusiness,
  ClipboardCheck,
  Compass,
  Headphones,
  Smartphone,
} from 'lucide-react';
import type { AppLang } from '../i18n/types';
import { UI_STRINGS } from '../i18n/ui';

const WHY_ICONS = [
  Smartphone,
  Headphones,
  Compass,
  ClipboardCheck,
  Award,
  BriefcaseBusiness,
];

interface WhyChooseSectionProps {
  lang?: AppLang;
  onStartLearning?: () => void;
}

export function WhyChooseSection({ lang = 'ar', onStartLearning }: WhyChooseSectionProps) {
  const t = UI_STRINGS[lang]?.whyChoose || UI_STRINGS.ar.whyChoose;

  return (
    <section
      id="why-safe-era"
      className="border-t border-slate-200 bg-[#F6F7F8] py-14 lg:py-20 no-print"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <div className="text-xs font-bold text-[#C59B38] font-mono-num uppercase tracking-wider">
            {t.kicker}
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
            {t.headingPrefix}{' '}
            <span dir="ltr">Safe Era</span>
            {t.headingSuffix}
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            {t.subtitle}
          </p>
        </div>

        {/* 6 Responsive Navy & Gold Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {t.cards.map((card, idx) => {
            const Icon = WHY_ICONS[idx % WHY_ICONS.length];
            return (
              <div
                key={card.enTag}
                className="group bg-[#0F172A] border border-[#C59B38]/35 hover:border-[#C59B38] rounded-2xl p-6 text-white transition-transform duration-200 hover:-translate-y-1 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-[#C59B38]/15 border border-[#C59B38]/50 flex items-center justify-center text-[#E5C158] transition-colors group-hover:bg-[#C59B38] group-hover:text-[#0F172A]">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span
                      dir="ltr"
                      className="text-[11px] font-mono-num text-[#C59B38] uppercase tracking-wide"
                    >
                      {card.enTag}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{card.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{card.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Call-to-Action Button */}
        <div className="flex justify-center pt-2">
          {onStartLearning ? (
            <button
              type="button"
              onClick={onStartLearning}
              className="px-7 py-3.5 rounded-xl bg-[#0F172A] border border-[#C59B38] text-[#E5C158] hover:bg-[#1E293B] text-sm font-bold transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <span>{t.cta}</span>
            </button>
          ) : (
            <a
              href="#catalog"
              className="px-7 py-3.5 rounded-xl bg-[#0F172A] border border-[#C59B38] text-[#E5C158] hover:bg-[#1E293B] text-sm font-bold transition-colors flex items-center gap-2 shadow-sm"
            >
              <span>{t.cta}</span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
