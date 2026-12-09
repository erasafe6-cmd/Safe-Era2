import React, { useRef, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { IDCARD_BACK_CONFIG } from '../config/idcard.config';
import '../styles/memberCard.css';

export default function MemberCardBack({
  member,
  scale,
  fitContainer = true,
  cardRef,
}) {
  const containerRef = useRef(null);
  const [autoScale, setAutoScale] = useState(1.4);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const CM_TO_PX = 96 / 2.54;
  const CARD_PX_W = 9 * CM_TO_PX;
  const CARD_PX_H = 6 * CM_TO_PX;

  const memberId = member?.memberId || member?.member_id || '';
  const membershipLevel = member?.membershipLevel || member?.membership_level || 'Certified Professional';
  const issueDate = member?.issueDate || member?.issue_date || '07 December 2026';
  const status = member?.status || 'Active';

  const qrTargetUrl = memberId
    ? `https://safe-era.com/member/${encodeURIComponent(String(memberId).trim())}`
    : 'https://safe-era.com/member';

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
      .catch((err) => {
        console.error('Failed to generate QR code:', err);
      });
    return () => {
      active = false;
    };
  }, [qrTargetUrl]);

  useEffect(() => {
    if (!fitContainer || !containerRef.current) return;
    const el = containerRef.current;
    const update = () => {
      const availableW = el.clientWidth;
      if (availableW > 0) {
        setAutoScale(Math.min(1.8, availableW / CARD_PX_W));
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
  }, [fitContainer, CARD_PX_W]);

  const effectiveScale = scale !== undefined ? scale : (fitContainer ? autoScale : 1);
  const cfg = IDCARD_BACK_CONFIG.fields;

  // Resolve status color
  const statusNormalized = String(status).trim().toLowerCase();
  const statusColor =
    statusNormalized === 'suspended'
      ? cfg.status.suspendedColor
      : statusNormalized === 'inactive'
      ? cfg.status.inactiveColor
      : cfg.status.activeColor;

  // Resolve badge styling
  const levelNormalized = String(membershipLevel).trim().toLowerCase();
  const badgeClass = levelNormalized.includes('expert')
    ? 'expert'
    : levelNormalized.includes('certified') || levelNormalized.includes('professional')
    ? 'certified'
    : 'learner';

  const cardNode = (
    <div
      ref={cardRef}
      id="safe-era-member-card-back"
      className="member-card-root"
      dir="ltr"
      style={{
        backgroundImage: `url('${IDCARD_BACK_CONFIG.background}')`,
        backgroundColor: '#F9F4ED',
        transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
        transformOrigin: 'top left',
      }}
    >
      {/* 1. Dynamic QR Code inside designated area */}
      <div
        style={{
          position: 'absolute',
          left: `calc(${cfg.qr.centerX} - (${cfg.qr.size} / 2))`,
          top: cfg.qr.top,
          width: cfg.qr.size,
          height: cfg.qr.size,
          borderRadius: '0.08cm',
          overflow: 'hidden',
        }}
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR verification for ${memberId}`}
            style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', backgroundColor: '#F9F4ED' }} />
        )}
      </div>

      {/* 2. Suffix after verify.safe-era.com/ */}
      <div
        style={{
          position: 'absolute',
          left: cfg.verify_member_id.left,
          top: cfg.verify_member_id.midY,
          transform: 'translateY(-50%)',
          color: cfg.verify_member_id.color,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontWeight: cfg.verify_member_id.weight,
          fontSize: cfg.verify_member_id.size,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {memberId}
      </div>

      {/* 3. Member ID Value */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_id.left,
          top: cfg.member_id.midY,
          transform: 'translateY(-50%)',
          color: cfg.member_id.color,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontWeight: cfg.member_id.weight,
          fontSize: cfg.member_id.size,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {memberId}
      </div>

      {/* 4. Membership Level Badge */}
      <div
        style={{
          position: 'absolute',
          left: cfg.membership_level.left,
          top: cfg.membership_level.midY,
          transform: 'translateY(-50%)',
          maxWidth: cfg.membership_level.maxWidth,
        }}
      >
        <span
          className={`card-level-badge ${badgeClass}`}
          style={{
            padding: `${cfg.membership_level.paddingY} ${cfg.membership_level.paddingX}`,
            fontSize: cfg.membership_level.size,
          }}
        >
          {membershipLevel}
        </span>
      </div>

      {/* 5. Issue Date */}
      <div
        style={{
          position: 'absolute',
          left: cfg.issue_date.left,
          top: cfg.issue_date.midY,
          transform: 'translateY(-50%)',
          color: cfg.issue_date.color,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontWeight: cfg.issue_date.weight,
          fontSize: cfg.issue_date.size,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {issueDate}
      </div>

      {/* 6. Status Mask + Colored Text */}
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
          color: statusColor,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontWeight: cfg.status.weight,
          fontSize: cfg.status.size,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {status}
      </div>
    </div>
  );

  if (fitContainer) {
    return (
      <div
        ref={containerRef}
        className="w-full flex justify-center overflow-hidden"
        style={{ height: `${Math.round(CARD_PX_H * effectiveScale)}px` }}
      >
        <div
          style={{
            width: `${Math.round(CARD_PX_W * effectiveScale)}px`,
            height: `${Math.round(CARD_PX_H * effectiveScale)}px`,
            position: 'relative',
          }}
        >
          {cardNode}
        </div>
      </div>
    );
  }

  return cardNode;
}
