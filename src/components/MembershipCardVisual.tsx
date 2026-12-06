import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, RefreshCw, ShieldCheck, User as UserIcon } from 'lucide-react';
import type { MembershipCardData, MembershipTierId } from '../types/platform';

interface MembershipCardVisualProps {
  data: MembershipCardData;
  side?: 'front' | 'back';
  onSideChange?: (nextSide: 'front' | 'back') => void;
  showFlipToggle?: boolean;
  compact?: boolean;
}

function getBadgeStyle(tierId: MembershipTierId): {
  className: string;
  style?: React.CSSProperties;
} {
  if (tierId === 'safety_learner') {
    return {
      className: 'bg-[#0B5D4B] text-white border border-[#C89B3C]',
    };
  }
  if (tierId === 'certified_professional') {
    return {
      className: 'text-[#111827] border border-[#0B5D4B]',
      style: {
        background: 'linear-gradient(135deg, #E8CA74 0%, #C89B3C 50%, #DFB85A 100%)',
      },
    };
  }
  return {
    className: 'bg-[#111827] text-[#F3DF99] border border-[#C89B3C]',
  };
}

function CompactGoldSeal() {
  return (
    <div
      className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center shadow-sm border border-[#9A7422] shrink-0"
      style={{
        background: 'linear-gradient(135deg, #F3DF99 0%, #C89B3C 45%, #8C661A 100%)',
      }}
    >
      <div className="w-[82%] h-[82%] rounded-full bg-[#0B5D4B] border border-[#F3DF99] flex items-center justify-center p-0.5">
        <div
          className="w-full h-full rounded-full border border-[#FCFBF7] flex flex-col items-center justify-center text-center"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #F8E9B0 0%, #C89B3C 62%, #9A7422 100%)',
          }}
        >
          <span className="text-[4.5px] sm:text-[5px] font-extrabold text-[#0B5D4B] leading-none">
            SAFE ERA
          </span>
          <span className="text-[4px] sm:text-[4.5px] font-bold text-[#111827] leading-tight mt-0.5">
            VERIFIED
          </span>
        </div>
      </div>
    </div>
  );
}

function CardEngineeringWatermark() {
  return (
    <>
      <svg
        viewBox="0 0 856 540"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <g
          stroke="#0B5D4B"
          strokeWidth="1"
          fill="none"
          opacity="0.042"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="56" y="120" width="16" height="352" />
          <path d="M56 130 L72 148 M72 130 L56 148 M56 164 L72 182 M72 164 L56 182 M56 198 L72 216 M72 198 L56 216" />
          <path d="M26 120 L182 120 L182 110 L64 98 L26 120" />
          <path d="M64 82 L32 120 M64 82 L152 116 M154 120 L154 180" />
        </g>
        <g stroke="#C89B3C" strokeWidth="1" fill="none" opacity="0.048">
          <path d="M695 135 V470 M725 135 V470 M755 135 V470 M785 135 V470" />
          <path d="M695 180 H785 M695 235 H785 M695 290 H785 M695 345 H785" />
        </g>
        <g stroke="#0B5D4B" strokeWidth="1" fill="none" opacity="0.042">
          <path d="M718 106 A28 28 0 0 1 774 106" />
          <ellipse cx="746" cy="108" rx="36" ry="5.5" />
        </g>
      </svg>
      <img
        src="/assets/aistudio/logo_b3db4c48.png"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[36%] max-w-[230px] aspect-square object-contain opacity-[0.04]"
      />
    </>
  );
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

  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(data.verifyUrl, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0B5D4B', light: '#FCFBF7' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [data.verifyUrl]);

  const badgeVisual = getBadgeStyle(data.tierId);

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

      {/* Landscape Membership Card Container */}
      <div
        dir="ltr"
        className={`membership-ivory-card font-cert-sans w-full ${
          compact ? 'max-w-[660px]' : 'max-w-[780px]'
        } aspect-[85.6/54] bg-[#FCFBF7] text-[#111827] relative overflow-hidden rounded-xl shadow-xl select-none p-2 sm:p-2.5`}
        style={{
          background: 'radial-gradient(circle at 50% 48%, #FDFCF8 0%, #FCFBF7 66%, #F5F0E3 100%)',
        }}
      >
        <CardEngineeringWatermark />

        {/* Double Institutional Border: Dark Green (#0B5D4B) + Gold (#C89B3C) */}
        <div className="relative z-10 w-full h-full border-[3.5px] sm:border-[4px] border-[#0B5D4B] rounded-lg p-[3px]">
          <div className="w-full h-full border border-[#0B5D4B] rounded-[5px] p-[2px]">
            <div className="relative w-full h-full border-[1.5px] border-[#C89B3C] rounded-[4px] px-3 sm:px-5 py-2.5 sm:py-3.5 flex flex-col justify-between">
              {/* Corner Geometric Brackets */}
              <span className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-[1.5px] border-l-[1.5px] border-[#0B5D4B]" />
              <span className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-[1.5px] border-r-[1.5px] border-[#0B5D4B]" />
              <span className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-[1.5px] border-l-[1.5px] border-[#0B5D4B]" />
              <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-[1.5px] border-r-[1.5px] border-[#0B5D4B]" />

              {activeSide === 'front' ? (
                <>
                  {/* FRONT SLIM HEADER */}
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#C89B3C]/65">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src="/assets/aistudio/logo_b3db4c48.png"
                        alt="Safe Era Logo"
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 sm:w-9 sm:h-9 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] sm:text-xs font-extrabold tracking-[0.22em] text-[#0B5D4B] leading-none">
                          SAFE ERA
                        </div>
                        <div className="text-[6px] sm:text-[7.5px] font-bold tracking-[0.14em] text-[#111827] uppercase mt-0.5 truncate">
                          OCCUPATIONAL SAFETY &amp; HEALTH ACADEMY
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[7.5px] sm:text-[10px] font-extrabold tracking-[0.1em] text-[#0B5D4B] uppercase leading-none">
                        PROFESSIONAL MEMBERSHIP CARD
                      </div>
                      <div className="text-[6px] sm:text-[7.5px] font-bold tracking-[0.16em] text-[#C89B3C] uppercase mt-0.5">
                        A SAFER TOMORROW TOGETHER
                      </div>
                    </div>
                  </div>

                  {/* FRONT MAIN 3-COLUMN BODY */}
                  <div className="grid grid-cols-12 gap-2.5 sm:gap-4 items-center my-auto py-1">
                    {/* LEFT: Gold-Framed Photo + Dynamic Membership Badge */}
                    <div className="col-span-3 flex flex-col items-center gap-1.5">
                      <div className="w-full max-w-[116px] aspect-[292/348] rounded-lg border-2 border-[#C89B3C] p-0.5 bg-[#FCFBF7] shadow-xs">
                        <div className="w-full h-full rounded-[6px] border border-[#0B5D4B]/70 bg-[#EEF2F0] overflow-hidden flex items-center justify-center">
                          {data.photoUrl ? (
                            <img
                              src={data.photoUrl}
                              alt={data.memberFullName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-[#0B5D4B]/45 p-1">
                              <UserIcon className="w-8 h-8 sm:w-10 sm:h-10" />
                              <span className="text-[6px] font-bold uppercase tracking-wider mt-0.5">
                                MEMBER PHOTO
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div
                        className={`w-full max-w-[126px] text-center py-1 px-1.5 rounded-md text-[6.5px] sm:text-[8px] font-extrabold tracking-[0.06em] uppercase shadow-2xs truncate ${badgeVisual.className}`}
                        style={badgeVisual.style}
                      >
                        {data.tierBadgeText}
                      </div>
                    </div>

                    {/* CENTER: Member Name (Largest) + Membership Level, ID, Since, Status */}
                    <div className="col-span-6 space-y-1.5 sm:space-y-2 text-left min-w-0">
                      <div>
                        <div className="text-[6.5px] sm:text-[8px] font-bold tracking-[0.16em] text-[#0B5D4B] uppercase">
                          OFFICIAL ACADEMY MEMBER
                        </div>
                        <div className="font-cert-serif font-bold text-base sm:text-[23px] leading-tight text-[#111827] mt-0.5 break-words">
                          {data.memberFullName}
                        </div>
                        <div className="w-4/5 h-[1.5px] bg-[#C89B3C] mt-1" />
                      </div>

                      <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5 pt-0.5">
                        <div className="min-w-0">
                          <div className="text-[6px] sm:text-[7px] font-bold tracking-wider text-slate-500 uppercase">
                            Membership Level
                          </div>
                          <div className="text-[9px] sm:text-[12px] font-extrabold text-[#0B5D4B] leading-tight truncate">
                            {data.tierLabel}
                          </div>
                          <div className="text-[6px] sm:text-[7.5px] font-medium text-slate-600 truncate">
                            {data.tierDescription}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <div className="text-[6px] sm:text-[7px] font-bold tracking-wider text-slate-500 uppercase">
                            Member ID
                          </div>
                          <div className="font-mono-num text-[9.5px] sm:text-[13px] font-bold text-[#111827] leading-tight">
                            {data.memberId}
                          </div>
                        </div>

                        <div className="pt-1 border-t border-[#C89B3C]/35">
                          <div className="text-[6px] sm:text-[7px] font-bold tracking-wider text-slate-500 uppercase">
                            Member Since
                          </div>
                          <div className="font-mono-num text-[9px] sm:text-[12px] font-bold text-[#111827]">
                            {data.memberSinceYear}
                          </div>
                        </div>

                        <div className="pt-1 border-t border-[#C89B3C]/35">
                          <div className="text-[6px] sm:text-[7px] font-bold tracking-wider text-slate-500 uppercase">
                            Membership Status
                          </div>
                          <div className="text-[8.5px] sm:text-[11px] font-extrabold text-[#0B5D4B] flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 inline-block" />
                            <span>Status: {data.status}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT: Verification Area (QR + Seal + Verification URL) */}
                    <div className="col-span-3 rounded-lg border border-[#C89B3C]/55 bg-[#0B5D4B]/[0.03] p-1.5 sm:p-2 flex flex-col items-center justify-between text-center gap-1">
                      <div className="text-[6px] sm:text-[7.5px] font-extrabold tracking-wider text-[#0B5D4B] uppercase">
                        SAFE ERA VERIFIED
                      </div>

                      <div className="w-14 h-14 sm:w-20 sm:h-20 rounded border border-[#C89B3C] bg-[#FCFBF7] p-0.5 flex items-center justify-center">
                        {qrDataUrl ? (
                          <img
                            src={qrDataUrl}
                            alt={`Verify ${data.memberId}`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-[7px] font-mono text-slate-400">QR</span>
                        )}
                      </div>

                      <div className="text-[5.8px] sm:text-[7px] font-bold text-[#111827] flex items-center gap-0.5">
                        <ShieldCheck className="w-2.5 h-2.5 text-[#0B5D4B]" />
                        <span>Active · Verified</span>
                      </div>

                      <CompactGoldSeal />

                      <div className="font-mono-num text-[5.2px] sm:text-[6.5px] font-bold text-[#0B5D4B] truncate max-w-full">
                        verify.safe-era.com/member/{data.memberId}
                      </div>
                    </div>
                  </div>

                  {/* FRONT FOOTER */}
                  <div className="border-t border-[#C89B3C]/55 pt-1 text-center text-[6px] sm:text-[8px] font-bold tracking-[0.2em] text-[#0B5D4B] uppercase">
                    SAFER PEOPLE &bull; STRONGER BUSINESSES &bull; BRIGHTER TOMORROWS
                  </div>
                </>
              ) : (
                <>
                  {/* BACK SLIM HEADER */}
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#C89B3C]/65">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src="/assets/aistudio/logo_b3db4c48.png"
                        alt="Safe Era Logo"
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 sm:w-8 sm:h-8 object-contain shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[9.5px] sm:text-xs font-extrabold tracking-[0.2em] text-[#0B5D4B] leading-none">
                          SAFE ERA
                        </div>
                        <div className="text-[5.5px] sm:text-[7px] font-bold tracking-[0.12em] text-[#111827] uppercase mt-0.5 truncate">
                          OCCUPATIONAL SAFETY &amp; HEALTH ACADEMY
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[7.5px] sm:text-[10px] font-extrabold tracking-[0.12em] text-[#0B5D4B] uppercase leading-none">
                        MEMBER VERIFICATION
                      </div>
                      <div className="text-[5.5px] sm:text-[7px] font-bold tracking-[0.14em] text-[#C89B3C] uppercase mt-0.5">
                        OFFICIAL ACADEMY CREDENTIAL REVERSE
                      </div>
                    </div>
                  </div>

                  {/* BACK VERIFICATION STATEMENT */}
                  <p className="text-center text-[6.5px] sm:text-[8.5px] font-semibold text-slate-700 leading-snug max-w-xl mx-auto px-2">
                    This card certifies that the holder is an active member of Safe Era Occupational
                    Safety &amp; Health Academy. Membership status can be verified instantly using the
                    QR code or verification portal.
                  </p>

                  {/* BACK 3-COLUMN BODY */}
                  <div className="grid grid-cols-12 gap-2 sm:gap-3 items-stretch my-auto">
                    {/* Col 1: Large Verification QR + Seal */}
                    <div className="col-span-4 rounded-lg border border-[#C89B3C]/55 bg-[#0B5D4B]/[0.03] p-2 flex flex-col items-center justify-between text-center gap-1">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded border border-[#C89B3C] bg-[#FCFBF7] p-1 flex items-center justify-center">
                        {qrDataUrl ? (
                          <img
                            src={qrDataUrl}
                            alt={`Member Verification QR ${data.memberId}`}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-[8px] font-mono text-slate-400">QR</span>
                        )}
                      </div>
                      <div className="font-mono-num text-[5.5px] sm:text-[7px] font-bold text-[#0B5D4B] break-all leading-tight">
                        verify.safe-era.com/member/{data.memberId}
                      </div>
                      <CompactGoldSeal />
                    </div>

                    {/* Col 2: Member Information Block */}
                    <div className="col-span-4 rounded-lg border border-[#0B5D4B]/20 bg-white/55 p-2 flex flex-col justify-between text-left">
                      <div className="text-[6.5px] sm:text-[8px] font-extrabold text-[#0B5D4B] border-b border-[#C89B3C]/60 pb-1 uppercase tracking-wider">
                        Member Information
                      </div>
                      <div className="space-y-1 py-1">
                        <div>
                          <div className="text-[5.5px] sm:text-[6.5px] font-bold text-slate-500 uppercase">
                            Member ID
                          </div>
                          <div className="font-mono-num text-[7.5px] sm:text-[9.5px] font-bold text-[#0B5D4B]">
                            {data.memberId}
                          </div>
                        </div>
                        <div>
                          <div className="text-[5.5px] sm:text-[6.5px] font-bold text-slate-500 uppercase">
                            Membership Level
                          </div>
                          <div className="text-[7px] sm:text-[9px] font-bold text-[#111827]">
                            {data.tierLabel}
                          </div>
                        </div>
                        <div>
                          <div className="text-[5.5px] sm:text-[6.5px] font-bold text-slate-500 uppercase">
                            Issue Date
                          </div>
                          <div className="text-[7px] sm:text-[8.5px] font-semibold text-[#111827]">
                            {data.issueDateEnglish}
                          </div>
                        </div>
                        <div>
                          <div className="text-[5.5px] sm:text-[6.5px] font-bold text-slate-500 uppercase">
                            Verification Status
                          </div>
                          <div className="text-[7px] sm:text-[8.5px] font-bold text-[#0B5D4B]">
                            {data.verificationStatus}
                          </div>
                        </div>
                        <div>
                          <div className="text-[5.5px] sm:text-[6.5px] font-bold text-slate-500 uppercase">
                            Membership Category
                          </div>
                          <div className="text-[6.5px] sm:text-[8px] font-semibold text-[#111827] leading-tight">
                            {data.tierCategoryLabel}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Col 3: Member Benefits & Level Badge */}
                    <div className="col-span-4 rounded-lg border border-[#0B5D4B]/20 bg-white/55 p-2 flex flex-col justify-between text-left">
                      <div className="text-[6.5px] sm:text-[8px] font-extrabold text-[#0B5D4B] border-b border-[#C89B3C]/60 pb-1 uppercase tracking-wider">
                        Member Benefits &amp; Access
                      </div>
                      <ul className="space-y-1 my-auto py-1">
                        {data.memberBenefits.map((b) => (
                          <li key={b} className="flex items-center gap-1 text-[6.5px] sm:text-[8px] font-bold text-[#111827]">
                            <span className="w-3 h-3 rounded-full bg-[#0B5D4B] text-white flex items-center justify-center shrink-0">
                              <Check className="w-2 h-2 stroke-[3]" />
                            </span>
                            <span className="leading-tight">{b}</span>
                          </li>
                        ))}
                      </ul>
                      <div
                        className={`w-full text-center py-1 px-1.5 rounded text-[6px] sm:text-[7.5px] font-extrabold tracking-[0.06em] uppercase ${badgeVisual.className}`}
                        style={badgeVisual.style}
                      >
                        {data.tierBadgeText}
                      </div>
                    </div>
                  </div>

                  {/* BACK SECURITY FEATURES + FOOTER */}
                  <div className="space-y-1">
                    <div className="font-mono-num text-center text-[5.5px] sm:text-[7px] font-semibold text-slate-600 tracking-wide">
                      SERIAL: {data.serialNumber} &bull; UNIQUE QR VERIFICATION &bull; SAFE ERA WATERMARK SEAL &bull; STATUS: ACTIVE
                    </div>
                    <div className="border-t border-[#C89B3C]/55 pt-1 text-center text-[6px] sm:text-[8px] font-bold tracking-[0.2em] text-[#0B5D4B] uppercase">
                      SAFER PEOPLE &bull; STRONGER BUSINESSES &bull; BRIGHTER TOMORROWS
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
