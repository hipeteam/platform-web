import React, { useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useLanguage } from '@/lib/language-context';
import {
  BATTLE_PASS_MAX_TIER,
  COSMETIC_SHOP_CATALOG,
  XP_PER_TIER,
  claimChallengeReward,
  loadBonkimalsProgression,
  purchaseCosmetic,
  saveBonkimalsProgression,
  tierForXp,
  type BonkimalsProgressionState,
  type CosmeticRarity,
} from '../lib/bonkimalsProgression';

interface BattlePassModalProps {
  open: boolean;
  onClose: () => void;
}

const RARITY_COLOR: Record<CosmeticRarity, string> = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#fbbf24',
};

export function BattlePassModal({ open, onClose }: BattlePassModalProps): React.JSX.Element {
  const { t } = useLanguage();
  const [tab, setTab] = useState(0);
  const [state, setState] = useState<BonkimalsProgressionState>(() => loadBonkimalsProgression());

  const updateState = (next: BonkimalsProgressionState) => {
    setState(next);
    saveBonkimalsProgression(next);
  };

  const currentTier = tierForXp(state.xp);
  const tierProgressPct = ((state.xp % XP_PER_TIER) / XP_PER_TIER) * 100;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth data-testid="bonkimals-battlepass-modal">
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Typography sx={{ fontWeight: 900, fontSize: '1.1rem' }}>
            {t('🎟️ Mùa 1: Tiệc Thú Bông', '🎟️ Season 1: Plushie Party')}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Chip size="small" label={`🍪 ${state.cookies}`} sx={{ fontWeight: 800 }} />
            <Chip size="small" label={`⭐ ${state.nemoBucks}`} color="warning" sx={{ fontWeight: 800 }} />
          </Stack>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ pt: 0 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label={t('Battle Pass', 'Battle Pass')} />
          <Tab label={t('Nhiệm vụ', 'Challenges')} />
          <Tab label={t('Cửa hàng', 'Shop')} />
        </Tabs>

        {tab === 0 && (
          <Stack spacing={1.5}>
            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75 }}>
                <Typography sx={{ fontWeight: 800 }}>
                  {t('Cấp', 'Tier')} {currentTier} / {BATTLE_PASS_MAX_TIER}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {state.xp % XP_PER_TIER} / {XP_PER_TIER} XP
                </Typography>
              </Stack>
              <LinearProgress variant="determinate" value={tierProgressPct} sx={{ height: 8, borderRadius: 999 }} />
            </Box>
            <Stack spacing={1}>
              {[1, 2, 3, 5, 10].map((tier) => {
                const unlocked = currentTier >= tier;
                const claimed = state.claimedFreeTiers.includes(tier);
                return (
                  <Stack
                    key={tier}
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ p: 1, borderRadius: 1.5, bgcolor: 'action.hover' }}
                  >
                    <Typography sx={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      {t(`Mốc ${tier}`, `Tier ${tier}`)} — 🍪 +{tier * 100}
                    </Typography>
                    <Button
                      size="small"
                      variant={unlocked && !claimed ? 'contained' : 'outlined'}
                      disabled={!unlocked || claimed}
                      onClick={() =>
                        updateState({
                          ...state,
                          cookies: state.cookies + tier * 100,
                          claimedFreeTiers: [...state.claimedFreeTiers, tier],
                        })
                      }
                    >
                      {claimed ? t('Đã nhận', 'Claimed') : unlocked ? t('Nhận', 'Claim') : t('Khóa', 'Locked')}
                    </Button>
                  </Stack>
                );
              })}
            </Stack>
          </Stack>
        )}

        {tab === 1 && (
          <Stack spacing={1.25}>
            {state.challenges.map((ch) => {
              const ready = ch.progress >= ch.target && !ch.claimed;
              return (
                <Box key={ch.id} sx={{ p: 1.25, borderRadius: 1.5, bgcolor: 'action.hover' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      {t(ch.titleVi, ch.titleEn)}
                    </Typography>
                    <Button
                      size="small"
                      variant={ready ? 'contained' : 'outlined'}
                      disabled={!ready}
                      onClick={() => updateState(claimChallengeReward(state, ch.id))}
                    >
                      {ch.claimed ? t('Đã nhận', 'Claimed') : `+${ch.xpReward} XP • 🍪${ch.cookieReward}`}
                    </Button>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, (ch.progress / Math.max(1, ch.target)) * 100)}
                    sx={{ height: 6, borderRadius: 999 }}
                  />
                </Box>
              );
            })}
          </Stack>
        )}

        {tab === 2 && (
          <Stack spacing={1}>
            {COSMETIC_SHOP_CATALOG.map((item) => {
              const owned = state.ownedCosmetics.includes(item.id);
              const canAfford = state.cookies >= item.priceCookies;
              return (
                <Stack
                  key={item.id}
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ p: 1.25, borderRadius: 1.5, bgcolor: 'action.hover' }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography sx={{ fontSize: '1.3rem' }}>{item.icon}</Typography>
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.88rem' }}>
                        {t(item.nameVi, item.nameEn)}
                      </Typography>
                      <Typography variant="caption" sx={{ color: RARITY_COLOR[item.rarity], fontWeight: 800 }}>
                        {item.rarity.toUpperCase()} • {item.slot}
                      </Typography>
                    </Box>
                  </Stack>
                  <Button
                    size="small"
                    variant={owned ? 'text' : 'contained'}
                    disabled={owned || !canAfford}
                    onClick={() => updateState(purchaseCosmetic(state, item.id))}
                  >
                    {owned ? t('Đã sở hữu', 'Owned') : `🍪 ${item.priceCookies}`}
                  </Button>
                </Stack>
              );
            })}
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}
