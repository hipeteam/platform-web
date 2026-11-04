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
  Public as WorldIcon,
  Celebration as CheerIcon,
  SportsKabaddi as RaidIcon,
  AutoFixHigh as PrankIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import {
  SocialTamer,
  performSocialInteraction,
} from '@/services/battlePetsApi';

interface SocialTamerHubProps {
  tamers: SocialTamer[];
  guestId: string;
  onInteractionFinished: (msg: string, coinsDelta: number) => void;
}

export function SocialTamerHub({
  tamers,
  guestId,
  onInteractionFinished,
}: SocialTamerHubProps) {
  const [loadingTamer, setLoadingTamer] = useState<string | null>(null);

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
          🌍 World Tamers Sanctuary & Friendly Raids
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Discover habitats of other online players. Cheer for their creatures, engage in playful glitter pranks, or launch friendly coin raids!
        </Typography>
      </Box>

      <Grid container spacing={2.5}>
        {tamers.map((tamer) => {
          const isLoading = loadingTamer === tamer.guest_id;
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
                  <CreatureVisual speciesId={tamer.avatar_species_id} element="fire" size={130} />
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Habitat: {tamer.habitat_theme.replace('_', ' ').toUpperCase()}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Def: {tamer.defense_power} Power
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
                    Cheer
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<PrankIcon />}
                    disabled={isLoading}
                    onClick={() => handleAction(tamer.guest_id, 'prank')}
                    sx={{ textTransform: 'none', borderRadius: 2, flex: 1, borderColor: '#eab308', color: '#eab308' }}
                  >
                    Prank
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={isLoading ? <CircularProgress size={14} color="inherit" /> : <RaidIcon />}
                    disabled={isLoading}
                    onClick={() => handleAction(tamer.guest_id, 'raid')}
                    sx={{ textTransform: 'none', borderRadius: 2, flex: 1, bgcolor: '#ef4444', '&:hover': { bgcolor: '#dc2626' } }}
                  >
                    Raid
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
