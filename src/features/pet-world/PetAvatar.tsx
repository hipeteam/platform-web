import React from 'react';
import { Box, keyframes } from '@mui/material';

const breathe = keyframes`
  0% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-6px) scale(1.02); }
  100% { transform: translateY(0px) scale(1); }
`;

const tailWag = keyframes`
  0% { transform: rotate(0deg); }
  25% { transform: rotate(12deg); }
  75% { transform: rotate(-12deg); }
  100% { transform: rotate(0deg); }
`;

const wingFlap = keyframes`
  0% { transform: rotate(0deg); }
  50% { transform: rotate(15deg); }
  100% { transform: rotate(0deg); }
`;

const sleepZ = keyframes`
  0% { opacity: 0; transform: translate(0, 0) scale(0.6); }
  50% { opacity: 1; transform: translate(15px, -20px) scale(1); }
  100% { opacity: 0; transform: translate(30px, -45px) scale(1.4); }
`;

const waterFloat = keyframes`
  0% { transform: translateY(0px) rotate(0deg); }
  50% { transform: translateY(-8px) rotate(3deg); }
  100% { transform: translateY(0px) rotate(0deg); }
`;

interface PetAvatarProps {
  speciesId: string;
  mood: string;
  isSleeping: boolean;
  stage?: string;
  size?: number;
  onClick?: () => void;
}

export function PetAvatar({
  speciesId,
  mood,
  isSleeping,
  size = 180,
  onClick,
}: PetAvatarProps) {
  const isHappy = mood === 'happy' || mood === 'excited';

  // Render individual SVG character based on species
  const renderSpeciesSvg = () => {
    switch (speciesId) {
      case 'cat_tuxedo':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Tail */}
            <path
              d="M145 130 C175 110 180 80 165 70"
              stroke="#334155"
              strokeWidth="12"
              strokeLinecap="round"
              style={{
                transformOrigin: '145px 130px',
                animation: !isSleeping ? `${tailWag} 1.5s ease-in-out infinite` : 'none',
              }}
            />
            {/* Body */}
            <ellipse cx="100" cy="130" rx="55" ry="45" fill="#1e293b" />
            <ellipse cx="100" cy="136" rx="32" ry="30" fill="#ffffff" />
            {/* Ears */}
            <polygon points="60,85 75,45 95,80" fill="#1e293b" />
            <polygon points="66,82 77,55 90,78" fill="#f472b6" />
            <polygon points="140,85 125,45 105,80" fill="#1e293b" />
            <polygon points="134,82 123,55 110,78" fill="#f472b6" />
            {/* Head */}
            <circle cx="100" cy="95" r="42" fill="#1e293b" />
            {/* Eyes */}
            {isSleeping ? (
              <>
                <path d="M78 95 Q86 102 94 95" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
                <path d="M106 95 Q114 102 122 95" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : isHappy ? (
              <>
                <path d="M78 96 Q86 88 94 96" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
                <path d="M106 96 Q114 88 122 96" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="86" cy="92" r="6" fill="#10b981" />
                <circle cx="88" cy="90" r="2" fill="#ffffff" />
                <circle cx="114" cy="92" r="6" fill="#10b981" />
                <circle cx="116" cy="90" r="2" fill="#ffffff" />
              </>
            )}
            <polygon points="98,102 102,102 100,105" fill="#f472b6" />
            <path d="M96 107 Q100 111 104 107" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="80" cy="165" rx="14" ry="10" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
            <ellipse cx="120" cy="165" rx="14" ry="10" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          </svg>
        );

      case 'dog_shiba':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            <path
              d="M145 130 C165 125 170 110 160 100"
              stroke="#d97706"
              strokeWidth="12"
              strokeLinecap="round"
              style={{
                transformOrigin: '145px 130px',
                animation: !isSleeping ? `${tailWag} 1s ease-in-out infinite` : 'none',
              }}
            />
            <ellipse cx="100" cy="130" rx="55" ry="45" fill="#f59e0b" />
            <ellipse cx="100" cy="136" rx="35" ry="32" fill="#fef3c7" />
            <polygon points="60,85 75,50 92,80" fill="#d97706" />
            <polygon points="140,85 125,50 108,80" fill="#d97706" />
            <circle cx="100" cy="95" r="42" fill="#f59e0b" />
            <ellipse cx="100" cy="106" rx="22" ry="16" fill="#fef3c7" />
            {isSleeping ? (
              <>
                <path d="M78 95 Q86 102 94 95" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
                <path d="M106 95 Q114 102 122 95" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : isHappy ? (
              <>
                <path d="M78 96 Q86 88 94 96" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
                <path d="M106 96 Q114 88 122 96" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="86" cy="92" r="6" fill="#78350f" />
                <circle cx="88" cy="90" r="2" fill="#ffffff" />
                <circle cx="114" cy="92" r="6" fill="#78350f" />
                <circle cx="116" cy="90" r="2" fill="#ffffff" />
              </>
            )}
            <ellipse cx="100" cy="103" rx="4" ry="3" fill="#1e293b" />
            <path d="M96 108 Q100 113 104 108" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="76" cy="104" r="5" fill="rgba(244, 63, 94, 0.4)" />
            <circle cx="124" cy="104" r="5" fill="rgba(244, 63, 94, 0.4)" />
          </svg>
        );

      case 'rabbit_cloud':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Long Floppy Ears */}
            <ellipse cx="75" cy="42" rx="12" ry="35" fill="#f1f5f9" />
            <ellipse cx="75" cy="42" rx="7" ry="26" fill="#fbcfe8" />
            <ellipse cx="125" cy="42" rx="12" ry="35" fill="#f1f5f9" />
            <ellipse cx="125" cy="42" rx="7" ry="26" fill="#fbcfe8" />
            <ellipse cx="100" cy="130" rx="55" ry="45" fill="#f1f5f9" />
            <ellipse cx="100" cy="136" rx="35" ry="32" fill="#ffffff" />
            <circle cx="100" cy="95" r="42" fill="#f1f5f9" />
            {isSleeping ? (
              <>
                <path d="M78 95 Q86 102 94 95" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
                <path d="M106 95 Q114 102 122 95" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : isHappy ? (
              <>
                <path d="M78 96 Q86 88 94 96" stroke="#ec4899" strokeWidth="4" strokeLinecap="round" />
                <path d="M106 96 Q114 88 122 96" stroke="#ec4899" strokeWidth="4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="86" cy="92" r="5" fill="#be185d" />
                <circle cx="88" cy="90" r="2" fill="#ffffff" />
                <circle cx="114" cy="92" r="5" fill="#be185d" />
                <circle cx="116" cy="90" r="2" fill="#ffffff" />
              </>
            )}
            <polygon points="98,102 102,102 100,105" fill="#f43f5e" />
            <circle cx="75" cy="102" r="7" fill="rgba(244, 114, 182, 0.5)" />
            <circle cx="125" cy="102" r="7" fill="rgba(244, 114, 182, 0.5)" />
          </svg>
        );

      case 'capybara_cozy':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Tangerine on head */}
            <circle cx="100" cy="50" r="10" fill="#ea580c" />
            <path d="M100 40 Q105 35 110 38" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" />
            {/* Square-ish Head & Body */}
            <rect x="55" y="65" width="90" height="60" rx="20" fill="#a16207" />
            <rect x="50" y="115" width="100" height="50" rx="20" fill="#854d0e" />
            {/* Tiny ears */}
            <circle cx="62" cy="70" r="7" fill="#713f12" />
            <circle cx="138" cy="70" r="7" fill="#713f12" />
            {/* Zen Eyes (Straight calm lines) */}
            <line x1="78" y1="88" x2="92" y2="88" stroke="#451a03" strokeWidth="3" strokeLinecap="round" />
            <line x1="108" y1="88" x2="122" y2="88" stroke="#451a03" strokeWidth="3" strokeLinecap="round" />
            {/* Broad Snout */}
            <ellipse cx="100" cy="105" rx="16" ry="12" fill="#713f12" />
            <circle cx="95" cy="105" r="2" fill="#ffffff" />
            <circle cx="105" cy="105" r="2" fill="#ffffff" />
          </svg>
        );

      case 'owl_night':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Wings */}
            <path
              d="M45 100 C30 115 35 145 50 155"
              stroke="#475569"
              strokeWidth="10"
              strokeLinecap="round"
              style={{
                transformOrigin: '45px 100px',
                animation: !isSleeping ? `${wingFlap} 2s ease-in-out infinite` : 'none',
              }}
            />
            <path
              d="M155 100 C170 115 165 145 150 155"
              stroke="#475569"
              strokeWidth="10"
              strokeLinecap="round"
              style={{
                transformOrigin: '155px 100px',
                animation: !isSleeping ? `${wingFlap} 2s ease-in-out infinite` : 'none',
              }}
            />
            {/* Body */}
            <ellipse cx="100" cy="125" rx="50" ry="45" fill="#334155" />
            <ellipse cx="100" cy="132" rx="30" ry="30" fill="#e2e8f0" />
            {/* Ear Tufts */}
            <polygon points="65,75 55,45 80,65" fill="#1e293b" />
            <polygon points="135,75 145,45 120,65" fill="#1e293b" />
            {/* Big Eyes */}
            <circle cx="78" cy="88" r="16" fill="#fef08a" stroke="#1e293b" strokeWidth="3" />
            <circle cx="122" cy="88" r="16" fill="#fef08a" stroke="#1e293b" strokeWidth="3" />
            {isSleeping ? (
              <>
                <line x1="68" y1="88" x2="88" y2="88" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
                <line x1="112" y1="88" x2="132" y2="88" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="78" cy="88" r="7" fill="#0f172a" />
                <circle cx="80" cy="86" r="2.5" fill="#ffffff" />
                <circle cx="122" cy="88" r="7" fill="#0f172a" />
                <circle cx="124" cy="86" r="2.5" fill="#ffffff" />
              </>
            )}
            {/* Beak */}
            <polygon points="96,96 104,96 100,105" fill="#f59e0b" />
          </svg>
        );

      case 'axolotl_pink':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* External Gills (Frills) */}
            <path d="M55 75 Q40 60 50 45 Q62 60 62 75" fill="#f43f5e" />
            <path d="M50 90 Q30 85 40 70 Q58 80 58 90" fill="#fb7185" />
            <path d="M55 105 Q35 110 45 95 Q60 100 62 105" fill="#f43f5e" />
            <path d="M145 75 Q160 60 150 45 Q138 60 138 75" fill="#f43f5e" />
            <path d="M150 90 Q170 85 160 70 Q142 80 142 90" fill="#fb7185" />
            <path d="M145 105 Q165 110 155 95 Q140 100 138 105" fill="#f43f5e" />
            {/* Head & Body */}
            <ellipse cx="100" cy="130" rx="45" ry="40" fill="#fbcfe8" />
            <ellipse cx="100" cy="90" rx="45" ry="35" fill="#fce7f3" />
            {/* Shiny Eyes */}
            {isSleeping ? (
              <>
                <path d="M80 90 Q88 95 96 90" stroke="#831843" strokeWidth="3" strokeLinecap="round" />
                <path d="M104 90 Q112 95 120 90" stroke="#831843" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="86" cy="88" r="5" fill="#831843" />
                <circle cx="88" cy="86" r="2" fill="#ffffff" />
                <circle cx="114" cy="88" r="5" fill="#831843" />
                <circle cx="116" cy="86" r="2" fill="#ffffff" />
              </>
            )}
            {/* Cute Wide Smile */}
            <path d="M92 98 Q100 105 108 98" stroke="#be185d" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="76" cy="94" r="5" fill="rgba(244, 63, 94, 0.4)" />
            <circle cx="124" cy="94" r="5" fill="rgba(244, 63, 94, 0.4)" />
          </svg>
        );

      case 'frog_tree':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Big Bulging Eye Mounts */}
            <circle cx="72" cy="72" r="18" fill="#16a34a" />
            <circle cx="128" cy="72" r="18" fill="#16a34a" />
            {/* Body */}
            <ellipse cx="100" cy="130" rx="50" ry="42" fill="#22c55e" />
            <ellipse cx="100" cy="135" rx="30" ry="28" fill="#bbf7d0" />
            {/* Head */}
            <ellipse cx="100" cy="95" rx="46" ry="32" fill="#16a34a" />
            {/* Eyes */}
            <circle cx="72" cy="72" r="12" fill="#fef08a" />
            <circle cx="72" cy="72" r="6" fill="#14532d" />
            <circle cx="128" cy="72" r="12" fill="#fef08a" />
            <circle cx="128" cy="72" r="6" fill="#14532d" />
            {/* Broad Mouth */}
            <path d="M80 105 Q100 115 120 105" stroke="#14532d" strokeWidth="3" strokeLinecap="round" />
            {/* Cheeks */}
            <circle cx="68" cy="98" r="6" fill="rgba(234, 179, 8, 0.4)" />
            <circle cx="132" cy="98" r="6" fill="rgba(234, 179, 8, 0.4)" />
          </svg>
        );

      case 'dragon_ember':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Tiny Wings */}
            <path
              d="M50 110 C30 80 50 65 65 80"
              fill="#dc2626"
              stroke="#991b1b"
              strokeWidth="2"
              style={{
                transformOrigin: '50px 110px',
                animation: !isSleeping ? `${wingFlap} 1.8s ease-in-out infinite` : 'none',
              }}
            />
            <path
              d="M150 110 C170 80 150 65 135 80"
              fill="#dc2626"
              stroke="#991b1b"
              strokeWidth="2"
              style={{
                transformOrigin: '150px 110px',
                animation: !isSleeping ? `${wingFlap} 1.8s ease-in-out infinite` : 'none',
              }}
            />
            {/* Spikes / Horns */}
            <polygon points="75,55 70,35 85,50" fill="#f59e0b" />
            <polygon points="125,55 130,35 115,50" fill="#f59e0b" />
            {/* Tail with flame tip */}
            <path d="M140 140 C165 150 175 135 180 120" stroke="#b91c1c" strokeWidth="8" strokeLinecap="round" />
            <circle cx="180" cy="120" r="7" fill="#f59e0b" />
            {/* Body */}
            <ellipse cx="100" cy="130" rx="48" ry="42" fill="#b91c1c" />
            <ellipse cx="100" cy="135" rx="28" ry="30" fill="#fef08a" />
            {/* Head */}
            <circle cx="100" cy="85" r="38" fill="#b91c1c" />
            {/* Glowing Golden Eyes */}
            {isSleeping ? (
              <>
                <path d="M80 85 Q88 92 96 85" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
                <path d="M104 85 Q112 92 120 85" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="86" cy="82" r="6" fill="#fef08a" />
                <circle cx="87" cy="82" r="3" fill="#7f1d1d" />
                <circle cx="114" cy="82" r="6" fill="#fef08a" />
                <circle cx="115" cy="82" r="3" fill="#7f1d1d" />
              </>
            )}
            {/* Snout with small smoke puff */}
            <ellipse cx="100" cy="98" rx="14" ry="8" fill="#991b1b" />
            <circle cx="95" cy="98" r="1.5" fill="#fef08a" />
            <circle cx="105" cy="98" r="1.5" fill="#fef08a" />
          </svg>
        );

      default:
        // Fallback generic buddy
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            <ellipse cx="100" cy="125" rx="50" ry="45" fill="#f59e0b" />
            <circle cx="100" cy="85" r="38" fill="#f59e0b" />
            <circle cx="86" cy="82" r="5" fill="#1e293b" />
            <circle cx="114" cy="82" r="5" fill="#1e293b" />
          </svg>
        );
    }
  };

  const isAquatic = speciesId === 'axolotl_pink';

  return (
    <Box
      onClick={onClick}
      sx={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
        animation: isSleeping
          ? 'none'
          : isAquatic
          ? `${waterFloat} 3.5s ease-in-out infinite`
          : `${breathe} 3s ease-in-out infinite`,
        transition: 'transform 0.15s ease',
        '&:active': {
          transform: onClick ? 'scale(0.95)' : 'none',
        },
      }}
    >
      {/* Sleeping Zzz animation */}
      {isSleeping && (
        <Box
          sx={{
            position: 'absolute',
            top: 5,
            right: 15,
            color: '#a855f7',
            fontWeight: 800,
            fontSize: 20,
            fontFamily: 'monospace',
            animation: `${sleepZ} 2s infinite ease-out`,
            pointerEvents: 'none',
          }}
        >
          Zzz...
        </Box>
      )}

      {renderSpeciesSvg()}
    </Box>
  );
}
