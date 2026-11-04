import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Button,
  TextField,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Whatshot as FireIcon,
  Terrain as EarthIcon,
  Bolt as LightningIcon,
  AcUnit as IceIcon,
  Spa as NatureIcon,
  PlayArrow as StartIcon,
  Shield as TankIcon,
  FlashOn as SpeedIcon,
  AutoAwesome as AttackerIcon,
  Healing as SupportIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import { BattleSpecies } from '@/services/battlePetsApi';

interface InstantStarterSelectionProps {
  starters: BattleSpecies[];
  onSelectStarter: (speciesId: string, nickname: string) => void;
  loading: boolean;
}

export function InstantStarterSelection({
  starters,
  onSelectStarter,
  loading,
}: InstantStarterSelectionProps) {
  const [selectedId, setSelectedId] = useState<string>(starters[0]?.id || 'ember_wolf');
  const [nickname, setNickname] = useState<string>('Blaze');

  const selectedSpecies = starters.find((s) => s.id === selectedId) || starters[0];

  const getElementIcon = (elem: string) => {
    switch (elem) {
      case 'fire':
        return <FireIcon sx={{ color: '#ef4444' }} />;
      case 'earth':
        return <EarthIcon sx={{ color: '#84cc16' }} />;
      case 'lightning':
        return <LightningIcon sx={{ color: '#eab308' }} />;
      case 'ice':
        return <IceIcon sx={{ color: '#06b6d4' }} />;
      case 'nature':
        return <NatureIcon sx={{ color: '#10b981' }} />;
      default:
        return null;
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'tank':
        return <TankIcon sx={{ fontSize: 16 }} />;
      case 'assassin':
        return <SpeedIcon sx={{ fontSize: 16 }} />;
      case 'support':
        return <SupportIcon sx={{ fontSize: 16 }} />;
      default:
        return <AttackerIcon sx={{ fontSize: 16 }} />;
    }
  };

  const handleStart = () => {
    onSelectStarter(selectedId, nickname.trim() || selectedSpecies?.name || 'Companion');
  };

  return (
    <Box sx={{ maxWidth: 960, mx: 'auto', textAlign: 'center', py: { xs: 2, sm: 4 } }}>
      <Typography
        variant="h3"
        sx={{
          fontWeight: 900,
          fontFamily: 'serif',
          background: 'linear-gradient(135deg, #f97316, #ef4444, #eab308)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: '0.02em',
          mb: 1,
        }}
      >
        Enter the Creature World
      </Typography>

      <Typography variant="body1" sx={{ color: 'text.secondary', maxWidth: 600, mx: 'auto', mb: 4 }}>
        Choose your first battle companion, awaken their elemental potential, and start your journey instantly. No registration required.
      </Typography>

      {/* 5 Starter Cards Selection */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        {starters.map((sp) => {
          const isSelected = selectedId === sp.id;
          return (
            <Grid item xs={12} sm={6} md={2.4} key={sp.id}>
              <Paper
                elevation={0}
                onClick={() => {
                  setSelectedId(sp.id);
                  if (!nickname || nickname === 'Blaze') {
                    setNickname(sp.name.split(' ')[0]);
                  }
                }}
                sx={{
                  p: 2,
                  borderRadius: 4,
                  cursor: 'pointer',
                  textAlign: 'center',
                  background: isSelected
                    ? 'linear-gradient(135deg, rgba(249, 115, 22, 0.25), rgba(239, 68, 68, 0.2))'
                    : 'rgba(255, 255, 255, 0.03)',
                  border: isSelected ? '2px solid #f97316' : '1px solid rgba(255, 255, 255, 0.08)',
                  transform: isSelected ? 'translateY(-6px)' : 'none',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    borderColor: '#f97316',
                  },
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
                  {getElementIcon(sp.element)}
                </Box>

                <CreatureVisual speciesId={sp.id} element={sp.element} size={110} />

                <Typography variant="subtitle1" sx={{ fontWeight: 800, mt: 1 }}>
                  {sp.name}
                </Typography>

                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5, mt: 1, flexWrap: 'wrap' }}>
                  <Chip
                    size="small"
                    icon={getRoleIcon(sp.role)}
                    label={sp.role.toUpperCase()}
                    sx={{ fontSize: '0.65rem', height: 20, fontWeight: 700 }}
                  />
                  <Chip
                    size="small"
                    label={sp.element.toUpperCase()}
                    color="warning"
                    sx={{ fontSize: '0.65rem', height: 20, fontWeight: 700 }}
                  />
                </Box>
              </Paper>
            </Grid>
          );
        })}
      </Grid>

      {/* Selected Preview & Start CTA */}
      {selectedSpecies && (
        <Paper
          elevation={0}
          sx={{
            p: 3,
            borderRadius: 4,
            background: 'rgba(255, 255, 255, 0.04)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(249, 115, 22, 0.3)',
            maxWidth: 580,
            mx: 'auto',
            textAlign: 'left',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#f97316', mb: 0.5 }}>
            {selectedSpecies.name} – {selectedSpecies.title}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            {selectedSpecies.description}
          </Typography>

          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <TextField
              label="Creature Nickname"
              variant="outlined"
              size="small"
              fullWidth
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
            <Button
              variant="contained"
              size="large"
              disabled={loading}
              onClick={handleStart}
              startIcon={<StartIcon />}
              sx={{
                px: 4,
                py: 1.2,
                borderRadius: 3,
                fontWeight: 800,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #f97316, #ef4444)',
                boxShadow: '0 8px 20px -5px rgba(249, 115, 22, 0.6)',
                whiteSpace: 'nowrap',
              }}
            >
              Start Adventure
            </Button>
          </Box>
        </Paper>
      )}
    </Box>
  );
}
