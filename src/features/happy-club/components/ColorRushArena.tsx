import React from 'react';
import { Box, Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useLanguage } from '@/lib/language-context';
import type { HCEnginePlayer, HCEngineSnapshot, HCSnapshotMessage } from '../types';
import { HC_CR_GRID_COLS, HC_CR_GRID_ROWS, HC_CR_WORLD_HEIGHT, HC_CR_WORLD_WIDTH } from '../types';

const COLOR_MAP: Record<string, string> = {
  red: '#ef4444',
  blue: '#3b82f6',
  green: '#22c55e',
  yellow: '#eab308',
  purple: '#a855f7',
  orange: '#f97316',
  pink: '#ec4899',
  cyan: '#06b6d4',
};

const COLOR_LABELS: Record<string, string> = {
  red: 'R',
  blue: 'B',
  green: 'G',
  yellow: 'Y',
  purple: 'P',
  orange: 'O',
  pink: 'K',
  cyan: 'C',
};

export function tileColor(name: string | null | undefined, isDark: boolean): string {
  if (!name) return isDark ? 'rgba(148,163,184,0.18)' : 'rgba(148,163,184,0.28)';
  const key = name.toLowerCase();
  return COLOR_MAP[key] ?? (isDark ? '#475569' : '#94a3b8');
}

export function tileLabel(name: string | null | undefined): string {
  if (!name) return '';
  return COLOR_LABELS[name.toLowerCase()] ?? name.slice(0, 1).toUpperCase();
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
}

type RenderPos = { x: number; y: number };

export function ColorRushArena({ snapshot, myPlayerId }: Props): React.JSX.Element | null {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang } = useLanguage();
  const vi = lang === 'vi';
  const [renderPositions, setRenderPositions] = React.useState<Record<string, RenderPos>>({});
  const prevRef = React.useRef<Record<string, RenderPos>>({});
  const targetRef = React.useRef<Record<string, RenderPos>>({});
  const animStartRef = React.useRef<number>(0);
  const rafRef = React.useRef<number | null>(null);

  const engine = snapshot?.engine as HCEngineSnapshot | null | undefined;
  const match = snapshot?.match as Record<string, unknown> | null | undefined;
  const state = String(engine?.state ?? match?.state ?? match?.match_status ?? '');
  const players = React.useMemo(
    () => ((engine?.players ?? []) as HCEnginePlayer[]),
    [engine?.players],
  );
  const round = engine?.current_round ?? null;
  const grid = round?.tile_grid ?? [];
  const safeColor = round?.safe_color ?? null;

  React.useEffect(() => {
    const next: Record<string, RenderPos> = {};
    for (const p of players) {
      next[p.player_id] = { x: p.x, y: p.y };
    }
    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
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
      const t = Math.max(0, Math.min(1, (now - animStartRef.current) / durationMs));
      const cur: Record<string, RenderPos> = {};
      const targets = targetRef.current;
      const starts = prevRef.current;
      for (const id of Object.keys(targets)) {
        const a = starts[id] ?? targets[id];
        const b = targets[id];
        cur[id] = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      setRenderPositions(cur);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else rafRef.current = null;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [players]);

  if (!snapshot) return null;
  if (!engine && !match) return null;

  const now = typeof engine?.now_s === 'number' ? engine!.now_s! : 0;
  const ends = typeof engine?.state_ends_at === 'number' ? engine!.state_ends_at! : null;
  const remaining = ends != null ? Math.max(0, ends - now) : null;
  const sorted = [...players].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const matchResult = (match as { result?: unknown } | null | undefined)?.result as
    | { placements?: Array<Record<string, unknown>> }
    | undefined;
  const snapMatchResult = ((snapshot?.match as { result?: unknown } | null | undefined)?.result) as
    | { placements?: Array<Record<string, unknown>> }
    | undefined;
  const placements = matchResult?.placements ?? snapMatchResult?.placements;

  return (
    <Stack spacing={2}>
      <Card sx={{ borderRadius: 3 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ md: 'center' }} justifyContent="space-between" sx={{ mb: 1.5 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Chip label={phaseLabel(state, vi)} color={state === 'SCRAMBLE' ? 'error' : state === 'FINISHED' ? 'success' : 'primary'} sx={{ fontWeight: 700 }} />
              <Chip variant="outlined" label={`${vi ? 'Vòng' : 'Round'} ${engine?.round_number ?? match?.round_number ?? 0}/6`} />
              {remaining != null && (state === 'COUNTDOWN' || state === 'ANNOUNCE' || state === 'SCRAMBLE' || state === 'RESOLVE' || state === 'INTER_ROUND') && (
                <Chip color={state === 'SCRAMBLE' ? 'warning' : 'default'} label={`${vi ? 'Còn' : 'Time'} ${remaining.toFixed(1)}s`} />
              )}
              {safeColor && (
                <Chip
                  label={`${vi ? 'Màu an toàn' : 'Safe color'}: ${safeColor} (${tileLabel(safeColor)})`}
                  sx={{ fontWeight: 700, bgcolor: tileColor(safeColor, isDark), color: '#fff' }}
                />
              )}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {vi ? 'Server-authoritative • 30Hz sim / 10Hz snapshot' : 'Server-authoritative • 30Hz sim / 10Hz snapshot'}
            </Typography>
          </Stack>

          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0,1.4fr) minmax(280px,0.8fr)' }, gap: 2, alignItems: 'start' }}>
            <Box sx={{ width: '100%' }}>
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: `${HC_CR_GRID_COLS} / ${HC_CR_GRID_ROWS}`,
                  maxHeight: { xs: 360, md: 520 },
                  borderRadius: 2,
                  overflow: 'hidden',
                  border: `1px solid ${isDark ? 'rgba(148,163,184,0.25)' : 'rgba(148,163,184,0.35)'}`,
                  bgcolor: isDark ? 'rgba(15,23,42,0.7)' : 'rgba(241,245,249,0.8)',
                }}
              >
                {grid.length > 0 ? (
                  <Box
                    sx={{
                      position: 'absolute', inset: 0,
                      display: 'grid',
                      gridTemplateColumns: `repeat(${HC_CR_GRID_COLS}, 1fr)`,
                      gridTemplateRows: `repeat(${HC_CR_GRID_ROWS}, 1fr)`,
                      gap: '1px',
                      p: '1px',
                    }}
                  >
                    {Array.from({ length: HC_CR_GRID_ROWS }).map((_, r) =>
                      Array.from({ length: HC_CR_GRID_COLS }).map((__, c) => {
                        const name = grid[r]?.[c] ?? null;
                        const isSafe = !!safeColor && name === safeColor;
                        const dim = state === 'RESOLVE' || state === 'INTER_ROUND' || state === 'FINISHED';
                        const label = tileLabel(name);
                        return (
                          <Box
                            key={`${r}-${c}`}
                            sx={{
                              bgcolor: tileColor(name, isDark),
                              opacity: dim ? (isSafe ? 1 : 0.28) : 0.95,
                              outline: isSafe && dim ? '2px solid #fff' : 'none',
                              transition: 'opacity 120ms ease',
                              display: 'grid',
                              placeItems: 'center',
                              minWidth: 0,
                              minHeight: 0,
                            }}
                            aria-label={name ? `${name}${isSafe ? ' safe' : ''}` : undefined}
                          >
                            {label && (
                              <Typography
                                component="span"
                                sx={{
                                  fontSize: { xs: '0.45rem', sm: '0.55rem', md: '0.65rem' },
                                  fontWeight: 800,
                                  lineHeight: 1,
                                  color: isDark ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.92)',
                                  textShadow: isDark ? '0 1px 1px rgba(0,0,0,0.5)' : '0 1px 1px rgba(255,255,255,0.35)',
                                  userSelect: 'none',
                                  pointerEvents: 'none',
                                }}
                              >
                                {label}
                              </Typography>
                            )}
                          </Box>
                        );
                      })
                    )}
                  </Box>
                ) : (
                  <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: 'text.secondary' }}>
                    <Typography variant="body2">{vi ? 'Đang chờ dữ liệu bản đồ...' : 'Waiting for map data...'}</Typography>
                  </Box>
                )}

                {players.map((p) => {
                  const pos = renderPositions[p.player_id] ?? { x: p.x, y: p.y };
                  const left = (Math.max(0, Math.min(HC_CR_WORLD_WIDTH, pos.x)) / HC_CR_WORLD_WIDTH) * 100;
                  const top = (Math.max(0, Math.min(HC_CR_WORLD_HEIGHT, pos.y)) / HC_CR_WORLD_HEIGHT) * 100;
                  const mine = p.player_id === myPlayerId;
                  return (
                    <Box
                      key={p.player_id}
                      title={`${p.display_name} (${p.score})`}
                      sx={{
                        position: 'absolute',
                        left: `${left}%`,
                        top: `${top}%`,
                        transform: 'translate(-50%, -50%)',
                        width: mine ? 16 : 13,
                        height: mine ? 16 : 13,
                        borderRadius: '50%',
                        bgcolor: mine ? '#f8fafc' : (isDark ? '#0ea5e9' : '#2563eb'),
                        border: `2px solid ${mine ? '#22c55e' : '#fff'}`,
                        boxShadow: mine ? '0 0 0 3px rgba(34,197,94,0.35)' : '0 1px 4px rgba(0,0,0,0.35)',
                        opacity: p.connected ? 1 : 0.4,
                        zIndex: mine ? 3 : 2,
                        willChange: 'left, top',
                      }}
                    />
                  );
                })}
              </Box>
            </Box>

            <Box>
              <Typography sx={{ fontWeight: 700, mb: 1 }}>{vi ? 'Bảng điểm' : 'Scoreboard'}</Typography>
              <Stack spacing={0.75}>
                {sorted.map((p, idx) => (
                  <Stack key={p.player_id} direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ p: 1, borderRadius: 1.5, bgcolor: p.player_id === myPlayerId ? 'action.selected' : 'action.hover' }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                      <Typography sx={{ width: 20, fontWeight: 700, color: 'text.secondary' }}>{idx + 1}</Typography>
                      <Typography sx={{ fontWeight: p.player_id === myPlayerId ? 800 : 600 }} noWrap>{p.display_name}{p.player_id === myPlayerId ? (vi ? ' (Bạn)' : ' (You)') : ''}</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={`${p.score}`} color={idx === 0 ? 'success' : 'default'} />
                      <Chip size="small" variant="outlined" label={`${vi ? 'An toàn' : 'Safe'} ${p.safe_rounds ?? 0}`} />
                    </Stack>
                  </Stack>
                ))}
                {sorted.length === 0 && <Typography variant="body2" color="text.secondary">{vi ? 'Chưa có người chơi' : 'No players yet'}</Typography>}
              </Stack>

              {state === 'FINISHED' && placements && Array.isArray(placements) && (
                <Box sx={{ mt: 2 }}>
                  <Typography sx={{ fontWeight: 700, mb: 0.5 }}>{vi ? 'Kết quả cuối' : 'Final result'}</Typography>
                  <Stack spacing={0.5}>
                    {placements.slice(0, 10).map((pl: Record<string, unknown>, i: number) => (
                      <Typography key={String(pl.player_id ?? i)} variant="body2">
                        #{(pl.rank as number | undefined) ?? (pl.placement as number | undefined) ?? i + 1} — {String(pl.display_name ?? pl.player_id ?? '')} ({String(pl.score ?? 0)})
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              )}
              {state === 'CANCELLED' && (
                <Typography sx={{ mt: 2 }} color="warning.main">{vi ? 'Trận đấu đã bị hủy.' : 'Match was cancelled.'}</Typography>
              )}
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
}
