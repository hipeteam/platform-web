import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Tabs,
  Tab,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
} from '@mui/material';
import {
  CheckCircle as ActiveIcon,
  AddCircleOutline as AdoptIcon,
  SwapHoriz as SwitchIcon,
  Whatshot as FireIcon,
  Water as WaterIcon,
  Terrain as EarthIcon,
  Bolt as LightningIcon,
  AcUnit as IceIcon,
  Spa as NatureIcon,
  DarkMode as DarkIcon,
  LightMode as LightIcon,
  Shield as TankIcon,
  FlashOn as SpeedIcon,
  AutoAwesome as AttackerIcon,
  Healing as SupportIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import { BattleSpecies, PlayerCreature } from '@/services/battlePetsApi';
import { useLanguage } from '@/lib/language-context';
import {
  formatElement,
  formatRole,
  translateSpeciesName,
  translateSpeciesTitle,
  translateSpeciesDescription,
} from '../utils/petI18n';

interface SpeciesRosterGridProps {
  speciesList: BattleSpecies[];
  myCreatures: PlayerCreature[];
  activeCreatureId?: string;
  onSelectActive: (creatureId: string) => void;
  onAdoptNew: (speciesId: string, nickname: string) => Promise<void>;
}

export function SpeciesRosterGrid({
  speciesList,
  myCreatures,
  activeCreatureId,
  onSelectActive,
  onAdoptNew,
}: SpeciesRosterGridProps) {
  const { t, lang } = useLanguage();
  const [elementTab, setElementTab] = useState<string>('all');
  const [adoptingSpecies, setAdoptingSpecies] = useState<BattleSpecies | null>(null);
  const [nickname, setNickname] = useState('');
  const [adoptLoading, setAdoptLoading] = useState(false);

  const filteredSpecies = speciesList.filter((sp) => {
    if (elementTab === 'all') return true;
    return sp.element.toLowerCase() === elementTab;
  });

  const getElementIcon = (elem: string) => {
    switch (elem.toLowerCase()) {
      case 'fire': return <FireIcon sx={{ fontSize: 16, color: '#ef4444' }} />;
      case 'water': return <WaterIcon sx={{ fontSize: 16, color: '#0284c7' }} />;
      case 'earth': return <EarthIcon sx={{ fontSize: 16, color: '#84cc16' }} />;
      case 'lightning': return <LightningIcon sx={{ fontSize: 16, color: '#eab308' }} />;
      case 'ice': return <IceIcon sx={{ fontSize: 16, color: '#38bdf8' }} />;
      case 'nature': return <NatureIcon sx={{ fontSize: 16, color: '#10b981' }} />;
      case 'dark': return <DarkIcon sx={{ fontSize: 16, color: '#8b5cf6' }} />;
      case 'light': return <LightIcon sx={{ fontSize: 16, color: '#f59e0b' }} />;
      default: return null;
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role.toLowerCase()) {
      case 'tank': return <TankIcon sx={{ fontSize: 14 }} />;
      case 'assassin': return <SpeedIcon sx={{ fontSize: 14 }} />;
      case 'support': return <SupportIcon sx={{ fontSize: 14 }} />;
      default: return <AttackerIcon sx={{ fontSize: 14 }} />;
    }
  };

  const handleOpenAdopt = (sp: BattleSpecies) => {
    setAdoptingSpecies(sp);
    setNickname(sp.name.split(' ')[0]);
  };

  const handleConfirmAdopt = async () => {
    if (!adoptingSpecies) return;
    setAdoptLoading(true);
    try {
      await onAdoptNew(adoptingSpecies.id, nickname.trim() || adoptingSpecies.name);
      setAdoptingSpecies(null);
    } finally {
      setAdoptLoading(false);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 2.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#f59e0b' }}>
          {t('📖 Bách Khoa Toàn Thư & Đội Hình Thú Chiến', '📖 Creature Codex & Team Management')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t(
            'Khám phá tất cả các loài linh thú huyền thoại trong thế giới. Thu nhận bạn đồng hành mới hoặc thay đổi linh thú xuất trận.',
            'Discover all legendary creatures across the elemental realms. Adopt new companions or switch your active battle partner.',
          )}
        </Typography>
      </Box>

      {/* Element Filter Tabs */}
      <Tabs
        value={elementTab}
        onChange={(_, val) => setElementTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          mb: 3,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 700,
            fontSize: '0.85rem',
            minHeight: 40,
            py: 0.5,
          },
          '& .MuiTabs-indicator': { backgroundColor: '#f59e0b', height: 3 },
        }}
      >
        <Tab value="all" label={`${t('Tất cả', 'All')} (${speciesList.length})`} />
        <Tab icon={<FireIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="fire" label={t('Hỏa', 'Fire')} />
        <Tab icon={<WaterIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="water" label={t('Thủy', 'Water')} />
        <Tab icon={<EarthIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="earth" label={t('Thổ', 'Earth')} />
        <Tab icon={<LightningIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="lightning" label={t('Lôi', 'Lightning')} />
        <Tab icon={<IceIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="ice" label={t('Băng', 'Ice')} />
        <Tab icon={<NatureIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="nature" label={t('Mộc', 'Nature')} />
        <Tab icon={<DarkIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="dark" label={t('Hắc Ám', 'Dark')} />
        <Tab icon={<LightIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="light" label={t('Quang', 'Light')} />
      </Tabs>

      {/* Grid of Creatures */}
      <Grid container spacing={2.5}>
        {filteredSpecies.map((sp) => {
          const ownedCreature = myCreatures.find((c) => c.species_id === sp.id);
          const isActive = ownedCreature && ownedCreature.id === activeCreatureId;

          return (
            <Grid item xs={12} sm={6} md={4} key={sp.id}>
              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: 4,
                  background: isActive
                    ? 'linear-gradient(135deg, rgba(249, 115, 22, 0.2), rgba(239, 68, 68, 0.15))'
                    : 'rgba(255, 255, 255, 0.03)',
                  border: isActive
                    ? '2px solid #f97316'
                    : ownedCreature
                    ? '1px solid rgba(34, 197, 94, 0.4)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  position: 'relative',
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    borderColor: '#f97316',
                    transform: 'translateY(-3px)',
                  },
                }}
              >
                {/* Active or Owned Badge */}
                <Box sx={{ position: 'absolute', top: 12, right: 12 }}>
                  {isActive ? (
                    <Chip
                      size="small"
                      icon={<ActiveIcon sx={{ color: '#fff !important', fontSize: '14px !important' }} />}
                      label={t('Đang Xuất Trận', 'Active')}
                      color="warning"
                      sx={{ fontWeight: 800, fontSize: '0.65rem' }}
                    />
                  ) : ownedCreature ? (
                    <Chip
                      size="small"
                      label={`Lv.${ownedCreature.level} • ${t('Đã Có', 'Owned')}`}
                      color="success"
                      sx={{ fontWeight: 800, fontSize: '0.65rem' }}
                    />
                  ) : null}
                </Box>

                {/* Creature Visual */}
                <Box sx={{ my: 1 }}>
                  <CreatureVisual
                    speciesId={sp.id}
                    element={sp.element}
                    size={120}
                    evolutionTier={ownedCreature ? ownedCreature.evolution_tier : 1}
                  />
                </Box>

                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                  {ownedCreature
                    ? `${ownedCreature.nickname} (${translateSpeciesName(sp.name, lang)})`
                    : translateSpeciesName(sp.name, lang)}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', mb: 1 }}>
                  {translateSpeciesTitle(sp.id, sp.title, lang)}
                </Typography>

                {/* Tags */}
                <Stack direction="row" spacing={0.8} sx={{ mb: 1.5 }}>
                  <Chip
                    size="small"
                    icon={getElementIcon(sp.element) || undefined}
                    label={formatElement(sp.element, lang)}
                    sx={{ fontSize: '0.65rem', height: 22, fontWeight: 700 }}
                  />
                  <Chip
                    size="small"
                    icon={getRoleIcon(sp.role)}
                    label={formatRole(sp.role, lang)}
                    sx={{ fontSize: '0.65rem', height: 22, fontWeight: 700 }}
                  />
                </Stack>

                {/* Stats Summary */}
                <Box sx={{ width: '100%', bgcolor: 'rgba(255, 255, 255, 0.04)', p: 1, borderRadius: 2, mb: 1.5 }}>
                  <Grid container spacing={1}>
                    <Grid item xs={3}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.65rem' }}>HP</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800 }}>{sp.base_hp}</Typography>
                    </Grid>
                    <Grid item xs={3}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.65rem' }}>ATK</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800 }}>{sp.base_atk}</Typography>
                    </Grid>
                    <Grid item xs={3}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.65rem' }}>DEF</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800 }}>{sp.base_def}</Typography>
                    </Grid>
                    <Grid item xs={3}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.65rem' }}>SPD</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 800 }}>{sp.base_spd}</Typography>
                    </Grid>
                  </Grid>
                </Box>

                {/* Evolution Line preview */}
                {sp.evolution_line && sp.evolution_line.length > 1 && (
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', mb: 1.5 }}>
                    ✨ {t('Tiến hóa:', 'Evolution:')} {sp.evolution_line.map((item) => translateSpeciesName(item, lang)).join(' → ')}
                  </Typography>
                )}

                {/* Action Buttons */}
                <Box sx={{ width: '100%', mt: 'auto' }}>
                  {isActive ? (
                    <Button variant="outlined" color="warning" fullWidth disabled size="small" sx={{ borderRadius: 2, fontWeight: 800 }}>
                      {t('Đang Xuất Trận', 'Active Partner')}
                    </Button>
                  ) : ownedCreature ? (
                    <Button
                      variant="contained"
                      color="primary"
                      fullWidth
                      size="small"
                      startIcon={<SwitchIcon />}
                      onClick={() => onSelectActive(ownedCreature.id)}
                      sx={{ borderRadius: 2, fontWeight: 800, textTransform: 'none' }}
                    >
                      {t('Chọn Xuất Trận', 'Switch Active')}
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      color="secondary"
                      fullWidth
                      size="small"
                      startIcon={<AdoptIcon />}
                      onClick={() => handleOpenAdopt(sp)}
                      sx={{ borderRadius: 2, fontWeight: 800, textTransform: 'none', bgcolor: '#f97316', '&:hover': { bgcolor: '#ea580c' } }}
                    >
                      {t('Thu Nhận Thú Này', 'Adopt Creature')}
                    </Button>
                  )}
                </Box>
              </Paper>
            </Grid>
          );
        })}
      </Grid>

      {/* Adoption Dialog */}
      {adoptingSpecies && (
        <Dialog open onClose={() => setAdoptingSpecies(null)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 800 }}>
            {t('Thu Nhận Linh Thú:', 'Adopt Companion:')} {translateSpeciesName(adoptingSpecies.name, lang)}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ textAlign: 'center', my: 2 }}>
              <CreatureVisual speciesId={adoptingSpecies.id} element={adoptingSpecies.element} size={110} />
              <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
                {translateSpeciesDescription(adoptingSpecies.id, adoptingSpecies.description, lang)}
              </Typography>
            </Box>
            <TextField
              label={t('Biệt danh của thú', 'Creature Nickname')}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              fullWidth
              size="small"
              sx={{ mt: 1 }}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setAdoptingSpecies(null)} disabled={adoptLoading} sx={{ textTransform: 'none' }}>
              {t('Hủy', 'Cancel')}
            </Button>
            <Button
              variant="contained"
              onClick={handleConfirmAdopt}
              disabled={adoptLoading}
              sx={{ bgcolor: '#f97316', textTransform: 'none', fontWeight: 800 }}
            >
              {adoptLoading ? t('Đang thu nhận...', 'Adopting...') : t('Xác Nhận', 'Confirm')}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  );
}
