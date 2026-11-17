import React from 'react';
import { Box, Card, CardContent, Chip, Stack, Typography, Tooltip, IconButton, Button } from '@mui/material';
import { VolumeUp as VolumeUpIcon, VolumeOff as VolumeOffIcon } from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { useLanguage } from '@/lib/language-context';
import {
  HC_CR_GRID_COLS,
  HC_CR_GRID_ROWS,
  HC_CR_WORLD_WIDTH,
  HC_CR_WORLD_HEIGHT,
  type HCEnginePlayerV2,
  type HCEngineSnapshot,
  type HCSnapshotMessage,
} from '../types';
import {
  GUMMY_TILE_COLORS,
  MEDAL_COLORS,
  plushieForPlayer,
  tileIcon,
  PLUSHIES,
} from '../theme';
import { useReducedMotion } from '../lib/useReducedMotion';
import { CountdownOverlay } from './CountdownOverlay';
import { PhaseBanner } from './PhaseBanner';
import { ResultsPodium, type PodiumPlacement } from './ResultsPodium';
import { sound } from '../lib/sound';
import { PlushieAvatar, type PlushieExpression, type HCPlushieAccessory } from './PlushieAvatar';
import type { HCPlushieId } from '../types';

const COLOR_LABELS: Record<string, string> = {
  red: 'R',
  blue: 'B',
  green: 'G',
  yellow: 'Y',
  purple: 'P',
  orange: 'O',
};

export function tileColor(name: string | null | undefined, _isDark: boolean): string {
  return GUMMY_TILE_COLORS[name?.toLowerCase() ?? '']?.surface ?? '#94a3b8';
}

export function tileLabel(name: string | null | undefined): string {
  return COLOR_LABELS[name?.toLowerCase() ?? ''] ?? name?.slice(0, 1).toUpperCase() ?? '';
}

export function phaseLabel(state: string | undefined, vi: boolean): string {
  const s = (state ?? '').toUpperCase();
  const map: Record<string, [string, string]> = {
    WAITING: ['Đang chờ', 'Waiting'],
    COUNTDOWN: ['Đếm ngược', 'Countdown'],
    ANNOUNCE: ['Công bố màu an toàn', 'Announce safe color'],
    SCRAMBLE: ['Di chuyển!', 'Scramble!'],
    RESOLVE: ['Kết quả vòng', 'Round resolved'],
    INTER_ROUND: ['Giữa vòng', 'Intermission'],
    FINISHED: ['Kết thúc', 'Finished'],
    CANCELLED: ['Đã hủy', 'Cancelled'],
  };
  const pair = map[s];
  return pair ? (vi ? pair[0] : pair[1]) : s || '-';
}

interface Props {
  snapshot: HCSnapshotMessage | null;
  myPlayerId?: string | null;
  /** Game mode for rendering mode-specific UI. */
  gameMode?: 'color_rush' | 'plushie_knockout' | 'gummy_candy_rush';
  /** Callback for action buttons (bump, slap, emote). */
  onAction?: (action: 'bump' | 'slap' | 'emote', emoteIndex?: number) => void;
  /** Override plushie species for all players (for customization). */
  plushieIdOverride?: HCPlushieId | null;
  /** Override body color for all players (for customization). */
  customColor?: string | null;
  /** Accessory equipped on all players (for customization). */
  selectedAccessory?: HCPlushieAccessory;
}

type RenderPos = { x: number; y: number };

export function ColorRushArena({
  snapshot,
  myPlayerId,
  gameMode = 'color_rush',
  onAction,
  plushieIdOverride,
  customColor,
  selectedAccessory,
}: Props): React.JSX.Element | null {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang, t } = useLanguage();
  const vi = lang === 'vi';
  const reduced = useReducedMotion();

  const [renderPositions, setRenderPositions] = React.useState<Record<string, RenderPos>>({});
  const prevRef = React.useRef<Record<string, RenderPos>>({});
  const targetRef = React.useRef<Record<string, RenderPos>>({});
  const animStartRef = React.useRef<number>(0);
  const rafRef = React.useRef<number | null>(null);

  const engine = snapshot?.engine as HCEngineSnapshot | null | undefined;
  const match = snapshot?.match as Record<string, unknown> | null | undefined;
  const state = String(engine?.state ?? match?.state ?? match?.match_status ?? '');
  const players = React.useMemo(
    () => (engine?.players ?? []) as HCEnginePlayerV2[],
    [engine?.players],
  );
  const sorted = React.useMemo(
    () => [...players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)),
    [players],
  );
  const round = engine?.current_round ?? null;
  const grid = round?.tile_grid ?? [];
  const safeColor = round?.safe_color ?? null;
  const myId = myPlayerId ?? null;
  const myPlayer = players.find((p) => p.player_id === myId) ?? null;
  const mySafe = myPlayer?.safe_rounds ?? 0;

  // Smooth position interpolation
  React.useEffect(() => {
    const next: Record<string, RenderPos> = {};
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
    const from: Record<string, RenderPos> = {};
    for (const id of Object.keys(next)) {
      from[id] = prevTargets[id] ?? next[id];
    }
    prevRef.current = from;
    targetRef.current = next;
    animStartRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
    setRenderPositions(from);

    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    const durationMs = 100; // matches ~10Hz snapshot cadence
    const tick = (now: number) => {
      const tr = Math.max(0, Math.min(1, (now - animStartRef.current) / durationMs));
      const cur: Record<string, RenderPos> = {};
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

  // Flash feedback on RESOLVE
  const [flash, setFlash] = React.useState<null | 'safe' | 'hit'>(null);
  const prevStateRef = React.useRef<string>('');
  const prevSafeRef = React.useRef<number | null>(null);
  React.useEffect(() => {
    const prevState = prevStateRef.current;
    if (state === 'RESOLVE' && prevState !== 'RESOLVE') {
      if (prevSafeRef.current != null) setFlash(mySafe > prevSafeRef.current ? 'safe' : 'hit');
    } else if (state !== 'RESOLVE') {
      setFlash(null);
    }
    prevStateRef.current = state;
    prevSafeRef.current = mySafe;
  }, [state, mySafe]);
  React.useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 700);
    return () => window.clearTimeout(id);
  }, [flash]);

  const inActiveMatch = React.useMemo(() => {
    const s = state.toUpperCase();
    return ['COUNTDOWN', 'ANNOUNCE', 'SCRAMBLE', 'RESOLVE', 'INTER_ROUND'].includes(s);
  }, [state]);

  // Determine my player's expression for avatar
  const myExpr: PlushieExpression = React.useMemo(() => {
    if (!myPlayer) return 'idle';
    if (state === 'ANNOUNCE' && !myPlayer.safe_rounds) return 'panic';
    if (state === 'SCRAMBLE') return 'dash';
    if (state === 'RESOLVE') return mySafe > (prevSafeRef.current ?? 0) ? 'victory' : 'stunned';
    if (state === 'FINISHED') return sorted[0]?.player_id === myId ? 'victory' : 'idle';
    return 'idle';
  }, [myPlayer, myId, state, mySafe, sorted]);

  if (!snapshot) return null;
  if (!engine && !match) return null;

  const now = typeof engine?.now_s === 'number' ? engine.now_s : 0;
  const ends = typeof engine?.state_ends_at === 'number' ? engine.state_ends_at : null;
  const remaining = ends != null ? Math.max(0, ends - now) : null;

  const rawPlacements =
    (engine?.result as { placements?: unknown } | null | undefined)?.placements ??
    (match?.result as { placements?: unknown } | null | undefined)?.placements ??
    (snapshot?.match as { result?: { placements?: unknown } } | null | undefined)?.result?.placements;
  const placements: PodiumPlacement[] =
    Array.isArray(rawPlacements) && rawPlacements.length > 0
      ? (rawPlacements as PodiumPlacement[])
      : sorted.map((p, i) => ({
          player_id: p.player_id,
          display_name: p.display_name,
          score: p.score,
          safe_rounds: p.safe_rounds,
          rank: i + 1,
        }));

  const roundNumber = engine?.round_number ?? (match?.round_number as number | undefined) ?? 0;

  return (
    <Stack spacing={2}>
      {/* Header Bar — Phase, Round, Timer, Safe Color Banner */}
      <Card sx={{ borderRadius: 3, border: 'none', boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.08)' }}>
        <CardContent>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            alignItems={{ md: 'center' }}
            justifyContent="space-between"
            sx={{ mb: 1 }}
            flexWrap="wrap"
            useFlexGap
          >
            {/* Phase Chip */}
            <Chip
              label={phaseLabel(state, vi)}
              color={
                state === 'SCRAMBLE'
                  ? 'error'
                  : state === 'FINISHED'
                    ? 'success'
                    : state === 'RESOLVE'
                      ? 'warning'
                      : state === 'ANNOUNCE'
                        ? 'info'
                        : 'primary'
              }
              size="medium"
              sx={{
                fontWeight: 800,
                fontSize: '0.85rem',
                height: 36,
                borderRadius: 2,
              }}
            />

            {/* Round Counter */}
            <Chip
              variant="outlined"
              label={`${vi ? 'Vòng' : 'Round'} ${roundNumber}/${6}`}
              size="medium"
              sx={{ fontWeight: 700, height: 36, borderRadius: 2 }}
            />

            {/* Timer */}
            {remaining != null &&
              (state === 'COUNTDOWN' ||
                state === 'ANNOUNCE' ||
                state === 'SCRAMBLE' ||
                state === 'RESOLVE' ||
                state === 'INTER_ROUND') && (
                <Chip
                  color={state === 'SCRAMBLE' ? 'warning' : state === 'RESOLVE' ? 'error' : 'default'}
                  size="medium"
                  label={`${vi ? 'Còn' : 'Time'} ${remaining.toFixed(1)}s`}
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    height: 36,
                    borderRadius: 2,
                    background: state === 'SCRAMBLE'
                      ? 'linear-gradient(90deg, #FFD43B 0%, #FF922B 100%)'
                      : state === 'RESOLVE'
                        ? 'linear-gradient(90deg, #FF6B6B 0%, #C92A2A 100%)'
                        : undefined,
                    color: state === 'SCRAMBLE' || state === 'RESOLVE' ? '#0B1220' : undefined,
                  }}
                />
              )}

            {/* Safe Color Banner — Large, centered, prominent */}
            {safeColor && state === 'ANNOUNCE' && (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  px: 3,
                  py: 1,
                  borderRadius: 3,
                  background: `linear-gradient(90deg, ${GUMMY_TILE_COLORS[safeColor]?.surface ?? '#FF6B6B'} 0%, ${GUMMY_TILE_COLORS[safeColor]?.bevel ?? '#C92A2A'} 100%)`,
                  boxShadow: `0 8px 32px ${GUMMY_TILE_COLORS[safeColor]?.surface ?? '#FF6B6B'}88`,
                  animation: reduced ? 'none' : 'hcBannerPulse 1.5s ease-in-out infinite',
                  flexGrow: 1,
                  maxWidth: 400,
                  justifyContent: 'center',
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    color: '#0B1220',
                    fontWeight: 800,
                    letterSpacing: 1,
                    fontSize: '0.75rem',
                    textTransform: 'uppercase',
                  }}
                >
                  {vi ? 'MÀU AN TOÀN' : 'SAFE COLOR'}
                </Typography>
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: '10px',
                    background: `linear-gradient(135deg, ${GUMMY_TILE_COLORS[safeColor]?.surface ?? '#FF6B6B'} 0%, ${GUMMY_TILE_COLORS[safeColor]?.bevel ?? '#C92A2A'} 100%)`,
                    border: '3px solid #fff',
                    boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Typography
                    sx={{
                      color: '#0B1220',
                      fontWeight: 900,
                      fontSize: '1.1rem',
                    }}
                  >
                    {tileIcon(safeColor)}
                  </Typography>
                </Box>
                <Typography
                  sx={{
                    color: '#0B1220',
                    fontWeight: 900,
                    fontSize: '1.5rem',
                    textTransform: 'capitalize',
                  }}
                >
                  {safeColor}
                </Typography>
              </Box>
            )}

            {/* Sound Toggle */}
            <Tooltip title={sound.muted ? (vi ? 'Bật âm thanh' : 'Unmute') : (vi ? 'Tắt âm thanh' : 'Mute')}>
              <IconButton
                aria-label={vi ? 'Bật/tắt âm thanh' : 'Toggle sound'}
                onClick={() => sound.toggle()}
                size="small"
                sx={{ ml: 'auto' }}
              >
                {sound.muted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
          </Stack>

          {/* Arena */}
          <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <Box
              sx={{
                position: 'relative',
                width: '100%',
                maxWidth: 840,
                aspectRatio: `${HC_CR_GRID_COLS} / ${HC_CR_GRID_ROWS}`,
                borderRadius: 3,
                overflow: 'hidden',
                background: isDark
                  ? 'linear-gradient(180deg, #0F172A 0%, #1E293B 100%)'
                  : 'linear-gradient(180deg, #F8FAFC 0%, #E2E8F0 100%)',
                border: `3px solid ${isDark ? '#1E293B' : '#CBD5E1'}`,
                boxShadow: `
                  inset 0 2px 0 rgba(255,255,255,0.1),
                  inset 0 -2px 0 rgba(0,0,0,0.05),
                  0 12px 40px rgba(0,0,0,0.15)
                `,
              }}
            >
              {/* Grid Background Pattern */}
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  backgroundImage: `
                    linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
                  `,
                  backgroundSize: `${100 / HC_CR_GRID_COLS}% ${100 / HC_CR_GRID_ROWS}%`,
                  pointerEvents: 'none',
                }}
              />

              {/* Tile Grid */}
              {grid.length > 0 ? (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    display: 'grid',
                    gridTemplateColumns: `repeat(${HC_CR_GRID_COLS}, 1fr)`,
                    gridTemplateRows: `repeat(${HC_CR_GRID_ROWS}, 1fr)`,
                    gap: '4px',
                    p: '4px',
                  }}
                >
                  {Array.from({ length: HC_CR_GRID_ROWS }).map((_, r) =>
                    Array.from({ length: HC_CR_GRID_COLS }).map((__, c) => {
                      const name = grid[r]?.[c] ?? null;
                      const tileData = GUMMY_TILE_COLORS[name?.toLowerCase() ?? ''];
                      const isSafe = !!safeColor && name === safeColor;
                      const dim = state === 'RESOLVE' || state === 'INTER_ROUND' || state === 'FINISHED';
                      const glow = isSafe && (state === 'ANNOUNCE' || state === 'SCRAMBLE' || state === 'RESOLVE');
                      const label = tileLabel(name);
                      const icon = tileIcon(name);
                      const surface = tileData?.surface ?? '#94a3b8';
                      const bevel = tileData?.bevel ?? '#64748b';

                      return (
                        <Box
                          key={`${r}-${c}`}
                          sx={{
                            position: 'relative',
                            bgcolor: surface,
                            borderRadius: '10px',
                            opacity: dim ? (isSafe ? 1 : 0.18) : isSafe && state === 'SCRAMBLE' ? 1 : 0.95,
                            boxShadow: `
                              inset 0 2px 0 rgba(255,255,255,0.2),
                              inset 0 -3px 0 ${bevel},
                              ${glow ? `0 0 0 3px #fff, 0 0 20px 4px ${surface}` : `0 4px 0 ${bevel}`}
                            `,
                            transition: reduced
                              ? 'none'
                              : 'opacity 180ms cubic-bezier(0.16,1,0.3,1), box-shadow 200ms cubic-bezier(0.16,1,0.3,1), transform 100ms ease',
                            transform: dim && !isSafe ? 'scale(0.92) translateY(4px)' : 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: 0,
                            minHeight: 0,
                            cursor: state === 'SCRAMBLE' ? 'pointer' : 'default',
                          }}
                          aria-label={name ? `${name}${isSafe ? ' safe' : ''}` : undefined}
                        >
                          {/* Tile icon/label at bottom-right */}
                          {(label || icon) && (
                            <Box
                              sx={{
                                position: 'absolute',
                                right: 4,
                                bottom: 4,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '2px',
                                pointerEvents: 'none',
                              }}
                            >
                              <Typography
                                component="span"
                                sx={{
                                  fontSize: { xs: '0.55rem', sm: '0.7rem', md: '0.85rem' },
                                  fontWeight: 900,
                                  lineHeight: 1,
                                  color: '#0B1220',
                                  textShadow: '0 1px 2px rgba(255,255,255,0.5)',
                                  userSelect: 'none',
                                  opacity: dim && !isSafe ? 0.3 : 1,
                                }}
                              >
                                {icon}
                              </Typography>
                              <Typography
                                component="span"
                                sx={{
                                  fontSize: { xs: '0.45rem', sm: '0.55rem', md: '0.65rem' },
                                  fontWeight: 800,
                                  lineHeight: 1,
                                  color: '#0B1220',
                                  textShadow: '0 1px 2px rgba(255,255,255,0.5)',
                                  userSelect: 'none',
                                  opacity: dim && !isSafe ? 0.3 : 1,
                                }}
                              >
                                {label}
                              </Typography>
                            </Box>
                          )}

                          {/* Safe highlight ring */}
                          {isSafe && state === 'SCRAMBLE' && !reduced && (
                            <Box
                              sx={{
                                position: 'absolute',
                                inset: -4,
                                borderRadius: '14px',
                                border: '3px solid #fff',
                                animation: 'hcSafePulse 1s ease-in-out infinite',
                                pointerEvents: 'none',
                              }}
                            />
                          )}

                          {/* Resolve: tile falls animation */}
                          {dim && !isSafe && !reduced && (
                            <Box
                              sx={{
                                position: 'absolute',
                                inset: 0,
                                borderRadius: '10px',
                                background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.4) 100%)',
                                animation: 'hcTileFall 0.5s cubic-bezier(0.55,0,0.55,1) forwards',
                                pointerEvents: 'none',
                              }}
                            />
                          )}
                        </Box>
                      );
                    }),
                  )}
                </Box>
              ) : (
                <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'text.secondary' }}>
                  <Typography variant="body2">{vi ? 'Đang chờ dữ liệu bản đồ...' : 'Waiting for map data...'}</Typography>
                </Box>
              )}

              {/* Players */}
              {players.map((p) => {
                const pos = renderPositions[p.player_id] ?? { x: p.x, y: p.y };
                const left = (Math.max(0, Math.min(HC_CR_WORLD_WIDTH, pos.x)) / HC_CR_WORLD_WIDTH) * 100;
                const top = (Math.max(0, Math.min(HC_CR_WORLD_HEIGHT, pos.y)) / HC_CR_WORLD_HEIGHT) * 100;
                const mine = p.player_id === myId;
                // Use customization override if provided, otherwise fall back to deterministic assignment
                const plushie = plushieIdOverride
                  ? PLUSHIES.find((pl) => pl.id === plushieIdOverride) ?? plushieForPlayer(p.player_id)
                  : plushieForPlayer(p.player_id);
                const isMoving = pos.x !== p.x || pos.y !== p.y;
                const moveDir = { x: pos.x - p.x, y: pos.y - p.y };
                const moveSpeed = Math.sqrt(moveDir.x ** 2 + moveDir.y ** 2);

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
                      opacity: p.connected ? 1 : 0.5,
                      transition: reduced ? 'none' : 'opacity 160ms ease',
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
                      isHost={p.is_host}
                      online={p.connected}
                      expression={mine ? myExpr : undefined}
                      moveDir={mine ? moveDir : { x: 0, y: 0 }}
                      isMoving={isMoving}
                      moveSpeed={Math.min(1, moveSpeed * 2)}
                      showName={!mine}
                      variant="game"
                    />
                    {/* Score bubble above head */}
                    <Box
                      sx={{
                        position: 'absolute',
                        top: mine ? -44 : -38,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5,
                        px: 1,
                        py: 0.25,
                        borderRadius: 100,
                        background: 'rgba(11,18,32,0.9)',
                        backdropFilter: 'blur(4px)',
                        border: `1px solid ${plushie.color}66`,
                        pointerEvents: 'none',
                        whiteSpace: 'nowrap',
                        animation: reduced ? 'none' : 'hcScoreFloat 2s ease-in-out infinite',
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: '0.65rem',
                          fontWeight: 900,
                          color: plushie.color,
                          textShadow: '0 1px 2px rgba(0,0,0,0.5)',
                        }}
                      >
                        {p.score}
                      </Typography>
                      <Box
                        sx={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: plushie.color,
                          boxShadow: `0 0 4px ${plushie.color}`,
                        }}
                      />
                    </Box>
                  </Box>
                );
              })}

              {/* Overlays */}
              <CountdownOverlay remaining={state === 'COUNTDOWN' ? remaining : null} />
              <PhaseBanner state={state} safeColor={safeColor} safeLabel={safeColor ? tileLabel(safeColor) : ''} />

              {/* Flash feedback */}
              {flash && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 20,
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: flash === 'safe' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)',
                    animation: reduced ? 'none' : 'hcFlash 700ms ease',
                  }}
                >
                  <Typography
                    sx={{
                      fontWeight: 900,
                      fontSize: { xs: '1.8rem', md: '2.5rem' },
                      color: flash === 'safe' ? '#4ade80' : '#f87171',
                      textShadow: '0 4px 24px rgba(0,0,0,0.6)',
                    }}
                  >
                    {flash === 'safe' ? t('AN TOÀN!', 'SAFE!') : t('TRƯỢT RỒI!', 'HIT!')}
                  </Typography>
                  {!reduced && <style>{`@keyframes hcFlash{0%{opacity:0}25%{opacity:1}100%{opacity:0}}`}</style>}
                </Box>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Sidebar: Scoreboard + Controls */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* Scoreboard */}
        <Card sx={{ borderRadius: 3, border: 'none', boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.08)' }}>
          <CardContent>
            <Typography sx={{ fontWeight: 800, mb: 1.5, fontSize: '1.1rem' }}>
              {vi ? 'Bảng xếp hạng' : 'Scoreboard'}
            </Typography>
            <Stack spacing={0.75}>
              {sorted.map((p, idx) => {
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
                      background: mine
                        ? 'linear-gradient(90deg, rgba(255,212,59,0.15) 0%, rgba(177,151,252,0.1) 100%)'
                        : 'rgba(255,255,255,0.04)',
                      border: mine ? '2px solid #FFD43B' : '1px solid',
                      borderColor: mine ? '#FFD43B' : 'divider',
                      transition: reduced ? 'none' : 'all 200ms ease',
                    }}
                  >
                    <Typography
                      sx={{
                        width: 28,
                        fontWeight: 900,
                        color: MEDAL_COLORS[idx + 1] ?? 'text.secondary',
                        fontSize: '1rem',
                      }}
                    >
                      {idx + 1}
                    </Typography>
                    <PlushieAvatar
                      name={p.display_name}
                      playerId={p.player_id}
                      size={28}
                      isYou={mine}
                      online={p.connected}
                      variant="game"
                    />
                    <Typography sx={{ flexGrow: 1, fontWeight: mine ? 800 : 600, fontSize: '0.9rem' }} noWrap>
                      {p.display_name}
                      {mine && ` ${t('(Bạn)', '(You)')}`}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Chip
                        size="small"
                        label={`${p.score}`}
                        color={idx === 0 ? 'success' : 'default'}
                        variant="outlined"
                        sx={{
                          fontWeight: 800,
                          borderColor: idx === 0 ? '#FFD43B' : undefined,
                          background: idx === 0 ? 'rgba(255,212,59,0.15)' : undefined,
                        }}
                      />
                      <Chip
                        size="small"
                        variant="outlined"
                        label={`${vi ? 'An toàn' : 'Safe'} ${p.safe_rounds ?? 0}`}
                        sx={{ fontWeight: 600 }}
                      />
                    </Box>
                  </Box>
                );
              })}
              {sorted.length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
                  {vi ? 'Chưa có người chơi' : 'No players yet'}
                </Typography>
              )}
            </Stack>

            {state === 'FINISHED' && placements.length > 0 && (
              <ResultsPodium
                placements={placements}
                myPlayerId={myId}
                plushieIdOverride={plushieIdOverride}
                customColor={customColor}
                selectedAccessory={selectedAccessory}
              />
            )}
            {state === 'CANCELLED' && (
              <Typography sx={{ mt: 2, textAlign: 'center' }} color="warning.main">
                {vi ? 'Trận đấu đã bị hủy.' : 'Match was cancelled.'}
              </Typography>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons — Bump, Slap, Emotes (mobile) */}
        {gameMode !== 'color_rush' && inActiveMatch && (
          <Card sx={{ borderRadius: 3, border: 'none', boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Typography sx={{ fontWeight: 800, mb: 1, fontSize: '0.9rem' }}>
                {vi ? 'Hành động' : 'Actions'}
              </Typography>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Button
                  variant="contained"
                  color="error"
                  size="large"
                  onClick={() => onAction?.('bump')}
                  disabled={myPlayer?.stamina !== undefined && myPlayer.stamina < 35}
                  sx={{
                    flex: 1,
                    minWidth: 120,
                    borderRadius: 2,
                    fontWeight: 800,
                    textTransform: 'none',
                    py: 1.5,
                    background: 'linear-gradient(90deg, #FF6B6B 0%, #C92A2A 100%)',
                    boxShadow: '0 4px 16px rgba(255,107,107,0.4)',
                  }}
                  startIcon={<span role="img" aria-hidden>💨</span>}
                >
                  {vi ? 'HÚC BỤNG' : 'BUMP'}
                </Button>
                <Button
                  variant="contained"
                  color="warning"
                  size="large"
                  onClick={() => onAction?.('slap')}
                  disabled={myPlayer?.stamina !== undefined && myPlayer.stamina < 20}
                  sx={{
                    flex: 1,
                    minWidth: 120,
                    borderRadius: 2,
                    fontWeight: 800,
                    textTransform: 'none',
                    py: 1.5,
                    background: 'linear-gradient(90deg, #FFD43B 0%, #E67700 100%)',
                    boxShadow: '0 4px 16px rgba(255,212,59,0.4)',
                  }}
                  startIcon={<span role="img" aria-hidden>🥊</span>}
                >
                  {vi ? 'TÁT BÔNG' : 'SLAP'}
                </Button>
              </Stack>
              <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap" sx={{ mt: 1 }}>
                {[1, 2, 3, 4].map((i) => (
                  <Button
                    key={i}
                    variant="outlined"
                    size="small"
                    onClick={() => onAction?.('emote', i)}
                    sx={{
                      flex: 1,
                      minWidth: 60,
                      borderRadius: 2,
                      fontWeight: 700,
                    }}
                  >
                    {['😂', '😤', '😱', '🎉'][i - 1]}
                  </Button>
                ))}
              </Stack>
            </CardContent>
          </Card>
        )}

        {/* Stamina Bar */}
        {myPlayer && myPlayer.stamina !== undefined && (
          <Card sx={{ borderRadius: 3, border: 'none', boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.08)' }}>
            <CardContent>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 80 }}>
                  {vi ? 'Thể lực' : 'Stamina'}
                </Typography>
                <Box sx={{ flex: 1, height: 10, borderRadius: 100, background: 'rgba(0,0,0,0.1)', position: 'relative', overflow: 'hidden' }}>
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
            </CardContent>
          </Card>
        )}
      </Box>

      {/* Global styles */}
      <style>{`
        @keyframes hcBannerPulse {
          0%, 100% { box-shadow: 0 8px 32px ${safeColor ? GUMMY_TILE_COLORS[safeColor]?.surface ?? '#FF6B6B' : '#FF6B6B'}88; }
          50% { box-shadow: 0 12px 48px ${safeColor ? GUMMY_TILE_COLORS[safeColor]?.surface ?? '#FF6B6B' : '#FF6B6B'}CC; }
        }
        @keyframes hcSafePulse {
          0%, 100% { border-color: #fff; box-shadow: 0 0 0 0 rgba(255,255,255,0.4); }
          50% { border-color: #FFD43B; box-shadow: 0 0 0 8px rgba(255,212,59,0.3); }
        }
        @keyframes hcTileFall {
          0% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(100%) scale(0.8); }
        }
        @keyframes hcScoreFloat {
          0%, 100% { transform: translateX(-50%) translateY(0); }
          50% { transform: translateX(-50%) translateY(-4px); }
        }
        @keyframes hcFlash { 0%{opacity:0} 25%{opacity:1} 100%{opacity:0} }
        @keyframes hcExhaustedPulse { 0%,100%{opacity:0.3} 50%{opacity:0.6} }
        @keyframes hcSelectedPulse { 0%,100%{transform:translateX(-50%) scale(1)} 50%{transform:translateX(-50%) scale(1.1)} }
      `}</style>
    </Stack>
  );
}