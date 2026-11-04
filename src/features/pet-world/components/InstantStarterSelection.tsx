import { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Button,
  TextField,
  Chip,
  Stack,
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
import { useLanguage } from '@/lib/language-context';
import {
  formatElement,
  formatRole,
  translateSpeciesName,
  translateSpeciesTitle,
  translateSpeciesDescription,
  translateSkillName,
} from '../utils/petI18n';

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
  const { t, lang } = useLanguage();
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
    <Box sx={{ maxWidth: 980, mx: 'auto', textAlign: 'center', py: { xs: 2, sm: 4 } }}>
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
        {t('Thế Giới Thú Ảo • Battle Pet World', 'Enter the Creature World')}
      </Typography>

      <Typography variant="body1" sx={{ color: 'text.secondary', maxWidth: 640, mx: 'auto', mb: 4 }}>
        {t(
          'Chọn bạn đồng hành đầu tiên, thức tỉnh tiềm năng nguyên tố và bước vào hành trình huyền thoại. Không yêu cầu đăng ký tài khoản.',
          'Choose your first battle companion, awaken their elemental potential, and start your journey instantly. No registration required.',
        )}
      </Typography>

      {/* 5 Starter Cards Selection */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        {starters.map((sp) => {
          const isSelected = selectedId === sp.id;
          return (
            <Grid item xs={12} sm={6} md={2.4} key={sp.id}>
              <Paper
                elevation={0}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setSelectedId(sp.id);
                  if (!nickname || nickname === 'Blaze') {
                    setNickname(sp.name.split(' ')[0]);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setSelectedId(sp.id);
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
                  {translateSpeciesName(sp.name, lang)}
                </Typography>

                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.5, mt: 1, flexWrap: 'wrap' }}>
                  <Chip
                    size="small"
                    icon={getRoleIcon(sp.role)}
                    label={formatRole(sp.role, lang)}
                    sx={{ fontSize: '0.65rem', height: 20, fontWeight: 700 }}
                  />
                  <Chip
                    size="small"
                    label={formatElement(sp.element, lang)}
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
            border: '1px solid rgba(249, 115, 22, 0.35)',
            maxWidth: 620,
            mx: 'auto',
            textAlign: 'left',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 800, color: '#f97316', mb: 0.5 }}>
            {translateSpeciesName(selectedSpecies.name, lang)} – {translateSpeciesTitle(selectedSpecies.id, selectedSpecies.title, lang)}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            {translateSpeciesDescription(selectedSpecies.id, selectedSpecies.description, lang)}
          </Typography>

          {/* Base Stats & Skills Preview */}
          <Box sx={{ p: 1.5, borderRadius: 3, bgcolor: 'rgba(0, 0, 0, 0.2)', mb: 2.5 }}>
            <Grid container spacing={1.5} sx={{ textAlign: 'center', mb: 1.5 }}>
              <Grid item xs={3}>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.7rem' }}>HP</Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: '#22c55e' }}>{selectedSpecies.base_hp}</Typography>
              </Grid>
              <Grid item xs={3}>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.7rem' }}>ATK</Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: '#ef4444' }}>{selectedSpecies.base_atk}</Typography>
              </Grid>
              <Grid item xs={3}>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.7rem' }}>DEF</Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: '#3b82f6' }}>{selectedSpecies.base_def}</Typography>
              </Grid>
              <Grid item xs={3}>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.7rem' }}>SPD</Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: '#eab308' }}>{selectedSpecies.base_spd}</Typography>
              </Grid>
            </Grid>

            {selectedSpecies.skills && selectedSpecies.skills.length > 0 && (
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {selectedSpecies.skills.map((sk) => (
                  <Chip
                    key={sk.id}
                    size="small"
                    label={`${translateSkillName(sk.name, lang)} (${t('Uy lực', 'Pwr')} ${sk.power || 40})`}
                    sx={{ fontSize: '0.7rem', fontWeight: 700, bgcolor: 'rgba(255, 255, 255, 0.08)' }}
                  />
                ))}
              </Stack>
            )}
          </Box>

          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: { xs: 'wrap', sm: 'nowrap' } }}>
            <TextField
              label={t('Đặt Biệt Danh Cho Thú', 'Creature Nickname')}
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
                width: { xs: '100%', sm: 'auto' },
              }}
            >
              {loading ? t('Đang Khởi Tạo...', 'Summoning...') : t('Bắt Đầu Hành Trình', 'Start Adventure')}
            </Button>
          </Box>
        </Paper>
      )}
    </Box>
  );
}
