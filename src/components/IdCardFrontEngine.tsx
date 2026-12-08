import { useEffect, useRef, useState } from 'react';
import { User as UserIcon } from 'lucide-react';
import {
  IDCARD_FRONT_CONFIG,
  type IdCardMembershipLevel,
} from '../config/idcard.config';

export interface IdCardFrontData {
  member_name: string;
  member_id: string;
  member_since: string;
  membership_level: IdCardMembershipLevel | string;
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
  if (len <= 16) return '8pt';
  if (len <= 22) return '7pt';
  if (len <= 28) return '6pt';
  if (len <= 36) return '5pt';
  return '4.5pt';
}

function getMembershipBadgeStyle(level: string) {
  const normalized = level.trim().toLowerCase();
  if (normalized.includes('expert')) {
    return {
      background: '#0B1120',
      color: '#F3DF99',
      border: '1px solid #C89B3C',
    };
  }
  if (normalized.includes('certified') || normalized.includes('professional')) {
    return {
      background: 'linear-gradient(135deg, #E8CA74 0%, #C89B3C 55%, #DFB85A 100%)',
      color: '#0B2D28',
      border: '1px solid #0B5D4B',
    };
  }
  return {
    background: '#0B5D4B',
    color: '#FFFFFF',
    border: '1px solid #C89B3C',
  };
}

function isStatusActive(status: string): boolean {
  return status.trim().toLowerCase() === 'active';
}

// 9cm at 96dpi = 340.16px, 6cm at 96dpi = 226.77px
const CM_TO_PX = 96 / 2.54;
const CARD_PX_W = 9 * CM_TO_PX;
const CARD_PX_H = 6 * CM_TO_PX;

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
  const badgeStyle = getMembershipBadgeStyle(data.membership_level);
  const statusColor = isStatusActive(data.status)
    ? cfg.status.activeColor
    : cfg.status.inactiveColor;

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
      {/* 1. PROFILE PHOTO */}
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
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#0B2D28]/45">
            <UserIcon className="w-5 h-5" />
          </div>
        )}
      </div>

      {/* 2. MEMBER NAME (Center X: 4.05cm, Center Y: 2.73cm, W: 3.20cm, H: 0.45cm) */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_name.left,
          top: cfg.member_name.top,
          width: cfg.member_name.width,
          height: cfg.member_name.height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <span
          style={{
            width: '100%',
            fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
            fontSize: memberNameFontSize,
            fontWeight: cfg.member_name.weight,
            color: cfg.member_name.color,
            textAlign: cfg.member_name.align,
            lineHeight: 1,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: 'block',
          }}
        >
          {data.member_name}
        </span>
      </div>

      {/* 3. MEMBERSHIP LEVEL BADGE (X: 5.62cm, Y: 3.89cm) */}
      <div
        style={{
          position: 'absolute',
          left: cfg.membership_level.left,
          top: cfg.membership_level.top,
          padding: `${cfg.membership_level.paddingY} ${cfg.membership_level.paddingX}`,
          borderRadius: cfg.membership_level.radius,
          background: badgeStyle.background,
          color: badgeStyle.color,
          border: badgeStyle.border,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.membership_level.size,
          fontWeight: cfg.membership_level.weight,
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
        }}
      >
        {data.membership_level}
      </div>

      {/* 4. MEMBER ID (X: 1.48cm, Y: 3.22cm) */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_id.left,
          top: cfg.member_id.top,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.member_id.size,
          fontWeight: cfg.member_id.weight,
          color: cfg.member_id.color,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {data.member_id}
      </div>

      {/* 5. MEMBER SINCE (X: 1.48cm, Y: 3.38cm) */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_since.left,
          top: cfg.member_since.top,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.member_since.size,
          fontWeight: cfg.member_since.weight,
          color: cfg.member_since.color,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {data.member_since}
      </div>

      {/* 6. STATUS (X: 1.48cm, Y: 3.54cm) */}
      <div
        style={{
          position: 'absolute',
          left: cfg.status.left,
          top: cfg.status.top,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.status.size,
          fontWeight: cfg.status.weight,
          color: statusColor,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {data.status}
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
