import { useEffect, useState } from 'react';
import { Sparkles, Loader2 } from 'lucide-react';
import type { CatalogItem } from '../data/seedCatalog';
import type { User } from '../lib/firebase';

interface CatalogItemBannerProps {
  item: CatalogItem;
  user: User | null;
  onSignInPrompt: () => void;
}

export function CatalogItemBanner({ item, user, onSignInPrompt }: CatalogItemBannerProps) {
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkBanner() {
      try {
        const res = await fetch('/api/catalog/generate-banner', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            itemId: item.id,
            title: item.title,
            subtitle: item.subtitle,
            standardRef: item.standardRef,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; bannerUrl?: string };
        if (active && data.bannerUrl) {
          setBannerUrl(data.bannerUrl);
        }
      } catch {
        // Silent initial check failure fallback
      }
    }
    void checkBanner();
    return () => {
      active = false;
    };
  }, [item.id]);

  async function handleGenerateBanner() {
    if (!user) {
      onSignInPrompt();
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/catalog/generate-banner', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          itemId: item.id,
          title: item.title,
          subtitle: item.subtitle,
          standardRef: item.standardRef,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        bannerUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.bannerUrl) {
        throw new Error(data.error || 'تعذر توليد البانر التوضيحي.');
      }
      setBannerUrl(data.bannerUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر توليد البانر التوضيحي بالذكاء الاصطناعي.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative aspect-video w-full bg-slate-900 rounded-lg overflow-hidden border border-slate-200 group">
      {bannerUrl ? (
        <img
          src={bannerUrl}
          alt={item.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#064E3B]/90 via-[#0F172A] to-[#1E293B] flex flex-col items-center justify-center p-4 text-center space-y-2.5">
          <div className="w-10 h-10 rounded-full bg-[#C59B38]/20 text-[#C59B38] flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="text-xs font-bold text-white leading-snug">
            {item.title}
          </div>
          <div className="text-[11px] text-emerald-200/80 font-mono-num ltr-inline">
            {item.standardRef}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateBanner}
            className="mt-1 px-3 py-1.5 rounded-md bg-[#C59B38] text-[#0B1120] text-[11px] font-bold hover:bg-[#D9B14E] transition-colors inline-flex items-center gap-1.5 shadow-xs disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>جاري توليد البانر الميداني...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>{user ? 'توليد بانر بالذكاء الاصطناعي' : 'سجّل لتوليد بانر الكورس'}</span>
              </>
            )}
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="absolute inset-x-2 bottom-2 bg-red-950/95 border border-red-700 text-white text-[10px] p-2 rounded">
          {errorMsg}
        </div>
      )}

      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/80 backdrop-blur-xs text-[10px] font-mono-num text-emerald-300 border border-emerald-500/30">
        AI Banner · 16:9
      </div>
    </div>
  );
}
