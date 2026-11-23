import { Box, Button, IconButton, Tab, Tabs, Typography } from '@mui/material';
import {
  Refresh as ResetIcon,
  SmartToy as BotIcon,
  VolumeOff as SoundOffIcon,
  VolumeUp as SoundOnIcon,
} from '@mui/icons-material';
import type { BeastSkill } from '../../types/beast.types';
import { BeastThumbnail } from '../BeastThumbnail';
import type { CombatBeastUnit } from '../Arena3v3Stage';
import { AI_CHALLENGES, BEAST_ARENA_COLORS } from './beastArenaPalette';
import type { InteractionPrompt } from './beastArenaUtils';

export interface BeastArenaHudProps {
  mode: 'pve' | 'ai';
  stageIdx: number;
  aiChallengeIdx: number;
  currentStageTitle: string;
  currentStageRewardGold: number;
  battleStaminaCost: number;
  matchPhase: 'ready' | 'fighting' | 'finished';
  battleOutcome: 'ongoing' | 'victory' | 'defeat' | 'timeout';
  isAuto: boolean;
  speedMultiplier: 1 | 2;
  sfxEnabled: boolean;
  isTurnLocked: boolean;
  activeSide: 'player' | 'opp';
  activePUnit?: CombatBeastUnit;
  activePSkills: BeastSkill[];
  selectedOppUnit: CombatBeastUnit | null;
  interactionPrompt: InteractionPrompt;
  recentCombatEvents: string[];
  showEventLog: boolean;
  onToggleEventLog: () => void;
  onSyncCombatRoute: (next: { mode: 'pve' | 'ai'; stageIdx: number; aiChallengeIdx: number }) => void;
  onToggleAuto: () => void;
  onToggleSpeed: () => void;
  onToggleSfx: () => void;
  onResetMatch: () => void;
  onStartBattle: () => void;
  onExecuteSkill: (skill: BeastSkill) => void;
  onHoverSkillType: (type: 'single' | 'aoe' | 'buff' | null) => void;
}

export function BeastArenaHud({
  mode,
  stageIdx,
  aiChallengeIdx,
  currentStageTitle,
  currentStageRewardGold,
  battleStaminaCost,
  matchPhase,
  battleOutcome,
  isAuto,
  speedMultiplier,
  sfxEnabled,
  isTurnLocked,
  activeSide,
  activePUnit,
  activePSkills,
  selectedOppUnit,
  interactionPrompt,
  recentCombatEvents,
  showEventLog,
  onToggleEventLog,
  onSyncCombatRoute,
  onToggleAuto,
  onToggleSpeed,
  onToggleSfx,
  onResetMatch,
  onStartBattle,
  onExecuteSkill,
  onHoverSkillType,
}: BeastArenaHudProps) {
  const fightHud = matchPhase === 'fighting';
  const isPlayerManualTurn =
    fightHud && battleOutcome === 'ongoing' && activeSide === 'player' && !isAuto && !isTurnLocked;

  return (
    <>
      {/* Top Bar */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: fightHud ? 'flex-end' : 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 0.5,
          position: 'absolute',
          top: 8,
          left: 8,
          right: 8,
          zIndex: 40,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
          {!fightHud && (
            <Tabs
              value={mode}
              onChange={(_, val: 'pve' | 'ai') => onSyncCombatRoute({ mode: val, stageIdx, aiChallengeIdx })}
              sx={{
                minHeight: 28,
                bgcolor: BEAST_ARENA_COLORS.hudBg,
                borderRadius: 2,
                border: `1px solid ${BEAST_ARENA_COLORS.hudBorder}`,
                '& .MuiTab-root': {
                  color: '#e2e8f0',
                  fontWeight: 800,
                  minHeight: 28,
                  minWidth: 36,
                  py: 0,
                  px: 1,
                  textTransform: 'none',
                  fontSize: '0.72rem',
                },
                '& .Mui-selected': { color: BEAST_ARENA_COLORS.cyanLight },
                '& .MuiTabs-indicator': { bgcolor: BEAST_ARENA_COLORS.cyan, height: 2 },
              }}
            >
              <Tab label="Ải" value="pve" />
              <Tab icon={<BotIcon sx={{ fontSize: 16 }} />} aria-label="AI" value="ai" />
            </Tabs>
          )}
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.2,
            px: 0.35,
            py: 0.2,
            borderRadius: 999,
            bgcolor: BEAST_ARENA_COLORS.hudBg,
            border: `1px solid ${BEAST_ARENA_COLORS.hudBorder}`,
            boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
          }}
        >
          <Button
            size="small"
            aria-pressed={isAuto}
            aria-label={isAuto ? 'Tắt tự đánh' : 'Tự đánh'}
            onClick={onToggleAuto}
            startIcon={
              <Box component="span" sx={{ display: 'inline-flex', fontSize: '0.8rem', lineHeight: 1, color: isAuto ? BEAST_ARENA_COLORS.yellow : BEAST_ARENA_COLORS.textMuted }}>
                ⚡
              </Box>
            }
            sx={{
              minWidth: 0,
              px: 1.1,
              py: 0.35,
              color: isAuto ? '#ffffff' : BEAST_ARENA_COLORS.textSecondary,
              bgcolor: isAuto ? 'rgba(34, 197, 94, 0.28)' : 'transparent',
              border: isAuto ? '1px solid rgba(74, 222, 128, 0.65)' : '1px solid transparent',
              boxShadow: isAuto ? '0 0 10px rgba(74, 222, 128, 0.35)' : 'none',
              fontWeight: 900,
              fontSize: '0.74rem',
              lineHeight: 1.2,
              borderRadius: 999,
              textTransform: 'none',
              transition: 'all 0.2s ease',
              '&:hover': { bgcolor: isAuto ? 'rgba(34, 197, 94, 0.45)' : 'rgba(255,255,255,0.08)' },
            }}
          >
            Tự đánh
          </Button>
          <IconButton size="small" aria-label={`Tốc độ x${speedMultiplier}`} onClick={onToggleSpeed} sx={{ color: BEAST_ARENA_COLORS.yellow, fontWeight: 900, fontSize: '0.72rem', borderRadius: 2 }}>
            x{speedMultiplier}
          </IconButton>
          {!fightHud && (
            <IconButton size="small" aria-label={sfxEnabled ? 'Tắt âm' : 'Bật âm'} onClick={onToggleSfx} sx={{ color: sfxEnabled ? BEAST_ARENA_COLORS.cyanLight : '#e2e8f0' }}>
              {sfxEnabled ? <SoundOnIcon sx={{ fontSize: 18 }} /> : <SoundOffIcon sx={{ fontSize: 18 }} />}
            </IconButton>
          )}
          {!fightHud && (
            <IconButton size="small" aria-label="Đánh lại" onClick={onResetMatch} sx={{ color: BEAST_ARENA_COLORS.textPrimary }}>
              <ResetIcon sx={{ fontSize: 18 }} />
            </IconButton>
          )}
        </Box>
      </Box>

      {/* PvE Stage Banner */}
      {mode === 'pve' && !fightHud && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            position: 'absolute',
            top: 42,
            left: 8,
            zIndex: 40,
            py: 0.45,
            px: 1.1,
            borderRadius: 2,
            bgcolor: BEAST_ARENA_COLORS.hudBgSoft,
            backdropFilter: 'blur(8px)',
            border: `1px solid ${BEAST_ARENA_COLORS.hudBorderSubtle}`,
            boxShadow: '0 4px 14px rgba(0,0,0,0.4)',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 900, fontSize: '0.78rem', color: BEAST_ARENA_COLORS.textPrimary }}>
            ⚔️ Ải {stageIdx + 1}: {currentStageTitle}
          </Typography>
          <Box component="span" sx={{ color: 'rgba(255,255,255,0.25)' }}>|</Box>
          <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.72rem', color: BEAST_ARENA_COLORS.gold }}>
            🪙 +{currentStageRewardGold.toLocaleString()} Vàng
          </Typography>
          <Box component="span" sx={{ color: 'rgba(255,255,255,0.25)' }}>|</Box>
          <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.70rem', color: BEAST_ARENA_COLORS.cyanLight }}>
            ⚡ {battleStaminaCost} Thể lực
          </Typography>
        </Box>
      )}

      {/* AI Challenge Boss Dock */}
      {mode === 'ai' && !fightHud && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.7,
            overflowX: 'auto',
            position: 'absolute',
            top: 42,
            left: 8,
            right: 8,
            zIndex: 40,
            py: 0.35,
            px: 0.4,
            borderRadius: 2.2,
            bgcolor: 'rgba(8, 12, 22, 0.76)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {AI_CHALLENGES.map((riv, idx) => {
            const isSelected = aiChallengeIdx === idx;
            const leadBeast = riv.team[0];
            const medal = riv.shortLabel.split(' ')[0] || '🥉';
            const shortName = riv.title.replace('Thử thách AI 4v4: ', '');
            const formationStr = riv.shortLabel.match(/\(([^)]+)\)/)?.[1] || '2 Trước - 2 Sau';
            return (
              <Box
                key={riv.id}
                role="button"
                tabIndex={0}
                onClick={() => onSyncCombatRoute({ mode: 'ai', stageIdx, aiChallengeIdx: idx })}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSyncCombatRoute({ mode: 'ai', stageIdx, aiChallengeIdx: idx }); } }}
                aria-label={`${riv.title} (đối thủ AI)`}
                aria-pressed={isSelected}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.7,
                  px: { xs: 0.9, sm: 1.1 },
                  py: 0.4,
                  borderRadius: 1.8,
                  cursor: 'pointer',
                  userSelect: 'none',
                  flexShrink: 0,
                  bgcolor: isSelected ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.32) 0%, rgba(180, 83, 9, 0.22) 100%)' : 'rgba(15, 23, 42, 0.78)',
                  border: isSelected ? `1.5px solid ${BEAST_ARENA_COLORS.amber}` : '1px solid rgba(255, 255, 255, 0.12)',
                  boxShadow: isSelected ? '0 0 14px rgba(245, 158, 11, 0.45)' : 'none',
                  transform: isSelected ? 'scale(1.02)' : 'none',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  '&:hover': { bgcolor: isSelected ? 'rgba(245, 158, 11, 0.38)' : 'rgba(255, 255, 255, 0.12)', borderColor: isSelected ? BEAST_ARENA_COLORS.amberLight : 'rgba(255, 255, 255, 0.3)' },
                }}
              >
                <Box sx={{ position: 'relative', width: 26, height: 26, flexShrink: 0 }}>
                  <Box sx={{ width: 26, height: 26, borderRadius: '50%', overflow: 'hidden', border: `1.5px solid ${isSelected ? BEAST_ARENA_COLORS.amber : BEAST_ARENA_COLORS.hudBorder}`, bgcolor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <BeastThumbnail speciesId={leadBeast.speciesId} size={26} alt={leadBeast.name} />
                  </Box>
                  <Box sx={{ position: 'absolute', bottom: -4, right: -4, fontSize: '0.62rem', lineHeight: 1, filter: 'drop-shadow(0 1px 2px #000)' }}>
                    {medal}
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                    <Typography variant="caption" sx={{ fontWeight: 900, fontSize: '0.72rem', color: isSelected ? '#ffffff' : '#e2e8f0', whiteSpace: 'nowrap', lineHeight: 1.1 }}>
                      {shortName}
                    </Typography>
                    <Box component="span" sx={{ fontSize: '0.52rem', fontWeight: 900, color: BEAST_ARENA_COLORS.yellow, bgcolor: 'rgba(253, 224, 71, 0.15)', px: 0.3, py: 0.05, borderRadius: 0.5, lineHeight: 1 }}>
                      Lv.{leadBeast.level}
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.45, mt: 0.15 }}>
                    <Typography variant="caption" sx={{ fontSize: '0.56rem', fontWeight: 700, color: isSelected ? '#fde68a' : BEAST_ARENA_COLORS.textMuted, whiteSpace: 'nowrap', lineHeight: 1 }}>
                      {formationStr}
                    </Typography>
                    <Typography variant="caption" sx={{ fontSize: '0.56rem', fontWeight: 800, color: BEAST_ARENA_COLORS.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>
                      🪙 {riv.rewardGold.toLocaleString()}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}

      {/* Combat Interaction Prompt */}
      {fightHud && battleOutcome === 'ongoing' && (
        <Box data-testid="combat-interaction-prompt" sx={{ position: 'absolute', top: 44, left: 8, zIndex: 42, maxWidth: { xs: 'calc(100% - 16px)', sm: 360 }, pointerEvents: 'none' }}>
          <Box
            sx={{
              pointerEvents: 'auto',
              px: 1,
              py: 0.7,
              borderRadius: 2,
              bgcolor: 'rgba(8, 12, 22, 0.86)',
              border: `1px solid ${interactionPrompt.tone === 'danger' ? 'rgba(248,113,113,0.45)' : interactionPrompt.tone === 'warning' ? 'rgba(251,191,36,0.4)' : interactionPrompt.tone === 'success' ? 'rgba(74,222,128,0.4)' : 'rgba(56,189,248,0.35)'}`,
              backdropFilter: 'blur(8px)',
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 900, color: BEAST_ARENA_COLORS.textPrimary, display: 'block', lineHeight: 1.2 }}>
              {interactionPrompt.title}
            </Typography>
            {interactionPrompt.detail && (
              <Typography variant="caption" sx={{ color: BEAST_ARENA_COLORS.textSecondary, display: 'block', lineHeight: 1.25, mt: 0.2 }}>
                {interactionPrompt.detail}
              </Typography>
            )}
            {selectedOppUnit && (
              <Typography variant="caption" sx={{ color: BEAST_ARENA_COLORS.peach, display: 'block', mt: 0.35, fontWeight: 800 }}>
                🎯 Mục tiêu: {selectedOppUnit.name} · HP {selectedOppUnit.currentHp}/{selectedOppUnit.maxHp}
                {selectedOppUnit.barrierHp > 0 ? ` · Khiên ${selectedOppUnit.barrierHp}` : ''}
              </Typography>
            )}
          </Box>
        </Box>
      )}

      {/* Compact Event Log */}
      {fightHud && recentCombatEvents.length > 0 && (
        <Box data-testid="combat-event-summary" sx={{ position: 'absolute', top: 44, right: 8, zIndex: 41, width: { xs: 'min(46vw, 220px)', sm: 260 }, pointerEvents: 'none' }}>
          <Box sx={{ pointerEvents: 'auto', bgcolor: BEAST_ARENA_COLORS.hudBgCompact, border: '1px solid rgba(255,255,255,0.12)', borderRadius: 2, overflow: 'hidden' }}>
            <Button
              size="small"
              onClick={onToggleEventLog}
              aria-expanded={showEventLog}
              aria-label={showEventLog ? 'Ẩn nhật ký trận' : 'Hiện nhật ký trận'}
              sx={{ width: '100%', justifyContent: 'space-between', color: '#e2e8f0', textTransform: 'none', fontWeight: 800, fontSize: '0.68rem', py: 0.35, px: 0.8, minHeight: 32 }}
            >
              <span>Nhật ký</span>
              <span>{showEventLog ? '▲' : '▼'}</span>
            </Button>
            {showEventLog && (
              <Box sx={{ px: 0.8, pb: 0.6, maxHeight: 140, overflowY: 'auto' }}>
                {recentCombatEvents.map((log, i) => (
                  <Typography key={`${i}-${log.slice(0, 16)}`} variant="caption" sx={{ display: 'block', color: BEAST_ARENA_COLORS.textSecondary, fontSize: '0.62rem', lineHeight: 1.3, py: 0.15, borderTop: i ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
                    {log}
                  </Typography>
                ))}
              </Box>
            )}
          </Box>
        </Box>
      )}

      {/* Ready Panel */}
      {matchPhase === 'ready' && battleOutcome === 'ongoing' && (
        <Box data-testid="combat-ready-panel" sx={{ position: 'absolute', top: '40.8%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <Button
            variant="contained"
            onClick={onStartBattle}
            sx={{
              pointerEvents: 'auto',
              minWidth: { xs: 140, sm: 175 },
              py: { xs: 0.85, sm: 1.05 },
              px: { xs: 3, sm: 3.8 },
              fontSize: { xs: '0.98rem', sm: '1.1rem' },
              fontWeight: 900,
              letterSpacing: '0.04em',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #22c55e 0%, #15803d 100%)',
              color: '#ffffff',
              border: '2px solid rgba(134, 239, 172, 0.85)',
              boxShadow: '0 0 28px rgba(34, 197, 94, 0.55), 0 10px 30px rgba(0, 0, 0, 0.75)',
              textTransform: 'none',
              transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              '&:hover': { background: 'linear-gradient(135deg, #4ade80 0%, #16a34a 100%)', transform: 'scale(1.05)', boxShadow: '0 0 36px rgba(74, 222, 128, 0.75), 0 14px 32px rgba(0, 0, 0, 0.85)', borderColor: '#bbf7d0' },
              '&:active': { transform: 'scale(0.97)' },
            }}
          >
            ⚔️ Vào trận
          </Button>
        </Box>
      )}

      {/* Bottom Combat Action Bar */}
      {fightHud && battleOutcome === 'ongoing' && (
        <Box
          data-testid="combat-action-bar"
          sx={{
            position: 'absolute',
            left: '50%',
            bottom: 8,
            transform: 'translateX(-50%)',
            zIndex: 40,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.4,
            px: 1,
            py: 0.5,
            borderRadius: 2,
            bgcolor: BEAST_ARENA_COLORS.actionBarBg,
            border: '1px solid rgba(56, 189, 248, 0.35)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.65)',
            width: 'min(560px, calc(100% - 16px))',
            maxWidth: 'calc(100% - 16px)',
          }}
        >
          <Box sx={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
            <Typography variant="caption" sx={{ color: '#e2e8f0', fontWeight: 800, fontSize: '0.68rem' }}>
              {interactionPrompt.title}{interactionPrompt.detail ? ` — ${interactionPrompt.detail}` : ''}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
              {activeSide === 'player' && (
                <Box sx={{ display: 'flex', gap: 0.25 }} aria-label={`Năng lượng ${activePUnit?.energy || 0} trên 3`}>
                  {[1, 2, 3].map((pip) => (
                    <Box key={pip} sx={{ width: 8, height: 8, borderRadius: 0.6, bgcolor: (activePUnit?.energy || 0) >= pip ? BEAST_ARENA_COLORS.gold : 'rgba(255,255,255,0.18)', boxShadow: (activePUnit?.energy || 0) >= pip ? `0 0 6px ${BEAST_ARENA_COLORS.yellow}` : 'none' }} />
                  ))}
                </Box>
              )}
              {selectedOppUnit && isPlayerManualTurn && (
                <Typography variant="caption" sx={{ color: BEAST_ARENA_COLORS.peach, fontWeight: 800, fontSize: '0.64rem' }}>
                  🎯 {selectedOppUnit.name}
                </Typography>
              )}
            </Box>
          </Box>

          {isPlayerManualTurn ? (
            <Box sx={{ display: 'flex', gap: 0.45, flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
              {activePSkills.map((skill) => {
                const affordable = (activePUnit?.energy || 0) >= skill.energyCost;
                const canUse = affordable && !isTurnLocked && battleOutcome === 'ongoing' && activeSide === 'player';
                const isAoeSkill = skill.targeting === 'all_enemies';
                const isUlt = skill.energyCost >= 3;
                const isBuff = skill.power === 0;
                const scopeLabel = isAoeSkill ? 'AOE' : isBuff ? 'Hỗ trợ' : (skill.healTarget === 'all_allies' || skill.healTarget === 'lowest_hp_ally') ? 'Đồng minh' : 'Đơn mục tiêu';
                const disabledReason = !canUse ? (!affordable ? 'Không đủ năng lượng' : isTurnLocked ? 'Đang xử lý' : 'Không thể dùng') : '';
                return (
                  <Button
                    key={skill.id}
                    disabled={!canUse}
                    onClick={() => onExecuteSkill(skill)}
                    onMouseEnter={() => onHoverSkillType(isAoeSkill ? 'aoe' : isBuff ? 'buff' : 'single')}
                    onMouseLeave={() => onHoverSkillType(null)}
                    aria-label={`${skill.name}, ${scopeLabel}, ${skill.energyCost === 0 ? 'tăng 1 năng lượng' : `tốn ${skill.energyCost} năng lượng`}${disabledReason ? `, ${disabledReason}` : ''}`}
                    title={`${skill.name} · ${scopeLabel} · ${skill.description}${disabledReason ? ` · ${disabledReason}` : ''}`}
                    sx={{
                      minWidth: { xs: 74, sm: 88 },
                      maxWidth: 120,
                      flex: { xs: '1 1 45%', sm: '0 0 auto' },
                      minHeight: { xs: 44, sm: 40 },
                      px: 0.7,
                      py: 0.25,
                      borderRadius: 1.2,
                      textTransform: 'none',
                      color: BEAST_ARENA_COLORS.textPrimary,
                      border: '1px solid',
                      borderColor: canUse ? (isBuff ? BEAST_ARENA_COLORS.green : isUlt ? BEAST_ARENA_COLORS.purple : BEAST_ARENA_COLORS.cyan) : 'rgba(255,255,255,0.12)',
                      bgcolor: canUse ? (isUlt ? 'rgba(168,85,247,0.28)' : isBuff ? 'rgba(34,197,94,0.16)' : 'rgba(56,189,248,0.12)') : 'rgba(255,255,255,0.04)',
                      opacity: canUse ? 1 : 0.72,
                    }}
                  >
                    <Box sx={{ width: '100%', minWidth: 0, textAlign: 'left' }}>
                      <Typography variant="caption" fontWeight={900} noWrap sx={{ display: 'block', fontSize: '0.62rem', lineHeight: 1.15 }}>
                        {skill.name}
                      </Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 0.4, alignItems: 'center' }}>
                        <Typography variant="caption" sx={{ color: isAoeSkill ? '#f0abfc' : isBuff ? '#86efac' : '#bae6fd', fontWeight: 800, fontSize: '0.52rem' }}>
                          {scopeLabel}
                        </Typography>
                        <Typography variant="caption" sx={{ color: BEAST_ARENA_COLORS.yellow, fontWeight: 800, fontSize: '0.54rem' }}>
                          {skill.energyCost === 0 ? '+1⚡' : `${skill.energyCost}⚡`}
                        </Typography>
                      </Box>
                    </Box>
                  </Button>
                );
              })}
            </Box>
          ) : (
            <Typography variant="caption" sx={{ color: BEAST_ARENA_COLORS.textMuted, fontWeight: 700, textAlign: 'center' }}>
              {isAuto && activeSide === 'player' ? 'Đang ở chế độ Tự đánh — thao tác tay tạm ẩn.' : activeSide === 'opp' ? 'Đối thủ đang hành động…' : 'Đang chờ xử lý lượt…'}
            </Typography>
          )}
        </Box>
      )}
    </>
  );
}
