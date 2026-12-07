import { useEffect, useRef, useState } from 'react';
import { User as UserIcon } from 'lucide-react';
import { IDCARD_FRONT_CONFIG } from '../config/idcard.config';

export interface IdCardFrontData {
  member_name: string;
  member_id: string;
  member_since: string;
  status: string;
  photo_url?: string | null;
}

interface IdCardFrontEngineProps {
  data: IdCardFrontData;
  scale?: number;
  fitContainer?: boolean;
}

function getAutoMemberNameFontSizePt(name: string): string {
  const len = name.trim().length;
  if (len <= 18) return '11pt';
  if (len <= 24) return '9.5pt';
  if (len <= 32) return '8pt';
  return '7pt';
}

// 90mm at 96dpi = 340.16px, 60mm at 96dpi = 226.77px
const MM_TO_PX = 96 / 25.4;
const CARD_PX_W = 90 * MM_TO_PX;
const CARD_PX_H = 60 * MM_TO_PX;

export function IdCardFrontEngine({
  data,
  scale,
  fitContainer = false,
}: IdCardFrontEngineProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [autoScale, setAutoScale] = useState<number>(1.6);

  useEffect(() => {
    if (!fitContainer || !wrapperRef.current) return;
    const el = wrapperRef.current;
    const update = () => {
      const availableW = el.clientWidth;
      if (availableW > 0) {
        setAutoScale(Math.min(1.9, availableW / CARD_PX_W));
      }
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [fitContainer]);

  const effectiveScale = scale ?? (fitContainer ? autoScale : 1);
  const cfg = IDCARD_FRONT_CONFIG.fields;
  const memberNameFontSize = getAutoMemberNameFontSizePt(data.member_name);

  const cardElement = (
    <div
      id="safe-era-idcard-front-root"
      dir="ltr"
      style={{
        width: IDCARD_FRONT_CONFIG.size.width,
        height: IDCARD_FRONT_CONFIG.size.height,
        position: 'relative',
        overflow: 'hidden',
        backgroundImage: `url('${IDCARD_FRONT_CONFIG.background}')`,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundColor: '#FCFBF7',
        transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
        transformOrigin: 'top left',
        flexShrink: 0,
      }}
      className="membership-ivory-card rounded-lg shadow-2xl select-none"
    >
      {/* 1. Member Photo */}
      <div
        style={{
          position: 'absolute',
          left: cfg.photo.left,
          top: cfg.photo.top,
          width: cfg.photo.width,
          height: cfg.photo.height,
          borderRadius: cfg.photo.radius,
          overflow: 'hidden',
        }}
        className="bg-[#EEF2F0]/90 flex items-center justify-center"
      >
        {data.photo_url ? (
          <img
            src={data.photo_url}
            alt={data.member_name}
            className="w-full h-full object-cover block"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#0A2A1F]/45">
            <UserIcon className="w-5 h-5" />
          </div>
        )}
      </div>

      {/* 2. Member Name */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_name.left,
          top: cfg.member_name.top,
          width: cfg.member_name.width,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: memberNameFontSize,
          fontWeight: cfg.member_name.weight,
          color: cfg.member_name.color,
          textAlign: cfg.member_name.align,
          textTransform: cfg.member_name.uppercase ? 'uppercase' : 'none',
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {data.member_name}
      </div>

      {/* 3. Member ID Value */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_id_value.left,
          top: cfg.member_id_value.top,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.member_id_value.size,
          fontWeight: cfg.member_id_value.weight,
          color: cfg.member_id_value.color,
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
        }}
      >
        {data.member_id}
      </div>

      {/* 4. Member Since Value */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_since_value.left,
          top: cfg.member_since_value.top,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.member_since_value.size,
          fontWeight: cfg.member_since_value.weight,
          color: cfg.member_since_value.color,
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
        }}
      >
        {data.member_since}
      </div>

      {/* 5. Status Value */}
      <div
        style={{
          position: 'absolute',
          left: cfg.status_value.left,
          top: cfg.status_value.top,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.status_value.size,
          fontWeight: cfg.status_value.weight,
          color: cfg.status_value.color,
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
        }}
      >
        {data.status}
      </div>

      {/* 6. Verified Badge */}
      <div
        style={{
          position: 'absolute',
          left: cfg.verified_badge.left,
          top: cfg.verified_badge.top,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.verified_badge.size,
          fontWeight: cfg.verified_badge.weight,
          color: cfg.verified_badge.color,
          textAlign: cfg.verified_badge.align,
          transform: cfg.verified_badge.align === 'center' ? 'translateX(-50%)' : undefined,
          lineHeight: 1.15,
          whiteSpace: 'nowrap',
        }}
      >
        {cfg.verified_badge.text}
      </div>
    </div>
  );

  if (fitContainer) {
    return (
      <div
        ref={wrapperRef}
        className="w-full overflow-hidden flex justify-center"
        style={{ height: `${Math.round(CARD_PX_H * effectiveScale)}px` }}
      >
        <div
          style={{
            width: `${Math.round(CARD_PX_W * effectiveScale)}px`,
            height: `${Math.round(CARD_PX_H * effectiveScale)}px`,
            position: 'relative',
          }}
        >
          {cardElement}
        </div>
      </div>
    );
  }

  return cardElement;
}
