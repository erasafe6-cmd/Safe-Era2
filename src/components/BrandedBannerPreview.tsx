import { useState } from 'react';
import { Facebook, Globe, ShieldAlert } from 'lucide-react';
import type { ContentLanguage, PublishTarget } from '../types/platform';
import { PUBLIC_HOST } from '../config/site.config';

interface BrandedBannerPreviewProps {
  title: string;
  titleAr?: string;
  summary: string;
  summaryAr?: string;
  contentType: string;
  bannerTheme: string;
  publishTarget?: PublishTarget;
  ctaLabel?: string;
  ctaLabelAr?: string;
  initialLang?: 'en' | 'ar';
  initialAspect?: 'landscape' | 'square';
  contentLanguage?: ContentLanguage;
}

export function BrandedBannerPreview({
  title,
  titleAr,
  summary,
  summaryAr,
  contentType,
  bannerTheme,
  publishTarget = 'Both',
  ctaLabel = 'Read Full Report',
  ctaLabelAr = 'اقرأ التقرير الكامل',
  initialLang = 'en',
  initialAspect = 'landscape',
}: BrandedBannerPreviewProps) {
  const [bannerLang, setBannerLang] = useState<'en' | 'ar'>(initialLang);
  const [aspect, setAspect] = useState<'landscape' | 'square'>(initialAspect);

  const isAr = bannerLang === 'ar';
  const headline = isAr
    ? titleAr?.trim() || title.trim() || 'عنوان النشرة التوعوية من Safe Era'
    : title.trim() || 'Your Safety Announcement Title Appears Here';
  const body = isAr
    ? summaryAr?.trim() || summary.trim() || 'ملخص توعوي مركز لدعوة المتخصصين لقراءة التحليل الكامل على منصة Safe Era.'
    : summary.trim() || 'Provide a short educational summary to generate a Safe Era traffic-funnel banner.';

  const themeClass =
    bannerTheme === 'emerald'
      ? 'bg-gradient-to-br from-[#0B3D30] via-[#0F2420] to-[#0B1120] border-emerald-500/40'
      : bannerTheme === 'amber'
        ? 'bg-gradient-to-br from-[#4D3809] via-[#2A1F05] to-[#0B1120] border-amber-500/40'
        : bannerTheme === 'crimson'
          ? 'bg-gradient-to-br from-[#4D0D15] via-[#24060B] to-[#0B1120] border-rose-500/40'
          : 'bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#0B1120] border-slate-700';

  return (
    <div className="space-y-3">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
          <button
            type="button"
            onClick={() => setBannerLang('en')}
            className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
              bannerLang === 'en' ? 'bg-[#0B5D4B] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            English Banner
          </button>
          <button
            type="button"
            onClick={() => setBannerLang('ar')}
            className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
              bannerLang === 'ar' ? 'bg-[#0B5D4B] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Arabic Banner
          </button>
        </div>

        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
          <button
            type="button"
            onClick={() => setAspect('landscape')}
            className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
              aspect === 'landscape' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Landscape 16:9
          </button>
          <button
            type="button"
            onClick={() => setAspect('square')}
            className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
              aspect === 'square' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Square 1:1
          </button>
        </div>
      </div>

      {/* Rendered Branded Banner */}
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        data-testid="branded-banner-canvas"
        className={`rounded-xl p-6 text-white border flex flex-col justify-between transition-all ${themeClass} ${
          aspect === 'square' ? 'max-w-sm mx-auto aspect-square' : 'w-full min-h-[230px]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-extrabold uppercase tracking-wider text-emerald-300 inline-flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>{contentType}</span>
          </span>
          <div className="inline-flex items-center gap-1.5">
            <img
              src="/assets/aistudio/logo_b3db4c48.png"
              alt="Safe Era"
              className="w-5 h-5 rounded object-cover border border-white/20"
            />
            <span className="font-mono text-slate-200 font-bold">Safe Era</span>
          </div>
        </div>

        <div className="space-y-2.5 my-3">
          <h3 className="text-lg font-extrabold leading-snug text-balance">{headline}</h3>
          <p className="text-xs text-slate-200/90 line-clamp-3 leading-relaxed">{body}</p>
        </div>

        <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-200">
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-bold">
            {publishTarget === 'Facebook Only' || publishTarget === 'Facebook Page' ? (
              <Facebook className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            ) : (
              <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            )}
            <span>{isAr ? ctaLabelAr : ctaLabel}</span>
          </span>
          <span className="font-mono text-amber-300">{PUBLIC_HOST}</span>
        </div>
      </div>
    </div>
  );
}
