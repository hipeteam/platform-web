import React from 'react';
import { Box, keyframes } from '@mui/material';
import type { BeastElement, BeastRarity } from '../types/beast.types';

// Keyframe animations for rich organic motion
const breathAnim = keyframes`
  0%, 100% { transform: translateY(0px) scale(1, 1); }
  50% { transform: translateY(-6px) scale(1.02, 0.98); }
`;

const wingFlapAnim = keyframes`
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(18deg) scaleY(1.05); }
`;

const tailWhipAnim = keyframes`
  0%, 100% { transform: rotate(0deg); }
  30% { transform: rotate(12deg); }
  70% { transform: rotate(-14deg); }
`;

const auraPulseAnim = keyframes`
  0%, 100% { opacity: 0.35; transform: scale(0.95); }
  50% { opacity: 0.85; transform: scale(1.08); }
`;

const magicCircleSpin = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

export interface MythicBeastVisualProps {
  speciesId: string;
  element: BeastElement;
  stage?: 1 | 2 | 3;
  rarity?: BeastRarity;
  isShiny?: boolean;
  size?: number;
  isHurt?: boolean;
  isAttacking?: boolean;
  isFainted?: boolean;
  isOpponent?: boolean;
}

const ELEMENT_PALETTES: Record<BeastElement, { primary: string; secondary: string; glow: string; dark: string }> = {
  fire: { primary: '#f97316', secondary: '#ef4444', glow: 'rgba(239, 68, 68, 0.65)', dark: '#7f1d1d' },
  water: { primary: '#38bdf8', secondary: '#0284c7', glow: 'rgba(56, 189, 248, 0.65)', dark: '#082f49' },
  nature: { primary: '#4ade80', secondary: '#16a34a', glow: 'rgba(34, 197, 94, 0.65)', dark: '#14532d' },
  lightning: { primary: '#fde047', secondary: '#eab308', glow: 'rgba(234, 179, 8, 0.70)', dark: '#713f12' },
  earth: { primary: '#fb923c', secondary: '#d97706', glow: 'rgba(217, 119, 6, 0.65)', dark: '#451a03' },
  dark: { primary: '#c084fc', secondary: '#9333ea', glow: 'rgba(168, 85, 247, 0.75)', dark: '#3b0764' },
  light: { primary: '#fef08a', secondary: '#facc15', glow: 'rgba(254, 240, 138, 0.75)', dark: '#854d0e' },
};

export const MythicBeastVisual: React.FC<MythicBeastVisualProps> = ({
  speciesId,
  element,
  stage = 1,
  rarity = 'SSR',
  isShiny = false,
  size = 140,
  isHurt = false,
  isAttacking = false,
  isFainted = false,
  isOpponent = false,
}) => {
  const palette = ELEMENT_PALETTES[element] || ELEMENT_PALETTES.fire;
  const primaryColor = isShiny ? '#fde047' : palette.primary;
  const secondaryColor = isShiny ? '#eab308' : palette.secondary;

  // Custom Vector Illustration per Mythic Line
  const renderBeastArt = () => {
    switch (speciesId) {
      // 1. LIỆT DIỄM CHIẾN LANG (Flame Direwolf Line)
      case 'ember_lizard':
      case 'flame_raptor':
      case 'inferno_dragon':
      case 'ember_wolf':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Flame Tail */}
            <path
              d="M145 135 C175 125 185 95 170 75 C155 75 155 105 145 125"
              fill={primaryColor}
              style={{ transformOrigin: '145px 135px', animation: `${tailWhipAnim} 1.6s ease-in-out infinite` }}
            />
            {/* Blazing Mane */}
            <path d="M40 80 Q20 40 55 55 Q40 20 75 42 Q70 15 100 32 Q130 15 125 42 Q160 20 145 55 Q180 40 160 80" fill={secondaryColor} />
            <path d="M50 80 Q38 48 65 58 Q55 32 80 48 Q80 26 100 42 Q120 26 120 48 Q145 32 135 58 Q162 48 150 80" fill={primaryColor} />
            {/* Muscular Body */}
            <ellipse cx="100" cy="130" rx={stage >= 3 ? 56 : 48} ry={stage >= 3 ? 46 : 40} fill={palette.dark} />
            <ellipse cx="100" cy="135" rx="30" ry="26" fill={primaryColor} />
            {/* Head */}
            <polygon points="65,92 100,52 135,92 100,126" fill={secondaryColor} />
            {/* Horns for Stage 2 & 3 */}
            {stage >= 2 && (
              <>
                <polygon points="70,55 50,15 88,40" fill={primaryColor} />
                <polygon points="130,55 150,15 112,40" fill={primaryColor} />
              </>
            )}
            {/* Glowing Wolf Eyes */}
            <circle cx="84" cy="82" r="5" fill="#ffffff" />
            <circle cx="116" cy="82" r="5" fill="#ffffff" />
            <circle cx="84" cy="82" r="2.5" fill="#facc15" />
            <circle cx="116" cy="82" r="2.5" fill="#facc15" />
            {/* Sharp Fangs */}
            <polygon points="90,110 95,110 92,120" fill="#ffffff" />
            <polygon points="110,110 105,110 108,120" fill="#ffffff" />
          </svg>
        );

      // 2. HUYỀN VŨ THỦY QUY (Tidal Turtle / Leviathan Line)
      case 'aqua_turtle':
      case 'tidal_tortoise':
      case 'leviathan_cannon':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Heavy Shield Shell */}
            <ellipse cx="100" cy="120" rx={stage >= 3 ? 62 : 52} ry={stage >= 3 ? 50 : 42} fill="#0369a1" stroke={primaryColor} strokeWidth="4" />
            {/* Shell Hexagon Runes */}
            <polygon points="100,95 118,105 118,125 100,135 82,125 82,105" fill="#0284c7" stroke="#bae6fd" strokeWidth="2" />
            {/* Cannons on Back for Stage 3 */}
            {stage >= 2 && (
              <>
                <rect x="52" y="55" width="20" height="45" rx="5" fill="#334155" stroke={primaryColor} strokeWidth="2" />
                <rect x="128" y="55" width="20" height="45" rx="5" fill="#334155" stroke={primaryColor} strokeWidth="2" />
                <circle cx="62" cy="55" r="8" fill={primaryColor} />
                <circle cx="138" cy="55" r="8" fill={primaryColor} />
              </>
            )}
            {/* Turtle Head */}
            <ellipse cx="100" cy="80" rx="32" ry="26" fill="#0ea5e9" />
            {/* Glowing Blue Eyes */}
            <circle cx="86" cy="78" r="5" fill="#ffffff" />
            <circle cx="114" cy="78" r="5" fill="#ffffff" />
            {/* Water Whisker Fins */}
            <path d="M72 75 Q55 60 62 48" stroke={primaryColor} strokeWidth="3" strokeLinecap="round" />
            <path d="M128 75 Q145 60 138 48" stroke={primaryColor} strokeWidth="3" strokeLinecap="round" />
            {/* Paws */}
            <circle cx="55" cy="155" r="16" fill="#0284c7" />
            <circle cx="145" cy="155" r="16" fill="#0284c7" />
          </svg>
        );

      // 3. THÁI CỔ THỤ THẦN (Gaia Treant / Nature Guardian Line)
      case 'seed_sprout':
      case 'bloom_beast':
      case 'gaia_titan':
      case 'bloom_guardian':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Tree Branch Antlers */}
            <path d="M78 50 Q50 25 45 10 M50 22 Q32 25 28 35" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
            <path d="M122 50 Q150 25 155 10 M150 22 Q168 25 172 35" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />
            {/* Giant Lotus / Blossom Crown */}
            <path d="M80 50 Q100 22 120 50 Q100 40 80 50 Z" fill="#f43f5e" />
            <circle cx="100" cy="38" r="5" fill="#facc15" />
            {/* Bark Body */}
            <ellipse cx="100" cy="125" rx="55" ry="46" fill="#14532d" stroke={primaryColor} strokeWidth="3" />
            <ellipse cx="100" cy="132" rx="35" ry="30" fill="#16a34a" />
            {/* Forest Fairy Head */}
            <ellipse cx="100" cy="78" rx="34" ry="28" fill="#22c55e" />
            {/* Gentle Emerald Eyes */}
            <circle cx="86" cy="75" r="5" fill="#ffffff" />
            <circle cx="114" cy="75" r="5" fill="#ffffff" />
            <circle cx="86" cy="75" r="2.5" fill="#052e16" />
            <circle cx="114" cy="75" r="2.5" fill="#052e16" />
            {/* Vine Leaves */}
            <path d="M48 115 Q25 110 32 125 Q45 125 48 115 Z" fill={primaryColor} />
            <path d="M152 115 Q175 110 168 125 Q155 125 152 115 Z" fill={primaryColor} />
          </svg>
        );

      // 4. LÔI ĐÌNH THIÊN THÚ (Thunder God Beast Line)
      case 'spark_rodent':
      case 'thunder_monarch':
      case 'storm_hawk':
      case 'thunder_panther':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Lightning Crest Horn */}
            <polygon points="100,12 112,38 132,22 118,48 142,42 112,65" fill="#facc15" />
            {/* Lightning Plasma Wings */}
            <path
              d="M42 85 L12 50 L38 68 L15 90 L52 94"
              fill={secondaryColor}
              stroke={primaryColor}
              strokeWidth="3"
              style={{ transformOrigin: '45px 85px', animation: `${wingFlapAnim} 1.4s ease-in-out infinite` }}
            />
            <path
              d="M158 85 L188 50 L162 68 L185 90 L148 94"
              fill={secondaryColor}
              stroke={primaryColor}
              strokeWidth="3"
              style={{ transformOrigin: '155px 85px', animation: `${wingFlapAnim} 1.4s ease-in-out infinite` }}
            />
            {/* Electric Body */}
            <ellipse cx="100" cy="120" rx="46" ry="48" fill="#1e293b" stroke={primaryColor} strokeWidth="3" />
            <ellipse cx="100" cy="125" rx="26" ry="32" fill="#ca8a04" />
            {/* Thunder Sparks on Cheeks */}
            <circle cx="76" cy="85" r="7" fill="#ef4444" />
            <circle cx="124" cy="85" r="7" fill="#ef4444" />
            {/* Fierce Electric Eyes */}
            <circle cx="85" cy="78" r="6" fill="#fde047" />
            <circle cx="115" cy="78" r="6" fill="#fde047" />
            <circle cx="85" cy="78" r="2.5" fill="#000000" />
            <circle cx="115" cy="78" r="2.5" fill="#000000" />
          </svg>
        );

      // 5. HƯ KHÔNG MA ĐẾ (Void Emperor - UR God Line)
      case 'void_emperor':
      case 'shadow_abyss_tiger':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Void Dark Energy Aura Rings */}
            <circle cx="100" cy="100" r="85" stroke="#a855f7" strokeWidth="2" strokeDasharray="8 6" opacity="0.6" style={{ transformOrigin: '100px 100px', animation: `${magicCircleSpin} 8s linear infinite` }} />
            {/* Floating Void Horns */}
            <polygon points="70,45 45,10 82,35" fill="#9333ea" stroke="#c084fc" strokeWidth="2" />
            <polygon points="130,45 155,10 118,35" fill="#9333ea" stroke="#c084fc" strokeWidth="2" />
            {/* Sleek Celestial Body */}
            <ellipse cx="100" cy="125" rx="50" ry="46" fill="#180b2c" stroke="#c084fc" strokeWidth="3" />
            <ellipse cx="100" cy="130" rx="28" ry="30" fill="#6b21a8" />
            {/* Head */}
            <ellipse cx="100" cy="78" rx="38" ry="32" fill="#2e1065" stroke="#a855f7" strokeWidth="2" />
            {/* Piercing Glowing Purple Eyes */}
            <circle cx="84" cy="76" r="6" fill="#e9d5ff" />
            <circle cx="116" cy="76" r="6" fill="#e9d5ff" />
            <circle cx="84" cy="76" r="2" fill="#3b0764" />
            <circle cx="116" cy="76" r="2" fill="#3b0764" />
            {/* Third Eye / Crest */}
            <polygon points="100,55 94,65 106,65" fill="#fde047" />
          </svg>
        );

      // 6. KHỞI NGUYÊN LONG THẦN (Sky Divine Dragon Line)
      case 'sky_dragon':
      default:
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Divine Wings */}
            <path
              d="M45 95 C15 65 30 35 60 52 C38 25 75 30 85 62"
              fill={secondaryColor}
              stroke={primaryColor}
              strokeWidth="3"
              style={{ transformOrigin: '50px 95px', animation: `${wingFlapAnim} 1.8s ease-in-out infinite` }}
            />
            <path
              d="M155 95 C185 65 170 35 140 52 C162 25 125 30 115 62"
              fill={secondaryColor}
              stroke={primaryColor}
              strokeWidth="3"
              style={{ transformOrigin: '150px 95px', animation: `${wingFlapAnim} 1.8s ease-in-out infinite` }}
            />
            {/* Dragon Body */}
            <ellipse cx="100" cy="125" rx="52" ry="45" fill={palette.dark} stroke={primaryColor} strokeWidth="3" />
            <ellipse cx="100" cy="130" rx="30" ry="30" fill={palette.primary} />
            {/* Swept Golden Dragon Horns */}
            <polygon points="75,48 58,15 85,38" fill="#fde047" />
            <polygon points="125,48 142,15 115,38" fill="#fde047" />
            {/* Dragon Head */}
            <polygon points="68,82 100,50 132,82 100,105" fill={secondaryColor} />
            {/* Brilliant Golden Eyes */}
            <circle cx="85" cy="75" r="5" fill="#fef08a" />
            <circle cx="115" cy="75" r="5" fill="#fef08a" />
          </svg>
        );
    }
  };

  return (
    <Box
      sx={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transform: isAttacking
          ? isOpponent ? 'translateX(-35px) scale(1.15)' : 'translateX(35px) scale(1.15)'
          : isHurt
          ? isOpponent ? 'translateX(20px) scale(0.95)' : 'translateX(-20px) scale(0.95)'
          : isFainted
          ? 'scale(0.85) rotate(40deg) opacity(0.3)'
          : 'none',
        transition: 'transform 0.2s ease, opacity 0.3s ease',
        animation: !isHurt && !isFainted ? `${breathAnim} 2.6s ease-in-out infinite` : 'none',
        filter: isHurt ? 'brightness(2) drop-shadow(0 0 16px #ef4444)' : 'none',
      }}
    >
      {/* Elemental Magic Aura Circle */}
      <Box
        sx={{
          position: 'absolute',
          width: size * 0.9,
          height: size * 0.9,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${palette.glow} 0%, rgba(0,0,0,0) 70%)`,
          animation: `${auraPulseAnim} 2.2s ease-in-out infinite`,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Rarity & Star Floating Crown */}
      {(rarity === 'UR' || stage >= 3) && (
        <Box
          sx={{
            position: 'absolute',
            top: -8,
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: '1.1rem',
            filter: 'drop-shadow(0 0 6px #fde047)',
            zIndex: 3,
            pointerEvents: 'none',
          }}
        >
          👑✨
        </Box>
      )}

      {/* Vector Art Body */}
      <Box sx={{ zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {renderBeastArt()}
      </Box>
    </Box>
  );
};
