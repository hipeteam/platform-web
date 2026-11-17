import React from 'react';
import { Box, Typography, Chip, Stack, Card, CardContent, Divider } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useLanguage } from '@/lib/language-context';
import { useReducedMotion } from '../lib/useReducedMotion';
import {
  MEDAL_COLORS,
} from '../theme';
import { PlushieAvatar } from './PlushieAvatar';
import type { HCGameMode, HCEnginePlayer } from '../types';

interface PartyCupState {
  currentModeIndex: number;
  modeScores: Record<string, number>; // player_id -> total score across modes
  modeWinners: Record<HCGameMode, string | null>; // mode -> winner player_id
  roundResults: Array<{
    mode: HCGameMode;
    placements: Array<{ player_id: string; score: number }>;
  }>;
}

const MODE_INFO: Record<HCGameMode, { label: string; viLabel: string; icon: string; color: string; description: string; viDescription: string }> = {
  color_rush: {
    label: 'Color Rush Brawl',
    viLabel: 'Sàn Màu Nảy Nửa',
    icon: '🎯',
    color: '#4DABF7',
    description: 'Run to safe color tiles. Bump & slap opponents off!',
    viDescription: 'Chạy vào ô màu an toàn. Húc & tát đối thủ ra ngoài!',
  },
  plushie_knockout: {
    label: 'Plushie Knockout',
    viLabel: 'Đấu Trường Thú Bông',
    icon: '🥊',
    color: '#FF6B6B',
    description: 'Knockout arena! Last plushie standing wins. Ledge grab to survive!',
    viDescription: 'Đấu trường knockout! Thú bông cuối cùng thắng. Bám mép để sống sót!',
  },
  gummy_candy_rush: {
    label: 'Gummy Candy Rush',
    viLabel: 'Tranh Kẹo Khổng Lồ',
    icon: '🍬',
    color: '#EC4899',
    description: 'Grab giant candies, carry to base. Steal from opponents!',
    viDescription: 'Hặt kẹo khổng lồ, mang về kho. Cướp của đối thủ!',
  },
};

const PARTY_CUP_MODES: HCGameMode[] = ['color_rush', 'plushie_knockout', 'gummy_candy_rush'];

interface Props {
  /** Current party cup state from server. */
  state?: PartyCupState;
  /** All players in the match. */
  players: HCEnginePlayer[];
  /** My player ID. */
  myPlayerId?: string | null;
  /** Current active mode (if in a match). */
  activeMode?: HCGameMode;
  /** Whether a match is currently in progress. */
  inMatch?: boolean;
  /** Callback when mode changes (for host). */
  onModeChange?: (modeIndex: number) => void;
  /** Is current user host. */
  isHost?: boolean;
}

export function PartyCupManager({
  state,
  players,
  myPlayerId,
  activeMode,
  inMatch,
  onModeChange,
  isHost,
}: Props): React.JSX.Element {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { lang, t } = useLanguage();
  const vi = lang === 'vi';
  const reduced = useReducedMotion();

  const currentMode = activeMode ?? PARTY_CUP_MODES[state?.currentModeIndex ?? 0];
  const modeInfo = MODE_INFO[currentMode];

  // Calculate total scores
  const totalScores = React.useMemo(() => {
    const scores: Record<string, number> = {};
    for (const p of players) {
      scores[p.player_id] = state?.modeScores[p.player_id] ?? 0;
    }
    return scores;
  }, [players, state?.modeScores]);

  const sortedPlayers = [...players].sort((a, b) => (totalScores[b.player_id] ?? 0) - (totalScores[a.player_id] ?? 0));

  return (
    <Card
      sx={{
        borderRadius: 3,
        border: 'none',
        boxShadow: isDark ? '0 4px 24px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.08)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 2,
          borderRadius: '3 3 0 0',
          background: `linear-gradient(135deg, ${modeInfo.color} 0%, ${modeInfo.color}CC 100%)`,
          color: '#0B1220',
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography sx={{ fontSize: '2rem', lineHeight: 1 }}>{modeInfo.icon}</Typography>
            <Stack direction="column" spacing={0.25}>
              <Typography variant="h3" sx={{ fontSize: '1.3rem', fontWeight: 900, lineHeight: 1.2 }}>
                {vi ? modeInfo.viLabel : modeInfo.label}
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 600 }}>
                {vi ? modeInfo.viDescription : modeInfo.description}
              </Typography>
            </Stack>
          </Stack>

          {/* Mode Progress Indicator */}
          <Stack direction="row" spacing={0.5} useFlexGap>
            {PARTY_CUP_MODES.map((mode, idx) => {
              const info = MODE_INFO[mode];
              const isCurrent = mode === currentMode;
              const isCompleted = state && state.modeWinners[mode] !== undefined && state.modeWinners[mode] !== null;
              return (
                <Box
                  key={mode}
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 2,
                    px: 1,
                    py: 0.5,
                    borderRadius: 2,
                    background: isCurrent ? 'rgba(255,255,255,0.3)' : isCompleted ? 'rgba(255,255,255,0.15)' : 'transparent',
                    border: isCurrent ? '2px solid #fff' : '1px solid',
                    borderColor: isCurrent ? '#fff' : 'rgba(255,255,255,0.3)',
                    transition: reduced ? 'none' : 'all 200ms ease',
                    cursor: isHost && !inMatch ? 'pointer' : 'default',
                  }}
                  onClick={isHost && !inMatch && onModeChange ? () => onModeChange(idx) : undefined}
                >
                  <Typography
                    sx={{
                      fontSize: '1.5rem',
                      lineHeight: 1,
                      opacity: isCurrent ? 1 : isCompleted ? 0.8 : 0.5,
                    }}
                  >
                    {info.icon}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: '0.6rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      opacity: isCurrent ? 1 : isCompleted ? 0.8 : 0.5,
                    }}
                  >
                    {vi ? info.viLabel : info.label}
                  </Typography>
                  {isCompleted && (
                    <Box
                      sx={{
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: '#22c55e',
                        border: '2px solid #fff',
                      }}
                    />
                  )}
                  {isCurrent && !reduced && (
                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: -2,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: 20,
                        height: 3,
                        borderRadius: 2,
                        background: '#fff',
                        animation: 'hcModePulse 1s ease-in-out infinite',
                      }}
                    />
                  )}
                </Box>
              );
            })}
          </Stack>
        </Stack>
      </Box>

      {/* Content */}
      <CardContent sx={{ p: 2 }}>
        {/* Overall Leaderboard */}
        <Box sx={{ mb: 2 }}>
          <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
            <Typography variant="h4" sx={{ fontSize: '1.1rem', fontWeight: 800 }}>
              {vi ? 'Bảng xếp hạng Party Cup' : 'Party Cup Leaderboard'}
            </Typography>
            {inMatch && (
              <Chip
                size="small"
                label={vi ? 'ĐANG CHƠI' : 'IN PROGRESS'}
                color="warning"
                sx={{ fontWeight: 800, fontSize: '0.65rem' }}
              />
            )}
          </Stack>

          <Stack spacing={0.5}>
            {sortedPlayers.map((p, idx) => {
              const mine = p.player_id === myPlayerId;
              const totalScore = totalScores[p.player_id] ?? 0;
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
                  <PlushieAvatar name={p.display_name} playerId={p.player_id} size={28} isYou={mine} variant="game" />
                  <Typography sx={{ flexGrow: 1, fontWeight: mine ? 800 : 600, fontSize: '0.9rem' }} noWrap>
                    {p.display_name} {mine && ` ${t('(Bạn)', '(You)')}`}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    {/* Mode badges */}
                    <Stack direction="row" spacing={0.25} useFlexGap>
                      {PARTY_CUP_MODES.map((mode) => {
                        const info = MODE_INFO[mode];
                        const isWinner = state?.modeWinners[mode] === p.player_id;
                        const isCurrent = mode === activeMode;
                        return (
                          <Box
                            key={mode}
                            sx={{
                              px: 0.5,
                              py: 0.125,
                              borderRadius: 1,
                              fontSize: '0.55rem',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              background: isWinner
                                ? 'linear-gradient(90deg, #FFD43B 0%, #E67700 100%)'
                                : isCurrent
                                  ? `${info.color}33`
                                  : 'rgba(255,255,255,0.1)',
                              color: isWinner ? '#0B1220' : isCurrent ? info.color : 'text.secondary',
                              border: isCurrent ? `1px solid ${info.color}` : 'none',
                              opacity: isWinner || isCurrent ? 1 : 0.5,
                              animation: isWinner && !reduced ? 'hcWinnerBadge 1s ease-in-out infinite' : 'none',
                            }}
                          >
                            {info.icon}
                          </Box>
                        );
                      })}
                    </Stack>
                    <Chip
                      size="small"
                      label={`${totalScore}`}
                      color={idx === 0 ? 'success' : 'default'}
                      variant="outlined"
                      sx={{
                        fontWeight: 800,
                        borderColor: idx === 0 ? '#FFD43B' : undefined,
                        background: idx === 0 ? 'rgba(255,212,59,0.15)' : undefined,
                      }}
                    />
                  </Box>
                </Box>
              );
            })}
          </Stack>
        </Box>

        {/* Completed Mode Results */}
        {state && Object.keys(state.modeWinners).some((m) => state.modeWinners[m as HCGameMode]) && (
          <>
            <Divider sx={{ my: 2 }} />
            <Typography variant="h4" sx={{ fontSize: '1.1rem', fontWeight: 800, mb: 1 }}>
              {vi ? 'Kết quả các vòng đã chơi' : 'Completed Rounds'}
            </Typography>
            <Stack spacing={1}>
              {state.roundResults.map((round, idx) => {
                const info = MODE_INFO[round.mode];
                return (
                  <Box
                    key={idx}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      background: `${info.color}15`,
                      border: `1px solid ${info.color}44`,
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <Typography sx={{ fontSize: '1.5rem' }}>{info.icon}</Typography>
                        <Typography variant="h5" sx={{ fontSize: '1rem', fontWeight: 800, color: info.color }}>
                          {vi ? info.viLabel : info.label}
                        </Typography>
                      </Stack>
                      <Chip
                        size="small"
                        label={vi ? 'Đã kết thúc' : 'Finished'}
                        color="success"
                        variant="outlined"
                        sx={{ fontWeight: 700 }}
                      />
                    </Stack>
                    <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
                      {round.placements.slice(0, 3).map((placement, pIdx) => {
                        const player = players.find((p) => p.player_id === placement.player_id);
                        return (
                          <Box
                            key={placement.player_id}
                            sx={{
                              flex: 1,
                              minWidth: 100,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              gap: 0.5,
                              p: 1,
                              borderRadius: 2,
                              background: pIdx === 0 ? 'rgba(251,191,36,0.2)' : pIdx === 1 ? 'rgba(203,213,225,0.2)' : 'rgba(217,119,6,0.2)',
                              border: `2px solid ${MEDAL_COLORS[pIdx + 1] ?? 'transparent'}`,
                            }}
                          >
                            <Typography sx={{ fontWeight: 900, fontSize: '1.5rem', color: MEDAL_COLORS[pIdx + 1] }}>
                              {pIdx + 1}
                            </Typography>
                            {player && (
                              <PlushieAvatar name={player.display_name} playerId={player.player_id} size={28} variant="game" />
                            )}
                            <Typography sx={{ fontWeight: 700, fontSize: '0.75rem', textAlign: 'center' }} noWrap>
                              {player?.display_name ?? placement.player_id}
                            </Typography>
                            <Typography sx={{ fontWeight: 800, fontSize: '0.7rem', color: 'text.secondary' }}>
                              {placement.score} {vi ? 'điểm' : 'pts'}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          </>
        )}

        {/* Party Cup Final Result */}
        {state && Object.keys(state.modeWinners).length === 3 && Object.values(state.modeWinners).every(Boolean) && (
          <>
            <Divider sx={{ my: 2 }} />
            <Box
              sx={{
                p: 2,
                borderRadius: 3,
                background: 'linear-gradient(135deg, #FFD43B 0%, #EC4899 50%, #4DABF7 100%)',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {!reduced && (
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.2) 0%, transparent 70%)',
                    animation: 'hcFinalGlow 3s ease-in-out infinite',
                  }}
                />
              )}
              <Typography
                sx={{
                  position: 'relative',
                  fontSize: '2.5rem',
                  fontWeight: 900,
                  color: '#0B1220',
                  textShadow: '0 4px 24px rgba(0,0,0,0.3)',
                  mb: 1,
                }}
              >
                {vi ? '🏆 PARTY CUP CHAMPION!' : '🏆 PARTY CUP CHAMPION!'}
              </Typography>
              {sortedPlayers[0] && (
                <>
                  <PlushieAvatar
                    name={sortedPlayers[0].display_name}
                    playerId={sortedPlayers[0].player_id}
                    size={80}
                    isYou={sortedPlayers[0].player_id === myPlayerId}
                    variant="podium"
                    showName
                  />
                  <Typography
                    sx={{
                      position: 'relative',
                      mt: 1,
                      fontSize: '1.5rem',
                      fontWeight: 900,
                      color: '#0B1220',
                      textShadow: '0 2px 8px rgba(0,0,0,0.3)',
                    }}
                  >
                    {sortedPlayers[0].display_name} {sortedPlayers[0].player_id === myPlayerId ? t('(Bạn!)', '(You!)') : ''}
                  </Typography>
                  <Typography
                    sx={{
                      position: 'relative',
                      fontSize: '1rem',
                      fontWeight: 700,
                      color: '#0B1220',
                      opacity: 0.9,
                    }}
                  >
                    {vi ? 'Tổng điểm' : 'Total Score'}: {totalScores[sortedPlayers[0].player_id] ?? 0}
                  </Typography>
                </>
              )}
            </Box>
          </>
        )}
      </CardContent>

      <style>{`
        @keyframes hcModePulse {
          0%, 100% { width: 20px; opacity: 1; }
          50% { width: 40px; opacity: 0.7; }
        }
        @keyframes hcWinnerBadge {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        @keyframes hcFinalGlow {
          0%, 100% { opacity: 0.5; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.1); }
        }
      `}</style>
    </Card>
  );
}

/** Hook for local Party Cup state management (client-side for bot mode). */
export function usePartyCupLocal() {
  const [state, setState] = React.useState<PartyCupState>({
    currentModeIndex: 0,
    modeScores: {},
    modeWinners: { color_rush: null, plushie_knockout: null, gummy_candy_rush: null },
    roundResults: [],
  });

  const advanceMode = React.useCallback((placements: Array<{ player_id: string; score: number }>) => {
    setState((prev) => {
      const currentMode = PARTY_CUP_MODES[prev.currentModeIndex];
      const winner = placements[0]?.player_id ?? null;
      const nextIndex = prev.currentModeIndex + 1;

      // Update scores
      const newScores = { ...prev.modeScores };
      for (const p of placements) {
        newScores[p.player_id] = (newScores[p.player_id] ?? 0) + p.score;
      }

      return {
        currentModeIndex: Math.min(nextIndex, PARTY_CUP_MODES.length - 1),
        modeScores: newScores,
        modeWinners: { ...prev.modeWinners, [currentMode]: winner },
        roundResults: [...prev.roundResults, { mode: currentMode, placements }],
      };
    });
  }, []);

  const reset = React.useCallback(() => {
    setState({
      currentModeIndex: 0,
      modeScores: {},
      modeWinners: { color_rush: null, plushie_knockout: null, gummy_candy_rush: null },
      roundResults: [],
    });
  }, []);

  return { state, advanceMode, reset, currentMode: PARTY_CUP_MODES[state.currentModeIndex] };
}