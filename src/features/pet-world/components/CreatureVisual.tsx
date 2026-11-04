import React from 'react';
import { Box, keyframes } from '@mui/material';

const battlePulse = keyframes`
  0% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-7px) scale(1.02); }
  100% { transform: translateY(0px) scale(1); }
`;

const blinkEyes = keyframes`
  0%, 94%, 100% { transform: scaleY(1); }
  97% { transform: scaleY(0.1); }
`;

const eatingChew = keyframes`
  0%, 100% { transform: translateY(0) scale(1); }
  25% { transform: translateY(-4px) scale(1.04, 0.96); }
  50% { transform: translateY(2px) scale(0.97, 1.03); }
  75% { transform: translateY(-2px) scale(1.02, 0.98); }
`;

const tailWag = keyframes`
  0% { transform: rotate(0deg); }
  25% { transform: rotate(10deg); }
  75% { transform: rotate(-10deg); }
  100% { transform: rotate(0deg); }
`;

const wingFlap = keyframes`
  0% { transform: rotate(0deg); }
  50% { transform: rotate(16deg); }
  100% { transform: rotate(0deg); }
`;

const hitFlinch = keyframes`
  0% { transform: translateX(0) scale(1); filter: brightness(1); }
  20% { transform: translateX(-16px) scale(0.94); filter: brightness(2.2); }
  40% { transform: translateX(10px) scale(1.02); filter: brightness(1.8); }
  60% { transform: translateX(-6px); filter: brightness(1.2); }
  100% { transform: translateX(0) scale(1); filter: brightness(1); }
`;

const victoryHop = keyframes`
  0%, 100% { transform: translateY(0) scale(1); }
  30% { transform: translateY(-22px) scale(1.08, 0.92); }
  60% { transform: translateY(0) scale(0.94, 1.06); }
  80% { transform: translateY(-10px) scale(1.03); }
`;

const auraGlow = keyframes`
  0% { opacity: 0.45; transform: scale(0.96); }
  50% { opacity: 0.85; transform: scale(1.05); }
  100% { opacity: 0.45; transform: scale(0.96); }
`;

export interface CreatureVisualProps {
  speciesId: string;
  element: string;
  size?: number;
  isAttacking?: boolean;
  isHurt?: boolean;
  state?: 'idle' | 'walking' | 'running' | 'sleeping' | 'happy' | 'eating' | 'playing' | 'attacking' | 'hurt' | 'victory';
  mood?: string;
  evolutionTier?: number;
  level?: number;
  showStageBadge?: boolean;
}

export function CreatureVisual({
  speciesId,
  element,
  size = 180,
  isAttacking = false,
  isHurt = false,
  state = 'idle',
  mood = 'neutral',
  evolutionTier = 1,
  level,
  showStageBadge = false,
}: CreatureVisualProps) {
  const isSleeping = state === 'sleeping' || mood === 'sleepy';
  const isHappy = state === 'happy' || state === 'victory' || mood === 'happy' || mood === 'excited';
  const isEating = state === 'eating';
  const isHurtState = state === 'hurt' || isHurt;

  // Element Aura Gradient Colors
  const getElementColor = () => {
    switch (element.toLowerCase()) {
      case 'fire':
        return { primary: '#f97316', secondary: '#ef4444', glow: 'rgba(239, 68, 68, 0.45)' };
      case 'water':
        return { primary: '#0284c7', secondary: '#06b6d4', glow: 'rgba(6, 182, 212, 0.45)' };
      case 'earth':
        return { primary: '#84cc16', secondary: '#65a30d', glow: 'rgba(101, 163, 13, 0.45)' };
      case 'lightning':
        return { primary: '#eab308', secondary: '#facc15', glow: 'rgba(250, 204, 21, 0.5)' };
      case 'ice':
        return { primary: '#38bdf8', secondary: '#bae6fd', glow: 'rgba(56, 189, 248, 0.45)' };
      case 'nature':
        return { primary: '#10b981', secondary: '#22c55e', glow: 'rgba(34, 197, 94, 0.45)' };
      case 'dark':
        return { primary: '#8b5cf6', secondary: '#4c1d95', glow: 'rgba(139, 92, 246, 0.5)' };
      case 'light':
        return { primary: '#fbbf24', secondary: '#fef08a', glow: 'rgba(251, 191, 36, 0.55)' };
      default:
        return { primary: '#a1a1aa', secondary: '#71717a', glow: 'rgba(161, 161, 170, 0.3)' };
    }
  };

  const elemColors = getElementColor();

  // Eye Rendering helper based on state
  const renderEyes = (leftX: number, leftY: number, rightX: number, rightY: number, eyeRadius: number = 5, eyeColor: string = '#1e293b') => {
    if (isSleeping) {
      return (
        <g stroke={eyeColor} strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d={`M${leftX - 6} ${leftY} Q${leftX} ${leftY + 5} ${leftX + 6} ${leftY}`} />
          <path d={`M${rightX - 6} ${rightY} Q${rightX} ${rightY + 5} ${rightX + 6} ${rightY}`} />
        </g>
      );
    }
    if (isHurtState) {
      return (
        <g stroke={eyeColor} strokeWidth="3" strokeLinecap="round">
          <line x1={leftX - 5} y1={leftY - 4} x2={leftX + 5} y2={leftY + 4} />
          <line x1={leftX - 5} y1={leftY + 4} x2={leftX + 5} y2={leftY - 4} />
          <line x1={rightX - 5} y1={rightY - 4} x2={rightX + 5} y2={rightY + 4} />
          <line x1={rightX - 5} y1={rightY + 4} x2={rightX + 5} y2={rightY - 4} />
        </g>
      );
    }
    if (isHappy) {
      return (
        <g stroke={eyeColor} strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d={`M${leftX - 6} ${leftY + 2} Q${leftX} ${leftY - 6} ${leftX + 6} ${leftY + 2}`} />
          <path d={`M${rightX - 6} ${rightY + 2} Q${rightX} ${rightY - 6} ${rightX + 6} ${rightY + 2}`} />
        </g>
      );
    }
    // Normal blinking eyes
    return (
      <g style={{ transformOrigin: `${(leftX + rightX) / 2}px ${leftY}px`, animation: `${blinkEyes} 4s infinite ease-in-out` }}>
        <circle cx={leftX} cy={leftY} r={eyeRadius} fill={eyeColor} />
        <circle cx={leftX + 1.5} cy={leftY - 1.5} r={eyeRadius * 0.4} fill="#ffffff" />
        <circle cx={rightX} cy={rightY} r={eyeRadius} fill={eyeColor} />
        <circle cx={rightX + 1.5} cy={rightY - 1.5} r={eyeRadius * 0.4} fill="#ffffff" />
      </g>
    );
  };

  const renderCreatureSvg = () => {
    switch (speciesId) {
      // -----------------------------------------------------------------------
      // 1. STARTER 1: Ember Wolf (Fire / Attacker)
      // -----------------------------------------------------------------------
      case 'ember_wolf':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Tail */}
            <path
              d="M140 135 C170 125 185 105 175 85 C160 85 155 105 145 125"
              fill="#f97316"
              style={{ transformOrigin: '140px 135px', animation: `${tailWag} 1.4s ease-in-out infinite` }}
            />
            {/* Blazing Flame Mane */}
            <path d="M42 80 Q25 40 55 55 Q40 25 75 45 Q70 15 100 35 Q130 15 125 45 Q160 25 145 55 Q175 40 158 80" fill="#f97316" />
            <path d="M52 80 Q40 50 65 60 Q55 35 80 50 Q80 28 100 45 Q120 28 120 50 Q145 35 135 60 Q160 50 148 80" fill="#facc15" />
            {/* Body */}
            <ellipse cx="100" cy="130" rx="52" ry="42" fill="#991b1b" />
            <ellipse cx="100" cy="136" rx="30" ry="28" fill="#f97316" />
            {/* Head */}
            <polygon points="65,90 100,50 135,90 100,125" fill="#7f1d1d" />
            {/* Ears */}
            <polygon points="65,70 50,30 85,55" fill="#991b1b" />
            <polygon points="135,70 150,30 115,55" fill="#991b1b" />
            {/* Eyes */}
            {renderEyes(82, 80, 118, 80, 6, '#fef08a')}
            {/* Fangs */}
            <polygon points="92,108 96,108 94,116" fill="#ffffff" />
            <polygon points="108,108 104,108 106,116" fill="#ffffff" />
            {/* Paws */}
            <polygon points="70,165 80,150 90,165" fill="#450a0a" />
            <polygon points="110,165 120,150 130,165" fill="#450a0a" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 2. STARTER 2: Moss Golem (Earth / Tank)
      // -----------------------------------------------------------------------
      case 'moss_golem':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Heavy Stone Body */}
            <rect x="50" y="80" width="100" height="85" rx="25" fill="#475569" stroke="#334155" strokeWidth="4" />
            <rect x="65" y="45" width="70" height="55" rx="15" fill="#64748b" stroke="#334155" strokeWidth="4" />
            {/* Moss Overlay Patches */}
            <path d="M50 85 Q70 75 85 85 Q80 100 65 105 Z" fill="#65a30d" />
            <path d="M120 120 Q145 110 150 130 Q135 145 120 135 Z" fill="#65a30d" />
            <path d="M75 45 Q90 35 110 45 Q105 55 85 55 Z" fill="#84cc16" />
            {/* Sprout on head */}
            <path d="M100 45 Q95 28 85 30 Q90 40 100 45 Z" fill="#a3e635" />
            <path d="M100 45 Q105 28 115 30 Q110 40 100 45 Z" fill="#a3e635" />
            {/* Rune Eyes */}
            {isSleeping ? (
              <g stroke="#a3e635" strokeWidth="3" strokeLinecap="round">
                <line x1="74" y1="68" x2="88" y2="68" />
                <line x1="112" y1="68" x2="126" y2="68" />
              </g>
            ) : isHurtState ? (
              <g stroke="#f87171" strokeWidth="3" strokeLinecap="round">
                <line x1="76" y1="65" x2="86" y2="71" />
                <line x1="76" y1="71" x2="86" y2="65" />
                <line x1="114" y1="65" x2="124" y2="71" />
                <line x1="114" y1="71" x2="124" y2="65" />
              </g>
            ) : (
              <>
                <rect x="76" y="65" width="14" height="6" rx="2" fill="#a3e635" />
                <rect x="110" y="65" width="14" height="6" rx="2" fill="#a3e635" />
              </>
            )}
            {/* Colossal Floating Fists */}
            <circle cx="38" cy="125" r="22" fill="#334155" stroke="#475569" strokeWidth="3" />
            <circle cx="162" cy="125" r="22" fill="#334155" stroke="#475569" strokeWidth="3" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 3. STARTER 3: Storm Hawk (Lightning / Assassin)
      // -----------------------------------------------------------------------
      case 'storm_hawk':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Thunder Crest */}
            <polygon points="100,18 108,42 125,28 115,52 135,48 110,68" fill="#facc15" />
            {/* Spread Lightning Wings */}
            <path
              d="M40 85 L8 50 L35 70 L12 92 L50 95"
              fill="#0284c7"
              stroke="#38bdf8"
              strokeWidth="3"
              style={{ transformOrigin: '45px 85px', animation: `${wingFlap} 1.6s ease-in-out infinite` }}
            />
            <path
              d="M160 85 L192 50 L165 70 L188 92 L150 95"
              fill="#0284c7"
              stroke="#38bdf8"
              strokeWidth="3"
              style={{ transformOrigin: '155px 85px', animation: `${wingFlap} 1.6s ease-in-out infinite` }}
            />
            {/* Body */}
            <ellipse cx="100" cy="115" rx="42" ry="48" fill="#0369a1" />
            <ellipse cx="100" cy="122" rx="24" ry="32" fill="#facc15" />
            {/* Sharp Eyes & Beak */}
            {renderEyes(84, 76, 116, 76, 7, '#0f172a')}
            <polygon points="94,84 106,84 100,102" fill="#ea580c" />
            {/* Lightning Talons */}
            <polygon points="80,165 85,150 90,165" fill="#facc15" />
            <polygon points="110,165 115,150 120,165" fill="#facc15" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 4. STARTER 4: Frost Serpent (Ice / Controller)
      // -----------------------------------------------------------------------
      case 'frost_serpent':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Glacial Coils */}
            <path
              d="M50 140 C30 100 80 80 120 100 C160 120 170 160 130 170 C90 180 60 160 50 140"
              stroke="#38bdf8"
              strokeWidth="24"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M60 135 C45 105 85 90 120 105 C155 120 160 150 130 160"
              stroke="#bae6fd"
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
            />
            {/* Serpent Head */}
            <ellipse cx="100" cy="72" rx="34" ry="26" fill="#0284c7" />
            {/* Ice Horns */}
            <polygon points="78,58 62,26 88,48" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2" />
            <polygon points="122,58 138,26 112,48" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2" />
            {/* Piercing Cold Eyes */}
            {renderEyes(86, 70, 114, 70, 5, '#ffffff')}
            {/* Forked Ice Tongue */}
            {!isSleeping && (
              <path d="M100 95 L100 108 L94 114 M100 108 L106 114" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
            )}
          </svg>
        );

      // -----------------------------------------------------------------------
      // 5. STARTER 5: Bloom Guardian (Nature / Support)
      // -----------------------------------------------------------------------
      case 'bloom_guardian':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Petal Wings */}
            <ellipse
              cx="55"
              cy="85"
              rx="30"
              ry="18"
              fill="#f472b6"
              style={{ transformOrigin: '55px 85px', animation: `${wingFlap} 2s ease-in-out infinite` }}
            />
            <ellipse
              cx="145"
              cy="85"
              rx="30"
              ry="18"
              fill="#f472b6"
              style={{ transformOrigin: '145px 85px', animation: `${wingFlap} 2s ease-in-out infinite` }}
            />
            {/* Fairy Spirit Body */}
            <ellipse cx="100" cy="125" rx="36" ry="42" fill="#15803d" />
            <ellipse cx="100" cy="80" rx="32" ry="28" fill="#bbf7d0" />
            {/* Lotus Blossom Crown */}
            <path d="M80 58 Q100 32 120 58 Q100 48 80 58 Z" fill="#ec4899" />
            <circle cx="100" cy="46" r="4" fill="#facc15" />
            {/* Friendly Gentle Eyes */}
            {renderEyes(88, 80, 112, 80, 5, '#14532d')}
            {/* Smile */}
            {!isSleeping && (
              <path d="M94 92 Q100 97 106 92" stroke="#14532d" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
        );

      // -----------------------------------------------------------------------
      // 6. BOSS & ELITE: Shadow Abyss Tiger (Bạch Hổ Hắc Ám - Dark / Assassin)
      // -----------------------------------------------------------------------
      case 'shadow_abyss_tiger':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Void Aura Tendrils */}
            <path d="M30 110 Q10 80 35 60 Q20 40 48 50" stroke="#7c3aed" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
            <path d="M170 110 Q190 80 165 60 Q180 40 152 50" stroke="#7c3aed" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
            {/* Twin Whip Tails */}
            <path
              d="M140 140 C175 145 185 115 170 95"
              stroke="#e2e8f0"
              strokeWidth="8"
              strokeLinecap="round"
              style={{ transformOrigin: '140px 140px', animation: `${tailWag} 1.2s ease-in-out infinite` }}
            />
            <path
              d="M145 145 C185 155 195 125 180 105"
              stroke="#7c3aed"
              strokeWidth="5"
              strokeLinecap="round"
              style={{ transformOrigin: '145px 145px', animation: `${tailWag} 1.5s ease-in-out infinite` }}
            />
            {/* White-Tiger Muscular Body */}
            <ellipse cx="100" cy="130" rx="55" ry="44" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
            {/* Dark Void Tiger Stripes */}
            <path d="M60 120 L80 124 L65 132" fill="#4c1d95" />
            <path d="M140 120 L120 124 L135 132" fill="#4c1d95" />
            <path d="M58 142 L78 145 L62 152" fill="#4c1d95" />
            <path d="M142 142 L122 145 L138 152" fill="#4c1d95" />
            {/* Fierce Tiger Head */}
            <ellipse cx="100" cy="85" rx="44" ry="36" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
            {/* Ears with dark tufts */}
            <polygon points="62,65 50,32 78,52" fill="#1e293b" />
            <polygon points="66,62 56,38 74,52" fill="#a855f7" />
            <polygon points="138,65 150,32 122,52" fill="#1e293b" />
            <polygon points="134,62 144,38 126,52" fill="#a855f7" />
            {/* Forehead King/Void Mark */}
            <polygon points="100,58 92,68 108,68" fill="#6d28d9" />
            <path d="M90 62 L110 62" stroke="#6d28d9" strokeWidth="2" />
            {/* Piercing Glowing Eyes */}
            {renderEyes(82, 80, 118, 80, 6, '#a855f7')}
            {/* Long Saber Fangs */}
            <polygon points="88,98 94,98 90,116" fill="#ffffff" stroke="#334155" strokeWidth="1" />
            <polygon points="112,98 106,98 110,116" fill="#ffffff" stroke="#334155" strokeWidth="1" />
            {/* Dark Claws */}
            <ellipse cx="75" cy="165" rx="14" ry="10" fill="#1e293b" />
            <ellipse cx="125" cy="165" rx="14" ry="10" fill="#1e293b" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 7. BACKEND SPECIES: Flame Drake (Fire / Attacker)
      // -----------------------------------------------------------------------
      case 'flame_drake':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Giant Draconic Wings */}
            <path
              d="M45 100 C15 65 30 40 60 55 C40 30 75 35 85 65"
              fill="#dc2626"
              stroke="#991b1b"
              strokeWidth="2.5"
              style={{ transformOrigin: '50px 100px', animation: `${wingFlap} 1.8s ease-in-out infinite` }}
            />
            <path
              d="M155 100 C185 65 170 40 140 55 C160 30 125 35 115 65"
              fill="#dc2626"
              stroke="#991b1b"
              strokeWidth="2.5"
              style={{ transformOrigin: '150px 100px', animation: `${wingFlap} 1.8s ease-in-out infinite` }}
            />
            {/* Armored Dragon Body */}
            <ellipse cx="100" cy="128" rx="46" ry="42" fill="#b91c1c" />
            <ellipse cx="100" cy="134" rx="26" ry="28" fill="#fef08a" />
            {/* Swept Horns */}
            <polygon points="75,50 60,20 86,42" fill="#f59e0b" />
            <polygon points="125,50 140,20 114,42" fill="#f59e0b" />
            {/* Dragon Head */}
            <polygon points="68,82 100,52 132,82 100,105" fill="#991b1b" />
            {/* Glowing Golden Slit Eyes */}
            {renderEyes(84, 76, 116, 76, 5, '#fef08a')}
            {/* Snout smoke */}
            <ellipse cx="100" cy="94" rx="10" ry="6" fill="#7f1d1d" />
            <circle cx="96" cy="94" r="1.5" fill="#fef08a" />
            <circle cx="104" cy="94" r="1.5" fill="#fef08a" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 8. BACKEND SPECIES: Crystal Rhino (Earth / Tank)
      // -----------------------------------------------------------------------
      case 'crystal_rhino':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Massive Faceted Quadruped Body */}
            <rect x="52" y="85" width="96" height="75" rx="20" fill="#475569" stroke="#334155" strokeWidth="3" />
            {/* Amethyst / Crystal Dorsal Plates */}
            <polygon points="65,85 75,55 85,85" fill="#a855f7" stroke="#7c3aed" strokeWidth="2" />
            <polygon points="90,85 100,45 110,85" fill="#c084fc" stroke="#7c3aed" strokeWidth="2" />
            <polygon points="115,85 125,55 135,85" fill="#a855f7" stroke="#7c3aed" strokeWidth="2" />
            {/* Rhino Head */}
            <polygon points="62,110 100,70 138,110 100,140" fill="#64748b" />
            {/* Enormous Glowing Prism Horn */}
            <polygon points="100,30 90,85 110,85" fill="#e9d5ff" stroke="#a855f7" strokeWidth="3" />
            {/* Eyes */}
            {renderEyes(82, 100, 118, 100, 5, '#e9d5ff')}
            {/* Sturdy Pillars / Legs */}
            <rect x="60" y="150" width="22" height="24" rx="6" fill="#334155" />
            <rect x="118" y="150" width="22" height="24" rx="6" fill="#334155" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 9. BACKEND SPECIES: Thunder Panther (Lightning / Assassin)
      // -----------------------------------------------------------------------
      case 'thunder_panther':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Lightning Bolt Tail */}
            <path
              d="M140 135 L170 110 L160 100 L185 75"
              stroke="#facc15"
              strokeWidth="6"
              strokeLinecap="round"
              fill="none"
              style={{ transformOrigin: '140px 135px', animation: `${tailWag} 1s ease-in-out infinite` }}
            />
            {/* Sleek Obsidian Body */}
            <ellipse cx="100" cy="128" rx="50" ry="38" fill="#0f172a" stroke="#1e293b" strokeWidth="2" />
            {/* Lightning Rib Stripes */}
            <path d="M80 120 L95 130" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
            <path d="M120 120 L105 130" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
            {/* Panther Head */}
            <circle cx="100" cy="85" r="36" fill="#0f172a" stroke="#1e293b" strokeWidth="2" />
            {/* Ears */}
            <polygon points="68,65 60,38 84,55" fill="#0284c7" />
            <polygon points="132,65 140,38 116,55" fill="#0284c7" />
            {/* Long Electric Whisker Conductors */}
            <path d="M68 95 L40 90 M68 100 L42 105" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M132 95 L160 90 M132 100 L158 105" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
            {/* Electric Blue Eyes */}
            {renderEyes(84, 82, 116, 82, 6, '#38bdf8')}
          </svg>
        );

      // -----------------------------------------------------------------------
      // 10. BACKEND SPECIES: Coral Leviathan (Water / Tank)
      // -----------------------------------------------------------------------
      case 'coral_leviathan':
      case 'abyss_shark':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Dorsal Shark Fin */}
            <polygon points="100,25 82,75 118,75" fill="#0369a1" stroke="#38bdf8" strokeWidth="2" />
            {/* Sweeping Pectoral Fins */}
            <path d="M48 115 C20 115 15 145 42 140" fill="#0284c7" />
            <path d="M152 115 C180 115 185 145 158 140" fill="#0284c7" />
            {/* Streamlined Hydro Body */}
            <ellipse cx="100" cy="115" rx="55" ry="46" fill="#0284c7" />
            <ellipse cx="100" cy="122" rx="35" ry="32" fill="#bae6fd" />
            {/* Coral Horns (if leviathan) */}
            {speciesId === 'coral_leviathan' && (
              <>
                <path d="M75 60 Q60 35 68 25 Q75 35 85 55" fill="#f43f5e" />
                <path d="M125 60 Q140 35 132 25 Q125 35 115 55" fill="#f43f5e" />
              </>
            )}
            {/* Bioluminescent Gill Slits */}
            <path d="M72 110 Q70 125 72 140" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            <path d="M128 110 Q130 125 128 140" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            {/* Glowing Deep Sea Eyes */}
            {renderEyes(84, 88, 116, 88, 6, '#082f49')}
            {/* Predator Jaw */}
            <path d="M86 112 Q100 122 114 112" stroke="#082f49" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 11. LEGACY PET: Cat Tuxedo (Cyber / Clockwork)
      // -----------------------------------------------------------------------
      case 'cat_tuxedo':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Tail */}
            <path
              d="M145 130 C175 110 180 80 165 70"
              stroke="#334155"
              strokeWidth="12"
              strokeLinecap="round"
              style={{ transformOrigin: '145px 130px', animation: `${tailWag} 1.5s ease-in-out infinite` }}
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
            {renderEyes(86, 92, 114, 92, 6, '#10b981')}
            <polygon points="98,102 102,102 100,105" fill="#f472b6" />
            <path d="M96 107 Q100 111 104 107" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="80" cy="165" rx="14" ry="10" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
            <ellipse cx="120" cy="165" rx="14" ry="10" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 12. LEGACY PET: Dog Shiba (Plasma / Heroic)
      // -----------------------------------------------------------------------
      case 'dog_shiba':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            <path
              d="M145 130 C165 125 170 110 160 100"
              stroke="#d97706"
              strokeWidth="12"
              strokeLinecap="round"
              style={{ transformOrigin: '145px 130px', animation: `${tailWag} 1s ease-in-out infinite` }}
            />
            <ellipse cx="100" cy="130" rx="55" ry="45" fill="#f59e0b" />
            <ellipse cx="100" cy="136" rx="35" ry="32" fill="#fef3c7" />
            <polygon points="60,85 75,50 92,80" fill="#d97706" />
            <polygon points="140,85 125,50 108,80" fill="#d97706" />
            <circle cx="100" cy="95" r="42" fill="#f59e0b" />
            <ellipse cx="100" cy="106" rx="22" ry="16" fill="#fef3c7" />
            {renderEyes(86, 92, 114, 92, 6, '#78350f')}
            <ellipse cx="100" cy="103" rx="4" ry="3" fill="#1e293b" />
            <path d="M96 108 Q100 113 104 108" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="76" cy="104" r="5" fill="rgba(244, 63, 94, 0.4)" />
            <circle cx="124" cy="104" r="5" fill="rgba(244, 63, 94, 0.4)" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 13. LEGACY PET: Rabbit Cloud (Wind / Nimbulet)
      // -----------------------------------------------------------------------
      case 'rabbit_cloud':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Long Floppy Ears */}
            <ellipse cx="75" cy="42" rx="12" ry="35" fill="#f1f5f9" />
            <ellipse cx="75" cy="42" rx="7" ry="26" fill="#fbcfe8" />
            <ellipse cx="125" cy="42" rx="12" ry="35" fill="#f1f5f9" />
            <ellipse cx="125" cy="42" rx="7" ry="26" fill="#fbcfe8" />
            {/* Cloud Body */}
            <ellipse cx="100" cy="130" rx="55" ry="45" fill="#f1f5f9" />
            <ellipse cx="100" cy="136" rx="35" ry="32" fill="#ffffff" />
            <circle cx="100" cy="95" r="42" fill="#f1f5f9" />
            {renderEyes(86, 92, 114, 92, 5, '#be185d')}
            <polygon points="98,102 102,102 100,105" fill="#f43f5e" />
            <circle cx="75" cy="102" r="7" fill="rgba(244, 114, 182, 0.5)" />
            <circle cx="125" cy="102" r="7" fill="rgba(244, 114, 182, 0.5)" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 14. LEGACY PET: Capybara Cozy (Earth / Hot-Spring Sage)
      // -----------------------------------------------------------------------
      case 'capybara_cozy':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Tangerine Yuzu on Head */}
            <circle cx="100" cy="48" r="11" fill="#ea580c" />
            <path d="M100 37 Q106 32 112 35" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" />
            {/* Head & Body */}
            <rect x="55" y="65" width="90" height="60" rx="20" fill="#a16207" />
            <rect x="50" y="115" width="100" height="50" rx="20" fill="#854d0e" />
            <circle cx="62" cy="70" r="7" fill="#713f12" />
            <circle cx="138" cy="70" r="7" fill="#713f12" />
            {/* Zen Eyes */}
            {isHurtState ? (
              renderEyes(85, 88, 115, 88, 5, '#451a03')
            ) : (
              <g stroke="#451a03" strokeWidth="3" strokeLinecap="round">
                <line x1="78" y1="88" x2="92" y2="88" />
                <line x1="108" y1="88" x2="122" y2="88" />
              </g>
            )}
            <ellipse cx="100" cy="105" rx="16" ry="12" fill="#713f12" />
            <circle cx="95" cy="105" r="2" fill="#ffffff" />
            <circle cx="105" cy="105" r="2" fill="#ffffff" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 15. LEGACY PET: Owl Night (Light/Support - Astrowl)
      // -----------------------------------------------------------------------
      case 'owl_night':
      case 'lunar_stag':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Wings */}
            <path
              d="M45 100 C28 115 32 145 48 155"
              stroke="#475569"
              strokeWidth="10"
              strokeLinecap="round"
              style={{ transformOrigin: '45px 100px', animation: `${wingFlap} 2s ease-in-out infinite` }}
            />
            <path
              d="M155 100 C172 115 168 145 152 155"
              stroke="#475569"
              strokeWidth="10"
              strokeLinecap="round"
              style={{ transformOrigin: '155px 100px', animation: `${wingFlap} 2s ease-in-out infinite` }}
            />
            <ellipse cx="100" cy="125" rx="50" ry="45" fill="#334155" />
            <ellipse cx="100" cy="132" rx="30" ry="30" fill="#e2e8f0" />
            <polygon points="65,75 55,45 80,65" fill="#1e293b" />
            <polygon points="135,75 145,45 120,65" fill="#1e293b" />
            <circle cx="78" cy="88" r="16" fill="#fef08a" stroke="#1e293b" strokeWidth="3" />
            <circle cx="122" cy="88" r="16" fill="#fef08a" stroke="#1e293b" strokeWidth="3" />
            {renderEyes(78, 88, 122, 88, 7, '#0f172a')}
            <polygon points="96,96 104,96 100,105" fill="#f59e0b" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 16. LEGACY PET: Axolotl Pink (Water/Bubble Spirit)
      // -----------------------------------------------------------------------
      case 'axolotl_pink':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Gills */}
            <path d="M55 75 Q40 60 50 45 Q62 60 62 75" fill="#f43f5e" />
            <path d="M50 90 Q30 85 40 70 Q58 80 58 90" fill="#fb7185" />
            <path d="M145 75 Q160 60 150 45 Q138 60 138 75" fill="#f43f5e" />
            <path d="M150 90 Q170 85 160 70 Q142 80 142 90" fill="#fb7185" />
            <ellipse cx="100" cy="130" rx="45" ry="40" fill="#fbcfe8" />
            <ellipse cx="100" cy="90" rx="45" ry="35" fill="#fce7f3" />
            {renderEyes(86, 88, 114, 88, 5, '#831843')}
            <path d="M92 98 Q100 105 108 98" stroke="#be185d" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="76" cy="94" r="5" fill="rgba(244, 63, 94, 0.4)" />
            <circle cx="124" cy="94" r="5" fill="rgba(244, 63, 94, 0.4)" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 17. LEGACY PET: Frog Tree (Nature / Mystic Rain Frog)
      // -----------------------------------------------------------------------
      case 'frog_tree':
      case 'venom_spider':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            <circle cx="72" cy="72" r="18" fill="#16a34a" />
            <circle cx="128" cy="72" r="18" fill="#16a34a" />
            <ellipse cx="100" cy="130" rx="50" ry="42" fill="#22c55e" />
            <ellipse cx="100" cy="135" rx="30" ry="28" fill="#bbf7d0" />
            <ellipse cx="100" cy="95" rx="46" ry="32" fill="#16a34a" />
            <circle cx="72" cy="72" r="12" fill="#fef08a" />
            <circle cx="128" cy="72" r="12" fill="#fef08a" />
            {renderEyes(72, 72, 128, 72, 6, '#14532d')}
            <path d="M80 105 Q100 115 120 105" stroke="#14532d" strokeWidth="3" strokeLinecap="round" />
            <circle cx="68" cy="98" r="6" fill="rgba(234, 179, 8, 0.4)" />
            <circle cx="132" cy="98" r="6" fill="rgba(234, 179, 8, 0.4)" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 18. LEGACY PET: Dragon Ember (Baby Fire Wyrmling)
      // -----------------------------------------------------------------------
      case 'dragon_ember':
      case 'phoenix_wisp':
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            <path
              d="M50 110 C30 80 50 65 65 80"
              fill="#dc2626"
              stroke="#991b1b"
              strokeWidth="2"
              style={{ transformOrigin: '50px 110px', animation: `${wingFlap} 1.8s ease-in-out infinite` }}
            />
            <path
              d="M150 110 C170 80 150 65 135 80"
              fill="#dc2626"
              stroke="#991b1b"
              strokeWidth="2"
              style={{ transformOrigin: '150px 110px', animation: `${wingFlap} 1.8s ease-in-out infinite` }}
            />
            <polygon points="75,55 70,35 85,50" fill="#f59e0b" />
            <polygon points="125,55 130,35 115,50" fill="#f59e0b" />
            <path d="M140 140 C165 150 175 135 180 120" stroke="#b91c1c" strokeWidth="8" strokeLinecap="round" />
            <circle cx="180" cy="120" r="7" fill="#f59e0b" />
            <ellipse cx="100" cy="130" rx="48" ry="42" fill="#b91c1c" />
            <ellipse cx="100" cy="135" rx="28" ry="30" fill="#fef08a" />
            <circle cx="100" cy="85" r="38" fill="#b91c1c" />
            {renderEyes(86, 82, 114, 82, 6, '#fef08a')}
            <ellipse cx="100" cy="98" rx="14" ry="8" fill="#991b1b" />
            <circle cx="95" cy="98" r="1.5" fill="#fef08a" />
            <circle cx="105" cy="98" r="1.5" fill="#fef08a" />
          </svg>
        );

      // -----------------------------------------------------------------------
      // 19. PROCEDURAL ELEMENTAL SPIRIT FALLBACK (NO MORE GREY BLOBS!)
      // -----------------------------------------------------------------------
      default:
        return (
          <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
            {/* Orbiting Elemental Shards */}
            <polygon points="40,80 30,65 50,70" fill={elemColors.primary} />
            <polygon points="160,80 170,65 150,70" fill={elemColors.primary} />
            <polygon points="100,28 90,45 110,45" fill={elemColors.secondary} />
            {/* Luminous Body Core */}
            <ellipse cx="100" cy="120" rx="52" ry="44" fill={elemColors.primary} stroke={elemColors.secondary} strokeWidth="3" />
            <circle cx="100" cy="82" r="38" fill={elemColors.secondary} />
            {/* Inner Elemental Heart */}
            <circle cx="100" cy="122" r="18" fill="#ffffff" opacity="0.6" />
            {/* Animated Eyes */}
            {renderEyes(85, 78, 115, 78, 6, '#ffffff')}
            {/* Rune Crown */}
            <polygon points="85,55 100,42 115,55" fill="#ffffff" opacity="0.8" />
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
          ? 'scale(1.18) translateX(24px)'
          : isHurtState
          ? 'translateX(-12px)'
          : 'none',
        transition: 'transform 0.15s ease',
        animation: isHurtState
          ? `${hitFlinch} 0.4s ease-out`
          : state === 'victory'
          ? `${victoryHop} 0.9s ease-in-out infinite`
          : isEating
          ? `${eatingChew} 0.5s ease-in-out infinite`
          : isSleeping
          ? 'none'
          : `${battlePulse} 2.6s infinite ease-in-out`,
      }}
    >
      {/* GPU-Composited Elemental Aura Glow (Zero CPU filter repaints) */}
      <Box
        sx={{
          position: 'absolute',
          width: size * 0.88,
          height: size * 0.88,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${elemColors.glow} 0%, rgba(0,0,0,0) 70%)`,
          animation: `${auraGlow} 2.4s ease-in-out infinite`,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Awakened Evolution Tier 2/3 Crown & Wings Overlay */}
      {(evolutionTier >= 2 || (level && level >= 5)) && (
        <Box
          sx={{
            position: 'absolute',
            top: -6,
            left: '50%',
            transform: 'translateX(-50%)',
            color: elemColors.primary,
            fontSize: '1.2rem',
            filter: `drop-shadow(0 0 8px ${elemColors.primary})`,
            zIndex: 3,
            pointerEvents: 'none',
          }}
        >
          {evolutionTier >= 3 || (level && level >= 10) ? '👑🔥' : '⭐✨'}
        </Box>
      )}

      {/* Dragon Growth Stage Pill Badge (Chuẩn Đảo Rồng) */}
      {showStageBadge && (
        <Box
          sx={{
            position: 'absolute',
            bottom: -8,
            left: '50%',
            transform: 'translateX(-50%)',
            bgcolor: 'rgba(0,0,0,0.75)',
            border: `1px solid ${elemColors.primary}`,
            color: '#fff',
            fontSize: '0.62rem',
            fontWeight: 800,
            px: 1,
            py: 0.2,
            borderRadius: 3,
            whiteSpace: 'nowrap',
            zIndex: 4,
            backdropFilter: 'blur(4px)',
          }}
        >
          {evolutionTier >= 3 || (level && level >= 10)
            ? '🐉 Thần Rồng Titan'
            : evolutionTier >= 2 || (level && level >= 5)
            ? '🦎 Rồng Thiếu Niên'
            : '🐣 Rồng Con'}
        </Box>
      )}

      {/* Main Creature SVG Rig */}
      <Box sx={{ zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {renderCreatureSvg()}
      </Box>
    </Box>
  );
}
