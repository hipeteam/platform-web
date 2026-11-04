import React from 'react';
import { Box, keyframes } from '@mui/material';

const battlePulse = keyframes`
  0% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-8px) scale(1.03); }
  100% { transform: translateY(0px) scale(1); }
`;

const flameAura = keyframes`
  0% { filter: drop-shadow(0 0 5px rgba(239, 68, 68, 0.4)); }
  50% { filter: drop-shadow(0 0 16px rgba(239, 68, 68, 0.8)); }
  100% { filter: drop-shadow(0 0 5px rgba(239, 68, 68, 0.4)); }
`;

const lightningAura = keyframes`
  0% { filter: drop-shadow(0 0 4px rgba(234, 179, 8, 0.4)); }
  50% { filter: drop-shadow(0 0 16px rgba(250, 204, 21, 0.9)); }
  100% { filter: drop-shadow(0 0 4px rgba(234, 179, 8, 0.4)); }
`;

interface CreatureVisualProps {
  speciesId: string;
  element: string;
  size?: number;
  isAttacking?: boolean;
}

export function CreatureVisual({ speciesId, element, size = 180, isAttacking }: CreatureVisualProps) {
  // Elements color accents
  const getAuraAnimation = () => {
    if (element === 'fire') return `${flameAura} 2s infinite ease-in-out`;
    if (element === 'lightning') return `${lightningAura} 1.5s infinite ease-in-out`;
    return 'none';
  };

  const renderCreatureSvg = () => {
    switch (speciesId) {
      case 'ember_wolf':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Blazing Mane / Flames */}
            <path d="M45 80 Q25 40 55 55 Q40 25 75 45 Q70 15 100 35 Q130 15 125 45 Q160 25 145 55 Q175 40 155 80" fill="#f97316" />
            <path d="M55 80 Q40 50 65 60 Q55 35 80 50 Q80 28 100 45 Q120 28 120 50 Q145 35 135 60 Q160 50 145 80" fill="#facc15" />
            {/* Body */}
            <ellipse cx="100" cy="130" rx="52" ry="42" fill="#991b1b" />
            <ellipse cx="100" cy="136" rx="30" ry="28" fill="#f97316" />
            {/* Head */}
            <polygon points="65,90 100,50 135,90 100,125" fill="#7f1d1d" />
            {/* Ears */}
            <polygon points="65,70 50,30 85,55" fill="#991b1b" />
            <polygon points="135,70 150,30 115,55" fill="#991b1b" />
            {/* Glowing Golden Eyes */}
            <polygon points="75,78 90,82 85,86" fill="#fef08a" />
            <polygon points="125,78 110,82 115,86" fill="#fef08a" />
            {/* Sharp Fangs */}
            <polygon points="92,108 96,108 94,116" fill="#ffffff" />
            <polygon points="108,108 104,108 106,116" fill="#ffffff" />
            {/* Sharp Paws */}
            <polygon points="70,165 80,150 90,165" fill="#450a0a" />
            <polygon points="110,165 120,150 130,165" fill="#450a0a" />
          </svg>
        );

      case 'moss_golem':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Heavy Stone Body */}
            <rect x="50" y="80" width="100" height="85" rx="25" fill="#475569" stroke="#334155" strokeWidth="4" />
            <rect x="65" y="45" width="70" height="55" rx="15" fill="#64748b" stroke="#334155" strokeWidth="4" />
            {/* Moss Overlay patches */}
            <path d="M50 85 Q70 75 85 85 Q80 100 65 105 Z" fill="#65a30d" />
            <path d="M120 120 Q145 110 150 130 Q135 145 120 135 Z" fill="#65a30d" />
            <path d="M75 45 Q90 35 110 45 Q105 55 85 55 Z" fill="#84cc16" />
            {/* Glowing Emerald Runes / Eyes */}
            <rect x="78" y="65" width="12" height="6" rx="2" fill="#a3e635" />
            <rect x="110" y="65" width="12" height="6" rx="2" fill="#a3e635" />
            {/* Colossal Fists */}
            <circle cx="42" cy="125" r="22" fill="#334155" />
            <circle cx="158" cy="125" r="22" fill="#334155" />
          </svg>
        );

      case 'storm_hawk':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Thunder Crest */}
            <polygon points="100,20 108,45 125,30 115,55 135,50 110,70" fill="#facc15" />
            {/* Spread Lightning Wings */}
            <path d="M40 85 L10 50 L35 70 L15 90 L50 95" fill="#0284c7" stroke="#38bdf8" strokeWidth="3" />
            <path d="M160 85 L190 50 L165 70 L185 90 L150 95" fill="#0284c7" stroke="#38bdf8" strokeWidth="3" />
            {/* Body */}
            <ellipse cx="100" cy="115" rx="42" ry="48" fill="#0369a1" />
            <ellipse cx="100" cy="122" rx="24" ry="32" fill="#facc15" />
            {/* Sharp Eyes & Beak */}
            <circle cx="85" cy="75" r="8" fill="#fef08a" />
            <circle cx="85" cy="75" r="4" fill="#0f172a" />
            <circle cx="115" cy="75" r="8" fill="#fef08a" />
            <circle cx="115" cy="75" r="4" fill="#0f172a" />
            <polygon points="94,82 106,82 100,102" fill="#ea580c" />
          </svg>
        );

      case 'frost_serpent':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Glacial Coils */}
            <path d="M50 140 C30 100 80 80 120 100 C160 120 170 160 130 170 C90 180 60 160 50 140" stroke="#38bdf8" strokeWidth="22" strokeLinecap="round" fill="none" />
            <path d="M60 135 C45 105 85 90 120 105 C155 120 160 150 130 160" stroke="#bae6fd" strokeWidth="8" strokeLinecap="round" fill="none" />
            {/* Serpent Head */}
            <ellipse cx="100" cy="70" rx="32" ry="24" fill="#0284c7" />
            {/* Ice Horns */}
            <polygon points="80,60 65,30 90,50" fill="#e0f2fe" />
            <polygon points="120,60 135,30 110,50" fill="#e0f2fe" />
            {/* Piercing Cold Eyes */}
            <polygon points="85,68 95,70 88,73" fill="#ffffff" />
            <polygon points="115,68 105,70 112,73" fill="#ffffff" />
          </svg>
        );

      case 'bloom_guardian':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Petal Wings */}
            <ellipse cx="55" cy="85" rx="30" ry="18" fill="#f472b6" style={{ transformOrigin: '55px 85px', transform: 'rotate(-30deg)' }} />
            <ellipse cx="145" cy="85" rx="30" ry="18" fill="#f472b6" style={{ transformOrigin: '145px 85px', transform: 'rotate(30deg)' }} />
            {/* Fairy Spirit Body */}
            <ellipse cx="100" cy="125" rx="36" ry="42" fill="#15803d" />
            <ellipse cx="100" cy="80" rx="32" ry="28" fill="#bbf7d0" />
            {/* Lotus Blossom Crown */}
            <path d="M80 60 Q100 35 120 60 Q100 50 80 60 Z" fill="#ec4899" />
            {/* Friendly Gentle Eyes */}
            <circle cx="88" cy="80" r="5" fill="#14532d" />
            <circle cx="112" cy="80" r="5" fill="#14532d" />
            <circle cx="89" cy="78" r="2" fill="#ffffff" />
            <circle cx="113" cy="78" r="2" fill="#ffffff" />
          </svg>
        );

      default:
        // Generic Dragon/Titan Silhouette
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            <ellipse cx="100" cy="120" rx="55" ry="45" fill="#475569" />
            <circle cx="100" cy="80" r="35" fill="#334155" />
            <circle cx="85" cy="75" r="6" fill="#f59e0b" />
            <circle cx="115" cy="75" r="6" fill="#f59e0b" />
          </svg>
        );
    }
  };

  return (
    <Box
      sx={{
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        animation: getAuraAnimation() !== 'none'
          ? `${getAuraAnimation()}, ${battlePulse} 2.5s infinite ease-in-out`
          : `${battlePulse} 2.5s infinite ease-in-out`,
        transform: isAttacking ? 'scale(1.15) translateX(20px)' : 'none',
        transition: 'transform 0.15s ease',
      }}
    >
      {renderCreatureSvg()}
    </Box>
  );
}
