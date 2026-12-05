import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { CatalogItem } from '../data/seedCatalog';
import type { User } from '../lib/firebase';

interface CatalogItemBannerProps {
  item: CatalogItem;
  user: User | null;
  onSignInPrompt: () => void;
}

export function CatalogItemBanner({ item }: CatalogItemBannerProps) {
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function generateBannerAuto() {
      try {
        setLoading(true);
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
        // Fallback silently if generation fails
      } finally {
        if (active) setLoading(false);
      }
    }
    void generateBannerAuto();
    return () => {
      active = false;
    };
  }, [item.id]);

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
          {loading ? (
            <div className="flex flex-col items-center space-y-2">
              <Loader2 className="w-6 h-6 text-[#C59B38] animate-spin" />
              <span className="text-xs text-emerald-200/90">جاري توليد البانر التوضيحي بالذكاء الاصطناعي...</span>
            </div>
          ) : (
            <div className="text-xs font-bold text-white leading-snug">
              {item.title}
            </div>
          )}
          <div className="text-[11px] text-emerald-200/80 font-mono-num ltr-inline">
            {item.standardRef}
          </div>
        </div>
      )}

      <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/80 backdrop-blur-xs text-[10px] font-mono-num text-emerald-300 border border-emerald-500/30">
        AI Banner · 16:9
      </div>
    </div>
  );
}
