import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Typography,
} from '@mui/material';
import type { PlayerBeast } from '../../types/beast.types';
import {
  BEAST_CATALOG,
  ELEMENT_CONFIG,
  RARITY_CONFIG,
  ROLE_CONFIG,
} from '../../services/beastCatalog';
import { MythicBeastVisual } from '../MythicBeastVisual';
import { arenaPalette } from '../../arenaPalette';

export interface StarterClaimDialogProps {
  open: boolean;
  step: 'prompt' | 'summoning' | 'revealed';
  summonProgress: number;
  revealList: readonly PlayerBeast[];
  onStartSummon: () => void;
  onConfirmRoster: () => void;
}

export function StarterClaimDialog({
  open,
  step,
  summonProgress,
  revealList,
  onStartSummon,
  onConfirmRoster,
}: StarterClaimDialogProps) {
  return (
    <Dialog
      open={open}
      maxWidth={step === 'revealed' ? 'md' : 'xs'}
      fullWidth
      disableEscapeKeyDown
      PaperProps={{
        sx: {
          background: arenaPalette.starterModalBg,
          border:
            step === 'revealed'
              ? '2px solid rgba(56, 189, 248, 0.6)'
              : '2px solid rgba(168, 85, 247, 0.6)',
          borderRadius: 3.5,
          p: { xs: 1.5, sm: 2.5 },
          color: arenaPalette.textLight,
          textAlign: 'center',
          boxShadow:
            step === 'revealed'
              ? '0 0 50px rgba(56, 189, 248, 0.35)'
              : '0 0 50px rgba(168, 85, 247, 0.35)',
          transition: 'all 0.35s ease',
        },
      }}
    >
      {step === 'prompt' && (
        <>
          <DialogTitle sx={{ fontWeight: 900, fontSize: '1.35rem', color: arenaPalette.accentPurple, pb: 1 }}>
            Chào mừng đến Anima Arena
          </DialogTitle>
          <DialogContent sx={{ px: { xs: 1, sm: 2 }, py: 1 }}>
            <Typography variant="body2" sx={{ color: arenaPalette.textMuted, mb: 2.5, lineHeight: 1.6 }}>
              Nhận đội hình khởi đầu gồm <strong>4 thú cấp 1</strong>.
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: 1,
                mb: 3,
                py: 2,
                px: 1,
                bgcolor: 'rgba(255, 255, 255, 0.04)',
                borderRadius: 2.5,
                border: '1px dashed rgba(168, 85, 247, 0.35)',
              }}
            >
              <Box sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: 30 }}>⚔️</Typography>
                <Typography variant="caption" sx={{ color: arenaPalette.accentRed, fontWeight: 800, display: 'block', mt: 0.5 }}>
                  Đấu Sĩ
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: 30 }}>🛡️</Typography>
                <Typography variant="caption" sx={{ color: arenaPalette.accentBlue, fontWeight: 800, display: 'block', mt: 0.5 }}>
                  Hộ Vệ
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: 30 }}>💚</Typography>
                <Typography variant="caption" sx={{ color: arenaPalette.accentGreen, fontWeight: 800, display: 'block', mt: 0.5 }}>
                  Hỗ Trợ
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center' }}>
                <Typography sx={{ fontSize: 30 }}>🏹</Typography>
                <Typography variant="caption" sx={{ color: arenaPalette.accentPurple, fontWeight: 800, display: 'block', mt: 0.5 }}>
                  Xạ Thủ
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={onStartSummon}
              sx={{
                py: 1.6,
                fontSize: '1.05rem',
                fontWeight: 900,
                borderRadius: 2.5,
                background: arenaPalette.summonBtnBg,
                boxShadow: '0 0 25px rgba(168, 85, 247, 0.55)',
                textTransform: 'none',
                '&:hover': {
                  background: arenaPalette.summonBtnHoverBg,
                  boxShadow: '0 0 35px rgba(236, 72, 153, 0.75)',
                },
              }}
            >
              Nhận 4 thú
            </Button>
          </DialogContent>
        </>
      )}

      {step === 'summoning' && (
        <Box sx={{ py: 4, px: 2, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2.5 }}>
          <Box sx={{ position: 'relative', width: 120, height: 120, display: 'grid', placeItems: 'center' }}>
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: `3px dashed ${arenaPalette.accentViolet}`,
                borderTopColor: arenaPalette.accentPink,
                borderRightColor: arenaPalette.accentSky,
                borderBottomColor: arenaPalette.accentGoldDim,
                animation: 'summonSpin 2.4s linear infinite',
                boxShadow: '0 0 30px rgba(168, 85, 247, 0.6)',
              }}
            />
            <Box
              sx={{
                position: 'absolute',
                inset: 12,
                borderRadius: '50%',
                border: '2px solid rgba(255, 255, 255, 0.15)',
                animation: 'summonSpin 3.6s linear infinite reverse',
              }}
            />
            <Typography sx={{ fontSize: 46, animation: 'pulseGlow 1.2s ease-in-out infinite' }}>
              🔮
            </Typography>
          </Box>

          <Box sx={{ width: '100%', maxWidth: 320 }}>
            <Typography variant="h6" fontWeight={900} sx={{ color: arenaPalette.textLight, mb: 0.5 }}>
              {summonProgress < 40
                ? 'Đang gọi thú…'
                : summonProgress < 75
                  ? 'Đang tạo đội hình…'
                  : 'Sắp xong…'}
            </Typography>
            <Typography variant="caption" sx={{ color: arenaPalette.textMuted, display: 'block', mb: 1.5 }}>
              Đội hình gồm 2 thú trước, 2 thú sau.
            </Typography>
            <LinearProgress
              variant="determinate"
              value={summonProgress}
              aria-label="Tiến độ triệu hồi đội hình khởi đầu"
              sx={{
                height: 10,
                borderRadius: 5,
                bgcolor: 'rgba(255,255,255,0.08)',
                '& .MuiLinearProgress-bar': {
                  background: arenaPalette.progressBarBg,
                  borderRadius: 5,
                },
              }}
            />
            <Typography variant="caption" sx={{ color: arenaPalette.accentViolet, fontWeight: 900, display: 'block', mt: 0.8 }}>
              {summonProgress}%
            </Typography>
          </Box>
        </Box>
      )}

      {step === 'revealed' && (
        <>
          <DialogTitle sx={{ fontWeight: 900, fontSize: { xs: '1.2rem', sm: '1.45rem' }, color: arenaPalette.accentSky, pb: 0.5 }}>
            Đội hình sẵn sàng!
          </DialogTitle>
          <Typography variant="body2" sx={{ color: arenaPalette.textDim, mb: 2 }}>
            2 trước · 2 sau
          </Typography>
          <DialogContent sx={{ px: { xs: 0.5, sm: 1.5 }, py: 1 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
                gap: { xs: 1.2, sm: 1.5 },
                mb: 3,
              }}
            >
              {revealList.map((beast, idx) => {
                const sp = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
                const elemCfg = ELEMENT_CONFIG[sp.element] || ELEMENT_CONFIG.nature;
                const roleCfg = ROLE_CONFIG[sp.role] || ROLE_CONFIG.fighter;
                const rarityCfg = RARITY_CONFIG[sp.rarity] || RARITY_CONFIG.Common;

                return (
                  <Box
                    key={beast.instanceId}
                    sx={{
                      p: 1.2,
                      borderRadius: 2.5,
                      bgcolor: 'rgba(15, 23, 42, 0.85)',
                      border: `1.5px solid ${elemCfg.color}`,
                      boxShadow: `0 0 20px ${elemCfg.color}33`,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      position: 'relative',
                      overflow: 'hidden',
                      animation: `cardPopIn 450ms cubic-bezier(0.34, 1.56, 0.64, 1) ${idx * 120}ms backwards`,
                    }}
                  >
                    <Box
                      sx={{
                        alignSelf: 'stretch',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mb: 0.5,
                        px: 0.8,
                        py: 0.2,
                        borderRadius: 1,
                        bgcolor: 'rgba(255,255,255,0.06)',
                      }}
                    >
                      <Typography variant="caption" sx={{ color: roleCfg.color, fontWeight: 900, fontSize: '0.68rem' }}>
                        {roleCfg.icon} {roleCfg.label}
                      </Typography>
                      <Typography variant="caption" sx={{ color: arenaPalette.starYellow, fontWeight: 900, fontSize: '0.65rem' }}>
                        ★ 1
                      </Typography>
                    </Box>

                    <Box sx={{ my: 0.5, height: 78, display: 'grid', placeItems: 'center' }}>
                      <MythicBeastVisual
                        speciesId={beast.speciesId}
                        element={sp.element}
                        stage={sp.stage}
                        level={beast.level}
                        rarity={sp.rarity}
                        isShiny={beast.isShiny}
                        variant={beast.variant}
                        size={78}
                      />
                    </Box>

                    <Typography
                      variant="subtitle2"
                      fontWeight={900}
                      sx={{
                        color: arenaPalette.textLight,
                        fontSize: '0.85rem',
                        lineHeight: 1.2,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '100%',
                      }}
                    >
                      {beast.nickname || sp.name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: elemCfg.color, fontWeight: 800, fontSize: '0.68rem' }}>
                      {elemCfg.icon} {elemCfg.label} · {rarityCfg.label}
                    </Typography>

                    <Box
                      sx={{
                        mt: 1,
                        pt: 0.8,
                        borderTop: '1px solid rgba(255,255,255,0.08)',
                        width: '100%',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: 0.3,
                        fontSize: '0.65rem',
                      }}
                    >
                      <Box>
                        <Typography variant="caption" sx={{ color: arenaPalette.textDim, fontSize: '0.6rem', display: 'block' }}>
                          HP
                        </Typography>
                        <Typography variant="caption" sx={{ color: arenaPalette.accentGreen, fontWeight: 800 }}>
                          {sp.baseStats.hp}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" sx={{ color: arenaPalette.textDim, fontSize: '0.6rem', display: 'block' }}>
                          Công
                        </Typography>
                        <Typography variant="caption" sx={{ color: arenaPalette.accentRed, fontWeight: 800 }}>
                          {sp.baseStats.atk}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" sx={{ color: arenaPalette.textDim, fontSize: '0.6rem', display: 'block' }}>
                          Thủ
                        </Typography>
                        <Typography variant="caption" sx={{ color: arenaPalette.accentBlue, fontWeight: 800 }}>
                          {sp.baseStats.def}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>

            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={onConfirmRoster}
              sx={{
                py: 1.6,
                fontSize: '1.05rem',
                fontWeight: 900,
                borderRadius: 2.5,
                background: arenaPalette.confirmBtnBg,
                boxShadow: '0 0 28px rgba(56, 189, 248, 0.55)',
                textTransform: 'none',
                color: arenaPalette.accentSkyDark,
                '&:hover': {
                  background: arenaPalette.confirmBtnHoverBg,
                  color: arenaPalette.textLight,
                  boxShadow: '0 0 35px rgba(56, 189, 248, 0.75)',
                },
              }}
            >
              ⚔️ Tiếp Nhận Đội Hình · Xuất Trận Ngay!
            </Button>
          </DialogContent>
        </>
      )}
      <style>{`
        @keyframes summonSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulseGlow {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 10px rgba(168,85,247,0.5)); }
          50% { transform: scale(1.12); filter: drop-shadow(0 0 25px rgba(236,72,153,0.9)); }
        }
        @keyframes cardPopIn {
          0% { opacity: 0; transform: scale(0.6) translateY(24px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </Dialog>
  );
}
