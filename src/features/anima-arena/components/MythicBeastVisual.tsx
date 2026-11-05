import React from 'react';
import { Box, keyframes } from '@mui/material';
import type { BeastElement, BeastRarity } from '../types/beast.types';

const breathAnim = keyframes`
  0%, 100% { transform: translateY(0px) scale(1, 1); }
  50% { transform: translateY(-5px) scale(1.03, 0.97); }
`;

const walkBobAnim = keyframes`
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  25% { transform: translateY(-7px) rotate(-4deg); }
  75% { transform: translateY(-7px) rotate(4deg); }
`;

const wingFlapAnim = keyframes`
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(20deg) scaleY(1.06); }
`;

const tailWhipAnim = keyframes`
  0%, 100% { transform: rotate(0deg); }
  30% { transform: rotate(14deg); }
  70% { transform: rotate(-14deg); }
`;

const auraPulseAnim = keyframes`
  0%, 100% { opacity: 0.4; transform: scale(0.94); }
  50% { opacity: 0.9; transform: scale(1.08); }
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
  isWalking?: boolean;
  isOpponent?: boolean;
  facingDirection?: 'left' | 'right';
}

const ELEMENT_PALETTES: Record<BeastElement, { primary: string; secondary: string; glow: string; dark: string; accent: string }> = {
  fire: { primary: '#f97316', secondary: '#ef4444', glow: 'rgba(239, 68, 68, 0.65)', dark: '#7f1d1d', accent: '#fde047' },
  water: { primary: '#38bdf8', secondary: '#0284c7', glow: 'rgba(56, 189, 248, 0.65)', dark: '#0c4a6e', accent: '#e0f2fe' },
  nature: { primary: '#4ade80', secondary: '#16a34a', glow: 'rgba(34, 197, 94, 0.65)', dark: '#14532d', accent: '#fef08a' },
  lightning: { primary: '#fde047', secondary: '#eab308', glow: 'rgba(234, 179, 8, 0.70)', dark: '#422006', accent: '#38bdf8' },
  earth: { primary: '#fb923c', secondary: '#d97706', glow: 'rgba(217, 119, 6, 0.65)', dark: '#451a03', accent: '#fde68a' },
  dark: { primary: '#c084fc', secondary: '#9333ea', glow: 'rgba(168, 85, 247, 0.75)', dark: '#2e1065', accent: '#f43f5e' },
  light: { primary: '#fef08a', secondary: '#facc15', glow: 'rgba(254, 240, 138, 0.75)', dark: '#713f12', accent: '#38bdf8' },
};

export const MythicBeastVisual: React.FC<MythicBeastVisualProps> = ({
  speciesId,
  element,
  stage = 1,
  rarity = 'SSR',
  isShiny = false,
  size = 120,
  isHurt = false,
  isAttacking = false,
  isFainted = false,
  isWalking = false,
  isOpponent = false,
  facingDirection,
}) => {
  const palette = ELEMENT_PALETTES[element] || ELEMENT_PALETTES.fire;
  const primaryColor = isShiny ? '#fde047' : palette.primary;
  const secondaryColor = isShiny ? '#f59e0b' : palette.secondary;

  // Determine horizontal flip: player units in combat face right (+1), opponents face left (-1)
  const shouldFlipLeft = facingDirection ? facingDirection === 'left' : isOpponent;

  const renderBeastArt = () => {
    switch (speciesId) {
      // -----------------------------------------------------------------
      // 1. FIRE LINE: Tiểu Hỏa Lang (1) -> Liệt Diễm Chiến Lang (2) -> Hắc Hỏa Thần Long (3)
      // -----------------------------------------------------------------
      case 'ember_lizard':
      case 'flame_raptor':
      case 'inferno_dragon':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Stage 3 Draconic Fire Wings */}
            {stage >= 3 && (
              <>
                <path
                  d="M45 95 C10 55 25 25 60 45 C35 18 75 22 88 58"
                  fill={secondaryColor}
                  stroke={primaryColor}
                  strokeWidth="3"
                  style={{ transformOrigin: '55px 95px', animation: `${wingFlapAnim} 1.4s ease-in-out infinite` }}
                />
                <path
                  d="M155 95 C190 55 175 25 140 45 C165 18 125 22 112 58"
                  fill={secondaryColor}
                  stroke={primaryColor}
                  strokeWidth="3"
                  style={{ transformOrigin: '145px 95px', animation: `${wingFlapAnim} 1.4s ease-in-out infinite` }}
                />
              </>
            )}
            {/* Blazing Tail */}
            <path
              d="M140 135 C175 128 190 92 172 68 C155 72 152 105 138 125"
              fill={primaryColor}
              style={{ transformOrigin: '140px 135px', animation: `${tailWhipAnim} 1.4s ease-in-out infinite` }}
            />
            <path
              d="M148 130 C172 120 182 95 168 78 C158 84 155 105 145 122"
              fill="#fef08a"
              style={{ transformOrigin: '140px 135px', animation: `${tailWhipAnim} 1.4s ease-in-out infinite` }}
            />
            {/* Flame Mane */}
            <path d="M42 82 Q22 42 56 56 Q42 22 76 44 Q72 14 100 34 Q128 14 124 44 Q158 22 144 56 Q178 42 158 82" fill={secondaryColor} />
            <path d="M52 82 Q38 50 66 60 Q56 34 82 50 Q80 28 100 44 Q120 28 118 50 Q144 34 134 60 Q162 50 148 82" fill={primaryColor} />
            {/* Armored Beast Body */}
            <ellipse cx="100" cy="132" rx={stage >= 2 ? 52 : 45} ry={stage >= 2 ? 44 : 38} fill={palette.dark} stroke={primaryColor} strokeWidth="2.5" />
            <ellipse cx="100" cy="136" rx="30" ry="26" fill={primaryColor} />
            {/* Chest Core */}
            <polygon points="100,115 90,130 100,145 110,130" fill="#fef08a" />
            {/* Fierce Head */}
            <polygon points="64,90 100,48 136,90 100,124" fill={secondaryColor} stroke={palette.dark} strokeWidth="2" />
            {/* Evolution Horns */}
            {stage >= 2 && (
              <>
                <polygon points="72,56 48,14 88,42" fill="#fef08a" stroke={primaryColor} strokeWidth="2" />
                <polygon points="128,56 152,14 112,42" fill="#fef08a" stroke={primaryColor} strokeWidth="2" />
              </>
            )}
            {/* Glowing Eyes */}
            <polygon points="76,78 92,82 80,88" fill="#fef08a" />
            <polygon points="124,78 108,82 120,88" fill="#fef08a" />
            {/* Fangs & Claws */}
            <polygon points="90,108 95,108 92,119" fill="#ffffff" />
            <polygon points="110,108 105,108 108,119" fill="#ffffff" />
            <polygon points="68,168 78,152 88,168" fill="#fef08a" />
            <polygon points="112,168 122,152 132,168" fill="#fef08a" />
          </svg>
        );

      // -----------------------------------------------------------------
      // 2. WATER LINE: Tiểu Thủy Quy (1) -> Hải Ba Linh Quy (2) -> Thần Pháo Huyền Vũ (3)
      // -----------------------------------------------------------------
      case 'aqua_turtle':
      case 'tidal_tortoise':
      case 'leviathan_cannon':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Hydro Twin Cannons for Stage 2 & 3 */}
            {stage >= 2 && (
              <>
                <rect x="46" y="42" width="22" height="52" rx="6" transform="rotate(-15 57 68)" fill="#1e293b" stroke={primaryColor} strokeWidth="3" />
                <rect x="132" y="42" width="22" height="52" rx="6" transform="rotate(15 143 68)" fill="#1e293b" stroke={primaryColor} strokeWidth="3" />
                <circle cx="50" cy="42" r="9" fill="#bae6fd" />
                <circle cx="150" cy="42" r="9" fill="#bae6fd" />
              </>
            )}
            {/* Fortress Carapace Shell */}
            <ellipse cx="100" cy="122" rx={stage >= 3 ? 62 : 52} ry={stage >= 3 ? 50 : 42} fill="#0c4a6e" stroke={primaryColor} strokeWidth="4" />
            <polygon points="100,88 124,104 124,132 100,148 76,132 76,104" fill="#0284c7" stroke="#bae6fd" strokeWidth="2.5" />
            {/* Glowing Aqua Core */}
            <circle cx="100" cy="118" r="12" fill="#e0f2fe" />
            {/* Head */}
            <ellipse cx="100" cy="78" rx="34" ry="26" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="2.5" />
            {/* Crown Crest */}
            <polygon points="86,58 100,36 114,58" fill="#fde047" />
            {/* Piercing Eyes */}
            <circle cx="85" cy="76" r="5.5" fill="#ffffff" />
            <circle cx="115" cy="76" r="5.5" fill="#ffffff" />
            <circle cx="85" cy="76" r="2.5" fill="#082f49" />
            <circle cx="115" cy="76" r="2.5" fill="#082f49" />
            {/* Wave Ear Fins */}
            <path d="M66 74 Q42 55 54 42 Q68 52 70 68" fill="#bae6fd" />
            <path d="M134 74 Q158 55 146 42 Q132 52 130 68" fill="#bae6fd" />
            {/* Heavy Armored Legs */}
            <rect x="52" y="148" width="26" height="22" rx="8" fill="#0284c7" stroke="#bae6fd" strokeWidth="2" />
            <rect x="122" y="148" width="26" height="22" rx="8" fill="#0284c7" stroke="#bae6fd" strokeWidth="2" />
          </svg>
        );

      // -----------------------------------------------------------------
      // 3. NATURE LINE: Mầm Xanh (1) -> Cự Thảo Tinh Linh (2) -> Vạn Cổ Thụ Thần (3)
      // -----------------------------------------------------------------
      case 'seed_sprout':
      case 'bloom_beast':
      case 'gaia_titan':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Emerald Fairy / Leaf Wings */}
            <ellipse
              cx="46"
              cy="96"
              rx={stage >= 2 ? 36 : 24}
              ry="18"
              fill="#4ade80"
              stroke="#bbf7d0"
              strokeWidth="2"
              style={{ transformOrigin: '55px 96px', animation: `${wingFlapAnim} 1.8s ease-in-out infinite` }}
            />
            <ellipse
              cx="154"
              cy="96"
              rx={stage >= 2 ? 36 : 24}
              ry="18"
              fill="#4ade80"
              stroke="#bbf7d0"
              strokeWidth="2"
              style={{ transformOrigin: '145px 96px', animation: `${wingFlapAnim} 1.8s ease-in-out infinite` }}
            />
            {/* Elder Antlers for Stage 2 & 3 */}
            {stage >= 2 && (
              <>
                <path d="M76 52 Q48 24 42 8 M48 22 Q30 24 26 34" stroke="#854d0e" strokeWidth="5" strokeLinecap="round" />
                <path d="M124 52 Q152 24 158 8 M152 22 Q170 24 174 34" stroke="#854d0e" strokeWidth="5" strokeLinecap="round" />
              </>
            )}
            {/* Sacred Lotus Blossom on Head */}
            <path d="M76 52 Q100 18 124 52 Q100 38 76 52 Z" fill="#f43f5e" />
            <circle cx="100" cy="36" r="6" fill="#fde047" />
            {/* Ancient Treant / Spirit Body */}
            <ellipse cx="100" cy="126" rx="52" ry="44" fill="#14532d" stroke={primaryColor} strokeWidth="3" />
            <ellipse cx="100" cy="132" rx="32" ry="28" fill="#22c55e" />
            {/* Head */}
            <ellipse cx="100" cy="80" rx="35" ry="28" fill="#86efac" stroke="#15803d" strokeWidth="2.5" />
            {/* Eyes */}
            <circle cx="86" cy="78" r="5.5" fill="#14532d" />
            <circle cx="114" cy="78" r="5.5" fill="#14532d" />
            <circle cx="87.5" cy="76.5" r="2" fill="#ffffff" />
            <circle cx="115.5" cy="76.5" r="2" fill="#ffffff" />
            {/* Whip Vines */}
            <path
              d="M142 135 C175 135 188 108 175 90"
              stroke="#4ade80"
              strokeWidth="6"
              strokeLinecap="round"
              style={{ transformOrigin: '142px 135px', animation: `${tailWhipAnim} 1.7s ease-in-out infinite` }}
            />
          </svg>
        );

      // -----------------------------------------------------------------
      // 4. LIGHTNING LINE: Lôi Điện Báo (1) -> Lôi Đình Cuồng Thú (2)
      // -----------------------------------------------------------------
      case 'spark_rodent':
      case 'thunder_monarch':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Lightning Bolt Tail */}
            <path
              d="M142 132 L172 105 L158 95 L188 64"
              stroke="#fde047"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transformOrigin: '142px 132px', animation: `${tailWhipAnim} 1.1s ease-in-out infinite` }}
            />
            {/* Plasma Wings */}
            <path
              d="M44 88 L8 48 L38 68 L12 92 L52 96"
              fill="#eab308"
              stroke="#fef08a"
              strokeWidth="2.5"
              style={{ transformOrigin: '48px 88px', animation: `${wingFlapAnim} 1.2s ease-in-out infinite` }}
            />
            <path
              d="M156 88 L192 48 L162 68 L188 92 L148 96"
              fill="#eab308"
              stroke="#fef08a"
              strokeWidth="2.5"
              style={{ transformOrigin: '152px 88px', animation: `${wingFlapAnim} 1.2s ease-in-out infinite` }}
            />
            {/* Thunder Crown */}
            <polygon points="100,12 88,48 112,48" fill="#fef08a" stroke="#eab308" strokeWidth="2" />
            {/* Body */}
            <ellipse cx="100" cy="126" rx="48" ry="44" fill="#1e293b" stroke={primaryColor} strokeWidth="3" />
            <ellipse cx="100" cy="130" rx="28" ry="30" fill="#eab308" />
            {/* Head */}
            <circle cx="100" cy="82" r="36" fill="#0f172a" stroke={primaryColor} strokeWidth="2.5" />
            {/* Ears */}
            <polygon points="68,62 54,24 86,50" fill="#eab308" />
            <polygon points="132,62 146,24 114,50" fill="#eab308" />
            {/* Glowing Cyber-Thunder Eyes */}
            <polygon points="76,76 92,80 80,86" fill="#38bdf8" />
            <polygon points="124,76 108,80 120,86" fill="#38bdf8" />
            {/* Electric Cheek Orbs */}
            <circle cx="74" cy="92" r="6" fill="#ef4444" />
            <circle cx="126" cy="92" r="6" fill="#ef4444" />
          </svg>
        );

      // -----------------------------------------------------------------
      // 5. DARK UR LINE: Hư Không Siêu Thần (Void Archon)
      // -----------------------------------------------------------------
      case 'void_emperor':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Rotating Dimensional Halo */}
            <circle
              cx="100"
              cy="100"
              r="84"
              stroke="#c084fc"
              strokeWidth="2.5"
              strokeDasharray="10 6"
              style={{ transformOrigin: '100px 100px', animation: `${magicCircleSpin} 7s linear infinite` }}
            />
            {/* Six Seraphim Void Wings */}
            <path
              d="M48 92 L8 42 L42 65 L6 88 L48 98"
              fill="#6b21a8"
              stroke="#e9d5ff"
              strokeWidth="2.5"
              style={{ transformOrigin: '48px 92px', animation: `${wingFlapAnim} 1.5s ease-in-out infinite` }}
            />
            <path
              d="M152 92 L192 42 L158 65 L194 88 L152 98"
              fill="#6b21a8"
              stroke="#e9d5ff"
              strokeWidth="2.5"
              style={{ transformOrigin: '152px 92px', animation: `${wingFlapAnim} 1.5s ease-in-out infinite` }}
            />
            {/* Archon Armor Body */}
            <polygon points="62,102 100,82 138,102 126,164 74,164" fill="#1e1b4b" stroke="#c084fc" strokeWidth="3" />
            <circle cx="100" cy="124" r="15" fill="#f43f5e" stroke="#fde047" strokeWidth="2.5" />
            {/* Void Crown & Horns */}
            <polygon points="68,52 44,12 84,40" fill="#a855f7" stroke="#fde047" strokeWidth="2" />
            <polygon points="132,52 156,12 116,40" fill="#a855f7" stroke="#fde047" strokeWidth="2" />
            {/* Head */}
            <ellipse cx="100" cy="74" rx="34" ry="28" fill="#2e1065" stroke="#e9d5ff" strokeWidth="2.5" />
            {/* Glowing Crimson-Violet Eyes */}
            <polygon points="76,70 92,74 80,80" fill="#f43f5e" />
            <polygon points="124,70 108,74 120,80" fill="#f43f5e" />
            <polygon points="100,52 94,64 106,64" fill="#fde047" />
          </svg>
        );

      // -----------------------------------------------------------------
      // 6. LIGHT SSR LINE: Khởi Nguyên Long Thần (Celestial Golden Dragon)
      // -----------------------------------------------------------------
      case 'sky_dragon':
      default:
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Radiant Celestial Wings */}
            <path
              d="M45 96 C10 58 25 28 62 48 C38 20 78 24 88 60"
              fill="#facc15"
              stroke="#fef9c3"
              strokeWidth="3"
              style={{ transformOrigin: '50px 96px', animation: `${wingFlapAnim} 1.6s ease-in-out infinite` }}
            />
            <path
              d="M155 96 C190 58 175 28 138 48 C162 20 122 24 112 60"
              fill="#facc15"
              stroke="#fef9c3"
              strokeWidth="3"
              style={{ transformOrigin: '150px 96px', animation: `${wingFlapAnim} 1.6s ease-in-out infinite` }}
            />
            {/* Dragon Tail */}
            <path
              d="M142 138 C178 138 188 105 172 82"
              stroke="#eab308"
              strokeWidth="10"
              strokeLinecap="round"
              style={{ transformOrigin: '142px 138px', animation: `${tailWhipAnim} 1.5s ease-in-out infinite` }}
            />
            {/* Golden Armored Body */}
            <ellipse cx="100" cy="126" rx="50" ry="44" fill="#713f12" stroke="#fde047" strokeWidth="3" />
            <ellipse cx="100" cy="132" rx="30" ry="28" fill="#fef08a" />
            {/* Imperial Dragon Horns */}
            <polygon points="74,48 54,12 86,38" fill="#38bdf8" stroke="#fef08a" strokeWidth="2" />
            <polygon points="126,48 146,12 114,38" fill="#38bdf8" stroke="#fef08a" strokeWidth="2" />
            {/* Dragon Head */}
            <polygon points="66,82 100,48 134,82 100,108" fill="#eab308" stroke="#fef9c3" strokeWidth="2" />
            {/* Eyes */}
            <circle cx="85" cy="76" r="5.5" fill="#38bdf8" />
            <circle cx="115" cy="76" r="5.5" fill="#38bdf8" />
            <circle cx="85" cy="76" r="2" fill="#ffffff" />
            <circle cx="115" cy="76" r="2" fill="#ffffff" />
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
          ? isOpponent
            ? 'translateX(-42px) scale(1.18)'
            : 'translateX(42px) scale(1.18)'
          : isHurt
          ? isOpponent
            ? 'translateX(22px) scale(0.92)'
            : 'translateX(-22px) scale(0.92)'
          : isFainted
          ? 'scale(0.8) rotate(35deg) opacity(0.28)'
          : 'none',
        transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease',
        animation: !isHurt && !isFainted
          ? isWalking
            ? `${walkBobAnim} 0.9s ease-in-out infinite`
            : `${breathAnim} 2.4s ease-in-out infinite`
          : 'none',
        filter: isHurt ? 'brightness(2.2) drop-shadow(0 0 18px #ef4444)' : 'none',
      }}
    >
      {/* Elemental Aura Radial Glow */}
      <Box
        sx={{
          position: 'absolute',
          width: size * 0.88,
          height: size * 0.88,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${palette.glow} 0%, rgba(0,0,0,0) 70%)`,
          animation: `${auraPulseAnim} 2.2s ease-in-out infinite`,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Crown Badge for UR or Stage 3 */}
      {(rarity === 'UR' || stage >= 3 || isShiny) && !isFainted && (
        <Box
          sx={{
            position: 'absolute',
            top: -6,
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: size > 80 ? '1rem' : '0.75rem',
            filter: 'drop-shadow(0 0 6px #fde047)',
            zIndex: 3,
            pointerEvents: 'none',
          }}
        >
          {rarity === 'UR' ? '👑🔥' : isShiny ? '✨⭐' : '👑'}
        </Box>
      )}

      {/* Horizontally Flipped Inner Container so beast faces its target */}
      <Box
        sx={{
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: shouldFlipLeft ? 'scaleX(-1)' : 'scaleX(1)',
        }}
      >
        {renderBeastArt()}
      </Box>
    </Box>
  );
};
