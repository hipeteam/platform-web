import React from 'react';
import { Box, Typography, Chip, Stack } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useLanguage } from '@/lib/language-context';
import { useReducedMotion } from '../lib/useReducedMotion';
import { PlushieAvatar, type PlushieExpression, type HCPlushieAccessory } from './PlushieAvatar';
import { sound } from '../lib/sound';
import { burstConfetti, spawnHitSparks } from './ParticleSystem';
import {
  plushieForPlayer,
  MEDAL_COLORS,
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
  /** Container ref for particle effects. */
  containerRef?: React.RefObject<HTMLDivElement>;
  /** Override plushie species for all players (for customization). */
  plushieIdOverride?: HCPlushieId | null;
  /** Override body color for all players (for customization). */
  customColor?: string | null;
  /** Accessory equipped on all players (for customization). */
  selectedAccessory?: HCPlushieAccessory;
}

const KNOCKOUT_ARENA_RADIUS = 14; // world units
const KNOCKOUT_ARENA_SHRINK_INTERVAL = 20; // seconds
const KNOCKOUT_LEDGE_GRAB_TIME = 1.5; // seconds

export function PlushieKnockoutArena({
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
  const [knockbackAnims, setKnockbackAnims] = React.useState<Record<string, { x: number; y: number; vx: number; vy: number; until: number }>>({});
  const [ledgeGrabs, setLedgeGrabs] = React.useState<Record<string, { until: number; progress: number }>>({});
  const [arenaRadius, setArenaRadius] = React.useState(KNOCKOUT_ARENA_RADIUS);
  const [shrinkWarning, setShrinkWarning] = React.useState(false);
  const [eliminatedPlayers, setEliminatedPlayers] = React.useState<Set<string>>(new Set());
  const [spectatorItems, setSpectatorItems] = React.useState<Array<{ id: string; x: number; y: number; type: 'banana' | 'water_balloon'; vx: number; vy: number }>>([]);

  const prevRef = React.useRef<Record<string, { x: number; y: number }>>({});
  const targetRef = React.useRef<Record<string, { x: number; y: number }>>({});
  const animStartRef = React.useRef<number>(0);
  const rafRef = React.useRef<number | null>(null);
  const lastShrinkRef = React.useRef<number>(Date.now());
  const knockbackRafRef = React.useRef<number | null>(null);

  const engine = snapshot?.engine as HCEngineSnapshot | null | undefined;
  const match = snapshot?.match as Record<string, unknown> | null | undefined;
  const state = String(engine?.state ?? match?.state ?? match?.match_status ?? '');
  const players = React.useMemo(
    () => (engine?.players ?? []) as HCEnginePlayerV2[],
    [engine?.players],
  );
  const myId = myPlayerId ?? null;
  const myPlayer = players.find((p) => p.player_id === myId) ?? null;
  const alivePlayers = players.filter((p) => !eliminatedPlayers.has(p.player_id));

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

  // Knockout physics simulation (knockback, ledge grab, arena shrink)
  React.useEffect(() => {
    if (reduced) return;
    if (state !== 'SCRAMBLE' && state !== 'RESOLVE') return;

    const simulate = (now: number) => {
      const dt = 1 / 60; // 60Hz physics
      let changed = false;

      // Arena shrink timer
      if (state === 'SCRAMBLE') {
        const elapsed = (now - lastShrinkRef.current) / 1000;
        if (elapsed >= KNOCKOUT_ARENA_SHRINK_INTERVAL && arenaRadius > 4) {
          lastShrinkRef.current = now;
          setArenaRadius((r) => Math.max(4, r - 2));
          setShrinkWarning(true);
          sound.play('go');
          setTimeout(() => setShrinkWarning(false), 2000);
        }

        // Warning pulse when arena about to shrink
        if (KNOCKOUT_ARENA_SHRINK_INTERVAL - elapsed < 3 && KNOCKOUT_ARENA_SHRINK_INTERVAL - elapsed > 0) {
          setShrinkWarning(true);
        }
      }

      // Physics for knockback animations
      setKnockbackAnims((prev) => {
        const next = { ...prev };
        let hasChanges = false;
        for (const [id, anim] of Object.entries(next)) {
          if (now < anim.until) {
            const t = (anim.until - now) / 500; // 500ms knockback
            next[id] = {
              ...anim,
              x: anim.x + anim.vx * dt * t,
              y: anim.y + anim.vy * dt * t,
              vx: anim.vx * 0.98,
              vy: anim.vy * 0.98,
            };
            hasChanges = true;
          } else {
            delete next[id];
            hasChanges = true;
          }
        }
        changed = changed || hasChanges;
        return next;
      });

      // Ledge grab progress
      setLedgeGrabs((prev) => {
        const next = { ...prev };
        let hasChanges = false;
        for (const [id, grab] of Object.entries(next)) {
          if (now < grab.until) {
            const progress = 1 - (grab.until - now) / (KNOCKOUT_LEDGE_GRAB_TIME * 1000);
            if (progress >= 1) {
              // Success - player pulled back in
              sound.play('safe');
              delete next[id];
            } else {
              next[id] = { ...grab, progress };
            }
            hasChanges = true;
          } else {
            // Failed - eliminate
            setEliminatedPlayers((p) => new Set([...p, id]));
            sound.play('resolveHit');
            if (containerRef?.current) {
              spawnHitSparks(containerRef.current, renderPositions[id]?.x * 40 + 240, renderPositions[id]?.y * 40 + 160, 20);
            }
            hasChanges = true;
          }
        }
        changed = changed || hasChanges;
        return next;
      });

      // Spectator items physics
      setSpectatorItems((prev) => {
        const next = prev.map((item) => ({
          ...item,
          x: item.x + item.vx * dt * 60,
          y: item.y + item.vy * dt * 60,
          vy: item.vy + 0.3 * dt * 60, // gravity
        })).filter((item) => item.y < 600);
        return next;
      });

      if (changed) {
        knockbackRafRef.current = requestAnimationFrame(simulate);
      }
    };

    knockbackRafRef.current = requestAnimationFrame(simulate);
    return () => {
      if (knockbackRafRef.current) cancelAnimationFrame(knockbackRafRef.current);
    };
  }, [state, arenaRadius, renderPositions, reduced, containerRef]);

  // Handle elimination detection (player outside arena)
  React.useEffect(() => {
    if (state !== 'SCRAMBLE') return;
    for (const p of players) {
      const pos = renderPositions[p.player_id] ?? { x: p.x, y: p.y };
      const dist = Math.sqrt(pos.x ** 2 + pos.y ** 2);
      const kb = knockbackAnims[p.player_id];
      const kbDist = kb ? Math.sqrt(kb.x ** 2 + kb.y ** 2) : 0;
      const effectiveDist = dist + kbDist;

      if (effectiveDist > arenaRadius && !eliminatedPlayers.has(p.player_id) && !ledgeGrabs[p.player_id]) {
        // Check if near edge for ledge grab
        if (effectiveDist < arenaRadius + 1.5) {
          // Start ledge grab minigame
          setLedgeGrabs((prev) => ({
            ...prev,
            [p.player_id]: { until: Date.now() + KNOCKOUT_LEDGE_GRAB_TIME * 1000, progress: 0 },
          }));
        } else {
          // Eliminated
          setEliminatedPlayers((prev) => new Set([...prev, p.player_id]));
          sound.play('resolveHit');
          if (containerRef?.current) {
            spawnHitSparks(containerRef.current, pos.x * 40 + 240, pos.y * 40 + 160, 20);
          }
        }
      }
    }
  }, [players, renderPositions, knockbackAnims, arenaRadius, eliminatedPlayers, ledgeGrabs, state, containerRef]);

  // Victory check
  const winner = alivePlayers.length === 1 ? alivePlayers[0] : null;
  if (winner && state !== 'FINISHED') {
    sound.play('victory');
    if (containerRef?.current) burstConfetti(containerRef.current);
  }

  // Determine my player's expression
  const myExpr: PlushieExpression = React.useMemo(() => {
    if (!myPlayer) return 'idle';
    if (myId && eliminatedPlayers.has(myId)) return 'stunned';
    if (myId && ledgeGrabs[myId]) return 'panic';
    if (myId && knockbackAnims[myId]) return 'stunned';
    if (state === 'SCRAMBLE') return 'dash';
    if (state === 'RESOLVE') return 'victory';
    return 'idle';
  }, [myPlayer, state, myId, eliminatedPlayers, ledgeGrabs, knockbackAnims]);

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
            label={vi ? 'ĐẤU TRƯỜNG THÚ BÔNG' : 'PLUSHIE KNOCKOUT'}
            color="error"
            size="medium"
            sx={{ fontWeight: 800, fontSize: '0.85rem', height: 36 }}
          />
          {shrinkWarning && !reduced && (
            <Chip
              label={vi ? '⚠ SÂN ĐANG THU HẸP!' : '⚠ ARENA SHRINKING!'}
              color="warning"
              size="medium"
              sx={{
                fontWeight: 900,
                animation: 'hcShrinkPulse 0.5s ease-in-out infinite',
                background: 'linear-gradient(90deg, #FF6B6B 0%, #FFD43B 100%)',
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
        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
          {vi ? `Bán kính: ${arenaRadius.toFixed(1)}` : `Radius: ${arenaRadius.toFixed(1)}`}
        </Typography>
      </Box>

      {/* Arena */}
      <Box sx={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
        <Box
          ref={containerRef}
          sx={{
            position: 'relative',
            width: 480,
            height: 480,
            borderRadius: '50%',
            overflow: 'hidden',
            background: isDark
              ? 'radial-gradient(ellipse at center, #1E293B 0%, #0F172A 70%, #000 100%)'
              : 'radial-gradient(ellipse at center, #FFF8E7 0%, #FFE8CC 50%, #FFD4E8 100%)',
            border: `4px solid ${isDark ? '#334155' : '#FFD43B'}`,
            boxShadow: `
              inset 0 0 60px rgba(0,0,0,0.3),
              0 0 0 8px ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,212,59,0.2)'},
              0 20px 60px rgba(0,0,0,0.2)
            `,
          }}
        >
          {/* Water background */}
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse at center, #4DABF7 0%, #1864AB 100%)',
              opacity: 0.6,
              animation: reduced ? 'none' : 'hcWaterRipple 8s ease-in-out infinite',
            }}
          />

          {/* Arena boundary ring - shrinks */}
          <Box
            sx={{
              position: 'absolute',
              top: `calc(50% - ${arenaRadius * 40 * 0.5}px)`,
              left: `calc(50% - ${arenaRadius * 40 * 0.5}px)`,
              width: `${arenaRadius * 40}px`,
              height: `${arenaRadius * 40}px`,
              borderRadius: '50%',
              border: '3px dashed',
              borderColor: shrinkWarning ? '#FF6B6B' : (isDark ? '#64748b' : '#FFD43B'),
              boxShadow: shrinkWarning
                ? '0 0 30px #FF6B6B, inset 0 0 30px #FF6B6B44'
                : '0 0 20px rgba(255,212,59,0.5), inset 0 0 20px rgba(255,212,59,0.2)',
              transition: reduced ? 'none' : 'all 1s cubic-bezier(0.16,1,0.3,1)',
              pointerEvents: 'none',
            }}
          >
            {/* Danger zone indicator */}
            {!reduced && shrinkWarning && (
              <Box
                sx={{
                  position: 'absolute',
                  inset: -4,
                  borderRadius: '50%',
                  border: '2px solid #FF6B6B',
                  animation: 'hcDangerPulse 0.5s ease-in-out infinite',
                }}
              />
            )}
          </Box>

          {/* Center platform */}
          <Box
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 120,
              height: 120,
              borderRadius: '50%',
              background: 'radial-gradient(circle at 30% 30%, #FFF8E7 0%, #FFD43B 60%, #E67700 100%)',
              boxShadow: 'inset 0 -4px 16px rgba(0,0,0,0.2), 0 4px 16px rgba(0,0,0,0.15)',
              border: '3px solid #E67700',
              zIndex: 1,
            }}
          />

          {/* Players */}
          {players.map((p) => {
            const pos = renderPositions[p.player_id] ?? { x: p.x, y: p.y };
            const kb = knockbackAnims[p.player_id];
            const kbX = kb ? kb.x : 0;
            const kbY = kb ? kb.y : 0;
            const displayX = pos.x + kbX;
            const displayY = pos.y + kbY;
            const left = (displayX / arenaRadius) * 180 + 240; // 40px per world unit, center at 240
            const top = (displayY / arenaRadius) * 180 + 240;
            const mine = p.player_id === myId;
            const plushie = plushieForPlayer(p.player_id);
            const isEliminated = eliminatedPlayers.has(p.player_id);
            const isLedgeGrab = ledgeGrabs[p.player_id];

            return (
              <Box
                key={p.player_id}
                sx={{
                  position: 'absolute',
                  left: `${left}px`,
                  top: `${top}px`,
                  transform: 'translate(-50%, -50%)',
                  zIndex: mine ? 10 : isEliminated ? 1 : 5,
                  willChange: 'left, top, transform',
                  opacity: isEliminated ? 0.3 : 1,
                  pointerEvents: 'none',
                  filter: isEliminated ? 'grayscale(1)' : 'none',
                  transition: reduced ? 'none' : 'opacity 300ms ease, filter 300ms ease',
                }}
              >
                {!isEliminated && (
                  <PlushieAvatar
                    name={p.display_name}
                    playerId={p.player_id}
                    plushieId={plushieIdOverride}
                    customColor={customColor}
                    accessory={selectedAccessory}
                    size={mine ? 56 : 48}
                    isYou={mine}
                    online={p.connected}
                    expression={mine ? myExpr : isLedgeGrab ? 'panic' : kb ? 'stunned' : undefined}
                    moveDir={{ x: 0, y: 0 }}
                    isMoving={false}
                    moveSpeed={0}
                    variant="game"
                  />
                )}

                {/* Ledge grab indicator */}
                {isLedgeGrab && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -40,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      pointerEvents: 'none',
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 900,
                        color: '#FF6B6B',
                        textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                        background: 'rgba(0,0,0,0.7)',
                        px: 1,
                        py: 0.25,
                        borderRadius: 1,
                      }}
                    >
                      {vi ? 'BÁM MÉP!' : 'LEDGE GRAB!'}
                    </Typography>
                    <Box
                      sx={{
                        width: 60,
                        height: 6,
                        borderRadius: 3,
                        background: 'rgba(0,0,0,0.3)',
                        overflow: 'hidden',
                      }}
                    >
                      <Box
                        sx={{
                          width: `${ledgeGrabs[p.player_id]?.progress * 100 || 0}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, #FF6B6B 0%, #FFD43B 100%)',
                          transition: 'width 50ms linear',
                        }}
                      />
                    </Box>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#fff' }}>
                      {vi ? 'Nhấn SPACE liên tục!' : 'Mash SPACE!'}
                    </Typography>
                  </Box>
                )}

                {/* Eliminated marker */}
                {isEliminated && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -30,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      fontSize: '2rem',
                      animation: reduced ? 'none' : 'hcEliminatedFloat 1s ease-in-out infinite',
                    }}
                  >
                    💀
                  </Box>
                )}

                {/* Score bubble */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: -44,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    px: 1,
                    py: 0.25,
                    borderRadius: 100,
                    background: 'rgba(11,18,32,0.9)',
                    border: `1px solid ${plushie.color}66`,
                    pointerEvents: 'none',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Typography
                    sx={{ fontSize: '0.65rem', fontWeight: 900, color: plushie.color }}
                  >
                    {p.score}
                  </Typography>
                </Box>
              </Box>
            );
          })}

          {/* Spectator items (bananas, water balloons) */}
          {spectatorItems.map((item) => (
            <Box
              key={item.id}
              sx={{
                position: 'absolute',
                left: `${item.x}px`,
                top: `${item.y}px`,
                transform: 'translate(-50%, -50%)',
                fontSize: '1.5rem',
                pointerEvents: 'none',
                zIndex: 3,
                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
              }}
            >
              {item.type === 'banana' ? '🍌' : '💧'}
            </Box>
          ))}

          {/* Winner celebration */}
          {winner && (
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
                    color: '#FFD43B',
                    textShadow: '0 4px 24px rgba(0,0,0,0.5)',
                  }}
                >
                  {vi ? '🏆 CHIẾN THẮNG!' : '🏆 VICTORY!'}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '1.2rem',
                    fontWeight: 700,
                    color: '#fff',
                    mt: 1,
                    textShadow: '0 2px 8px rgba(0,0,0,0.5)',
                  }}
                >
                  {winner.display_name}
                </Typography>
              </Box>
            </Box>
          )}
        </Box>
      </Box>

      {/* Sidebar: Scoreboard + Controls */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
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
            {vi ? 'Người chơi còn lại' : 'Alive Players'}
          </Typography>
          <Stack spacing={0.75}>
            {alivePlayers.map((p, idx) => {
              const mine = p.player_id === myId;
              return (
                <Box
                  key={p.player_id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    p: 1,
                    borderRadius: 2,
                    background: mine ? 'rgba(255,212,59,0.15)' : 'rgba(255,255,255,0.04)',
                    border: mine ? '2px solid #FFD43B' : '1px solid',
                    borderColor: mine ? '#FFD43B' : 'divider',
                  }}
                >
                  <Typography sx={{ width: 28, fontWeight: 900, color: MEDAL_COLORS[idx + 1] ?? 'text.secondary' }}>
                    {idx + 1}
                  </Typography>
                  <PlushieAvatar name={p.display_name} playerId={p.player_id} size={28} isYou={mine} variant="game" plushieId={plushieIdOverride} customColor={customColor} accessory={selectedAccessory} />
                  <Typography sx={{ flexGrow: 1, fontWeight: mine ? 800 : 600 }} noWrap>
                    {p.display_name} {mine && `(${vi ? 'Bạn' : 'You'})`}
                  </Typography>
                  <Chip size="small" label={`${p.score}`} variant="outlined" sx={{ fontWeight: 800 }} />
                </Box>
              );
            })}
            {players.filter((p) => eliminatedPlayers.has(p.player_id)).map((p) => {
              return (
                <Box
                  key={p.player_id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    p: 1,
                    borderRadius: 2,
                    opacity: 0.5,
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px dashed',
                    borderColor: 'divider',
                  }}
                >
                  <Typography sx={{ width: 28, fontWeight: 900, color: 'text.disabled' }}>💀</Typography>
                  <PlushieAvatar name={p.display_name} playerId={p.player_id} size={28} variant="game" plushieId={plushieIdOverride} customColor={customColor} accessory={selectedAccessory} />
                  <Typography sx={{ flexGrow: 1, color: 'text.disabled' }} noWrap>
                    {p.display_name} {vi ? '(đã loại)' : '(eliminated)'}
                  </Typography>
                  <Chip size="small" label={`${p.score}`} variant="outlined" sx={{ fontWeight: 600 }} />
                </Box>
              );
            })}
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
              disabled={myPlayer?.stamina !== undefined && myPlayer.stamina < 35 || eliminatedPlayers.has(myId ?? '')}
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
              onClick={() => onAction?.('slap')}
              disabled={myPlayer?.stamina !== undefined && myPlayer.stamina < 20 || eliminatedPlayers.has(myId ?? '')}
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
                  : 'linear-gradient(90deg, #FFD43B 0%, #E67700 100%)',
                color: '#0B1220',
                boxShadow: '0 4px 16px rgba(255,212,59,0.4)',
                textTransform: 'none',
              }}
            >
              🥊 {vi ? 'TÁT BÔNG' : 'SLAP'}
            </button>
          </Stack>
          <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
            {[1, 2, 3, 4].map((i) => (
              <button
                key={i}
                onClick={() => onAction?.('emote', i)}
                disabled={eliminatedPlayers.has(myId ?? '')}
                style={{
                  flex: 1,
                  minWidth: 60,
                  padding: '8px 12px',
                  borderRadius: 10,
                  fontWeight: 700,
                  fontSize: '1rem',
                  border: '2px solid',
                  borderColor: eliminatedPlayers.has(myId ?? '') ? 'transparent' : '#FFD43B',
                  background: eliminatedPlayers.has(myId ?? '') ? 'rgba(255,255,255,0.1)' : 'rgba(255,212,59,0.15)',
                  color: eliminatedPlayers.has(myId ?? '') ? 'text.disabled' : '#0B1220',
                  cursor: eliminatedPlayers.has(myId ?? '') ? 'not-allowed' : 'pointer',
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

        {/* Spectator controls (if eliminated) */}
        {myPlayer && myId && eliminatedPlayers.has(myId) && (
          <Box
            sx={{
              p: 1.5,
              borderRadius: 3,
              background: 'linear-gradient(135deg, rgba(255,107,107,0.15) 0%, rgba(255,212,59,0.1) 100%)',
              border: '2px dashed #FF6B6B',
            }}
          >
            <Typography sx={{ fontWeight: 800, mb: 1, textAlign: 'center', color: '#FF6B6B' }}>
              {vi ? '👻 Khán giả - Ném đồ trêu đối thủ!' : '👻 Spectator - Throw items!'}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap>
              <button
                onClick={() => {
                  // Spawn banana from spectator position
                  const container = containerRef?.current;
                  if (container) {
                    const rect = container.getBoundingClientRect();
                    setSpectatorItems((prev) => [
                      ...prev,
                      {
                        id: `banana-${Date.now()}`,
                        x: rect.width * 0.5,
                        y: rect.height * 0.1,
                        type: 'banana',
                        vx: (Math.random() - 0.5) * 200,
                        vy: Math.random() * 100 + 50,
                      },
                    ]);
                  }
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 10,
                  fontWeight: 800,
                  fontSize: '1.5rem',
                  border: 'none',
                  background: 'linear-gradient(90deg, #FFD43B 0%, #E67700 100%)',
                  cursor: 'pointer',
                }}
              >
                🍌
              </button>
              <button
                onClick={() => {
                  const container = containerRef?.current;
                  if (container) {
                    const rect = container.getBoundingClientRect();
                    setSpectatorItems((prev) => [
                      ...prev,
                      {
                        id: `water-${Date.now()}`,
                        x: rect.width * 0.5,
                        y: rect.height * 0.1,
                        type: 'water_balloon',
                        vx: (Math.random() - 0.5) * 200,
                        vy: Math.random() * 100 + 50,
                      },
                    ]);
                  }
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 10,
                  fontWeight: 800,
                  fontSize: '1.5rem',
                  border: 'none',
                  background: 'linear-gradient(90deg, #4DABF7 0%, #1864AB 100%)',
                  cursor: 'pointer',
                }}
              >
                💧
              </button>
            </Stack>
          </Box>
        )}
      </Box>

      {/* Keyframes */}
      <style>{`
        @keyframes hcWaterRipple {
          0%, 100% { transform: scale(1) rotate(0deg); opacity: 0.6; }
          50% { transform: scale(1.02) rotate(1deg); opacity: 0.4; }
        }
        @keyframes hcShrinkPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(255,107,107,0.4); }
          50% { box-shadow: 0 0 0 8px rgba(255,107,107,0.2); }
        }
        @keyframes hcDangerPulse {
          0%, 100% { border-color: #FF6B6B; box-shadow: 0 0 0 0 rgba(255,107,107,0.4); }
          50% { border-color: #FFD43B; box-shadow: 0 0 0 10px rgba(255,107,107,0.3); }
        }
        @keyframes hcEliminatedFloat {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(-8px); }
        }
        @keyframes hcWinnerPop {
          0% { transform: scale(0.5); opacity: 0; }
          50% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes hcExhaustedPulse { 0%,100%{opacity:0.3} 50%{opacity:0.6} }
      `}</style>
    </Stack>
  );
}