import { ExternalLink, Send } from 'lucide-react';
import type { AppLang } from '../i18n/types';
import { UI_STRINGS } from '../i18n/ui';

interface CommunitySectionProps {
  lang?: AppLang;
}

export function CommunitySection({ lang = 'ar' }: CommunitySectionProps) {
  const t = UI_STRINGS[lang]?.community || UI_STRINGS.ar.community;

  return (
    <section id="community" className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#0B1120] rounded-2xl p-7 sm:p-10 text-white relative overflow-hidden shadow-lg border border-emerald-900/40">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[radial-gradient(circle,rgba(197,155,56,0.16)_0%,transparent_70%)] pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold leading-tight">
              {t.titlePrefix}{' '}
              <span className="ltr-inline text-[#E5C158]">Safe Era</span>{' '}
              {t.titleSuffix}
            </h2>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              {t.desc}
            </p>
          </div>

          <a
            href="https://t.me/SafeEraHSE"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3.5 rounded-xl bg-[#229ED9] hover:bg-[#1E88E5] text-white font-bold text-sm transition-colors shadow-md flex items-center justify-center gap-2.5 shrink-0 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>{t.btn}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-85" />
          </a>
        </div>
      </div>
    </section>
  );
}
