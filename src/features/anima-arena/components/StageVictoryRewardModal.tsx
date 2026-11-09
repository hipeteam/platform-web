import React from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Button,
  Chip,
  Divider,
} from '@mui/material';
import {
  Paid as GoldIcon,
  Diamond as DiamondIcon,
  EmojiEvents as TrophyIcon,
  Replay as ReplayIcon,
  ArrowForward as ArrowForwardIcon,
  Map as MapIcon,
  WarningAmber as WarningIcon,
  Shield as ShieldIcon,
} from '@mui/icons-material';
import type { CombatBeastUnit } from './Arena3v3Stage';
import type { PlayerBeast, BeastElement } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { CAMPAIGN_STAGES, stageEncounter } from '../data/campaignStages';
import { AI_CHALLENGES } from './BeastArenaGame';
import { MythicBeastVisual } from './MythicBeastVisual';
import { DAILY_REPLAY_GEM_LIMIT, resolveStaminaCost } from '../services/beastEconomy';
import { ELEMENT_CHART } from '../services/combatDamageEngine';

export interface StageVictoryRewardModalProps {
  open: boolean;
  outcome: 'victory' | 'defeat' | 'timeout';
  mode: 'pve' | 'ai';
  stageIdx: number;
  aiChallengeIdx: number;
  lastReward: {
    gold: number;
    gems: number;
    firstClear: boolean;
    exp?: number;
    dailyGems?: number;
    dailyGemLimitReached?: boolean;
  } | null;
  playerUnits: CombatBeastUnit[];
  playerTeam: PlayerBeast[];
  currentStamina: number;
  onNextStage: () => void;
  onReplayStage: () => void;
  onBackToMap: () => void;
  defeatTip?: string;
}

const ELEMENT_VN_NAME: Record<BeastElement, string> = {
  fire: 'Hỏa 🔥',
  water: 'Thủy 💧',
  nature: 'Mộc 🌿',
  wind: 'Phong 🌪️',
  earth: 'Địa 🪨',
  ice: 'Băng ❄️',
  lightning: 'Lôi ⚡',
  light: 'Quang ☀️',
  dark: 'Ám 🌑',
};

export const StageVictoryRewardModal: React.FC<StageVictoryRewardModalProps> = ({
  open,
  outcome,
  mode,
  stageIdx,
  aiChallengeIdx,
  lastReward,
  playerUnits,
  currentStamina,
  onNextStage,
  onReplayStage,
  onBackToMap,
  defeatTip,
}) => {
  const currentStageDef =
    mode === 'ai'
      ? AI_CHALLENGES[Math.min(aiChallengeIdx, AI_CHALLENGES.length - 1)]
      : CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)];

  const isPve = mode === 'pve';
  const currentStageKind = isPve
    ? CAMPAIGN_STAGES[Math.min(stageIdx, CAMPAIGN_STAGES.length - 1)]?.kind
    : undefined;
  const hasNextPveStage = isPve && stageIdx < CAMPAIGN_STAGES.length - 1;
  const hasNextAiStage = !isPve && aiChallengeIdx < AI_CHALLENGES.length - 1;
  const gemRewardNote = lastReward?.gems
    ? lastReward.dailyGems
      ? `Thưởng lặp lại · giới hạn ${DAILY_REPLAY_GEM_LIMIT}💎 mỗi ngày (reset 00:00 UTC).`
      : undefined
    : !isPve
      ? 'Thử thách AI không tặng kim cương.'
      : !lastReward?.firstClear
        ? lastReward?.dailyGemLimitReached
          ? `Đã đạt giới hạn ${DAILY_REPLAY_GEM_LIMIT}💎 thưởng lặp lại hôm nay.`
          : currentStageKind === 'elite' || currentStageKind === 'boss' || currentStageKind === 'final'
            ? `Ải tinh anh, trùm và cuối có thưởng lặp lại, tối đa ${DAILY_REPLAY_GEM_LIMIT}💎/ngày.`
            : `Ải thường không có kim cương lặp lại; giới hạn chung là ${DAILY_REPLAY_GEM_LIMIT}💎/ngày.`
        : 'Ải thường không có phần thưởng kim cương.';
  const hasNextStage = hasNextPveStage || hasNextAiStage;

  const nextStageIdx = stageIdx + 1;
  const nextStageDef = hasNextPveStage ? CAMPAIGN_STAGES[nextStageIdx] : null;
  const nextStaminaCost = nextStageDef ? resolveStaminaCost('pve', nextStageDef.kind) : 0;
  const hasEnoughStamina = currentStamina >= nextStaminaCost;

  // Next stage enemy roster preview
  const nextEncounterEnemies = nextStageDef ? stageEncounter(nextStageDef) : [];
  const nextEnemiesElements = Array.from(
    new Set(nextEncounterEnemies.map((e) => BEAST_CATALOG[e.speciesId]?.element).filter(Boolean) as BeastElement[]),
  );

  // Suggested counter elements against next stage enemies
  const recommendedElements = Array.from(
    new Set(
      nextEnemiesElements.flatMap((elem) => {
        return (Object.keys(ELEMENT_CHART) as BeastElement[]).filter((attackerElem) =>
          ELEMENT_CHART[attackerElem].strongAgainst.includes(elem),
        );
      }),
    ),
  );

  if (outcome !== 'victory') {
    const isTimeout = outcome === 'timeout';
    return (
      <Dialog
        open={open}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 3,
            bgcolor: '#0f172a',
            border: isTimeout ? '2px solid rgba(251, 191, 36, 0.5)' : '2px solid rgba(239, 68, 68, 0.45)',
            boxShadow: isTimeout
              ? '0 25px 60px rgba(0,0,0,0.9), 0 0 30px rgba(251, 191, 36, 0.2)'
              : '0 25px 60px rgba(0,0,0,0.9), 0 0 30px rgba(239, 68, 68, 0.25)',
            color: '#f8fafc',
            p: 2.5,
          },
        }}
      >
        <DialogContent sx={{ p: 0, textAlign: 'center' }}>
          <Box sx={{ fontSize: '3rem', mb: 0.5 }}>{isTimeout ? '⏱️' : '💀'}</Box>
          <Typography variant="h5" sx={{ fontWeight: 900, color: isTimeout ? '#fbbf24' : '#f87171', letterSpacing: '0.04em' }}>
            {isTimeout ? 'HẾT THỜI GIAN!' : 'CHƯA THỂ VƯỢT QUA!'}
          </Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8', mt: 0.5, fontWeight: 700 }}>
            {isPve ? `Ải ${stageIdx + 1}: ${currentStageDef.title}` : `Thử thách AI: ${currentStageDef.title}`}
          </Typography>

          {isTimeout && (
            <Typography variant="body2" sx={{ color: '#fcd34d', mt: 1, fontWeight: 700 }}>
              Trận đấu đã đạt giới hạn 9 phút và không được tính là vượt ải. Hãy thử lại với đội hình hoặc chiến thuật khác.
            </Typography>
          )}

          {!isTimeout && defeatTip && (
            <Box
              sx={{
                mt: 2,
                p: 1.5,
                borderRadius: 2,
                bgcolor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                textAlign: 'left',
              }}
            >
              <Typography variant="caption" sx={{ color: '#fca5a5', fontWeight: 900, display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
                <WarningIcon sx={{ fontSize: 16 }} /> Gợi ý chiến thuật lật kèo:
              </Typography>
              <Typography variant="body2" sx={{ color: '#fecaca', fontSize: '0.85rem', lineHeight: 1.4 }}>
                {defeatTip}
              </Typography>
            </Box>
          )}

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2.5 }}>
            <Button
              variant="contained"
              onClick={onReplayStage}
              startIcon={<ReplayIcon />}
              sx={{
                py: 1.2,
                borderRadius: 2,
                fontWeight: 900,
                fontSize: '0.95rem',
                textTransform: 'none',
                background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
                color: '#041d33',
                '&:hover': { background: 'linear-gradient(135deg, #7dd3fc 0%, #0369a1 100%)' },
              }}
            >
              Thử lại ngay
            </Button>
            <Button
              variant="outlined"
              onClick={onBackToMap}
              startIcon={<MapIcon />}
              sx={{
                py: 1,
                borderRadius: 2,
                fontWeight: 800,
                fontSize: '0.9rem',
                textTransform: 'none',
                borderColor: 'rgba(255,255,255,0.2)',
                color: '#cbd5e1',
                '&:hover': { borderColor: 'rgba(255,255,255,0.4)', bgcolor: 'rgba(255,255,255,0.05)' },
              }}
            >
              Về bản đồ
            </Button>
          </Box>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3.5,
          bgcolor: '#0a101d',
          backgroundImage: 'radial-gradient(ellipse at top, rgba(34, 197, 94, 0.16) 0%, rgba(10, 16, 29, 0.98) 75%)',
          border: '2px solid rgba(74, 222, 128, 0.5)',
          boxShadow: '0 25px 65px rgba(0,0,0,0.92), 0 0 35px rgba(34, 197, 94, 0.28)',
          color: '#f8fafc',
          p: { xs: 2, sm: 2.5 },
          overflow: 'hidden',
        },
      }}
    >
      <DialogContent sx={{ p: 0 }}>
        {/* HEADER: VICTORY & STAGE NAME */}
        <Box sx={{ textAlign: 'center', mb: 2 }}>
          <Box sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 56, height: 56, borderRadius: '50%', bgcolor: 'rgba(34, 197, 94, 0.15)', border: '2px solid #4ade80', mb: 1, boxShadow: '0 0 20px rgba(74, 222, 128, 0.4)' }}>
            <TrophyIcon sx={{ fontSize: 32, color: '#facc15' }} />
          </Box>
          <Typography variant="h5" sx={{ fontWeight: 900, color: '#4ade80', letterSpacing: '0.04em', textShadow: '0 2px 10px rgba(74, 222, 128, 0.4)' }}>
            CHIẾN THẮNG VẺ VANG! 🎉
          </Typography>
          <Typography variant="body2" sx={{ color: '#cbd5e1', fontWeight: 800, mt: 0.3 }}>
            {isPve ? `Ải ${stageIdx + 1}: ${currentStageDef.title}` : `Thử thách AI: ${currentStageDef.title}`}
          </Typography>

          {lastReward?.firstClear && (
            <Chip
              label="🌟 PHẦN THƯỞNG VƯỢT ẢI ĐẦU TIÊN (X2)"
              size="small"
              sx={{
                mt: 1,
                bgcolor: 'rgba(234, 179, 8, 0.2)',
                color: '#fef08a',
                fontWeight: 900,
                fontSize: '0.75rem',
                border: '1px solid #eab308',
                boxShadow: '0 0 12px rgba(234, 179, 8, 0.35)',
              }}
            />
          )}
        </Box>

        {/* SECTION 1: CLAIMED REWARDS */}
        <Box
          sx={{
            p: 1.5,
            borderRadius: 2.5,
            bgcolor: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(255,255,255,0.12)',
            mb: 2,
          }}
        >
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', mb: 1 }}>
            Phần Thưởng Đã Nhận
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 1.5, bgcolor: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.25)' }}>
              <GoldIcon sx={{ color: '#facc15', fontSize: 24 }} />
              <Box>
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontSize: '0.68rem', fontWeight: 700 }}>Vàng</Typography>
                <Typography variant="body2" sx={{ color: '#fef08a', fontWeight: 900, fontSize: '0.95rem' }}>
                  +{lastReward?.gold || 0}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 1.5, bgcolor: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.25)' }}>
              <DiamondIcon sx={{ color: '#38bdf8', fontSize: 24, flexShrink: 0 }} />
              <Box>
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontSize: '0.68rem', fontWeight: 700 }}>Kim Cương</Typography>
                <Typography variant="body2" sx={{ color: '#7dd3fc', fontWeight: 900, fontSize: '0.95rem' }}>
                  +{lastReward?.gems || 0} 💎
                </Typography>
                {gemRewardNote && (
                  <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', lineHeight: 1.25, mt: 0.25 }}>
                    {gemRewardNote}
                  </Typography>
                )}
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 1.5, bgcolor: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.25)' }}>
              <ShieldIcon sx={{ color: '#c084fc', fontSize: 24 }} />
              <Box>
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', fontSize: '0.68rem', fontWeight: 700 }}>Kinh Nghiệm</Typography>
                <Typography variant="body2" sx={{ color: '#e9d5ff', fontWeight: 900, fontSize: '0.95rem' }}>
                  +{lastReward?.exp || 40} EXP
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Winning Team Units */}
          <Box sx={{ display: 'flex', gap: 1, mt: 1.2, alignItems: 'center' }}>
            <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, fontSize: '0.7rem' }}>
              Đội hình:
            </Typography>
            {playerUnits.map((unit) => (
              <Box
                key={unit.instanceId}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.6,
                  px: 0.8,
                  py: 0.3,
                  borderRadius: 1.2,
                  bgcolor: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <MythicBeastVisual speciesId={unit.speciesId} element={unit.element} size={24} />
                <Typography variant="caption" sx={{ color: '#f1f5f9', fontWeight: 800, fontSize: '0.72rem' }}>
                  {unit.name} <span style={{ color: '#38bdf8' }}>Lv.{unit.level}</span>
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* SECTION 2: NEXT STAGE PREVIEW (HIGH CONTRAST, INTUITIVE) */}
        {hasNextPveStage && nextStageDef && (
          <Box
            sx={{
              p: 1.8,
              borderRadius: 2.5,
              bgcolor: 'rgba(17, 24, 39, 0.95)',
              border: '1.5px solid rgba(56, 189, 248, 0.35)',
              boxShadow: 'inset 0 0 20px rgba(56, 189, 248, 0.05)',
              mb: 2.5,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Ải Tiếp Theo: Ải {nextStageIdx + 1}
              </Typography>
              <Chip
                label={nextStageDef.kind === 'boss' ? 'Trùm Cuối 👑' : nextStageDef.kind === 'elite' ? 'Tinh Anh ⚔️' : 'Ải Thường'}
                size="small"
                sx={{
                  bgcolor: nextStageDef.kind === 'boss' ? 'rgba(239, 68, 68, 0.2)' : nextStageDef.kind === 'elite' ? 'rgba(234, 179, 8, 0.2)' : 'rgba(56, 189, 248, 0.2)',
                  color: nextStageDef.kind === 'boss' ? '#fca5a5' : nextStageDef.kind === 'elite' ? '#fef08a' : '#bae6fd',
                  fontWeight: 900,
                  fontSize: '0.7rem',
                  border: '1px solid',
                  borderColor: nextStageDef.kind === 'boss' ? '#ef4444' : nextStageDef.kind === 'elite' ? '#eab308' : '#38bdf8',
                }}
              />
            </Box>

            <Typography variant="h6" sx={{ fontWeight: 900, color: '#f8fafc', fontSize: '1.1rem', mb: 0.5 }}>
              {nextStageDef.title}
            </Typography>

            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 1.2 }}>
              Chủ đề: <span style={{ color: '#f1f5f9', fontWeight: 800 }}>{nextStageDef.theme}</span> · Thể lực cần: <span style={{ color: '#fde047', fontWeight: 900 }}>{nextStaminaCost} ⚡</span> (Hiện có: {currentStamina} ⚡)
            </Typography>

            {/* Next Stage Enemy Roster */}
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800, fontSize: '0.72rem', display: 'block', mb: 0.5 }}>
              Quái địch đối đầu:
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mb: 1.2 }}>
              {nextEncounterEnemies.map((enemy, idx) => {
                const sp = BEAST_CATALOG[enemy.speciesId];
                return (
                  <Box
                    key={idx}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.6,
                      px: 0.8,
                      py: 0.4,
                      borderRadius: 1.5,
                      bgcolor: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.15)',
                    }}
                  >
                    <MythicBeastVisual speciesId={enemy.speciesId} element={sp?.element || 'fire'} size={28} />
                    <Box>
                      <Typography variant="caption" sx={{ color: '#f8fafc', fontWeight: 800, fontSize: '0.75rem', display: 'block' }}>
                        {enemy.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#fde047', fontWeight: 700, fontSize: '0.68rem' }}>
                        {sp?.element ? ELEMENT_VN_NAME[sp.element] : ''} · Lv.{enemy.level}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>

            {/* Tactical Tip */}
            {recommendedElements.length > 0 && (
              <Box sx={{ p: 1, borderRadius: 1.5, bgcolor: 'rgba(56, 189, 248, 0.08)', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                <Typography variant="caption" sx={{ color: '#7dd3fc', fontWeight: 800, fontSize: '0.75rem' }}>
                  💡 Gợi ý khắc hệ: Quái hệ {nextEnemiesElements.map((e) => ELEMENT_VN_NAME[e]).join(', ')} → Nên dùng thần thú hệ{' '}
                  <span style={{ color: '#4ade80', fontWeight: 900 }}>
                    {recommendedElements.map((e) => ELEMENT_VN_NAME[e]).join(', ')}
                  </span>
                </Typography>
              </Box>
            )}
          </Box>
        )}

        {!hasNextPveStage && isPve && (
          <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: 'rgba(234, 179, 8, 0.1)', border: '1px solid #eab308', textAlign: 'center', mb: 2 }}>
            <Typography variant="body1" sx={{ color: '#fef08a', fontWeight: 900 }}>
              👑 CHÚC MỪNG BẠN ĐÃ HOÀN THÀNH TOÀN BỘ ẢI CHIẾN DỊCH!
            </Typography>
          </Box>
        )}

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)', mb: 2 }} />

        {/* ACTION BUTTONS (HIGH CONTRAST & ACCESSIBLE) */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {hasNextStage && (
            <Button
              variant="contained"
              onClick={onNextStage}
              disabled={isPve && !hasEnoughStamina}
              endIcon={<ArrowForwardIcon />}
              sx={{
                py: 1.4,
                borderRadius: 2.5,
                fontWeight: 900,
                fontSize: '1.05rem',
                textTransform: 'none',
                background: hasEnoughStamina
                  ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                  : 'rgba(255,255,255,0.1)',
                color: hasEnoughStamina ? '#041d0f' : '#64748b',
                boxShadow: hasEnoughStamina ? '0 0 25px rgba(34, 197, 94, 0.6)' : 'none',
                border: hasEnoughStamina ? '1px solid #14532d' : 'none',
                '&:hover': {
                  background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
                },
              }}
            >
              {isPve
                ? hasEnoughStamina
                  ? `Tiếp Tục: Chiến Ải ${nextStageIdx + 1} (${nextStaminaCost} ⚡)`
                  : `Thiếu thể lực (${currentStamina}/${nextStaminaCost} ⚡)`
                : 'Thử thách AI tiếp theo'}
            </Button>
          )}

          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            <Button
              variant="outlined"
              onClick={onReplayStage}
              startIcon={<ReplayIcon />}
              sx={{
                py: 1,
                borderRadius: 2,
                fontWeight: 800,
                fontSize: '0.88rem',
                textTransform: 'none',
                borderColor: '#38bdf8',
                color: '#38bdf8',
                '&:hover': { borderColor: '#7dd3fc', bgcolor: 'rgba(56, 189, 248, 0.08)' },
              }}
            >
              Đánh lại
            </Button>
            <Button
              variant="outlined"
              onClick={onBackToMap}
              startIcon={<MapIcon />}
              sx={{
                py: 1,
                borderRadius: 2,
                fontWeight: 800,
                fontSize: '0.88rem',
                textTransform: 'none',
                borderColor: 'rgba(255,255,255,0.2)',
                color: '#cbd5e1',
                '&:hover': { borderColor: 'rgba(255,255,255,0.35)', bgcolor: 'rgba(255,255,255,0.06)' },
              }}
            >
              Về bản đồ
            </Button>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
