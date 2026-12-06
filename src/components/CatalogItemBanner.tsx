import { useEffect, useState } from 'react';
import type { CatalogItem } from '../data/seedCatalog';
import type { User } from '../lib/firebase';
import hazardsCoverImg from '../assets/images/construction_site_hazards_1796465988790.jpg';
import podcastCoverImg from '../assets/images/safety_podcast_mobile_1796465988287.jpg';
import inspectionCoverImg from '../assets/images/site_ppe_inspection_1796465989152.jpg';

interface CatalogItemBannerProps {
  item: CatalogItem;
  user: User | null;
  onSignInPrompt: () => void;
}

const FALLBACK_COVERS = [hazardsCoverImg, podcastCoverImg, inspectionCoverImg];

function pickDefaultCover(item: CatalogItem): string {
  if (item.category === 'free_podcast') return podcastCoverImg;
  if (item.category === 'paid_podcast') return hazardsCoverImg;
  let hash = 0;
  for (let i = 0; i < item.id.length; i++) {
    hash = (hash * 31 + item.id.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COVERS[hash % FALLBACK_COVERS.length];
}

export function CatalogItemBanner({ item }: CatalogItemBannerProps) {
  const defaultCover = pickDefaultCover(item);
  const [bannerUrl, setBannerUrl] = useState<string>(defaultCover);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setBannerUrl(pickDefaultCover(item));
    setImgFailed(false);

    async function checkCachedBanner() {
      try {
        const res = await fetch(`/api/catalog/banner/${encodeURIComponent(item.id)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { exists?: boolean; bannerUrl?: string | null };
        if (active && data.exists && data.bannerUrl) {
          setBannerUrl(data.bannerUrl);
        }
      } catch {
        // Retain curated local fallback cover cleanly
      }
    }

    void checkCachedBanner();
    return () => {
      active = false;
    };
  }, [item.id, item.category]);

  return (
    <div className="relative aspect-video w-full bg-slate-900 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 group">
      {!imgFailed ? (
        <img
          src={bannerUrl}
          alt={item.title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#064E3B] via-[#0F172A] to-[#1E293B] flex flex-col items-center justify-center p-4 text-center space-y-2">
          <div className="text-xs font-bold text-white leading-snug">{item.title}</div>
          <div className="text-[11px] text-emerald-200/85 font-mono-num ltr-inline">
            {item.standardRef}
          </div>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent pointer-events-none" />
      <div className="absolute bottom-2.5 right-3 left-3 flex items-center justify-between gap-2 text-[11px] text-white/90 pointer-events-none">
        <span className="font-mono-num ltr-inline truncate">{item.standardRef}</span>
        <span className="font-mono-num text-[#FDE68A] shrink-0">{item.credentialCode}</span>
      </div>
    </div>
  );
}
