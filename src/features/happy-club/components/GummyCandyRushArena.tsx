import React from 'react';
import { Box, Typography, Chip, Stack } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useLanguage } from '@/lib/language-context';
import { useReducedMotion } from '../lib/useReducedMotion';
import { PlushieAvatar, type PlushieExpression, type HCPlushieAccessory } from './PlushieAvatar';
import { sound } from '../lib/sound';
import { spawnHitSparks } from './ParticleSystem';
import {
  GUMMY_TILE_COLORS,
  plushieForPlayer,
  MEDAL_COLORS,
  PLUSHIES,
} from '../theme';
import type {
  HCEnginePlayerV2,
  HCEngineSnapshot,
  HCSnapshotMessage,
  HCActionType,
  HCPlushieId,
} from '../types';

interface Props {
  snapshot: HCSnapshotMessage | null;
  myPlayerId?: string | null;
  onAction?: (action: HCActionType, dx?: number, dy?: number) => void;
  containerRef?: React.RefObject<HTMLDivElement>;
  /** Override plushie species for all players (for customization). */
  plushieIdOverride?: HCPlushieId | null;
  /** Override body color for all players (for customization). */
  customColor?: string | null;
  /** Accessory equipped on all players (for customization). */
  selectedAccessory?: HCPlushieAccessory;
}

const CANDY_ARENA_WIDTH = 24;
const CANDY_ARENA_HEIGHT = 14;
const GIANT_CANDY_SPAWN_INTERVAL = 15; // seconds
const CANDY_SCORE_PER_SECOND = 5;
const CANDY_DELIVERY_SCORE = 100;

interface GiantCandy {
  id: string;
  x: number;
  y: number;
  size: 'small' | 'giant';
  color: string;
  carrierId: string | null;
  spawnTime: number;
}

interface CandyBase {
  x: number;
  y: number;
  teamId: 'red' | 'blue' | 'green' | 'yellow' | null;
  score: number;
}

export function GummyCandyRushArena({
  snapshot,
  myPlayerId,
  onAction,
  containerRef,
  plushieIdOverride,
  customColor,
  selectedAccessory,
}: Props): React.JSX.Element | null {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const reduced = useReducedMotion();

  const [renderPositions, setRenderPositions] = React.useState<Record<string, { x: number; y: number }>>({});
  const [giantCandies, setGiantCandies] = React.useState<GiantCandy[]>([]);
  const [candyBases, setCandyBases] = React.useState<CandyBase[]>([
    { x: 2, y: 2, teamId: 'red', score: 0 },
    { x: CANDY_ARENA_WIDTH - 2, y: 2, teamId: 'blue', score: 0 },
    { x: 2, y: CANDY_ARENA_HEIGHT - 2, teamId: 'green', score: 0 },
    { x: CANDY_ARENA_WIDTH - 2, y: CANDY_ARENA_HEIGHT - 2, teamId: 'yellow', score: 0 },
  ]);
  const candyBasesRef = React.useRef(candyBases);
  candyBasesRef.current = candyBases;
  const [carryingCandy, setCarryingCandy] = React.useState<string | null>(null);
  const [candyScore, setCandyScore] = React.useState<Record<string, number>>({});
  const [lastCandySpawn, setLastCandySpawn] = React.useState(Date.now());

  const prevRef = React.useRef<Record<string, { x: number; y: number }>>({});
  const targetRef = React.useRef<Record<string, { x: number; y: number }>>({});
  const animStartRef = React.useRef<number>(0);
  const rafRef = React.useRef<number | null>(null);
  const candyRafRef = React.useRef<number | null>(null);

  const engine = snapshot?.engine as HCEngineSnapshot | null | undefined;
  const match = snapshot?.match as Record<string, unknown> | null | undefined;
  const state = String(engine?.state ?? match?.state ?? match?.match_status ?? '');
  const players = React.useMemo(
    () => (engine?.players ?? []) as HCEnginePlayerV2[],
    [engine?.players],
  );
  const myId = myPlayerId ?? null;
  const myPlayer = players.find((p) => p.player_id === myId) ?? null;
  const myTeam = myPlayer ? (candyBases.find((b) => {
    const dist = Math.sqrt((myPlayer.x - b.x) ** 2 + (myPlayer.y - b.y) ** 2);
    return dist < 3;
  })?.teamId ?? null) : null;

  // Smooth position interpolation
  React.useEffect(() => {
    const next: Record<string, { x: number; y: number }> = {};
    for (const p of players) {
      next[p.player_id] = { x: p.x, y: p.y };
    }
    if (reduced) {
      prevRef.current = next;
      targetRef.current = next;
      setRenderPositions(next);
      return;
    }
    const prevTargets = targetRef.current;
    const from: Record<string, { x: number; y: number }> = {};
    for (const id of Object.keys(next)) {
      from[id] = prevTargets[id] ?? next[id];
    }
    prevRef.current = from;
    targetRef.current = next;
    animStartRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
    setRenderPositions(from);

    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    const durationMs = 100;
    const tick = (now: number) => {
      const tr = Math.max(0, Math.min(1, (now - animStartRef.current) / durationMs));
      const cur: Record<string, { x: number; y: number }> = {};
      const targets = targetRef.current;
      const starts = prevRef.current;
      for (const id of Object.keys(targets)) {
        const a = starts[id] ?? targets[id];
        const b = targets[id];
        cur[id] = { x: a.x + (b.x - a.x) * tr, y: a.y + (b.y - a.y) * tr };
      }
      setRenderPositions(cur);
      if (tr < 1) rafRef.current = requestAnimationFrame(tick);
      else rafRef.current = null;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [players, reduced]);

  // Candy simulation: spawn, pickup, carry, deliver, steal
  React.useEffect(() => {
    if (state !== 'SCRAMBLE') return;
    if (reduced) return;

    const simulate = (now: number) => {
      let changed = false;

      // Spawn giant candies periodically
      if (now - lastCandySpawn >= GIANT_CANDY_SPAWN_INTERVAL * 1000) {
        setLastCandySpawn(now);
        const colors = ['#FF6B6B', '#4DABF7', '#51CF66', '#FFD43B', '#B197FC', '#FF922B', '#EC4899', '#06B6D4'];
        const newCandy: GiantCandy = {
          id: `candy-${Date.now()}`,
          x: 3 + Math.random() * (CANDY_ARENA_WIDTH - 6),
          y: 3 + Math.random() * (CANDY_ARENA_HEIGHT - 6),
          size: Math.random() < 0.3 ? 'giant' : 'small',
          color: colors[Math.floor(Math.random() * colors.length)],
          carrierId: null,
          spawnTime: now,
        };
        setGiantCandies((prev) => [...prev, newCandy]);
        sound.play('pickup');
        changed = true;
      }

      // Update candies
      setGiantCandies((prev) => {
        const next = prev.map((candy) => {
          let updated = { ...candy };

          // If carried, follow carrier
          if (candy.carrierId) {
            const carrier = players.find((p) => p.player_id === candy.carrierId);
            if (carrier) {
              updated = { ...candy, x: carrier.x, y: carrier.y };
            } else {
              // Carrier eliminated/disconnected
              updated = { ...candy, carrierId: null };
            }
          }

          // Check for pickup
          if (!candy.carrierId) {
            for (const p of players) {
              const dist = Math.sqrt((p.x - candy.x) ** 2 + (p.y - candy.y) ** 2);
              if (dist < 0.8) {
                // Pickup!
                updated = { ...candy, carrierId: p.player_id };
                sound.play('pickup');
                if (p.player_id === myId) setCarryingCandy(candy.id);
                changed = true;
                break;
              }
            }
          }

          // Check for delivery to base
          if (candy.carrierId) {
            const carrier = players.find((p) => p.player_id === candy.carrierId);
            if (carrier) {
              for (const base of candyBases) {
                const dist = Math.sqrt((carrier.x - base.x) ** 2 + (carrier.y - base.y) ** 2);
                if (dist < 1.5 && base.teamId === myTeam) {
                  // Delivered!
                  sound.play('victory');
                  setCandyScore((prev) => ({
                    ...prev,
                    [candy.carrierId!]: (prev[candy.carrierId!] ?? 0) + (candy.size === 'giant' ? CANDY_DELIVERY_SCORE * 2 : CANDY_DELIVERY_SCORE),
                  }));
                  // Add to base score
                  setCandyBases((bases) => bases.map((b) => b === base ? { ...b, score: b.score + (candy.size === 'giant' ? CANDY_DELIVERY_SCORE * 2 : CANDY_DELIVERY_SCORE) } : b));
                  return null; // Remove candy
                }
              }
            }
          }

          return updated;
        }).filter(Boolean) as GiantCandy[];

        changed = true;
        return next;
      });

      // Passive candy score per second for holding
      if (Math.floor(now / 1000) !== Math.floor((now - 1000/60) / 1000)) {
        setGiantCandies((prev) => {
          for (const candy of prev) {
            if (candy.carrierId && candy.size === 'giant') {
              setCandyScore((score) => ({
                ...score,
                [candy.carrierId!]: (score[candy.carrierId!] ?? 0) + CANDY_SCORE_PER_SECOND,
              }));
            }
          }
          return prev;
        });
      }

      if (changed) {
        candyRafRef.current = requestAnimationFrame(simulate);
      }
    };

    candyRafRef.current = requestAnimationFrame(simulate);
    return () => {
      if (candyRafRef.current) cancelAnimationFrame(candyRafRef.current);
    };
  }, [state, players, lastCandySpawn, myId, myTeam, candyBases, reduced]);

  // Handle bump steal candy
  const handleBumpSteal = React.useCallback(() => {
    if (!myPlayer || !myId) return;
    // Find nearby player carrying candy
    for (const p of players) {
      if (p.player_id === myId) continue;
      const dist = Math.sqrt((myPlayer.x - p.x) ** 2 + (myPlayer.y - p.y) ** 2);
      if (dist < 1.5) {
        // Check if they carry candy
        const theirCandy = giantCandies.find((c) => c.carrierId === p.player_id);
        if (theirCandy) {
          setGiantCandies((prev) => prev.map((c) =>
            c.id === theirCandy.id ? { ...c, carrierId: myId } : c
          ));
          setCarryingCandy(theirCandy.id);
          sound.play('slap');
          if (containerRef?.current) {
            spawnHitSparks(containerRef.current, p.x * 30 + 360, p.y * 30 + 210, 15);
          }
          break;
        }
      }
    }
  }, [myPlayer, myId, players, giantCandies, containerRef]);

  // Handle throw candy
  const handleThrowCandy = React.useCallback(() => {
    if (!myPlayer || !myId || !carryingCandy) return;
    setGiantCandies((prev) => prev.map((c) =>
      c.id === carryingCandy ? { ...c, carrierId: null } : c
    ));
    setCarryingCandy(null);
    sound.play('throw');
  }, [myPlayer, myId, carryingCandy]);

  // Victory: team with most candy score
  const winningTeam = candyBases.reduce((max, b) => b.score > max.score ? b : max, candyBases[0]);

  // Determine my expression
  const myExpr: PlushieExpression = React.useMemo(() => {
    if (!myPlayer) return 'idle';
    if (carryingCandy) {
      const candy = giantCandies.find((c) => c.id === carryingCandy);
      if (candy?.size === 'giant') return 'anticipation'; // struggling with heavy candy
      return 'walk';
    }
    if (state === 'SCRAMBLE') return 'dash';
    if (state === 'RESOLVE') return 'victory';
    return 'idle';
  }, [myPlayer, state, carryingCandy, giantCandies]);

  if (!snapshot) return null;
  if (!engine && !match) return null;

  const now = typeof engine?.now_s === 'number' ? engine.now_s : 0;
  const ends = typeof engine?.state_ends_at === 'number' ? engine.state_ends_at : null;
  const remaining = ends != null ? Math.max(0, ends - now) : null;

  return (
    <Stack spacing={2}>
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          p: 2,
          borderRadius: 3,
          background: isDark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.8)',
          border: `1px solid ${isDark ? 'rgba(148,163,184,0.2)' : 'rgba(148,163,184,0.15)'}`,
          backdropFilter: 'blur(8px)',
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
          <Chip
            label={vi ? 'TRANH KẺO KHỔNG LỒ' : 'GUMMY CANDY RUSH'}
            color="warning"
            size="medium"
            sx={{ fontWeight: 800, fontSize: '0.85rem', height: 36 }}
          />
          {carryingCandy && (
            <Chip
              label={vi ? '🍬 ĐANG ÔM KẺO' : '🍬 CARRYING CANDY'}
              color="info"
              size="medium"
              sx={{
                fontWeight: 900,
                animation: reduced ? 'none' : 'hcCandyPulse 1s ease-in-out infinite',
                background: 'linear-gradient(90deg, #FFD43B 0%, #EC4899 100%)',
                color: '#0B1220',
              }}
            />
          )}
          {remaining != null && (
            <Chip
              color={remaining < 10 ? 'error' : 'default'}
              size="medium"
              label={`${vi ? 'Còn' : 'Time'} ${remaining.toFixed(1)}s`}
              sx={{ fontWeight: 700 }}
            />
          )}
        </Stack>
        <Stack direction="row" spacing={0.5} alignItems="center">
          {candyBases.map((base) => (
            <Box
              key={base.teamId}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                px: 1,
                py: 0.5,
                borderRadius: 100,
                background: `${GUMMY_TILE_COLORS[base.teamId ?? '']?.surface ?? '#94a3b8'}33`,
                border: `2px solid ${GUMMY_TILE_COLORS[base.teamId ?? '']?.surface ?? '#94a3b8'}`,
              }}
            >
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: GUMMY_TILE_COLORS[base.teamId ?? '']?.surface ?? '#94a3b8',
                }}
              />
              <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.7rem' }}>
                {base.score}
              </Typography>
            </Box>
          ))}
        </Stack>
      </Box>

      {/* Arena */}
      <Box sx={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
        <Box
          ref={containerRef}
          sx={{
            position: 'relative',
            width: 720,
            height: 420,
            borderRadius: 24,
            overflow: 'hidden',
            background: isDark
              ? 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)'
              : 'linear-gradient(180deg, #FFF8E7 0%, #FFE8CC 50%, #FFD4E8 100%)',
            border: `3px solid ${isDark ? '#334155' : '#FFD43B'}`,
            boxShadow: `
              inset 0 2px 0 rgba(255,255,255,0.1),
              inset 0 -2px 0 rgba(0,0,0,0.05),
              0 12px 40px rgba(0,0,0,0.15)
            `,
          }}
        >
          {/* Grid pattern */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `
                linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
              `,
              backgroundSize: `${100 / CANDY_ARENA_WIDTH}% ${100 / CANDY_ARENA_HEIGHT}%`,
              pointerEvents: 'none',
            }}
          />

          {/* Candy Bases */}
          {candyBases.map((base) => (
            <Box
              key={base.teamId}
              sx={{
                position: 'absolute',
                left: `${(base.x / CANDY_ARENA_WIDTH) * 100}%`,
                top: `${(base.y / CANDY_ARENA_HEIGHT) * 100}%`,
                transform: 'translate(-50%, -50%)',
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: `radial-gradient(circle at 30% 30%, ${GUMMY_TILE_COLORS[base.teamId ?? '']?.surface ?? '#94a3b8'} 0%, ${GUMMY_TILE_COLORS[base.teamId ?? '']?.bevel ?? '#64748b'} 100%)`,
                border: '4px solid #fff',
                boxShadow: '0 8px 24px rgba(0,0,0,0.3), inset 0 -4px 16px rgba(0,0,0,0.2)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 2,
                pointerEvents: 'none',
              }}
            >
              <Typography
                sx={{
                  fontSize: '1.5rem',
                  fontWeight: 900,
                  color: '#0B1220',
                  textShadow: '0 2px 4px rgba(255,255,255,0.3)',
                }}
              >
                {base.score}
              </Typography>
              <Typography variant="caption" sx={{ color: '#0B1220', fontWeight: 700 }}>
                {vi ? 'KHO' : 'BASE'}
              </Typography>
              {/* Candy stack visual */}
              <Box
                sx={{
                  position: 'absolute',
                  bottom: -10,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: -4,
                }}
              >
                {Array.from({ length: Math.min(5, Math.floor(base.score / 50)) }).map((_, i) => (
                  <Box
                    key={i}
                    sx={{
                      width: 20 - i * 2,
                      height: 12,
                      borderRadius: '4px 4px 0 0',
                      background: `linear-gradient(135deg, ${GUMMY_TILE_COLORS[base.teamId ?? '']?.surface ?? '#94a3b8'} 0%, ${GUMMY_TILE_COLORS[base.teamId ?? '']?.bevel ?? '#64748b'} 100%)`,
                      boxShadow: '0 -2px 4px rgba(0,0,0,0.2)',
                    }}
                  />
                ))}
              </Box>
            </Box>
          ))}

          {/* Giant Candies on ground */}
          {giantCandies.filter((c) => !c.carrierId).map((candy) => (
            <Box
              key={candy.id}
              sx={{
                position: 'absolute',
                left: `${(candy.x / CANDY_ARENA_WIDTH) * 100}%`,
                top: `${(candy.y / CANDY_ARENA_HEIGHT) * 100}%`,
                transform: 'translate(-50%, -50%)',
                width: candy.size === 'giant' ? 50 : 28,
                height: candy.size === 'giant' ? 50 : 28,
                borderRadius: candy.size === 'giant' ? '20px' : '50%',
                background: `radial-gradient(circle at 30% 30%, ${candy.color} 0%, ${candy.color}CC 100%)`,
                border: `3px solid ${candy.color}EE`,
                boxShadow: `
                  0 4px 16px ${candy.color}66,
                  inset 0 -4px 8px rgba(0,0,0,0.2),
                  inset 0 4px 8px rgba(255,255,255,0.3)
                `,
                zIndex: 3,
                animation: reduced ? 'none' : 'hcCandyFloat 2s ease-in-out infinite',
                pointerEvents: 'none',
              }}
            >
              {/* Candy swirl pattern */}
              <Box
                sx={{
                  position: 'absolute',
                  inset: '10%',
                  borderRadius: 'inherit',
                  background: 'repeating-conic-gradient(from 0deg, transparent 0deg, transparent 45deg, rgba(255,255,255,0.2) 45deg, rgba(255,255,255,0.2) 90deg)',
                  animation: reduced ? 'none' : 'hcCandySpin 4s linear infinite',
                }}
              />
              {/* Size indicator */}
              {candy.size === 'giant' && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: -8,
                    right: -8,
                    width: 16,
                    height: 16,
                    borderRadius: '50%',
                    background: '#FFD43B',
                    color: '#0B1220',
                    fontSize: '0.6rem',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  ★
                </Box>
              )}
            </Box>
          ))}

          {/* Players */}
          {players.map((p) => {
            const pos = renderPositions[p.player_id] ?? { x: p.x, y: p.y };
            const left = (pos.x / CANDY_ARENA_WIDTH) * 100;
            const top = (pos.y / CANDY_ARENA_HEIGHT) * 100;
            const mine = p.player_id === myId;
            // Use customization override if provided, otherwise fall back to deterministic assignment
            const plushie = plushieIdOverride
              ? PLUSHIES.find((pl) => pl.id === plushieIdOverride) ?? plushieForPlayer(p.player_id)
              : plushieForPlayer(p.player_id);
            const playerCandy = giantCandies.find((c) => c.carrierId === p.player_id);
            const myCandyScore = candyScore[p.player_id] ?? 0;

            return (
              <Box
                key={p.player_id}
                sx={{
                  position: 'absolute',
                  left: `${left}%`,
                  top: `${top}%`,
                  transform: 'translate(-50%, -50%)',
                  zIndex: mine ? 10 : 5,
                  willChange: 'left, top',
                  pointerEvents: 'none',
                }}
              >
                <PlushieAvatar
                  name={p.display_name}
                  playerId={p.player_id}
                  plushieId={plushieIdOverride}
                  customColor={customColor}
                  accessory={selectedAccessory}
                  size={mine ? 56 : 48}
                  isYou={mine}
                  online={p.connected}
                  expression={mine ? myExpr : playerCandy ? (playerCandy.size === 'giant' ? 'anticipation' : 'walk') : undefined}
                  moveDir={{ x: 0, y: 0 }}
                  isMoving={false}
                  moveSpeed={0}
                  variant="game"
                />

                {/* Carried candy visual */}
                {playerCandy && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -30,
                      left: '50%',
                      transform: 'translateX(-50%) rotate(-15deg)',
                      width: playerCandy.size === 'giant' ? 40 : 22,
                      height: playerCandy.size === 'giant' ? 40 : 22,
                      borderRadius: playerCandy.size === 'giant' ? '16px' : '50%',
                      background: `radial-gradient(circle at 30% 30%, ${playerCandy.color} 0%, ${playerCandy.color}CC 100%)`,
                      border: `2px solid ${playerCandy.color}EE`,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                      zIndex: 10,
                      animation: reduced ? 'none' : 'hcCarriedCandyBob 0.6s ease-in-out infinite',
                    }}
                  >
                    {playerCandy.size === 'giant' && (
                      <Box
                        sx={{
                          position: 'absolute',
                          inset: '15%',
                          borderRadius: 'inherit',
                          background: 'repeating-conic-gradient(from 0deg, transparent 0deg, transparent 45deg, rgba(255,255,255,0.3) 45deg, rgba(255,255,255,0.3) 90deg)',
                          animation: reduced ? 'none' : 'hcCandySpin 3s linear infinite',
                        }}
                      />
                    )}
                  </Box>
                )}

                {/* Candy score bubble */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: playerCandy ? -55 : -44,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    px: 1,
                    py: 0.25,
                    borderRadius: 100,
                    background: 'rgba(11,18,32,0.9)',
                    border: `1px solid ${plushie.color}66`,
                    pointerEvents: 'none',
                    whiteSpace: 'nowrap',
                    animation: reduced ? 'none' : 'hcScoreFloat 2s ease-in-out infinite',
                  }}
                >
                  <Typography
                    sx={{ fontSize: '0.65rem', fontWeight: 900, color: plushie.color }}
                  >
                    🍬 {myCandyScore}
                  </Typography>
                </Box>
              </Box>
            );
          })}

          {/* Winner celebration */}
          {winningTeam && state === 'FINISHED' && (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
                zIndex: 20,
              }}
            >
              <Box
                sx={{
                  textAlign: 'center',
                  animation: reduced ? 'none' : 'hcWinnerPop 0.8s cubic-bezier(0.16,1,0.3,1)',
                }}
              >
                <Typography
                  sx={{
                    fontSize: '2.5rem',
                    fontWeight: 900,
                    background: `linear-gradient(90deg, ${GUMMY_TILE_COLORS[winningTeam?.teamId ?? '']?.surface ?? '#FFD43B'} 0%, ${GUMMY_TILE_COLORS[winningTeam?.teamId ?? '']?.bevel ?? '#E67700'} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    textShadow: '0 4px 24px rgba(0,0,0,0.5)',
                  }}
                >
                  {vi ? '🏆 ĐỘI THẮNG!' : '🏆 TEAM WINS!'}
                </Typography>
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* Sidebar */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* Team Scores */}
        <Box
          sx={{
            p: 2,
            borderRadius: 3,
            background: isDark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.8)',
            border: `1px solid ${isDark ? 'rgba(148,163,184,0.2)' : 'rgba(148,163,184,0.15)'}`,
            backdropFilter: 'blur(8px)',
          }}
        >
          <Typography sx={{ fontWeight: 800, mb: 1.5, fontSize: '1.1rem' }}>
            {vi ? 'Điểm đội' : 'Team Scores'}
          </Typography>
          <Stack spacing={0.75}>
            {candyBases
              .slice()
              .sort((a, b) => b.score - a.score)
              .map((base, idx) => (
                <Box
                  key={base.teamId}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    p: 1,
                    borderRadius: 2,
                    background: idx === 0 ? 'rgba(255,212,59,0.15)' : 'rgba(255,255,255,0.04)',
                    border: idx === 0 ? '2px solid #FFD43B' : '1px solid',
                    borderColor: idx === 0 ? '#FFD43B' : 'divider',
                  }}
                >
                  <Typography sx={{ width: 28, fontWeight: 900, color: MEDAL_COLORS[idx + 1] ?? 'text.secondary' }}>
                    {idx + 1}
                  </Typography>
                  <Box
                    sx={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background: GUMMY_TILE_COLORS[base.teamId ?? '']?.surface ?? '#94a3b8',
                      border: '3px solid #fff',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                    }}
                  />
                  <Typography sx={{ flexGrow: 1, fontWeight: 800 }} noWrap>
                    {vi ? `Đội ${base.teamId?.toUpperCase()}` : `Team ${base.teamId?.toUpperCase()}`}
                  </Typography>
                  <Chip
                    size="small"
                    label={`${base.score}`}
                    color={idx === 0 ? 'success' : 'default'}
                    variant="outlined"
                    sx={{ fontWeight: 800 }}
                  />
                </Box>
              ))}
          </Stack>
        </Box>

        {/* Action Buttons */}
        <Box
          sx={{
            p: 2,
            borderRadius: 3,
            background: isDark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.8)',
            border: `1px solid ${isDark ? 'rgba(148,163,184,0.2)' : 'rgba(148,163,184,0.15)'}`,
            backdropFilter: 'blur(8px)',
          }}
        >
          <Typography sx={{ fontWeight: 800, mb: 1, fontSize: '0.9rem' }}>
            {vi ? 'Hành động' : 'Actions'}
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            <button
              onClick={() => onAction?.('bump')}
              disabled={myPlayer?.stamina !== undefined && myPlayer.stamina < 35}
              style={{
                flex: 1,
                minWidth: 120,
                padding: '12px 24px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: '0.9rem',
                border: 'none',
                cursor: myPlayer?.stamina !== undefined && myPlayer.stamina < 35 ? 'not-allowed' : 'pointer',
                background: myPlayer?.stamina !== undefined && myPlayer.stamina < 35
                  ? 'linear-gradient(90deg, #86EFAC 0%, #51CF66 100%)'
                  : 'linear-gradient(90deg, #FF6B6B 0%, #C92A2A 100%)',
                color: '#0B1220',
                boxShadow: '0 4px 16px rgba(255,107,107,0.4)',
                textTransform: 'none',
              }}
            >
              💨 {vi ? 'HÚC BỤNG' : 'BUMP'}
            </button>
            <button
              onClick={carryingCandy ? handleThrowCandy : handleBumpSteal}
              disabled={myPlayer?.stamina !== undefined && myPlayer.stamina < 20}
              style={{
                flex: 1,
                minWidth: 120,
                padding: '12px 24px',
                borderRadius: 12,
                fontWeight: 800,
                fontSize: '0.9rem',
                border: 'none',
                cursor: myPlayer?.stamina !== undefined && myPlayer.stamina < 20 ? 'not-allowed' : 'pointer',
                background: myPlayer?.stamina !== undefined && myPlayer.stamina < 20
                  ? 'linear-gradient(90deg, #FDE68A 0%, #FFD43B 100%)'
                  : carryingCandy
                    ? 'linear-gradient(90deg, #EC4899 0%, #BE185D 100%)'
                    : 'linear-gradient(90deg, #FFD43B 0%, #E67700 100%)',
                color: '#0B1220',
                boxShadow: carryingCandy
                  ? '0 4px 16px rgba(236,72,153,0.4)'
                  : '0 4px 16px rgba(255,212,59,0.4)',
                textTransform: 'none',
              }}
            >
              {carryingCandy ? (vi ? '🤲 THẺ KẺO' : '🤲 THROW') : (vi ? '🥊 CẮT KẺO' : '🥊 STEAL')}
            </button>
          </Stack>
          <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
            {[1, 2, 3, 4].map((i) => (
              <button
                key={i}
                onClick={() => onAction?.('emote', i)}
                style={{
                  flex: 1,
                  minWidth: 60,
                  padding: '8px 12px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: '1rem',
                  border: '2px solid #FFD43B',
                  background: 'rgba(255,212,59,0.15)',
                  color: '#0B1220',
                  cursor: 'pointer',
                }}
              >
                {['😂', '😤', '😱', '🎉'][i - 1]}
              </button>
            ))}
          </Stack>
        </Box>

        {/* Stamina Bar */}
        {myPlayer && myPlayer.stamina !== undefined && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 3,
              background: isDark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.8)',
              border: `1px solid ${isDark ? 'rgba(148,163,184,0.2)' : 'rgba(148,163,184,0.15)'}`,
              backdropFilter: 'blur(8px)',
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 80 }}>
                {vi ? 'Thể lực' : 'Stamina'}
              </Typography>
              <Box sx={{ flex: 1, height: 12, borderRadius: 100, background: 'rgba(0,0,0,0.1)', position: 'relative', overflow: 'hidden' }}>
                <Box
                  sx={{
                    height: '100%',
                    width: `${myPlayer.stamina}%`,
                    borderRadius: 100,
                    background: myPlayer.stamina > 30
                      ? 'linear-gradient(90deg, #51CF66 0%, #2B8A3E 100%)'
                      : myPlayer.stamina > 10
                        ? 'linear-gradient(90deg, #FFD43B 0%, #E67700 100%)'
                        : 'linear-gradient(90deg, #FF6B6B 0%, #C92A2A 100%)',
                    transition: reduced ? 'none' : 'width 100ms ease-out',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3)',
                  }}
                />
                {myPlayer.stamina <= 0 && !reduced && (
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      background: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.1), rgba(0,0,0,0.1) 4px, transparent 4px, transparent 8px)',
                      animation: 'hcExhaustedPulse 0.5s ease-in-out infinite',
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </Box>
              <Typography variant="body2" sx={{ fontWeight: 800, minWidth: 40, textAlign: 'right', color: myPlayer.stamina <= 0 ? '#FF6B6B' : 'inherit' }}>
                {myPlayer.stamina}
              </Typography>
            </Stack>
            {myPlayer.stamina <= 0 && (
              <Typography variant="caption" color="error.main" sx={{ fontWeight: 700 }}>
                {vi ? '😮‍💨 Đang thở dốc...' : '😮‍💨 Out of breath...'}
              </Typography>
            )}
          </Box>
        )}

        {/* My candy indicator */}
        {carryingCandy && myPlayer && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 3,
              background: 'linear-gradient(135deg, rgba(255,212,59,0.15) 0%, rgba(236,72,153,0.1) 100%)',
              border: '2px solid #FFD43B',
            }}
          >
            <Typography sx={{ fontWeight: 800, mb: 1, textAlign: 'center', color: '#EC4899' }}>
              {vi ? '🍬 Đang mang kẹo khổng lồ - Tốc độ giảm 35%!' : '🍬 Carrying GIANT CANDY - Speed -35%!'}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap justifyContent="center">
              <button
                onClick={handleThrowCandy}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 10,
                  fontWeight: 800,
                  fontSize: '1rem',
                  border: 'none',
                  background: 'linear-gradient(90deg, #EC4899 0%, #BE185D 100%)',
                  color: '#fff',
                  cursor: 'pointer',
                }}
              >
                {vi ? '🤲 Thả kẹo' : '🤲 Drop Candy'}
              </button>
            </Stack>
          </Box>
        )}
      </Box>

      {/* Keyframes */}
      <style>{`
        @keyframes hcCandyPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255,212,59,0.4); }
          50% { box-shadow: 0 0 0 8px rgba(255,212,59,0.2); }
        }
        @keyframes hcCandyFloat {
          0%, 100% { transform: translate(-50%, -50%) translateY(0) rotate(0deg); }
          50% { transform: translate(-50%, -50%) translateY(-6px) rotate(2deg); }
        }
        @keyframes hcCandySpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes hcCarriedCandyBob {
          0%, 100% { transform: translateX(-50%) rotate(-15deg) translateY(0); }
          50% { transform: translateX(-50%) rotate(-15deg) translateY(-4px); }
        }
        @keyframes hcWinnerPop {
          0% { transform: scale(0.5); opacity: 0; }
          50% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes hcScoreFloat {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(-4px); }
        }
        @keyframes hcExhaustedPulse { 0%,100%{opacity:0.3} 50%{opacity:0.6} }
      `}</style>
    </Stack>
  );
}