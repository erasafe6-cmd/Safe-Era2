import { useEffect, useRef, useState } from 'react';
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
  if (len <= 14) return '7.4pt';
  if (len <= 19) return '6.4pt';
  if (len <= 24) return '5.4pt';
  if (len <= 29) return '4.7pt';
  if (len <= 36) return '4.1pt';
  return '3.6pt';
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

function resolveStatusColor(status: string): string {
  const normalized = status.trim().toLowerCase();
  const cfg = IDCARD_FRONT_CONFIG.fields.status;
  if (!normalized || normalized === '—' || normalized === '-' || normalized === 'not verified') {
    return '#64748B';
  }
  if (normalized === 'suspended') return cfg.suspendedColor;
  if (normalized === 'inactive') return cfg.inactiveColor;
  return cfg.activeColor;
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
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [data.photo_url]);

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
  const statusColor = resolveStatusColor(data.status);

  const cardElement = (
    <div
      id="safe-era-idcard-front-root"
      dir="ltr"
      style={{
        width: IDCARD_FRONT_CONFIG.size.width,
        height: IDCARD_FRONT_CONFIG.size.height,
        position: fitContainer ? 'absolute' : 'relative',
        left: fitContainer ? 0 : undefined,
        top: fitContainer ? 0 : undefined,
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
      {/* 1. PROFILE PHOTO — clipped strictly inside template's gold portrait frame (no placeholder) */}
      {data.photo_url && !imgError ? (
        <div
          style={{
            position: 'absolute',
            left: cfg.photo.left,
            top: cfg.photo.top,
            width: cfg.photo.width,
            height: cfg.photo.height,
            borderRadius: cfg.photo.radius,
            overflow: 'hidden',
            zIndex: 2,
          }}
        >
          <img
            src={data.photo_url}
            alt={data.member_name}
            onError={() => setImgError(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      ) : null}

      {/* 2. MEMBER NAME — centered vertically & horizontally INSIDE the gold bar */}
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

      {/* 3. MEMBER ID — directly to the right of "Member ID :" on one line */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_id.left,
          top: cfg.member_id.midY,
          transform: 'translateY(-50%)',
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

      {/* 4. MEMBER SINCE — directly to the right of "Member Since :" on one line */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_since.left,
          top: cfg.member_since.midY,
          transform: 'translateY(-50%)',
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

      {/* 5. STATUS — clean mask over baked "Active", then dynamic status aligned on one line */}
      <div
        style={{
          position: 'absolute',
          left: cfg.status.maskLeft,
          top: cfg.status.maskTop,
          width: cfg.status.maskWidth,
          height: cfg.status.maskHeight,
          backgroundColor: cfg.status.maskColor,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: cfg.status.left,
          top: cfg.status.midY,
          transform: 'translateY(-50%)',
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

      {/* 6. MEMBERSHIP LEVEL BADGE — small badge in lower-right area above SAFE ERA VERIFIED */}
      <div
        style={{
          position: 'absolute',
          right: cfg.membership_level.right,
          top: cfg.membership_level.top,
          maxWidth: cfg.membership_level.maxWidth,
          maxHeight: cfg.membership_level.maxHeight,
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
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {data.membership_level}
      </div>
    </div>
  );

  if (fitContainer) {
    return (
      <div
        ref={wrapperRef}
        dir="ltr"
        className="w-full overflow-hidden flex justify-center"
        style={{ height: `${Math.round(CARD_PX_H * effectiveScale)}px` }}
      >
        <div
          dir="ltr"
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
