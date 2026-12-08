import React, { useRef, useEffect, useState } from 'react';
import { IDCARD_FRONT_CONFIG } from '../config/idcard.config';
import '../styles/memberCard.css';

export default function MemberCardFront({
  member,
  scale,
  fitContainer = true,
  cardRef,
}) {
  const containerRef = useRef(null);
  const [autoScale, setAutoScale] = useState(1.4);

  const CM_TO_PX = 96 / 2.54;
  const CARD_PX_W = 9 * CM_TO_PX;
  const CARD_PX_H = 6 * CM_TO_PX;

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

  const memberName = member?.memberName || member?.member_name || 'Mohamed Ali Zain Alabedin';
  const memberId = member?.memberId || member?.member_id || 'SE-000158';
  const memberSince = member?.memberSince || member?.member_since || '2026';
  const status = member?.status || 'Active';
  const membershipLevel = member?.membershipLevel || member?.membership_level || 'Certified Professional';
  const photoUrl = member?.photoUrl || member?.profilePhoto || member?.photo_url || null;

  const cfg = IDCARD_FRONT_CONFIG.fields;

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
      id="safe-era-member-card-front"
      className="member-card-root"
      dir="ltr"
      style={{
        backgroundImage: `url('${IDCARD_FRONT_CONFIG.background}')`,
        backgroundColor: '#FCFBF7',
        transform: effectiveScale !== 1 ? `scale(${effectiveScale})` : undefined,
        transformOrigin: 'top left',
      }}
    >
      {/* 1. Profile Photo — Clipped inside existing gold frame */}
      {photoUrl && (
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
        >
          <img
            src={photoUrl}
            alt={memberName}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        </div>
      )}

      {/* 2. Member Name — Centered inside the gold bar with auto font scale */}
      <div
        style={{
          position: 'absolute',
          left: `calc(${cfg.member_name.centerX} - (${cfg.member_name.width} / 2))`,
          top: `calc(${cfg.member_name.centerY} - (${cfg.member_name.height} / 2))`,
          width: cfg.member_name.width,
          height: cfg.member_name.height,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: cfg.member_name.color,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontWeight: cfg.member_name.weight,
          fontSize: memberName.length > 25 ? '5.2pt' : memberName.length > 18 ? '6.2pt' : cfg.member_name.size,
          lineHeight: 1,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          textAlign: 'center',
        }}
      >
        {memberName}
      </div>

      {/* 3. Member ID — To the right of Member ID : */}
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

      {/* 4. Member Since — To the right of Member Since : */}
      <div
        style={{
          position: 'absolute',
          left: cfg.member_since.left,
          top: cfg.member_since.midY,
          transform: 'translateY(-50%)',
          color: cfg.member_since.color,
          fontFamily: `'Inter', 'Plus Jakarta Sans', sans-serif`,
          fontWeight: cfg.member_since.weight,
          fontSize: cfg.member_since.size,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {memberSince}
      </div>

      {/* 5. Status Mask over baked "Active" and dynamic Status text */}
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

      {/* 6. Membership Level Badge in lower-right area */}
      <div
        style={{
          position: 'absolute',
          right: cfg.membership_level.right,
          top: cfg.membership_level.top,
          maxWidth: cfg.membership_level.maxWidth,
          maxHeight: cfg.membership_level.maxHeight,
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
