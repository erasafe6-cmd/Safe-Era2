import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { IDCARD_BACK_CONFIG } from '../config/idcard.config';
import { buildMemberVerifyUrl } from '../config/site.config';

export interface IdCardBackData {
  member_id: string;
  membership_level: string;
  issue_date: string;
  status: string;
}

interface IdCardBackEngineProps {
  data: IdCardBackData;
  scale?: number;
  fitContainer?: boolean;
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
  const cfg = IDCARD_BACK_CONFIG.fields.status;
  if (!normalized || normalized === '—' || normalized === '-' || normalized === 'not verified') {
    return '#64748B';
  }
  if (normalized === 'suspended') return cfg.suspendedColor;
  if (normalized === 'inactive') return cfg.inactiveColor;
  return cfg.activeColor;
}

const CM_TO_PX = 96 / 2.54;
const CARD_PX_W = 9 * CM_TO_PX;
const CARD_PX_H = 6 * CM_TO_PX;

export function IdCardBackEngine({
  data,
  scale,
  fitContainer = false,
}: IdCardBackEngineProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [autoScale, setAutoScale] = useState<number>(1.6);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const qrTargetUrl = buildMemberVerifyUrl(data.member_id);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrTargetUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0B2D28',
        light: '#F9F4ED',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrTargetUrl]);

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
  const cfg = IDCARD_BACK_CONFIG.fields;
  const badgeStyle = getMembershipBadgeStyle(data.membership_level);
  const statusColor = resolveStatusColor(data.status);

  const cardElement = (
    <div
      id="safe-era-idcard-back-root"
      dir="ltr"
      style={{
        width: IDCARD_BACK_CONFIG.size.width,
        height: IDCARD_BACK_CONFIG.size.height,
        position: fitContainer ? 'absolute' : 'relative',
        left: fitContainer ? 0 : undefined,
        top: fitContainer ? 0 : undefined,
        overflow: 'hidden',
        backgroundImage: `url('${IDCARD_BACK_CONFIG.background}')`,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundColor: '#F9F4ED',
        transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
        transformOrigin: 'top left',
        flexShrink: 0,
      }}
      className="membership-ivory-card rounded-lg shadow-2xl select-none"
    >
      {/* 1. DYNAMIC QR CODE — centered inside left verification area */}
      <div
        style={{
          position: 'absolute',
          left: `calc(${cfg.qr.centerX} - (${cfg.qr.size} / 2))`,
          top: cfg.qr.top,
          width: cfg.qr.size,
          height: cfg.qr.size,
          overflow: 'hidden',
          borderRadius: '0.08cm',
        }}
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR verification for ${data.member_id}`}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', backgroundColor: '#F9F4ED' }} />
        )}
      </div>

      {/* 2. MEMBER ID SUFFIX IN VERIFICATION AREA */}
      <div
        style={{
          position: 'absolute',
          left: cfg.verify_member_id.left,
          top: cfg.verify_member_id.midY,
          transform: 'translateY(-50%)',
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.verify_member_id.size,
          fontWeight: cfg.verify_member_id.weight,
          color: cfg.verify_member_id.color,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {data.member_id}
      </div>

      {/* 3. MEMBER ID VALUE — right of "Member ID :" */}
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

      {/* 4. MEMBERSHIP LEVEL BADGE — right of "Membership Level :" */}
      <div
        style={{
          position: 'absolute',
          left: cfg.membership_level.left,
          top: cfg.membership_level.midY,
          transform: 'translateY(-50%)',
          maxWidth: cfg.membership_level.maxWidth,
          padding: `${cfg.membership_level.paddingY} ${cfg.membership_level.paddingX}`,
          borderRadius: cfg.membership_level.radius,
          background: badgeStyle.background,
          color: badgeStyle.color,
          border: badgeStyle.border,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.membership_level.size,
          fontWeight: cfg.membership_level.weight,
          lineHeight: 1.05,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {data.membership_level}
      </div>

      {/* 5. ISSUE DATE — right of "Issue Date :" */}
      <div
        style={{
          position: 'absolute',
          left: cfg.issue_date.left,
          top: cfg.issue_date.midY,
          transform: 'translateY(-50%)',
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontSize: cfg.issue_date.size,
          fontWeight: cfg.issue_date.weight,
          color: cfg.issue_date.color,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {data.issue_date}
      </div>

      {/* 6. STATUS — ivory mask over baked "Active", then dynamic colored status */}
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
