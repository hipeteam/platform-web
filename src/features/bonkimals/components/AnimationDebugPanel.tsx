import React from 'react';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { CANONICAL_ANIMATION_STATES } from '../three/rigPoseMath';

export interface DebugAnimationTelemetry {
  actionState: string;
  clipName: string;
  speciesId: string;
  speed: number;
}

let debugOverrideState: string | null = null;
let lastTelemetry: DebugAnimationTelemetry = {
  actionState: 'idle',
  clipName: 'idle',
  speciesId: 'bo',
  speed: 0,
};
const listeners = new Set<() => void>();

function notifyListeners(): void {
  listeners.forEach((cb) => cb());
}

export function isDebugAnimUrlEnabled(search?: string): boolean {
  const raw =
    search ??
    (typeof window !== 'undefined' && typeof window.location?.search === 'string'
      ? window.location.search
      : '');
  if (!raw) return false;
  try {
    return new URLSearchParams(raw).get('debugAnim') === '1';
  } catch {
    return raw.includes('debugAnim=1');
  }
}

export function getDebugAnimationOverride(): string | null {
  return debugOverrideState;
}

export function setDebugAnimationOverride(state: string | null): void {
  if (debugOverrideState === state) return;
  debugOverrideState = state;
  notifyListeners();
}

export function reportDebugAnimationTelemetry(info: DebugAnimationTelemetry): void {
  if (
    lastTelemetry.actionState === info.actionState &&
    lastTelemetry.clipName === info.clipName &&
    lastTelemetry.speciesId === info.speciesId &&
    Math.abs(lastTelemetry.speed - info.speed) < 0.05
  ) {
    return;
  }
  lastTelemetry = info;
  notifyListeners();
}

export function getDebugAnimationTelemetry(): DebugAnimationTelemetry {
  return lastTelemetry;
}

function subscribeDebugAnim(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/**
 * Dev-only animation state inspector & preview switcher.
 * Rendered in `MatchHudOverlay` ONLY when `import.meta.env.DEV` and `?debugAnim=1`.
 */
export function AnimationDebugPanel(): React.JSX.Element {
  const [override, setOverride] = React.useState<string | null>(getDebugAnimationOverride);
  const [telemetry, setTelemetry] = React.useState<DebugAnimationTelemetry>(getDebugAnimationTelemetry);
  const [collapsed, setCollapsed] = React.useState(false);

  React.useEffect(() => {
    return subscribeDebugAnim(() => {
      setOverride(getDebugAnimationOverride());
      setTelemetry(getDebugAnimationTelemetry());
    });
  }, []);

  React.useEffect(() => () => {
    setDebugAnimationOverride(null);
  }, []);

  return (
    <Box
      data-testid="bonkimals-anim-debug-panel"
      sx={{
        position: 'absolute',
        top: 64,
        left: 12,
        zIndex: 12,
        width: collapsed ? 'auto' : 252,
        maxWidth: 'calc(100vw - 24px)',
        pointerEvents: 'auto',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          p: 1,
          borderRadius: '14px',
          backdropFilter: 'blur(10px)',
          bgcolor: 'rgba(15, 23, 42, 0.88)',
          color: '#f8fafc',
          border: '1px solid rgba(148, 163, 184, 0.35)',
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Typography sx={{ fontSize: '0.72rem', fontWeight: 900, letterSpacing: '0.02em' }}>
            🎬 Anim Debug
          </Typography>
          <Button
            size="small"
            onClick={() => setCollapsed((v) => !v)}
            sx={{ minWidth: 0, px: 0.75, py: 0.1, color: '#cbd5e1', fontSize: '0.66rem', fontWeight: 800 }}
          >
            {collapsed ? 'Mở' : 'Thu'}
          </Button>
        </Stack>

        {!collapsed && (
          <>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 0.75, mb: 0.75 }}>
              <Chip
                size="small"
                label={`state: ${telemetry.actionState}`}
                sx={{ height: 20, fontSize: '0.64rem', fontWeight: 800, bgcolor: 'rgba(56,189,248,0.2)', color: '#7dd3fc' }}
              />
              <Chip
                size="small"
                label={`clip: ${telemetry.clipName}`}
                sx={{ height: 20, fontSize: '0.64rem', fontWeight: 800, bgcolor: 'rgba(250,204,21,0.2)', color: '#fde047' }}
              />
              <Chip
                size="small"
                label={`v=${telemetry.speed.toFixed(1)}`}
                sx={{ height: 20, fontSize: '0.64rem', fontWeight: 800, bgcolor: 'rgba(255,255,255,0.12)', color: '#e2e8f0' }}
              />
            </Stack>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.4 }}>
              <Button
                size="small"
                variant={override === null ? 'contained' : 'outlined'}
                color="success"
                onClick={() => setDebugAnimationOverride(null)}
                sx={{ minWidth: 0, px: 0.75, py: 0.15, fontSize: '0.62rem', fontWeight: 800, textTransform: 'none' }}
              >
                Auto
              </Button>
              {CANONICAL_ANIMATION_STATES.map((st) => (
                <Button
                  key={st}
                  size="small"
                  variant={override === st ? 'contained' : 'outlined'}
                  color={override === st ? 'warning' : 'inherit'}
                  onClick={() => setDebugAnimationOverride(st)}
                  sx={{
                    minWidth: 0,
                    px: 0.65,
                    py: 0.15,
                    fontSize: '0.62rem',
                    fontWeight: 700,
                    textTransform: 'none',
                    borderColor: 'rgba(148,163,184,0.35)',
                    color: override === st ? '#0f172a' : '#e2e8f0',
                  }}
                >
                  {st}
                </Button>
              ))}
            </Box>
          </>
        )}
      </Paper>
    </Box>
  );
}
