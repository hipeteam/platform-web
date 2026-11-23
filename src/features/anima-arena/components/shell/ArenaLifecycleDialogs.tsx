import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import { MAX_STAMINA } from '../../services/beastEconomy';
import { BEAST_CATALOG } from '../../services/beastCatalog';
import type {
  FullDeployResetResult,
  LevelSquishResult,
} from '../../services/beastInventoryService';
import type { PlayerBeast } from '../../types/beast.types';
import { arenaPalette } from '../../arenaPalette';

export interface ArenaLifecycleDialogsProps {
  starterWelcomeBeasts: PlayerBeast[] | null;
  squishResult: LevelSquishResult | null;
  fullResetResult: FullDeployResetResult | null;
  onCloseStarterWelcome: () => void;
  onCloseSquish: () => void;
  onCloseFullReset: () => void;
}

export function ArenaLifecycleDialogs({
  starterWelcomeBeasts,
  squishResult,
  fullResetResult,
  onCloseStarterWelcome,
  onCloseSquish,
  onCloseFullReset,
}: ArenaLifecycleDialogsProps) {
  return (
    <>
      <Dialog
        open={Boolean(starterWelcomeBeasts)}
        onClose={onCloseStarterWelcome}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 900 }}>
          🎉 Đội hình khởi đầu đã sẵn sàng
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Bốn linh thú cấp 1 đã được triệu hồi cho bạn. Đội hình gồm Đấu Sĩ, Hộ Vệ, Hỗ Trợ và Xạ Thủ.
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1, mb: 1 }}>
            {(starterWelcomeBeasts ?? []).map((beast) => {
              const species = BEAST_CATALOG[beast.speciesId];
              return (
                <Box
                  key={beast.instanceId}
                  sx={{ p: 1.5, borderRadius: 2, border: '1px solid rgba(56, 189, 248, 0.28)', bgcolor: 'rgba(14, 165, 233, 0.08)' }}
                >
                  <Typography variant="subtitle2" fontWeight={900}>
                    {beast.nickname || species?.name || 'Linh thú'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {species?.role === 'fighter'
                      ? 'Đấu sĩ'
                      : species?.role === 'tank'
                        ? 'Hộ vệ'
                        : species?.role === 'ranged'
                          ? 'Xạ thủ'
                          : 'Trợ thủ'}{' '}
                    · Cấp 1
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
          <Button
            variant="contained"
            onClick={onCloseStarterWelcome}
            sx={{ px: 4, fontWeight: 800, textTransform: 'none' }}
          >
            Vào game
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(squishResult)} onClose={onCloseSquish} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 900 }}>
          Đền bù cấp
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {squishResult?.beastsAffected[0]?.newLevel === 1 ? 'Thú về cấp 1.' : 'Trần cấp 65.'} Đổi phần cấp thừa thành quà:
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mb: 2, p: 1.5, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">Kim Cương</Typography>
              <Typography variant="h6" fontWeight={800} sx={{ color: arenaPalette.accentSky }}>
                +{squishResult?.compensation.gems} 💎
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Vàng</Typography>
              <Typography variant="h6" fontWeight={800} sx={{ color: arenaPalette.accentGoldDim }}>
                +{squishResult?.compensation.gold.toLocaleString()} 🪙
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Mảnh</Typography>
              <Typography variant="h6" fontWeight={800} sx={{ color: arenaPalette.accentPurple }}>
                +{squishResult?.compensation.shards} 🔮
              </Typography>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
          <Button
            variant="contained"
            onClick={onCloseSquish}
            sx={{ px: 4, fontWeight: 800, textTransform: 'none', background: arenaPalette.claimBtnBg }}
          >
            Nhận
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(fullResetResult)} onClose={onCloseFullReset} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 900, fontSize: '1.15rem' }}>
          Mùa giải mới
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Mùa giải mới bắt đầu với cùng tài nguyên và 4 thú cấp 1.
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.2, mb: 2, p: 1.5, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">Kim Cương</Typography>
              <Typography variant="body1" fontWeight={800} sx={{ color: arenaPalette.accentSky }}>
                {fullResetResult?.resources.gems ?? 400} 💎
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Vàng</Typography>
              <Typography variant="body1" fontWeight={800} sx={{ color: arenaPalette.accentGoldDim }}>
                {(fullResetResult?.resources.gold ?? 2500).toLocaleString('vi-VN')} 🪙
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">Mảnh Hồn</Typography>
              <Typography variant="body1" fontWeight={800} sx={{ color: arenaPalette.accentPurple }}>
                {fullResetResult?.resources.shards ?? 24} 🔮
              </Typography>
            </Box>
          </Box>
          <Typography variant="caption" sx={{ color: arenaPalette.accentGreen, fontWeight: 700, display: 'block' }}>
            4 thú cấp 1 · {MAX_STAMINA} thể lực
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
            {(fullResetResult?.starterBeasts ?? []).map((beast) => (
              <Typography key={beast.instanceId} variant="caption" sx={{ px: 1, py: 0.5, borderRadius: 1, bgcolor: 'rgba(56, 189, 248, 0.1)' }}>
                {beast.nickname || BEAST_CATALOG[beast.speciesId]?.name || 'Linh thú'}
              </Typography>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
          <Button
            variant="contained"
            onClick={onCloseFullReset}
            sx={{ px: 4, fontWeight: 800, textTransform: 'none', background: arenaPalette.seasonBtnBg }}
          >
            Bắt đầu
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
