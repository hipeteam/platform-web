import React, { useMemo } from 'react';
import { Box } from '@mui/material';

export interface ArticulatedRunnerProps {
  themeId: string;
  category?: 'zodiac' | 'cute';
  isRunning?: boolean;
  size?: number; // width in px
  tooltip?: string;
  onClick?: (e: React.MouseEvent) => void;
}

interface PaletteConfig {
  body: string;
  bodyDark: string; // far legs / underbelly shadow
  accent: string; // belly, muzzle, inner ear
  eye: string;
  extra?: string; // stripes, horns, comb
}

// Color and archetype mapping per theme
function getThemeStyling(themeId: string): { archetype: 'quadruped' | 'biped' | 'snake' | 'dragon'; palette: PaletteConfig } {
  switch (themeId) {
    case 'zodiac_tiger':
      return {
        archetype: 'quadruped',
        palette: { body: '#ea580c', bodyDark: '#c2410c', accent: '#fed7aa', eye: '#1e293b', extra: '#1e293b' },
      };
    case 'zodiac_cat':
    case 'cats_cute':
      return {
        archetype: 'quadruped',
        palette: { body: '#f59e0b', bodyDark: '#d97706', accent: '#fef3c7', eye: '#047857', extra: '#fbbf24' },
      };
    case 'zodiac_dog':
      return {
        archetype: 'quadruped',
        palette: { body: '#eab308', bodyDark: '#ca8a04', accent: '#fef9c3', eye: '#1e293b', extra: '#ef4444' },
      };
    case 'corgi':
      return {
        archetype: 'quadruped',
        palette: { body: '#d97706', bodyDark: '#b45309', accent: '#ffffff', eye: '#1e293b', extra: '#ef4444' },
      };
    case 'zodiac_horse':
      return {
        archetype: 'quadruped',
        palette: { body: '#854d0e', bodyDark: '#713f12', accent: '#fef08a', eye: '#1e293b', extra: '#451a03' },
      };
    case 'zodiac_ox':
      return {
        archetype: 'quadruped',
        palette: { body: '#475569', bodyDark: '#334155', accent: '#94a3b8', eye: '#0f172a', extra: '#cbd5e1' },
      };
    case 'zodiac_goat':
      return {
        archetype: 'quadruped',
        palette: { body: '#e2e8f0', bodyDark: '#cbd5e1', accent: '#f8fafc', eye: '#1e293b', extra: '#ca8a04' },
      };
    case 'zodiac_pig':
      return {
        archetype: 'quadruped',
        palette: { body: '#f472b6', bodyDark: '#db2777', accent: '#fbcfe8', eye: '#1e293b', extra: '#be185d' },
      };
    case 'zodiac_rat':
    case 'hamster':
      return {
        archetype: 'quadruped',
        palette: { body: '#a1a1aa', bodyDark: '#71717a', accent: '#f4f4f5', eye: '#1e293b', extra: '#fb7185' },
      };
    case 'zodiac_monkey':
      return {
        archetype: 'quadruped',
        palette: { body: '#b45309', bodyDark: '#92400e', accent: '#fde68a', eye: '#1e293b', extra: '#78350f' },
      };
    case 'bunny':
      return {
        archetype: 'quadruped',
        palette: { body: '#f8fafc', bodyDark: '#e2e8f0', accent: '#fda4af', eye: '#dc2626', extra: '#f43f5e' },
      };
    case 'panda': // Hedgehog
      return {
        archetype: 'quadruped',
        palette: { body: '#78350f', bodyDark: '#542307', accent: '#fde68a', eye: '#1e293b', extra: '#451a03' },
      };
    case 'otter':
      return {
        archetype: 'quadruped',
        palette: { body: '#78350f', bodyDark: '#542307', accent: '#fef3c7', eye: '#1e293b', extra: '#451a03' },
      };
    case 'zodiac_rooster':
      return {
        archetype: 'biped',
        palette: { body: '#f59e0b', bodyDark: '#d97706', accent: '#ffffff', eye: '#1e293b', extra: '#dc2626' },
      };
    case 'penguin':
    case 'zen_zoo':
      return {
        archetype: 'biped',
        palette: { body: '#1e293b', bodyDark: '#0f172a', accent: '#ffffff', eye: '#0f172a', extra: '#f59e0b' },
      };
    case 'zodiac_dragon':
      return {
        archetype: 'dragon',
        palette: { body: '#10b981', bodyDark: '#047857', accent: '#fde047', eye: '#dc2626', extra: '#e11d48' },
      };
    case 'zodiac_snake':
      return {
        archetype: 'snake',
        palette: { body: '#059669', bodyDark: '#047857', accent: '#a7f3d0', eye: '#dc2626', extra: '#facc15' },
      };
    default:
      return {
        archetype: 'quadruped',
        palette: { body: '#d97706', bodyDark: '#b45309', accent: '#fef3c7', eye: '#1e293b', extra: '#3b82f6' },
      };
  }
}

export const ArticulatedRunner: React.FC<ArticulatedRunnerProps> = ({
  themeId,
  isRunning = true,
  size = 54,
  tooltip,
  onClick,
}) => {
  const { archetype, palette } = useMemo(() => getThemeStyling(themeId), [themeId]);

  // Height proportional to aspect ratio (approx 64x44)
  const height = Math.round((size * 44) / 64);

  return (
    <Box
      onClick={onClick}
      title={tooltip}
      sx={{
        width: size,
        height,
        display: 'inline-block',
        position: 'relative',
        cursor: onClick ? 'pointer' : 'default',
        userSelect: 'none',
        '@media (prefers-reduced-motion: reduce)': {
          '& *, &': { animation: 'none !important' },
        },
        // Keyframe animations for articulated motion
        '@keyframes gallopSpine': {
          '0%, 100%': { transform: 'translateY(0px) rotate(2deg) scale(1.08, 0.90)' },
          '18%': { transform: 'translateY(-2px) rotate(0deg) scale(1.02, 0.98)' },
          '38%': { transform: 'translateY(-8px) rotate(-3deg) scale(0.94, 1.10)' },
          '62%': { transform: 'translateY(-6px) rotate(-1deg) scale(0.96, 1.07)' },
          '82%': { transform: 'translateY(-1px) rotate(2deg) scale(1.04, 0.94)' },
        },
        '@keyframes gallopFrontFore': {
          '0%, 100%': { transform: 'rotate(-38deg)' },
          '25%': { transform: 'rotate(22deg)' },
          '50%': { transform: 'rotate(42deg)' },
          '75%': { transform: 'rotate(-12deg)' },
        },
        '@keyframes gallopFrontHind': {
          '0%, 100%': { transform: 'rotate(34deg)' },
          '25%': { transform: 'rotate(48deg)' },
          '50%': { transform: 'rotate(-28deg)' },
          '75%': { transform: 'rotate(-42deg)' },
        },
        '@keyframes gallopBackFore': {
          '0%': { transform: 'rotate(30deg)' },
          '25%': { transform: 'rotate(-10deg)' },
          '50%': { transform: 'rotate(-28deg)' },
          '75%': { transform: 'rotate(14deg)' },
          '100%': { transform: 'rotate(30deg)' },
        },
        '@keyframes gallopBackHind': {
          '0%': { transform: 'rotate(-20deg)' },
          '25%': { transform: 'rotate(-32deg)' },
          '50%': { transform: 'rotate(20deg)' },
          '75%': { transform: 'rotate(34deg)' },
          '100%': { transform: 'rotate(-20deg)' },
        },
        '@keyframes tailWhip': {
          '0%, 100%': { transform: 'rotate(-24deg)' },
          '35%': { transform: 'rotate(8deg)' },
          '70%': { transform: 'rotate(30deg)' },
        },
        '@keyframes earFlutter': {
          '0%, 100%': { transform: 'rotate(-4deg)' },
          '50%': { transform: 'rotate(8deg)' },
        },
        '@keyframes birdStrideNear': {
          '0%': { transform: 'rotate(-32deg) translateY(0)' },
          '50%': { transform: 'rotate(35deg) translateY(-2px)' },
          '100%': { transform: 'rotate(-32deg) translateY(0)' },
        },
        '@keyframes birdStrideFar': {
          '0%': { transform: 'rotate(35deg) translateY(-2px)' },
          '50%': { transform: 'rotate(-32deg) translateY(0)' },
          '100%': { transform: 'rotate(35deg) translateY(-2px)' },
        },
        '@keyframes wingFlap': {
          '0%, 100%': { transform: 'rotate(0deg)' },
          '50%': { transform: 'rotate(-26deg)' },
        },
        '@keyframes snakeSlither': {
          '0%': { transform: 'translateX(0) scaleY(1)' },
          '25%': { transform: 'translateX(1.5px) scaleY(1.12) skewX(-4deg)' },
          '50%': { transform: 'translateX(0px) scaleY(0.92)' },
          '75%': { transform: 'translateX(-1.5px) scaleY(1.1) skewX(4deg)' },
          '100%': { transform: 'translateX(0) scaleY(1)' },
        },
        '@keyframes idleBreath': {
          '0%, 100%': { transform: 'translateY(0) scale(1, 1)' },
          '50%': { transform: 'translateY(-1.5px) scale(1.015, 1.035)' },
        },
        '@keyframes eyeBlink': {
          '0%, 92%, 100%': { transform: 'scaleY(1)' },
          '96%': { transform: 'scaleY(0.1)' },
        },
      }}
    >
      <svg
        viewBox="0 0 64 44"
        width="100%"
        height="100%"
        style={{
          overflow: 'visible',
          filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.22))',
        }}
      >
        {archetype === 'quadruped' && (
          <g
            style={{
                  animation: isRunning ? 'gallopSpine 0.68s infinite cubic-bezier(0.33, 0, 0.67, 1)' : 'idleBreath 2.8s infinite ease-in-out',
              transformOrigin: '32px 34px',
            }}
          >
            {/* 1. Far Hind Leg (Darker background) */}
            <g
              style={{
                transformOrigin: '19px 24px',
                animation: isRunning ? 'gallopBackHind 0.68s infinite cubic-bezier(0.4, 0, 0.6, 1)' : 'none',
              }}
            >
              <path
                d="M19 24 L14 32 L10 38"
                stroke={palette.bodyDark}
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <circle cx="10" cy="38" r="2.2" fill={palette.bodyDark} />
            </g>

            {/* 2. Far Foreleg (Darker background) */}
            <g
              style={{
                transformOrigin: '40px 24px',
                animation: isRunning ? 'gallopBackFore 0.68s infinite cubic-bezier(0.4, 0, 0.6, 1)' : 'none',
              }}
            >
              <path
                d="M40 24 L44 32 L49 38"
                stroke={palette.bodyDark}
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <circle cx="49" cy="38" r="2.2" fill={palette.bodyDark} />
            </g>

            {/* 3. Tail */}
            <g
              style={{
                transformOrigin: '14px 20px',
                animation: isRunning ? 'tailWhip 0.52s infinite ease-in-out' : 'tailWhip 1.6s infinite ease-in-out',
              }}
            >
              {themeId === 'zodiac_pig' ? (
                // Pig curly tail
                <path
                  d="M14 20 Q8 16 10 12 Q14 10 13 15"
                  stroke={palette.extra || palette.body}
                  strokeWidth="2.8"
                  fill="none"
                  strokeLinecap="round"
                />
              ) : themeId === 'bunny' ? (
                // Bunny puff tail
                <circle cx="11" cy="20" r="4.5" fill={palette.accent} />
              ) : themeId === 'corgi' ? (
                // Corgi little heart tail / nub
                <ellipse cx="12" cy="19" rx="3.5" ry="3" fill={palette.accent} />
              ) : themeId === 'zodiac_tiger' ? (
                // Tiger long striped tail
                <path
                  d="M14 20 Q6 16 4 10 Q3 6 7 7"
                  stroke={palette.body}
                  strokeWidth="3.4"
                  fill="none"
                  strokeLinecap="round"
                />
              ) : (
                // Classic flowing tail (Horse/Dog/Cat/Fox)
                <path
                  d="M14 20 Q5 17 3 11 Q2 7 6 8 Q10 13 14 18"
                  fill={palette.extra || palette.body}
                />
              )}
            </g>

            {/* 4. Torso / Body */}
            <g>
              <ellipse cx="30" cy="23" rx="17" ry="10.5" fill={palette.body} />
              {/* Belly highlight / accent */}
              <ellipse cx="31" cy="26" rx="12" ry="5.5" fill={palette.accent} opacity={0.7} />
              {/* Tiger Stripes if tiger */}
              {themeId === 'zodiac_tiger' && (
                <g stroke={palette.extra} strokeWidth="1.6" strokeLinecap="round" opacity={0.85}>
                  <line x1="26" y1="14" x2="27" y2="20" />
                  <line x1="32" y1="13.5" x2="33" y2="21" />
                  <line x1="38" y1="15" x2="37" y2="21" />
                </g>
              )}
            </g>

            {/* 5. Near Hind Leg (Foreground) */}
            <g
              style={{
                transformOrigin: '21px 24px',
                animation: isRunning ? 'gallopFrontHind 0.68s infinite cubic-bezier(0.4, 0, 0.6, 1)' : 'none',
              }}
            >
              <path
                d="M21 24 L16 32 L11 39"
                stroke={palette.body}
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <circle cx="11" cy="39" r="2.5" fill={palette.body} />
              <circle cx="11" cy="39" r="1.4" fill={palette.accent} />
            </g>

            {/* 6. Near Foreleg (Foreground) */}
            <g
              style={{
                transformOrigin: '38px 24px',
                animation: isRunning ? 'gallopFrontFore 0.68s infinite cubic-bezier(0.4, 0, 0.6, 1)' : 'none',
              }}
            >
              <path
                d="M38 24 L43 32 L49 39"
                stroke={palette.body}
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <circle cx="49" cy="39" r="2.5" fill={palette.body} />
              <circle cx="49" cy="39" r="1.4" fill={palette.accent} />
            </g>

            {/* 7. Head, Ears & Face (Facing Right) */}
            <g transform="translate(42, 14)">
              {/* Ears */}
              <g
                style={{
                  transformOrigin: '0px 0px',
                  animation: isRunning ? 'earFlutter 0.22s infinite ease-in-out' : 'none',
                }}
              >
                {themeId === 'bunny' ? (
                  // Long tall bunny ears
                  <g>
                    <ellipse cx="-2" cy="-14" rx="3.2" ry="9" fill={palette.body} transform="rotate(-10 -2 -14)" />
                    <ellipse cx="-2" cy="-14" rx="1.6" ry="7" fill={palette.extra} transform="rotate(-10 -2 -14)" />
                    <ellipse cx="4" cy="-13" rx="3.2" ry="9" fill={palette.body} transform="rotate(12 4 -13)" />
                    <ellipse cx="4" cy="-13" rx="1.6" ry="7" fill={palette.extra} transform="rotate(12 4 -13)" />
                  </g>
                ) : themeId === 'zodiac_ox' || themeId === 'zodiac_goat' ? (
                  // Horns
                  <g>
                    <path
                      d="M-2 -5 Q-4 -14 4 -15 Q-1 -11 0 -5"
                      fill={palette.extra}
                      stroke={palette.bodyDark}
                      strokeWidth="0.8"
                    />
                  </g>
                ) : themeId === 'corgi' || themeId === 'zodiac_cat' || themeId === 'cats_cute' ? (
                  // Pointed alert ears
                  <polygon points="-2,-4 3,-13 7,-3" fill={palette.body} />
                ) : (
                  // Cute rounded ears (Dog/Bear/Hamster/Pig)
                  <circle cx="2" cy="-6" r="4.2" fill={palette.body} />
                )}
                {/* Inner ear pinkish accent */}
                <circle cx="2" cy="-5" r="2.2" fill={palette.accent} opacity={0.8} />
              </g>

              {/* Head round sphere */}
              <circle cx="3" cy="2" r="8.8" fill={palette.body} />
              {/* Muzzle / Snout */}
              <ellipse cx="8.5" cy="4.5" rx="4.8" ry="3.5" fill={palette.accent} />
              {/* Tiny Cute Nose */}
              <circle cx="12" cy="3.5" r="1.5" fill={themeId === 'zodiac_pig' ? '#db2777' : '#0f172a'} />

              {/* Eye with Blink */}
              <g
                style={{
                  transformOrigin: '5px 0px',
                  animation: 'eyeBlink 3.8s infinite',
                }}
              >
                <circle cx="5" cy="0" r="2.2" fill={palette.eye} />
                <circle cx="6" cy="-0.8" r="0.8" fill="#ffffff" />
              </g>

              {/* Cute Cheek Blush */}
              <circle cx="3" cy="5" r="2" fill="#fb7185" opacity={0.65} />
            </g>
          </g>
        )}

        {/* Biped (Rooster, Penguin, Zen Birds) */}
        {archetype === 'biped' && (
          <g
            style={{
              animation: isRunning ? 'gallopSpine 0.38s infinite ease-in-out' : 'idleBreath 2.6s infinite ease-in-out',
              transformOrigin: '32px 34px',
            }}
          >
            {/* Far Stride Leg */}
            <g
              style={{
                transformOrigin: '28px 27px',
                animation: isRunning ? 'birdStrideFar 0.38s infinite cubic-bezier(0.4, 0, 0.6, 1)' : 'none',
              }}
            >
              <path
                d="M28 27 L25 35 L19 40"
                stroke={palette.bodyDark}
                strokeWidth="3.4"
                strokeLinecap="round"
                fill="none"
              />
              <line x1="19" y1="40" x2="24" y2="40" stroke={palette.bodyDark} strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* Bird Body / Torso */}
            <ellipse cx="32" cy="20" rx="14" ry="11" fill={palette.body} />
            <ellipse cx="36" cy="21" rx="8" ry="7" fill={palette.accent} opacity={0.8} />

            {/* Wing with Flap */}
            <g
              style={{
                transformOrigin: '27px 18px',
                animation: isRunning ? 'wingFlap 0.22s infinite ease-in-out' : 'none',
              }}
            >
              <ellipse cx="28" cy="19" rx="7.5" ry="4.5" fill={palette.bodyDark} transform="rotate(-15 28 19)" />
            </g>

            {/* Rooster Tail Plumes if rooster */}
            {themeId === 'zodiac_rooster' && (
              <g stroke={palette.extra} strokeWidth="3" fill="none" strokeLinecap="round">
                <path d="M20 18 Q12 12 10 4" />
                <path d="M20 20 Q14 16 11 9" stroke="#059669" />
                <path d="M20 22 Q15 22 13 16" stroke="#2563eb" />
              </g>
            )}

            {/* Near Stride Leg */}
            <g
              style={{
                transformOrigin: '34px 27px',
                animation: isRunning ? 'birdStrideNear 0.38s infinite cubic-bezier(0.4, 0, 0.6, 1)' : 'none',
              }}
            >
              <path
                d="M34 27 L38 35 L44 40"
                stroke={palette.extra}
                strokeWidth="3.4"
                strokeLinecap="round"
                fill="none"
              />
              <line x1="44" y1="40" x2="49" y2="40" stroke={palette.extra} strokeWidth="2.5" strokeLinecap="round" />
            </g>

            {/* Head & Beak */}
            <g transform="translate(42, 11)">
              {/* Rooster Red Comb */}
              {themeId === 'zodiac_rooster' && (
                <path d="M-2 -4 Q2 -12 6 -6 Q9 -12 11 -4" fill={palette.extra} />
              )}
              <circle cx="2" cy="0" r="7.2" fill={palette.body} />
              {/* Eye */}
              <circle cx="3" cy="-1.5" r="2.2" fill={palette.eye} />
              <circle cx="4" cy="-2" r="0.8" fill="#ffffff" />
              {/* Beak */}
              <polygon points="8,-1 15,2 8,5" fill="#f59e0b" />
              {/* Rooster Wattle */}
              {themeId === 'zodiac_rooster' && (
                <circle cx="7" cy="6" r="2.5" fill={palette.extra} />
              )}
            </g>
          </g>
        )}

        {/* Dragon (Mythical winged runner) */}
        {archetype === 'dragon' && (
          <g
            style={{
              animation: isRunning ? 'gallopSpine 0.42s infinite ease-in-out' : 'idleBreath 3s infinite ease-in-out',
              transformOrigin: '32px 34px',
            }}
          >
            {/* Dragon Wings */}
            <g
              style={{
                transformOrigin: '28px 14px',
                animation: isRunning ? 'wingFlap 0.28s infinite ease-in-out' : 'wingFlap 1.4s infinite ease-in-out',
              }}
            >
              <path
                d="M28 14 L20 -2 L28 4 L38 1 L34 14"
                fill={palette.extra}
                opacity={0.9}
                stroke={palette.bodyDark}
                strokeWidth="1.2"
              />
            </g>

            {/* Far Hind Leg */}
            <g
              style={{
                transformOrigin: '18px 24px',
                animation: isRunning ? 'gallopBackHind 0.42s infinite' : 'none',
              }}
            >
              <path d="M18 24 L14 32 L9 39" stroke={palette.bodyDark} strokeWidth="4" strokeLinecap="round" fill="none" />
            </g>
            {/* Far Foreleg */}
            <g
              style={{
                transformOrigin: '40px 24px',
                animation: isRunning ? 'gallopBackFore 0.42s infinite' : 'none',
              }}
            >
              <path d="M40 24 L44 32 L50 39" stroke={palette.bodyDark} strokeWidth="4" strokeLinecap="round" fill="none" />
            </g>

            {/* Serpentine Dragon Body with Golden Scales */}
            <ellipse cx="30" cy="22" rx="16" ry="9.5" fill={palette.body} />
            <path
              d="M14 20 Q5 14 3 6 Q7 7 10 12"
              fill="none"
              stroke={palette.body}
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Flame on Dragon Tail */}
            <circle cx="3" cy="6" r="3.5" fill="#f59e0b" />
            <circle cx="3" cy="6" r="2" fill="#ef4444" />

            {/* Spine dorsal fins */}
            <polygon points="20,13 23,8 26,13" fill={palette.accent} />
            <polygon points="27,13 30,7 33,13" fill={palette.accent} />
            <polygon points="34,13 37,9 40,14" fill={palette.accent} />

            {/* Near Hind Leg */}
            <g
              style={{
                transformOrigin: '21px 24px',
                animation: isRunning ? 'gallopFrontHind 0.42s infinite' : 'none',
              }}
            >
              <path d="M21 24 L16 32 L11 40" stroke={palette.body} strokeWidth="4.4" strokeLinecap="round" fill="none" />
            </g>
            {/* Near Foreleg */}
            <g
              style={{
                transformOrigin: '38px 24px',
                animation: isRunning ? 'gallopFrontFore 0.42s infinite' : 'none',
              }}
            >
              <path d="M38 24 L43 32 L51 40" stroke={palette.body} strokeWidth="4.4" strokeLinecap="round" fill="none" />
            </g>

            {/* Dragon Head with Majestic Antlers */}
            <g transform="translate(43, 14)">
              {/* Antler Horns */}
              <path d="M-1 -5 L-3 -14 M-2 -9 L2 -12" stroke={palette.accent} strokeWidth="2.2" strokeLinecap="round" />
              {/* Dragon Head Snout */}
              <ellipse cx="4" cy="1" rx="8" ry="6" fill={palette.body} />
              <polygon points="9,-2 17,2 9,5" fill={palette.body} />
              {/* Glowing Dragon Eye */}
              <circle cx="5" cy="-1" r="2.2" fill={palette.eye} />
              <circle cx="6" cy="-1.5" r="0.8" fill="#fef08a" />
              {/* Whiskers */}
              <path d="M12 3 Q16 7 20 6" stroke={palette.accent} strokeWidth="1.2" fill="none" />
            </g>
          </g>
        )}

        {/* Snake (Serpentine Wavy Slither) */}
        {archetype === 'snake' && (
          <g
            style={{
              animation: isRunning ? 'snakeSlither 0.42s infinite ease-in-out' : 'idleBreath 2.8s infinite',
              transformOrigin: '32px 30px',
            }}
          >
            {/* Serpentine Body Ribbon */}
            <path
              d="M6 31 Q14 18 24 31 T44 31 Q50 25 54 26"
              fill="none"
              stroke={palette.body}
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Belly highlight ribbon */}
            <path
              d="M8 32 Q15 21 24 32 T44 32 Q49 27 52 27"
              fill="none"
              stroke={palette.accent}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Snake Head */}
            <g transform="translate(53, 25)">
              <ellipse cx="2" cy="0" rx="5.5" ry="4" fill={palette.body} />
              <circle cx="3" cy="-1.5" r="1.6" fill={palette.eye} />
              <circle cx="3.6" cy="-1.8" r="0.6" fill="#ffffff" />
              {/* Forked Flickering Tongue */}
              <g
                style={{
                  animation: isRunning ? 'earFlutter 0.2s infinite' : 'none',
                  transformOrigin: '7px 0px',
                }}
              >
                <path d="M7 0 L12 0 M12 0 L15 -2 M12 0 L15 2" stroke="#ef4444" strokeWidth="1.4" fill="none" />
              </g>
            </g>
          </g>
        )}
      </svg>
    </Box>
  );
};
