import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Button,
  Chip,
  CircularProgress,
  Divider,
} from '@mui/material';
import {
  Celebration as CheerIcon,
  SportsKabaddi as RaidIcon,
  AutoFixHigh as PrankIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import {
  SocialTamer,
  performSocialInteraction,
} from '@/services/battlePetsApi';
import { useLanguage } from '@/lib/language-context';
import { formatHabitat } from '../utils/petI18n';

interface SocialTamerHubProps {
  tamers: SocialTamer[];
  guestId: string;
  onInteractionFinished: (msg: string, coinsDelta: number) => void;
  onChallengeDuel?: (tamer: SocialTamer) => void;
}

export function SocialTamerHub({
  tamers,
  guestId,
  onInteractionFinished,
  onChallengeDuel,
}: SocialTamerHubProps) {
  const { t, lang } = useLanguage();
  const [loadingTamer, setLoadingTamer] = useState<string | null>(null);

  const getSpeciesElement = (speciesId: string): string => {
    switch (speciesId) {
      case 'ember_wolf':
      case 'flame_drake':
      case 'dragon_ember':
        return 'fire';
      case 'frost_serpent':
      case 'frost_bear':
        return 'ice';
      case 'moss_golem':
      case 'crystal_rhino':
      case 'iron_beetle':
        return 'earth';
      case 'storm_hawk':
      case 'thunder_panther':
      case 'cat_tuxedo':
        return 'lightning';
      case 'bloom_guardian':
      case 'frog_tree':
      case 'venom_spider':
        return 'nature';
      case 'shadow_abyss_tiger':
      case 'void_mimic':
        return 'dark';
      case 'lunar_stag':
      case 'owl_night':
      case 'phoenix_wisp':
        return 'light';
      case 'coral_leviathan':
      case 'abyss_shark':
      case 'axolotl_pink':
        return 'water';
      default:
        return 'fire';
    }
  };

  const handleAction = async (targetGuestId: string, action: 'cheer' | 'prank' | 'raid') => {
    setLoadingTamer(targetGuestId);
    try {
      const res = await performSocialInteraction(guestId, targetGuestId, action);
      onInteractionFinished(res.message, res.coins_delta);
    } finally {
      setLoadingTamer(null);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#3b82f6' }}>
          {t('🌍 Khu Bảo Tồn Huấn Luyện Viên Thế Giới', '🌍 World Tamers Sanctuary & Friendly Raids')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t(
            'Khám phá vùng đất của các huấn luyện viên online khác. Cổ vũ bạn bè, thực hiện trò đùa nghịch ngợm hoặc thách đấu giao hữu nhận Xu!',
            'Discover habitats of other online tamers. Cheer for their creatures, engage in playful glitter pranks, or launch friendly coin raids!',
          )}
        </Typography>
      </Box>

      <Grid container spacing={2.5}>
        {tamers.map((tamer) => {
          const isLoading = loadingTamer === tamer.guest_id;
          const element = getSpeciesElement(tamer.avatar_species_id);

          return (
            <Grid item xs={12} sm={6} md={4} key={tamer.guest_id}>
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  borderRadius: 4,
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(59, 130, 246, 0.2)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    {tamer.display_name}
                  </Typography>
                  <Chip
                    size="small"
                    label={`${tamer.arena_score} Elo`}
                    color="primary"
                    sx={{ fontWeight: 800, fontSize: '0.75rem' }}
                  />
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', my: 1 }}>
                  <CreatureVisual speciesId={tamer.avatar_species_id} element={element} size={130} />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {t('Môi trường:', 'Habitat:')} {formatHabitat(tamer.habitat_theme, lang)}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {t('Thủ:', 'Def:')} {tamer.defense_power} {t('Lực chiến', 'Power')}
                  </Typography>
                </Box>

                <Divider sx={{ opacity: 0.1 }} />

                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<CheerIcon />}
                    disabled={isLoading}
                    onClick={() => handleAction(tamer.guest_id, 'cheer')}
                    sx={{ textTransform: 'none', borderRadius: 2, flex: 1, borderColor: '#10b981', color: '#10b981' }}
                  >
                    {t('Cổ vũ', 'Cheer')}
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<PrankIcon />}
                    disabled={isLoading}
                    onClick={() => handleAction(tamer.guest_id, 'prank')}
                    sx={{ textTransform: 'none', borderRadius: 2, flex: 1, borderColor: '#eab308', color: '#eab308' }}
                  >
                    {t('Trêu chọc', 'Prank')}
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={isLoading ? <CircularProgress size={14} color="inherit" /> : <RaidIcon />}
                    disabled={isLoading}
                    onClick={() => {
                      if (onChallengeDuel) {
                        onChallengeDuel(tamer);
                      } else {
                        handleAction(tamer.guest_id, 'raid');
                      }
                    }}
                    sx={{
                      textTransform: 'none',
                      borderRadius: 2,
                      flex: 1,
                      background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                      fontWeight: 800,
                      '&:hover': { background: 'linear-gradient(135deg, #dc2626, #b91c1c)' },
                    }}
                  >
                    {t('Giao đấu PvP ⚔️', 'PvP Duel ⚔️')}
                  </Button>
                </Box>
              </Paper>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}
