import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Shield,
  Flame,
  ArrowUpFromLine,
  Anchor,
  Zap,
  Lock,
  Leaf,
  Award,
  CheckCircle2,
} from 'lucide-react';
import type { SafetySkillDefinition } from '../data/safetySkillsRegistry';

interface SafetySkillStickerViewProps {
  skill: SafetySkillDefinition;
  issueYear?: string;
  statusLabel?: 'TRAINED' | 'COMPLETED';
  verifyCode?: string;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

export function SafetySkillStickerView({
  skill,
  issueYear = '2026',
  statusLabel = 'COMPLETED',
  verifyCode = 'SE-SKILL-821',
  size = 'md',
  onClick,
}: SafetySkillStickerViewProps) {
  const [qrUrl, setQrUrl] = useState<string>('');

  const verifyLink = `https://verify.safe-era.com/skill/${verifyCode}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verifyLink, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: skill.categoryCode === 'HRO' ? '#C89B3C' : '#0B5D4B',
        light: '#FCFBF7',
      },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [verifyLink, skill.categoryCode]);

  const sizeClasses =
    size === 'sm'
      ? 'w-36 h-36 text-[10px]'
      : size === 'lg'
        ? 'w-72 h-72 text-sm'
        : 'w-52 h-52 text-xs';

  const isHex = skill.shape === 'hexagonal';

  const renderIcon = () => {
    switch (skill.categoryCode) {
      case 'FS':
        return <Flame className="w-5 h-5" />;
      case 'CS':
        return <ArrowUpFromLine className="w-5 h-5" />;
      case 'LR':
        return <Anchor className="w-5 h-5" />;
      case 'ES':
        return <Zap className="w-5 h-5" />;
      case 'CSE':
        return <Lock className="w-5 h-5" />;
      case 'HE':
        return <Leaf className="w-5 h-5" />;
      case 'HRO':
        return <Award className="w-5 h-5 text-[#C89B3C]" />;
      default:
        return <Shield className="w-5 h-5" />;
    }
  };

  return (
    <div
      onClick={onClick}
      className={`relative flex flex-col items-center justify-between p-3.5 select-none shadow-md transition-transform duration-200 ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      } ${sizeClasses} ${
        isHex ? 'rounded-2xl' : 'rounded-full'
      }`}
      style={{
        backgroundColor: skill.colorHex,
        border: `4px solid ${skill.accentHex}`,
        color: skill.textColor,
      }}
    >
      {/* Top Archival Header */}
      <div className="flex items-center justify-between w-full px-2 pt-1">
        <div className="flex items-center gap-1">
          <img
            src="/assets/aistudio/logo_b3db4c48.png"
            alt="Safe Era"
            referrerPolicy="no-referrer"
            className="w-5 h-5 object-contain"
          />
          <span className="text-[9px] font-extrabold tracking-widest uppercase opacity-90">
            SAFE ERA
          </span>
        </div>
        <span
          className="px-1.5 py-0.5 rounded text-[8px] font-mono font-extrabold uppercase tracking-wider"
          style={{ backgroundColor: skill.accentHex, color: skill.colorHex }}
        >
          {skill.code}
        </span>
      </div>

      {/* Center Icon & Skill Name */}
      <div className="flex flex-col items-center text-center my-auto space-y-1 px-2">
        <div className="p-1.5 rounded-full bg-white/10 border border-white/20">
          {renderIcon()}
        </div>
        <div className="font-extrabold tracking-tight leading-tight px-1 line-clamp-2">
          {skill.skillName}
        </div>
        <div
          className="text-[9px] font-extrabold tracking-widest px-2 py-0.5 rounded-full border border-white/30 uppercase"
          style={{ backgroundColor: 'rgba(0,0,0,0.25)' }}
        >
          {statusLabel}
        </div>
      </div>

      {/* Bottom QR Code & Metadata Bar */}
      <div className="flex items-center justify-between w-full px-2 pb-1 pt-1 border-t border-white/20 text-[8px] font-mono">
        <div className="space-y-0.5 text-left">
          <div className="font-bold uppercase tracking-wider">{skill.categoryNameEnglish}</div>
          <div className="opacity-80">Year: {issueYear}</div>
        </div>

        <div className="w-8 h-8 bg-white rounded p-0.5 border border-white/40 flex items-center justify-center shrink-0">
          {qrUrl ? (
            <img src={qrUrl} alt="QR" className="w-full h-full object-contain" />
          ) : (
            <span className="text-[6px]">QR</span>
          )}
        </div>
      </div>
    </div>
  );
}
