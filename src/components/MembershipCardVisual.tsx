import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { MembershipCardData } from '../types/platform';
import { IdCardFrontEngine } from './IdCardFrontEngine';
import { IdCardBackEngine } from './IdCardBackEngine';

interface MembershipCardVisualProps {
  data: MembershipCardData;
  side?: 'front' | 'back';
  onSideChange?: (nextSide: 'front' | 'back') => void;
  showFlipToggle?: boolean;
  compact?: boolean;
}

export function MembershipCardVisual({
  data,
  side,
  onSideChange,
  showFlipToggle = true,
  compact = false,
}: MembershipCardVisualProps) {
  const [internalSide, setInternalSide] = useState<'front' | 'back'>('front');
  const activeSide = side ?? internalSide;
  const setActiveSide = (next: 'front' | 'back') => {
    setInternalSide(next);
    onSideChange?.(next);
  };

  return (
    <div className="w-full flex flex-col items-center gap-3">
      {showFlipToggle && (
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 border border-slate-300/80 text-xs">
          <button
            type="button"
            onClick={() => setActiveSide('front')}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors ${
              activeSide === 'front'
                ? 'bg-[#0B5D4B] text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            الوجه الأمامي (Front Side)
          </button>
          <button
            type="button"
            onClick={() => setActiveSide('back')}
            className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors ${
              activeSide === 'back'
                ? 'bg-[#0B5D4B] text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-900'
            }`}
          >
            الوجه الخلفي (Back Side)
          </button>
          <button
            type="button"
            onClick={() => setActiveSide(activeSide === 'front' ? 'back' : 'front')}
            aria-label="قلب البطاقة"
            className="p-1.5 rounded-lg text-slate-600 hover:text-[#0B5D4B] transition-colors"
            title="قلب البطاقة"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className={`w-full ${compact ? 'max-w-[580px]' : 'max-w-[660px]'}`}>
        {activeSide === 'front' ? (
          <IdCardFrontEngine
            fitContainer
            data={{
              member_name: data.memberFullName,
              member_id: data.memberId,
              member_since: data.memberSinceYear,
              membership_level: data.tierLabel,
              status: data.status,
              photo_url: data.photoUrl,
            }}
          />
        ) : (
          <IdCardBackEngine
            fitContainer
            data={{
              member_id: data.memberId,
              membership_level: data.tierLabel,
              issue_date: data.issueDateEnglish,
              status: data.status,
            }}
          />
        )}
      </div>
    </div>
  );
}
