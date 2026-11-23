import React from 'react';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { getWeaponMeta } from '../types';

export interface StaminaRingHudProps {
  stamina: number;
  maxStamina?: number;
  dizzy?: number;
  koRemaining?: number;
  heldItem?: string | null;
  grabLeft?: boolean;
  grabRight?: boolean;
  chargeProgress?: number;
  vi: boolean;
}

export function computeStaminaRingMetrics(stamina: number, maxStamina = 100) {
  const max = Math.max(1, maxStamina);
  const ratio = Math.max(0, Math.min(1, stamina / max));
  const color = ratio > 0.5 ? '#51CF66' : ratio > 0.22 ? '#FFD43B' : '#FF6B6B';
  return { ratio, percent: Math.round(ratio * 100), color };
}

export function StaminaRingHud({
  stamina,
  maxStamina = 100,
  dizzy = 0,
  koRemaining = 0,
  heldItem,
  grabLeft = false,
  grabRight = false,
  chargeProgress = 0,
  vi,
}: StaminaRingHudProps): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { ratio, percent, color } = computeStaminaRingMetrics(stamina, maxStamina);
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);
  const weapon = getWeaponMeta(heldItem);
  const dizzyClamped = Math.max(0, Math.min(100, Math.round(dizzy)));

  return (
    <Box
      data-testid="bonkimals-stamina-ring"
      sx={{
        position: 'absolute',
        bottom: { xs: 112, sm: 24 },
        left: { xs: 12, sm: 20 },
        zIndex: 6,
        pointerEvents: 'none',
      }}
    >
      <Paper
        elevation={0}
        sx={{
          px: 1.1,
          py: 0.75,
          borderRadius: '16px',
          backdropFilter: 'blur(10px)',
          bgcolor: isDark ? 'rgba(15, 23, 42, 0.84)' : 'rgba(255, 255, 255, 0.90)',
          border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(203,213,225,0.85)',
          boxShadow: '0 8px 24px rgba(15,23,42,0.18)',
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ position: 'relative', width: 46, height: 46, flexShrink: 0 }}>
            <svg width="46" height="46" viewBox="0 0 46 46" aria-label={vi ? `Thể lực ${percent}%` : `Stamina ${percent}%`}>
              <circle
                cx="23"
                cy="23"
                r={radius}
                fill="none"
                stroke={isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.12)'}
                strokeWidth="5"
              />
              <circle
                cx="23"
                cy="23"
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 23 23)"
              />
            </svg>
            <Typography
              sx={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.68rem',
                fontWeight: 900,
              }}
            >
              {percent}
            </Typography>
          </Box>

          <Stack spacing={0.35} sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={0.4} alignItems="center">
              <Chip
                size="small"
                label="L"
                aria-label={vi ? 'Túm tay trái' : 'Left hand grab'}
                color={grabLeft ? 'secondary' : 'default'}
                variant={grabLeft ? 'filled' : 'outlined'}
                sx={{ height: 18, fontSize: '0.62rem', fontWeight: 900, '& .MuiChip-label': { px: 0.65 } }}
              />
              <Chip
                size="small"
                label="R"
                aria-label={vi ? 'Túm tay phải' : 'Right hand grab'}
                color={grabRight ? 'secondary' : 'default'}
                variant={grabRight ? 'filled' : 'outlined'}
                sx={{ height: 18, fontSize: '0.62rem', fontWeight: 900, '& .MuiChip-label': { px: 0.65 } }}
              />
              {chargeProgress > 0.05 && (
                <Chip
                  size="small"
                  color="warning"
                  label={`${Math.round(chargeProgress * 100)}%`}
                  sx={{ height: 18, fontSize: '0.62rem', fontWeight: 900 }}
                />
              )}
            </Stack>

            {dizzyClamped > 0 && (
              <Box data-testid="bonkimals-dizzy-meter" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, color: 'warning.main' }}>
                  💫 {dizzyClamped}%
                </Typography>
                <Box sx={{ width: 48, height: 5, borderRadius: 99, bgcolor: 'rgba(148,163,184,0.28)', overflow: 'hidden' }}>
                  <Box sx={{ width: `${dizzyClamped}%`, height: '100%', bgcolor: '#F59E0B' }} />
                </Box>
              </Box>
            )}

            {koRemaining > 0 && (
              <Typography data-testid="bonkimals-ko-timer" sx={{ fontSize: '0.68rem', fontWeight: 900, color: 'error.main' }}>
                💤 KO {koRemaining.toFixed(1)}s
              </Typography>
            )}

            {weapon && (
              <Chip
                data-testid="bonkimals-held-weapon"
                size="small"
                label={`${weapon.icon} ${vi ? weapon.viLabel : weapon.label}`}
                color="info"
                sx={{ height: 20, fontSize: '0.66rem', fontWeight: 800, maxWidth: 140 }}
              />
            )}
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
