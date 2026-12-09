import { Award, BookOpenCheck, ShieldCheck } from 'lucide-react';
import type { AppLang } from '../i18n/types';
import { UI_STRINGS } from '../i18n/ui';

interface MeetFounderSectionProps {
  lang?: AppLang;
}

export function MeetFounderSection({ lang = 'ar' }: MeetFounderSectionProps) {
  const t = UI_STRINGS[lang]?.founder || UI_STRINGS.ar.founder;

  return (
    <section
      id="founder"
      className="border-t border-slate-200 bg-white py-14 lg:py-20 no-print"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Founder Profile, Story, Vision & 3 Stat Cards */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-bold tracking-wide text-[#064E3B] flex items-center gap-2">
                <span>{t.kicker}</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
                {t.name}
              </h2>
              {lang === 'ar' && (
                <div dir="ltr" className="text-base font-semibold text-[#0F172A] tracking-tight">
                  Mohamed Zain El Abdeen
                </div>
              )}
              <p className="text-sm font-semibold text-[#064E3B]">{t.role}</p>
            </div>

            {/* Founder Story */}
            <div className="bg-[#F6F7F8] border border-slate-200 rounded-2xl p-6 space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed">
              {t.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 2
                      ? 'font-bold text-slate-900'
                      : idx === t.paragraphs.length - 1
                        ? 'font-semibold text-[#064E3B]'
                        : ''
                  }
                >
                  {p}
                </p>
              ))}
              <div className="pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                {t.signature}
              </div>
            </div>

            {/* 3 Highlight Stat Cards */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#0F172A] text-white border border-[#C59B38]/40 space-y-1">
                <div className="flex items-center justify-between text-[#C59B38]">
                  <span className="text-[11px] font-mono-num uppercase">{t.stat1Label}</span>
                  <Award className="w-4 h-4" />
                </div>
                <div className="text-xl font-bold font-mono-num">{t.stat1Value}</div>
                <div className="text-xs text-slate-300">{t.stat1Desc}</div>
              </div>

              <div className="p-4 rounded-xl bg-[#0F172A] text-white border border-[#C59B38]/40 space-y-1">
                <div className="flex items-center justify-between text-[#C59B38]">
                  <span className="text-[11px] font-mono-num uppercase">{t.stat2Label}</span>
                  <BookOpenCheck className="w-4 h-4" />
                </div>
                <div
                  dir="ltr"
                  className={`text-lg font-bold font-mono-num ${
                    lang === 'ar' ? 'text-right' : 'text-left'
                  }`}
                >
                  OSHA · ISO 45001
                </div>
                <div className="text-xs text-slate-300">{t.stat2Desc}</div>
              </div>

              <div className="p-4 rounded-xl bg-[#0F172A] text-white border border-[#C59B38]/40 space-y-1">
                <div className="flex items-center justify-between text-[#C59B38]">
                  <span className="text-[11px] font-mono-num uppercase">{t.stat3Label}</span>
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="text-lg font-bold">{t.stat3Value}</div>
                <div className="text-xs text-slate-300">{t.stat3Desc}</div>
              </div>
            </div>
          </div>

          {/* Official Founder Portrait */}
          <div className="lg:col-span-5">
            <div className="relative bg-[#0B1120] border-2 border-[#C59B38]/70 rounded-2xl p-4 sm:p-5 text-white shadow-lg overflow-hidden">
              <div className="relative aspect-[4/5] rounded-xl overflow-hidden border border-[#C59B38]/40 bg-[#0F172A]">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-11-21_at_2.19.34_PM_4018ed57.jpeg"
                  alt={t.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1120]/95 via-[#0B1120]/70 to-transparent p-4 pt-10 flex items-end justify-between gap-3">
                  <div>
                    <div className="text-base font-bold text-white">{t.name}</div>
                    <div className="text-xs text-[#E5C158]">{t.portraitCaptionRole}</div>
                  </div>
                  <img
                    src="/assets/aistudio/logo_b3db4c48.png"
                    alt="Safe Era"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded object-contain bg-[#0B1120]/90 p-0.5 border border-[#C59B38]/50 shrink-0"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
