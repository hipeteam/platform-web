import { Box, Typography } from '@mui/material';
import type { ElementType } from '../types';

interface CreatureBattleSpriteProps {
  name: string;
  speciesId?: string;
  element: ElementType;
  isOpponent?: boolean;
  state: 'idle' | 'attacking' | 'hurt' | 'victory' | 'fainted';
  floatingText?: { text: string; isCrit?: boolean; id: number } | null;
}

const ELEMENT_COLORS: Record<string, { aura: string; border: string; glow: string }> = {
  fire: { aura: 'rgba(239, 68, 68, 0.45)', border: '#ef4444', glow: 'rgba(249, 115, 22, 0.6)' },
  water: { aura: 'rgba(56, 189, 248, 0.45)', border: '#38bdf8', glow: 'rgba(14, 165, 233, 0.6)' },
  earth: { aura: 'rgba(234, 179, 8, 0.45)', border: '#eab308', glow: 'rgba(161, 98, 7, 0.6)' },
  lightning: { aura: 'rgba(168, 85, 247, 0.5)', border: '#a855f7', glow: 'rgba(234, 179, 8, 0.7)' },
  ice: { aura: 'rgba(147, 197, 253, 0.5)', border: '#93c5fd', glow: 'rgba(186, 230, 253, 0.7)' },
  nature: { aura: 'rgba(34, 197, 94, 0.45)', border: '#22c55e', glow: 'rgba(21, 128, 61, 0.6)' },
  wood: { aura: 'rgba(34, 197, 94, 0.45)', border: '#22c55e', glow: 'rgba(21, 128, 61, 0.6)' },
  metal: { aura: 'rgba(148, 163, 184, 0.45)', border: '#94a3b8', glow: 'rgba(203, 213, 225, 0.6)' },
  dark: { aura: 'rgba(107, 114, 128, 0.55)', border: '#4b5563', glow: 'rgba(17, 24, 39, 0.8)' },
  light: { aura: 'rgba(253, 224, 71, 0.5)', border: '#fde047', glow: 'rgba(254, 240, 138, 0.8)' },
};

// Distinct stylized SVG avatars for the main battle species
const getSpeciesIllustration = (speciesId: string = '', element: ElementType = 'fire') => {
  const norm = speciesId.toLowerCase();

  if (norm.includes('wolf') || norm.includes('ember')) {
    return {
      emoji: '🐺',
      auraEmoji: '🔥',
      badge: 'Sói Hỏa Diễm',
      bgGrad: 'radial-gradient(circle, #f97316 0%, #dc2626 70%, #7f1d1d 100%)',
    };
  }
  if (norm.includes('golem') || norm.includes('terra')) {
    return {
      emoji: '🗿',
      auraEmoji: '🪨',
      badge: 'Khổng Lồ Đá',
      bgGrad: 'radial-gradient(circle, #eab308 0%, #854d0e 70%, #451a03 100%)',
    };
  }
  if (norm.includes('hawk') || norm.includes('storm')) {
    return {
      emoji: '🦅',
      auraEmoji: '⚡',
      badge: 'Lôi Điểu',
      bgGrad: 'radial-gradient(circle, #a855f7 0%, #6b21a8 70%, #3b0764 100%)',
    };
  }
  if (norm.includes('turtle') || norm.includes('aqua')) {
    return {
      emoji: '🐢',
      auraEmoji: '🌊',
      badge: 'Thủy Giáp Long',
      bgGrad: 'radial-gradient(circle, #38bdf8 0%, #0284c7 70%, #082f49 100%)',
    };
  }
  if (norm.includes('fox') || norm.includes('frost')) {
    return {
      emoji: '🦊',
      auraEmoji: '❄️',
      badge: 'Cửu Vĩ Băng',
      bgGrad: 'radial-gradient(circle, #93c5fd 0%, #3b82f6 70%, #172554 100%)',
    };
  }

  // Fallbacks by element
  switch (element) {
    case 'fire':
      return { emoji: '🦁', auraEmoji: '🔥', badge: 'Linh Thú Hỏa', bgGrad: 'radial-gradient(circle, #f97316 0%, #dc2626 100%)' };
    case 'water':
      return { emoji: '🐬', auraEmoji: '🌊', badge: 'Linh Thú Thủy', bgGrad: 'radial-gradient(circle, #38bdf8 0%, #0369a1 100%)' };
    case 'lightning':
      return { emoji: '🐅', auraEmoji: '⚡', badge: 'Linh Thú Lôi', bgGrad: 'radial-gradient(circle, #c084fc 0%, #7e22ce 100%)' };
    case 'earth':
      return { emoji: '🦏', auraEmoji: '🪨', badge: 'Linh Thú Thổ', bgGrad: 'radial-gradient(circle, #ca8a04 0%, #713f12 100%)' };
    case 'nature':
    case 'wood':
      return { emoji: '🦌', auraEmoji: '🌿', badge: 'Linh Thú Mộc', bgGrad: 'radial-gradient(circle, #4ade80 0%, #15803d 100%)' };
    default:
      return { emoji: '🐉', auraEmoji: '✨', badge: 'Linh Thú', bgGrad: 'radial-gradient(circle, #818cf8 0%, #3730a3 100%)' };
  }
};

export const CreatureBattleSprite: React.FC<CreatureBattleSpriteProps> = ({
  name,
  speciesId = '',
  element,
  isOpponent = false,
  state,
  floatingText,
}) => {
  const elemMeta = ELEMENT_COLORS[element.toLowerCase()] || ELEMENT_COLORS.fire;
  const info = getSpeciesIllustration(speciesId, element);

  // Animations per state
  let transform = 'translateY(0) scale(1)';
  let filter = `drop-shadow(0 0 16px ${elemMeta.aura})`;

  if (state === 'idle') {
    transform = 'translateY(0)';
  } else if (state === 'attacking') {
    // Dash diagonally towards opponent
    transform = isOpponent
      ? 'translate(-90px, 50px) scale(1.2)'
      : 'translate(90px, -50px) scale(1.2)';
    filter = `drop-shadow(0 0 28px ${elemMeta.glow})`;
  } else if (state === 'hurt') {
    transform = isOpponent ? 'translate(20px, -15px)' : 'translate(-20px, 15px)';
    filter = 'drop-shadow(0 0 25px rgba(239, 68, 68, 0.9)) brightness(1.6) sepia(1) saturate(5) hue-rotate(-50deg)';
  } else if (state === 'fainted') {
    transform = 'translateY(25px) rotate(45deg) scale(0.8)';
    filter = 'grayscale(1) opacity(0.5)';
  }

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        userSelect: 'none',
        zIndex: state === 'attacking' ? 10 : 2,
      }}
    >
      {/* Floating Damage / Combat Text */}
      {floatingText && (
        <Box
          key={floatingText.id}
          sx={{
            position: 'absolute',
            top: -45,
            fontWeight: 900,
            fontSize: floatingText.isCrit ? '1.8rem' : '1.4rem',
            color: floatingText.isCrit ? '#facc15' : floatingText.text.startsWith('+') ? '#4ade80' : '#ef4444',
            textShadow: '0 2px 10px rgba(0,0,0,0.9), 0 0 15px rgba(255,255,255,0.4)',
            letterSpacing: '0.04em',
            animation: 'floatingDamage 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
            zIndex: 20,
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
            '@keyframes floatingDamage': {
              '0%': { transform: 'translateY(15px) scale(0.5)', opacity: 0 },
              '30%': { transform: 'translateY(-15px) scale(1.25)', opacity: 1 },
              '80%': { transform: 'translateY(-35px) scale(1)', opacity: 0.9 },
              '100%': { transform: 'translateY(-50px) scale(0.9)', opacity: 0 },
            },
          }}
        >
          {floatingText.text}
        </Box>
      )}

      {/* Creature Avatar Frame with Breathing Idle Motion */}
      <Box
        sx={{
          position: 'relative',
          width: { xs: 90, sm: 110, md: 120 },
          height: { xs: 90, sm: 110, md: 120 },
          borderRadius: '50%',
          p: 0.8,
          background: info.bgGrad,
          border: `3px solid ${elemMeta.border}`,
          boxShadow: `0 0 20px ${elemMeta.aura}, inset 0 0 15px rgba(255,255,255,0.3)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
          transform,
          filter,
          animation: state === 'idle' ? 'creatureIdle 2.6s ease-in-out infinite' : 'none',
          '@keyframes creatureIdle': {
            '0%, 100%': { transform: 'translateY(0) scale(1)' },
            '50%': { transform: 'translateY(-6px) scale(1.03)' },
          },
        }}
      >
        {/* Elemental Aura Orbiting Particle */}
        <Box
          sx={{
            position: 'absolute',
            top: -6,
            right: -6,
            fontSize: '1.2rem',
            animation: 'auraSpin 3s linear infinite',
            '@keyframes auraSpin': {
              '0%': { transform: 'rotate(0deg) translateY(-2px)' },
              '50%': { transform: 'rotate(180deg) translateY(2px)' },
              '100%': { transform: 'rotate(360deg) translateY(-2px)' },
            },
          }}
        >
          {info.auraEmoji}
        </Box>

        {/* Character Emoji Sprite */}
        <Typography
          sx={{
            fontSize: { xs: '3.2rem', sm: '3.8rem', md: '4.2rem' },
            lineHeight: 1,
            transform: isOpponent ? 'scaleX(-1)' : 'none', // Face each other
            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.4))',
          }}
        >
          {info.emoji}
        </Typography>
      </Box>

      {/* Shadow on Battlefield Ground */}
      <Box
        sx={{
          width: { xs: 70, sm: 90 },
          height: 14,
          borderRadius: '50%',
          bgcolor: 'rgba(0, 0, 0, 0.45)',
          filter: 'blur(3px)',
          mt: 0.6,
          transition: 'all 0.35s ease',
          transform: state === 'attacking' ? 'scale(0.6)' : 'scale(1)',
        }}
      />

      {/* Dynamic Nameplate */}
      <Box
        sx={{
          mt: 0.4,
          px: 1,
          py: 0.15,
          borderRadius: '8px',
          bgcolor: 'rgba(15, 23, 42, 0.75)',
          border: `1px solid ${elemMeta.border}`,
          backdropFilter: 'blur(4px)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
        }}
      >
        <Typography variant="caption" sx={{ fontSize: '0.68rem', fontWeight: 800, color: '#ffffff' }}>
          {name}
        </Typography>
      </Box>
    </Box>
  );
};
