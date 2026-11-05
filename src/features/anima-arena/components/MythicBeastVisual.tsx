import React from 'react';
import { Box, keyframes } from '@mui/material';
import type { BeastElement, BeastRarity, BeastVariant, BeastArchetype } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';

// Animations inspired by Quaternius / Gobkit low-poly rigging
const breathAnim = keyframes`
  0%, 100% { transform: translateY(0px) scale(1, 1); }
  50% { transform: translateY(-4px) scale(1.025, 0.98); }
`;

const walkBobAnim = keyframes`
  0%, 100% { transform: translateY(0px) rotate(0deg); }
  25% { transform: translateY(-6px) rotate(-3.5deg); }
  75% { transform: translateY(-6px) rotate(3.5deg); }
`;

const earWiggleAnim = keyframes`
  0%, 100% { transform: rotate(0deg); }
  20% { transform: rotate(7deg); }
  40% { transform: rotate(-5deg); }
  60% { transform: rotate(3deg); }
`;

const tailWhipAnim = keyframes`
  0%, 100% { transform: rotate(0deg); }
  35% { transform: rotate(14deg); }
  75% { transform: rotate(-12deg); }
`;

const wingFlapAnim = keyframes`
  0%, 100% { transform: rotate(0deg) scaleY(1); }
  50% { transform: rotate(22deg) scaleY(1.08); }
`;

const eyeBlinkAnim = keyframes`
  0%, 90%, 100% { transform: scaleY(1); }
  95% { transform: scaleY(0.1); }
`;

const coreFloatAnim = keyframes`
  0%, 100% { transform: translateY(0px) scale(1); opacity: 0.85; }
  50% { transform: translateY(-6px) scale(1.1); opacity: 1; }
`;

const haloSpinAnim = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

const auraPulseAnim = keyframes`
  0%, 100% { opacity: 0.35; transform: scale(0.95); }
  50% { opacity: 0.85; transform: scale(1.08); }
`;

export interface MythicBeastVisualProps {
  speciesId: string;
  element?: BeastElement;
  stage?: 1 | 2 | 3;
  rarity?: BeastRarity;
  isShiny?: boolean;
  variant?: BeastVariant;
  size?: number;
  isHurt?: boolean;
  isAttacking?: boolean;
  isFainted?: boolean;
  isWalking?: boolean;
  isOpponent?: boolean;
  facingDirection?: 'left' | 'right';
}

const ELEMENT_PALETTES: Record<
  BeastElement,
  { primary: string; secondary: string; dark: string; light: string; glow: string; rim: string }
> = {
  fire: { primary: '#f97316', secondary: '#ef4444', dark: '#991b1b', light: '#fde047', glow: 'rgba(239, 68, 68, 0.6)', rim: '#ffedd5' },
  water: { primary: '#38bdf8', secondary: '#0284c7', dark: '#0c4a6e', light: '#bae6fd', glow: 'rgba(56, 189, 248, 0.6)', rim: '#f0f9ff' },
  nature: { primary: '#22c55e', secondary: '#16a34a', dark: '#14532d', light: '#86efac', glow: 'rgba(34, 197, 94, 0.6)', rim: '#f0fdf4' },
  wind: { primary: '#14b8a6', secondary: '#0d9488', dark: '#115e59', light: '#99f6e4', glow: 'rgba(20, 184, 166, 0.6)', rim: '#ccfbf1' },
  earth: { primary: '#d97706', secondary: '#b45309', dark: '#78350f', light: '#fde68a', glow: 'rgba(217, 119, 6, 0.6)', rim: '#fef3c7' },
  ice: { primary: '#06b6d4', secondary: '#0284c7', dark: '#164e63', light: '#cffafe', glow: 'rgba(6, 182, 212, 0.6)', rim: '#ecfeff' },
  lightning: { primary: '#eab308', secondary: '#ca8a04', dark: '#713f12', light: '#fef08a', glow: 'rgba(234, 179, 8, 0.65)', rim: '#fefce8' },
  light: { primary: '#fde047', secondary: '#f59e0b', dark: '#854d0e', light: '#ffffff', glow: 'rgba(253, 224, 71, 0.75)', rim: '#ffffff' },
  dark: { primary: '#a855f7', secondary: '#7e22ce', dark: '#3b0764', light: '#f3e8ff', glow: 'rgba(168, 85, 247, 0.7)', rim: '#faf5ff' },
};

export const MythicBeastVisual: React.FC<MythicBeastVisualProps> = ({
  speciesId,
  element: elementProp,
  stage: stageProp,
  rarity: rarityProp,
  isShiny = false,
  variant: variantProp,
  size = 120,
  isHurt = false,
  isAttacking = false,
  isFainted = false,
  isWalking = false,
  isOpponent = false,
  facingDirection,
}) => {
  const species = BEAST_CATALOG[speciesId];
  const archetype: BeastArchetype = species ? species.archetype : 'rabbit';
  const element: BeastElement = elementProp || (species ? species.element : 'fire');
  const stage = stageProp || (species ? species.stage : 1);
  const rarity = rarityProp || (species ? species.rarity : 'Rare');
  const variant: BeastVariant = variantProp || (isShiny ? 'shiny' : 'normal');

  const basePalette = ELEMENT_PALETTES[element] || ELEMENT_PALETTES.fire;

  // Variant overrides
  let primaryColor = basePalette.primary;
  let secondaryColor = basePalette.secondary;
  let darkColor = basePalette.dark;
  let lightColor = basePalette.light;
  let glowColor = basePalette.glow;

  if (variant === 'shiny') {
    primaryColor = '#facc15';
    secondaryColor = '#f59e0b';
    darkColor = '#78350f';
    lightColor = '#fef9c3';
    glowColor = 'rgba(250, 204, 21, 0.85)';
  } else if (variant === 'corrupted') {
    primaryColor = '#9333ea';
    secondaryColor = '#6b21a8';
    darkColor = '#1e1b4b';
    lightColor = '#e9d5ff';
    glowColor = 'rgba(147, 51, 234, 0.85)';
  } else if (variant === 'ancient') {
    primaryColor = '#b45309';
    secondaryColor = '#78350f';
    darkColor = '#451a03';
    lightColor = '#fed7aa';
    glowColor = 'rgba(180, 83, 9, 0.75)';
  } else if (variant === 'celestial') {
    primaryColor = '#38bdf8';
    secondaryColor = '#818cf8';
    darkColor = '#1e1b4b';
    lightColor = '#ffffff';
    glowColor = 'rgba(56, 189, 248, 0.85)';
  }

  const shouldFlipLeft = facingDirection ? facingDirection === 'left' : isOpponent;

  // Render Specular Eye (Quaternius / Gobkit stylized eye with catchlights & blinking)
  const renderEye = (cx: number, cy: number, r: number = 6) => (
    <g style={{ transformOrigin: `${cx}px ${cy}px`, animation: `${eyeBlinkAnim} 4s ease-in-out infinite` }}>
      {/* Outer socket shadow */}
      <circle cx={cx} cy={cy} r={r} fill="#090d16" />
      {/* Iris with element color */}
      <circle cx={cx} cy={cy} r={r * 0.75} fill={secondaryColor} />
      {/* Dark pupil */}
      <circle cx={cx + 0.5} cy={cy} r={r * 0.45} fill="#030712" />
      {/* Specular Catchlights */}
      <circle cx={cx - r * 0.25} cy={cy - r * 0.25} r={r * 0.28} fill="#ffffff" />
      <circle cx={cx + r * 0.2} cy={cy + r * 0.2} r={r * 0.12} fill="#ffffff" />
    </g>
  );

  // -------------------------------------------------------------------------
  // ARCHETYPE RENDERING: 10 Unique Low-Poly & Stylized Rigs
  // -------------------------------------------------------------------------
  const renderBeastModel = () => {
    switch (archetype) {
      // 1. RABBIT (Moon Rabbit, Battle Rabbit, Celestial Rabbit)
      case 'rabbit':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Long Stylized Ears with Bone Wiggle */}
            <g style={{ transformOrigin: '70px 65px', animation: `${earWiggleAnim} 3s ease-in-out infinite` }}>
              <polygon points="65,65 50,15 78,25 78,65" fill={primaryColor} />
              <polygon points="58,55 56,25 72,32 68,55" fill={lightColor} />
            </g>
            <g style={{ transformOrigin: '130px 65px', animation: `${earWiggleAnim} 3s ease-in-out infinite 0.4s` }}>
              <polygon points="135,65 150,15 122,25 122,65" fill={primaryColor} />
              <polygon points="142,55 144,25 128,32 132,55" fill={lightColor} />
            </g>

            {/* Stage 3 Celestial Starlight Staff */}
            {stage >= 3 && (
              <g style={{ transformOrigin: '160px 110px', animation: `${tailWhipAnim} 2s ease-in-out infinite` }}>
                <line x1="160" y1="50" x2="160" y2="170" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
                <polygon points="160,35 150,50 160,45 170,50" fill="#fde047" stroke="#ffffff" strokeWidth="2" />
                <circle cx="160" cy="40" r="7" fill="#ffffff" />
              </g>
            )}

            {/* Fluffy Round Tail */}
            <circle cx="52" cy="142" r="14" fill={lightColor} stroke={primaryColor} strokeWidth="2" />

            {/* Stylized Faceted Torso */}
            <polygon points="70,110 100,90 130,110 140,155 60,155" fill={primaryColor} />
            <polygon points="100,90 130,110 140,155 100,160" fill={darkColor} opacity="0.25" />
            <polygon points="80,120 100,110 120,120 115,152 85,152" fill={lightColor} />

            {/* Armor Plates for Stage 2 & 3 */}
            {stage >= 2 && (
              <>
                <polygon points="70,112 100,98 130,112 100,128" fill="#fde047" stroke={secondaryColor} strokeWidth="2" />
                <circle cx="100" cy="113" r="5" fill="#ffffff" />
              </>
            )}

            {/* Cute Stylized Head */}
            <polygon points="65,95 100,60 135,95 125,120 75,120" fill={primaryColor} />
            <polygon points="100,60 135,95 125,120 100,122" fill={darkColor} opacity="0.2" />

            {/* Cheeks & Snout */}
            <polygon points="90,105 100,98 110,105 100,112" fill={lightColor} />
            <polygon points="96,104 100,101 104,104 100,107" fill="#f43f5e" />

            {/* Expressive Specular Catchlight Eyes */}
            {renderEye(82, 88, 6.5)}
            {renderEye(118, 88, 6.5)}

            {/* Paws */}
            <rect x="68" y="152" width="22" height="16" rx="6" fill={lightColor} stroke={primaryColor} strokeWidth="2" />
            <rect x="110" y="152" width="22" height="16" rx="6" fill={lightColor} stroke={primaryColor} strokeWidth="2" />
          </svg>
        );

      // 2. FOX (Spirit Fox, Flame Fox, Nine-Tailed Kitsune)
      case 'fox':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Dynamic Multi-Tails (1 tail for stg 1, 3 for stg 2, 9 for stg 3) */}
            <g style={{ transformOrigin: '140px 140px', animation: `${tailWhipAnim} 1.8s ease-in-out infinite` }}>
              <path d="M135 140 Q175 120 178 80 Q160 105 130 135" fill={primaryColor} />
              <polygon points="168,95 178,80 162,88" fill={lightColor} />
              {stage >= 2 && (
                <>
                  <path d="M135 140 Q185 145 188 115 Q165 125 132 142" fill={secondaryColor} />
                  <path d="M135 140 Q160 165 175 145 Q155 142 130 142" fill={primaryColor} />
                </>
              )}
              {stage >= 3 && (
                <>
                  <path d="M135 140 Q190 90 168 60 Q150 90 128 130" fill="#fde047" opacity="0.9" />
                  <path d="M135 140 Q145 70 130 50 Q125 85 124 130" fill={primaryColor} />
                  <path d="M135 140 Q198 130 190 160 Q168 150 132 142" fill={secondaryColor} />
                </>
              )}
            </g>

            {/* Fox Faceted Torso */}
            <polygon points="75,110 100,90 125,110 135,155 65,155" fill={primaryColor} />
            <polygon points="100,90 125,110 135,155 100,160" fill={darkColor} opacity="0.3" />
            <polygon points="85,115 100,105 115,115 108,145 92,145" fill={lightColor} />

            {/* Large Triangular Stylized Fox Ears */}
            <polygon points="64,72 50,22 84,52" fill={primaryColor} />
            <polygon points="62,64 56,32 78,50" fill={lightColor} />
            <polygon points="136,72 150,22 116,52" fill={primaryColor} />
            <polygon points="138,64 144,32 122,50" fill={lightColor} />

            {/* Sleek Diamond Head */}
            <polygon points="60,85 100,55 140,85 100,122" fill={primaryColor} />
            <polygon points="100,55 140,85 100,122" fill={darkColor} opacity="0.25" />
            <polygon points="90,105 100,96 110,105 100,118" fill={lightColor} />
            <polygon points="96,115 100,112 104,115 100,119" fill="#090d16" />

            {/* Cunning Slanted Eyes */}
            {renderEye(78, 80, 6)}
            {renderEye(122, 80, 6)}

            {/* Paws */}
            <rect x="72" y="152" width="18" height="18" rx="6" fill={darkColor} />
            <rect x="110" y="152" width="18" height="18" rx="6" fill={darkColor} />
          </svg>
        );

      // 3. SLIME (Arcane Slime: Gelatinous Transparency + Core Crystal)
      case 'slime':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* King Slime Crown for Stage 2 & 3 */}
            {stage >= 2 && (
              <g style={{ transformOrigin: '100px 60px', animation: `${breathAnim} 2s ease-in-out infinite` }}>
                <polygon points="76,60 70,35 85,48 100,28 115,48 130,35 124,60" fill="#fde047" stroke="#ca8a04" strokeWidth="2.5" />
                <circle cx="100" cy="42" r="4.5" fill="#ef4444" />
                <circle cx="85" cy="48" r="3" fill="#38bdf8" />
                <circle cx="115" cy="48" r="3" fill="#22c55e" />
              </g>
            )}

            {/* Outer Gelatinous Slime Body (Translucent) */}
            <path
              d="M100 65 C145 65 165 95 162 135 C160 162 140 168 100 168 C60 168 40 162 38 135 C35 95 55 65 100 65 Z"
              fill={primaryColor}
              fillOpacity="0.82"
              stroke={lightColor}
              strokeWidth="3.5"
            />

            {/* High-Gloss Highlight Reflection */}
            <ellipse cx="76" cy="88" rx="20" ry="10" transform="rotate(-30 76 88)" fill="#ffffff" fillOpacity="0.6" />
            <ellipse cx="64" cy="110" rx="6" ry="4" fill="#ffffff" fillOpacity="0.5" />

            {/* Floating Internal Elemental Core Crystal */}
            <g style={{ transformOrigin: '100px 125px', animation: `${coreFloatAnim} 2.5s ease-in-out infinite` }}>
              <polygon points="100,105 116,122 100,142 84,122" fill={secondaryColor} stroke="#ffffff" strokeWidth="2" />
              <polygon points="100,105 116,122 100,126 84,122" fill={lightColor} />
              <circle cx="100" cy="124" r="5" fill="#ffffff" />
            </g>

            {/* Happy Chibi Eyes */}
            {renderEye(78, 110, 6.5)}
            {renderEye(122, 110, 6.5)}

            {/* Cute Smile / Mouth */}
            <path d="M93 125 Q100 133 107 125" stroke="#090d16" strokeWidth="3" strokeLinecap="round" />
          </svg>
        );

      // 4. TURTLE (Armored Xuanwu / Water Cannon Tortoise)
      case 'turtle':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Twin Heavy Hydraulic Cannons for Stage 2 & 3 */}
            {stage >= 2 && (
              <>
                <g style={{ transformOrigin: '55px 70px', animation: `${tailWhipAnim} 3s ease-in-out infinite` }}>
                  <rect x="42" y="38" width="24" height="50" rx="6" transform="rotate(-18 54 63)" fill="#1e293b" stroke={primaryColor} strokeWidth="3" />
                  <circle cx="48" cy="38" r="9" fill={lightColor} />
                </g>
                <g style={{ transformOrigin: '145px 70px', animation: `${tailWhipAnim} 3s ease-in-out infinite` }}>
                  <rect x="134" y="38" width="24" height="50" rx="6" transform="rotate(18 146 63)" fill="#1e293b" stroke={primaryColor} strokeWidth="3" />
                  <circle cx="152" cy="38" r="9" fill={lightColor} />
                </g>
              </>
            )}

            {/* Xuanwu Spirit Serpent Coiling around Shell for Stage 3 */}
            {stage >= 3 && (
              <path
                d="M50 145 Q40 85 85 70 Q145 60 155 105 Q160 145 130 160"
                fill="none"
                stroke="#4ade80"
                strokeWidth="8"
                strokeLinecap="round"
                opacity="0.85"
              />
            )}

            {/* Massive 3D Faceted Carapace Shell */}
            <ellipse cx="100" cy="126" rx="60" ry="48" fill={darkColor} stroke={primaryColor} strokeWidth="4" />
            {/* Faceted Hexagonal Plates */}
            <polygon points="100,92 124,106 124,136 100,150 76,136 76,106" fill={secondaryColor} stroke={lightColor} strokeWidth="2.5" />
            <polygon points="100,92 124,106 100,120 76,106" fill={primaryColor} />

            {/* Sturdy Head */}
            <ellipse cx="100" cy="80" rx="34" ry="26" fill={primaryColor} stroke={darkColor} strokeWidth="2.5" />
            {/* Crown Crest */}
            <polygon points="88,60 100,40 112,60" fill="#fde047" stroke={secondaryColor} strokeWidth="2" />

            {renderEye(84, 78, 6)}
            {renderEye(116, 78, 6)}

            {/* Armored Legs */}
            <rect x="48" y="150" width="26" height="22" rx="8" fill={secondaryColor} stroke={lightColor} strokeWidth="2" />
            <rect x="126" y="150" width="26" height="22" rx="8" fill={secondaryColor} stroke={lightColor} strokeWidth="2" />
          </svg>
        );

      // 5. RAPTOR (Ancient Raptor, T-Rex, Primordial Beast)
      case 'raptor':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Long Prehistoric Balancing Tail */}
            <g style={{ transformOrigin: '140px 130px', animation: `${tailWhipAnim} 1.6s ease-in-out infinite` }}>
              <path d="M135 130 Q180 120 195 85 Q175 110 130 140" fill={primaryColor} />
              <polygon points="160,110 170,95 180,105 195,85 182,112" fill={darkColor} />
            </g>

            {/* Raptor Dinosaur Torso */}
            <polygon points="70,100 110,85 135,110 135,150 70,145" fill={primaryColor} />
            <polygon points="110,85 135,110 135,150 105,155" fill={darkColor} opacity="0.3" />

            {/* Back Spines & Feathers */}
            <polygon points="80,95 75,75 92,90" fill={secondaryColor} />
            <polygon points="98,90 100,68 112,88" fill={secondaryColor} />
            <polygon points="118,92 125,72 132,95" fill={secondaryColor} />

            {/* Predatory Raptor Head & Open Jaws */}
            <polygon points="50,90 100,55 125,85 115,110 50,110" fill={primaryColor} stroke={darkColor} strokeWidth="2" />
            <polygon points="52,108 58,102 64,108 70,102 76,108" fill="#ffffff" /> {/* Sharp Teeth */}

            {/* Fierce Eyes */}
            {renderEye(92, 75, 6)}

            {/* Powerful Bipedal Legs & Sickle Claw */}
            <polygon points="80,140 100,135 105,165 75,170" fill={darkColor} />
            <path d="M105 168 Q125 168 122 152 Q115 162 100 168" fill="#ffffff" /> {/* Sickle Claw */}
          </svg>
        );

      // 6. GOLEM (Arcane Rune Golem: Floating Monoliths)
      case 'golem':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Floating Massive Stone Fists */}
            <g style={{ transformOrigin: '35px 120px', animation: `${coreFloatAnim} 2.2s ease-in-out infinite` }}>
              <polygon points="25,95 50,85 60,115 45,140 20,125" fill={primaryColor} stroke={darkColor} strokeWidth="3" />
              <line x1="32" y1="105" x2="48" y2="120" stroke={lightColor} strokeWidth="3" />
            </g>
            <g style={{ transformOrigin: '165px 120px', animation: `${coreFloatAnim} 2.2s ease-in-out infinite 0.6s` }}>
              <polygon points="140,85 165,95 175,125 150,140 135,115" fill={primaryColor} stroke={darkColor} strokeWidth="3" />
              <line x1="148" y1="120" x2="164" y2="105" stroke={lightColor} strokeWidth="3" />
            </g>

            {/* Floating Monolithic Torso */}
            <polygon points="70,80 130,80 145,145 100,165 55,145" fill={darkColor} stroke={primaryColor} strokeWidth="4" />
            {/* Glowing Rune Core in Chest */}
            <g style={{ transformOrigin: '100px 120px', animation: `${haloSpinAnim} 8s linear infinite` }}>
              <polygon points="100,105 115,120 100,135 85,120" fill={lightColor} stroke="#ffffff" strokeWidth="2.5" />
              <circle cx="100" cy="120" r="5" fill="#ffffff" />
            </g>

            {/* Monolith Head with Glowing Visor */}
            <polygon points="75,55 125,55 115,82 85,82" fill={primaryColor} stroke={darkColor} strokeWidth="3" />
            <rect x="82" y="65" width="36" height="8" rx="3" fill={lightColor} />
            <circle cx="100" cy="69" r="3" fill="#ffffff" />
          </svg>
        );

      // 7. DRAGON (Fire Dragon, Sky Dragon, Primordial Dragon)
      case 'dragon':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Expansive Dragon Wings */}
            <g style={{ transformOrigin: '55px 90px', animation: `${wingFlapAnim} 1.5s ease-in-out infinite` }}>
              <path d="M55 90 C15 45 25 15 65 38 C35 10 75 15 88 55" fill={secondaryColor} stroke={primaryColor} strokeWidth="3" />
              <polygon points="65,38 75,15 88,55" fill={lightColor} opacity="0.6" />
            </g>
            <g style={{ transformOrigin: '145px 90px', animation: `${wingFlapAnim} 1.5s ease-in-out infinite` }}>
              <path d="M145 90 C185 45 175 15 135 38 C165 10 125 15 112 55" fill={secondaryColor} stroke={primaryColor} strokeWidth="3" />
              <polygon points="135,38 125,15 112,55" fill={lightColor} opacity="0.6" />
            </g>

            {/* Dragon Tail with Flame/Blade Tip */}
            <g style={{ transformOrigin: '140px 135px', animation: `${tailWhipAnim} 1.6s ease-in-out infinite` }}>
              <path d="M135 135 C175 128 190 92 172 68 C155 72 152 105 135 125" fill={primaryColor} />
              <polygon points="168,75 185,60 175,85" fill={lightColor} />
            </g>

            {/* Armored Dragon Body */}
            <polygon points="70,105 100,85 130,105 138,155 62,155" fill={darkColor} stroke={primaryColor} strokeWidth="3" />
            {/* Dragon Belly Scales */}
            <polygon points="85,115 100,105 115,115 112,148 88,148" fill={primaryColor} />

            {/* Majestic Horns */}
            <polygon points="75,55 45,15 88,42" fill="#fde047" stroke={secondaryColor} strokeWidth="2.5" />
            <polygon points="125,55 155,15 112,42" fill="#fde047" stroke={secondaryColor} strokeWidth="2.5" />

            {/* Dragon Head */}
            <polygon points="65,85 100,48 135,85 100,118" fill={secondaryColor} stroke={darkColor} strokeWidth="2.5" />
            <polygon points="88,105 94,105 91,114" fill="#ffffff" />
            <polygon points="112,105 106,105 109,114" fill="#ffffff" />

            {renderEye(80, 78, 6.5)}
            {renderEye(120, 78, 6.5)}

            {/* Talons */}
            <rect x="70" y="152" width="20" height="18" rx="6" fill="#fde047" />
            <rect x="110" y="152" width="20" height="18" rx="6" fill="#fde047" />
          </svg>
        );

      // 8. PHOENIX / AVIAN (Solar Phoenix, Thunderbird)
      case 'phoenix':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Multi-layered Feather Wings */}
            <g style={{ transformOrigin: '50px 95px', animation: `${wingFlapAnim} 1.4s ease-in-out infinite` }}>
              <path d="M50 95 L10 50 L40 68 L15 88 L55 98" fill={primaryColor} stroke="#fde047" strokeWidth="3" />
              <polygon points="10,50 35,40 40,68" fill={lightColor} />
            </g>
            <g style={{ transformOrigin: '150px 95px', animation: `${wingFlapAnim} 1.4s ease-in-out infinite` }}>
              <path d="M150 95 L190 50 L160 68 L185 88 L145 98" fill={primaryColor} stroke="#fde047" strokeWidth="3" />
              <polygon points="190,50 165,40 160,68" fill={lightColor} />
            </g>

            {/* Phoenix Flame Tail Streamers */}
            <g style={{ transformOrigin: '100px 145px', animation: `${tailWhipAnim} 1.8s ease-in-out infinite` }}>
              <path d="M92 145 Q80 185 65 195 Q85 180 96 148" fill="#fde047" />
              <path d="M100 145 Q100 190 100 200 Q105 185 104 148" fill="#ef4444" />
              <path d="M108 145 Q120 185 135 195 Q115 180 104 148" fill="#fde047" />
            </g>

            {/* Sleek Bird Torso */}
            <polygon points="78,100 100,85 122,100 120,148 80,148" fill={secondaryColor} stroke={primaryColor} strokeWidth="3" />
            <circle cx="100" cy="115" r="10" fill="#fde047" />

            {/* Crest of Fire */}
            <polygon points="90,45 100,18 110,45 100,35" fill="#fde047" stroke="#ffffff" strokeWidth="2" />

            {/* Avian Head & Golden Beak */}
            <polygon points="75,75 100,50 125,75 100,98" fill={primaryColor} stroke={darkColor} strokeWidth="2" />
            <polygon points="92,88 100,105 108,88" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />

            {renderEye(84, 72, 5.5)}
            {renderEye(116, 72, 5.5)}
          </svg>
        );

      // 9. ABERRANT / VOID ARCHON (Cosmic Void God, Corrupted Eyes & Dimensional Rings)
      case 'aberrant':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Rotating Void Ring */}
            <g style={{ transformOrigin: '100px 100px', animation: `${haloSpinAnim} 7s linear infinite` }}>
              <circle cx="100" cy="100" r="82" stroke="#c084fc" strokeWidth="2.5" strokeDasharray="12 8" />
              <polygon points="100,16 95,26 105,26" fill="#f43f5e" />
              <polygon points="100,184 95,174 105,174" fill="#f43f5e" />
            </g>

            {/* 6 Void Tendril Wings */}
            <g style={{ transformOrigin: '50px 90px', animation: `${wingFlapAnim} 1.6s ease-in-out infinite` }}>
              <path d="M50 90 L10 40 L45 65 L8 88 L52 98" fill="#581c87" stroke="#d8b4fe" strokeWidth="2.5" />
            </g>
            <g style={{ transformOrigin: '150px 90px', animation: `${wingFlapAnim} 1.6s ease-in-out infinite` }}>
              <path d="M150 90 L190 40 L155 65 L192 88 L148 98" fill="#581c87" stroke="#d8b4fe" strokeWidth="2.5" />
            </g>

            {/* Void Archon Armor Body */}
            <polygon points="65,100 100,80 135,100 125,162 75,162" fill="#1e1b4b" stroke="#a855f7" strokeWidth="3" />
            {/* Crimson Void Singularity Core */}
            <circle cx="100" cy="122" r="14" fill="#f43f5e" stroke="#fde047" strokeWidth="2.5" />

            {/* Void Crown Horns */}
            <polygon points="70,55 45,15 85,42" fill="#7e22ce" stroke="#fde047" strokeWidth="2" />
            <polygon points="130,55 155,15 115,42" fill="#7e22ce" stroke="#fde047" strokeWidth="2" />

            {/* Head */}
            <polygon points="68,78 100,48 132,78 100,105" fill="#2e1065" stroke="#e9d5ff" strokeWidth="2.5" />

            {/* Piercing Crimson-Violet Eyes */}
            {renderEye(82, 75, 6)}
            {renderEye(118, 75, 6)}
          </svg>
        );

      // 10. DEFAULT / WOLF / TITAN (Wild Wolf, Titan Beast)
      default:
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Wolf Tail */}
            <g style={{ transformOrigin: '135px 135px', animation: `${tailWhipAnim} 1.5s ease-in-out infinite` }}>
              <path d="M130 135 Q175 140 185 105 Q165 115 130 142" fill={primaryColor} />
            </g>

            {/* Muscular Low-Poly Torso */}
            <polygon points="70,105 100,85 130,105 138,155 62,155" fill={primaryColor} />
            <polygon points="100,85 130,105 138,155 100,160" fill={darkColor} opacity="0.25" />
            <polygon points="85,115 100,105 115,115 110,145 90,145" fill={lightColor} />

            {/* Wolf Mane & Spiky Ears */}
            <polygon points="68,68 54,25 86,48" fill={primaryColor} />
            <polygon points="66,60 60,35 80,48" fill={lightColor} />
            <polygon points="132,68 146,25 114,48" fill={primaryColor} />
            <polygon points="134,60 140,35 120,48" fill={lightColor} />

            {/* Wolf Head */}
            <polygon points="65,82 100,50 135,82 100,118" fill={primaryColor} stroke={darkColor} strokeWidth="2.5" />
            <polygon points="90,102 100,94 110,102 100,114" fill={lightColor} />
            <polygon points="96,110 100,107 104,110 100,115" fill="#090d16" />

            {renderEye(80, 75, 6)}
            {renderEye(120, 75, 6)}

            {/* Paws */}
            <rect x="70" y="152" width="20" height="18" rx="6" fill={darkColor} />
            <rect x="110" y="152" width="20" height="18" rx="6" fill={darkColor} />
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
            ? 'translateX(-38px) scale(1.15)'
            : 'translateX(38px) scale(1.15)'
          : isHurt
          ? isOpponent
            ? 'translateX(20px) scale(0.92)'
            : 'translateX(-20px) scale(0.92)'
          : isFainted
          ? 'scale(0.75) rotate(35deg) opacity(0.3)'
          : 'none',
        transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease',
        animation: !isHurt && !isFainted
          ? isWalking
            ? `${walkBobAnim} 0.9s ease-in-out infinite`
            : `${breathAnim} 2.4s ease-in-out infinite`
          : 'none',
        filter: isHurt ? 'brightness(2.2) drop-shadow(0 0 16px #ef4444)' : 'none',
      }}
    >
      {/* Elemental Aura Glow */}
      <Box
        sx={{
          position: 'absolute',
          width: size * 0.9,
          height: size * 0.9,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${glowColor} 0%, rgba(0,0,0,0) 70%)`,
          animation: `${auraPulseAnim} 2.4s ease-in-out infinite`,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Special Variant Badge / Crown */}
      {(variant === 'celestial' || variant === 'corrupted' || variant === 'shiny' || rarity === 'Mythic' || rarity === 'UR') &&
        !isFainted && (
          <Box
            sx={{
              position: 'absolute',
              top: -6,
              left: '50%',
              transform: 'translateX(-50%)',
              fontSize: size > 80 ? '1rem' : '0.72rem',
              filter: 'drop-shadow(0 0 6px #fde047)',
              zIndex: 3,
              pointerEvents: 'none',
            }}
          >
            {variant === 'celestial'
              ? '🌟'
              : variant === 'corrupted'
              ? '🌑⚡'
              : variant === 'shiny'
              ? '✨'
              : '👑'}
          </Box>
        )}

      {/* Horizontally Flipped Container */}
      <Box
        sx={{
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: shouldFlipLeft ? 'scaleX(-1)' : 'scaleX(1)',
        }}
      >
        {renderBeastModel()}
      </Box>
    </Box>
  );
};
