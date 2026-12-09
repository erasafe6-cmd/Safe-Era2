import { getStickerAsset } from '../services/stickerAssetService';
import type { SafetySkillDefinition } from '../data/safetySkillsRegistry';

interface SafetySkillStickerViewProps {
  skill: SafetySkillDefinition;
  issueYear?: string;
  statusLabel?: 'TRAINED' | 'COMPLETED';
  verifyCode?: string;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  locked?: boolean;
}

/**
 * Renders the official uploaded safety sticker image asset only.
 * No generated sticker graphics or SVG badges.
 */
export function SafetySkillStickerView({
  skill,
  size = 'md',
  onClick,
  locked = false,
}: SafetySkillStickerViewProps) {
  const sizeClasses =
    size === 'sm'
      ? 'w-20 h-20 sm:w-24 sm:h-24'
      : size === 'lg'
        ? 'w-44 h-44 sm:w-52 sm:h-52'
        : 'w-28 h-28 sm:w-32 sm:h-32';

  const assetSrc = skill.assetPath || getStickerAsset(skill.key || skill.id);

  return (
    <div
      onClick={onClick}
      className={`relative rounded-full overflow-hidden select-none shadow-md transition-transform duration-200 shrink-0 ${
        onClick ? 'cursor-pointer hover:scale-105' : ''
      } ${sizeClasses}`}
      title={skill.skillName}
    >
      <img
        src={assetSrc}
        alt={skill.skillName}
        className={`w-full h-full object-cover object-center scale-[1.06] block ${
          locked ? 'grayscale opacity-50' : ''
        }`}
      />
    </div>
  );
}
