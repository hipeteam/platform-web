import { useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Button,
  Chip,
  LinearProgress,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Upgrade as UpgradeIcon,
  Restaurant as FeedIcon,
  AutoMode as EvolveIcon,
  Star as StarIcon,
  Bolt as EnergyIcon,
  Favorite as HeartIcon,
  Shield as ShieldIcon,
  Speed as SpeedIcon,
} from '@mui/icons-material';
import type { PlayerBeast } from '../types/beast.types';
import { BEAST_CATALOG, getBeastArtworkUrl, getBeastFrontSpriteUrl } from '../services/beastCatalog';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';

export interface BeastSanctuaryProps {
  beasts: PlayerBeast[];
  activeBeast: PlayerBeast;
  onSelectActiveBeast: (beast: PlayerBeast) => void;
  resources: UserResources;
  onRefreshData: () => void;
}

const ELEMENT_BADGES: Record<string, { bg: string; text: string; label: string }> = {
  fire: { bg: '#ef4444', text: '#fff', label: 'HỎA 🔥' },
  water: { bg: '#38bdf8', text: '#000', label: 'THỦY 🌊' },
  nature: { bg: '#22c55e', text: '#000', label: 'MỘC 🌿' },
  lightning: { bg: '#eab308', text: '#000', label: 'LÔI ⚡' },
  earth: { bg: '#d97706', text: '#fff', label: 'THỔ 🪨' },
  dark: { bg: '#a855f7', text: '#fff', label: 'HẮC ÁM 🌑' },
  light: { bg: '#fde047', text: '#000', label: 'QUANG MINH ✨' },
};

export const BeastSanctuary: React.FC<BeastSanctuaryProps> = ({
  beasts,
  activeBeast,
  onSelectActiveBeast,
  resources,
  onRefreshData,
}) => {
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const species = BEAST_CATALOG[activeBeast.speciesId] || BEAST_CATALOG.ember_lizard;
  const elemBadge = ELEMENT_BADGES[species.element] || ELEMENT_BADGES.fire;

  const handleTrain = () => {
    const res = beastInventoryService.trainBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) {
      onSelectActiveBeast(res.beast);
    }
    onRefreshData();
  };

  const handleFeed = () => {
    const res = beastInventoryService.feedBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) {
      onSelectActiveBeast(res.beast);
    }
    onRefreshData();
  };

  const handleEvolve = () => {
    const res = beastInventoryService.evolveBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) {
      onSelectActiveBeast(res.beast);
    }
    onRefreshData();
  };

  const canEvolve = !!species.evolvesTo && activeBeast.level >= (species.evolveLevel || 16);

  return (
    <Box sx={{ width: '100%', py: 1 }}>
      <Grid container spacing={3}>
        {/* LEFT: Beast Roster Grid */}
        <Grid item xs={12} md={4}>
          <Box
            sx={{
              p: 2,
              borderRadius: 3,
              bgcolor: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid rgba(255,255,255,0.08)',
              height: '100%',
            }}
          >
            <Typography variant="subtitle1" fontWeight={800} sx={{ color: '#f8fafc', mb: 1.5 }}>
              KHO THẦN THÚ ({beasts.length})
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2, maxHeight: 420, overflowY: 'auto', pr: 0.5 }}>
              {beasts.map((b) => {
                const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
                const isSelected = b.instanceId === activeBeast.instanceId;
                return (
                  <Box
                    key={b.instanceId}
                    onClick={() => onSelectActiveBeast(b)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.5,
                      p: 1.2,
                      borderRadius: 2,
                      bgcolor: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${isSelected ? '#38bdf8' : 'rgba(255,255,255,0.06)'}`,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.1)' },
                    }}
                  >
                    <Box
                      component="img"
                      src={getBeastFrontSpriteUrl(bSpecies.pokedexId, b.isShiny)}
                      alt={b.nickname}
                      sx={{ width: 44, height: 44, objectFit: 'contain' }}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                        <Typography variant="body2" fontWeight={800} sx={{ color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {b.nickname}
                        </Typography>
                        {b.isShiny && <Typography variant="caption" sx={{ color: '#fde047' }}>✨</Typography>}
                      </Box>
                      <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                        Lv.{b.level} • {bSpecies.rarity}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Grid>

        {/* RIGHT: Active Beast Care, Training & Evolution */}
        <Grid item xs={12} md={8}>
          <Box
            sx={{
              p: { xs: 2, sm: 3 },
              borderRadius: 3,
              bgcolor: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Header info */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Typography variant="h5" fontWeight={900} sx={{ color: '#f8fafc' }}>
                    {activeBeast.nickname}
                  </Typography>
                  <Chip
                    label={elemBadge.label}
                    size="small"
                    sx={{ bgcolor: elemBadge.bg, color: elemBadge.text, fontWeight: 900, fontSize: '0.7rem' }}
                  />
                  <Chip
                    label={`HẠNG ${species.rarity}`}
                    size="small"
                    sx={{ bgcolor: 'rgba(255,255,255,0.1)', color: '#38bdf8', fontWeight: 800, fontSize: '0.7rem' }}
                  />
                  {activeBeast.isShiny && (
                    <Chip label="DỊ SẮC SHINY ✨" size="small" sx={{ bgcolor: '#fde047', color: '#000', fontWeight: 900 }} />
                  )}
                </Box>
                <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                  {species.description}
                </Typography>
              </Box>

              <Typography variant="h6" fontWeight={900} sx={{ color: '#38bdf8' }}>
                CẤP {activeBeast.level}
              </Typography>
            </Box>

            {/* Beast Visual Showcase */}
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', my: 2 }}>
              <Box
                component="img"
                src={getBeastArtworkUrl(species.pokedexId)}
                alt={species.name}
                sx={{
                  width: { xs: 140, sm: 180 },
                  height: { xs: 140, sm: 180 },
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 8px 24px rgba(56, 189, 248, 0.3))',
                }}
              />
            </Box>

            {/* Stat Bars */}
            <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, color: '#ef4444' }}>
                    <HeartIcon sx={{ fontSize: 16 }} />
                    <Typography variant="caption" fontWeight={700}>HP Sinh Lực</Typography>
                  </Box>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(species.baseStats.hp * (1 + (activeBeast.level - 1) * 0.04))}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, color: '#f97316' }}>
                    <EnergyIcon sx={{ fontSize: 16 }} />
                    <Typography variant="caption" fontWeight={700}>ATK Tấn Công</Typography>
                  </Box>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(species.baseStats.atk * (1 + (activeBeast.level - 1) * 0.04))}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, color: '#38bdf8' }}>
                    <ShieldIcon sx={{ fontSize: 16 }} />
                    <Typography variant="caption" fontWeight={700}>DEF Phòng Thủ</Typography>
                  </Box>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(species.baseStats.def * (1 + (activeBeast.level - 1) * 0.04))}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, color: '#a855f7' }}>
                    <SpeedIcon sx={{ fontSize: 16 }} />
                    <Typography variant="caption" fontWeight={700}>SPD Tốc Độ</Typography>
                  </Box>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {species.baseStats.spd}
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            {/* Bond Progress */}
            <Box sx={{ mb: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                <Typography variant="caption" sx={{ color: '#cbd5e1', fontWeight: 600 }}>
                  Độ thân mật với Huấn Luyện Viên:
                </Typography>
                <Typography variant="caption" sx={{ color: '#ef4444', fontWeight: 800 }}>
                  {activeBeast.bond} / 100
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={activeBeast.bond}
                sx={{
                  height: 6,
                  borderRadius: 1,
                  bgcolor: 'rgba(255,255,255,0.08)',
                  '& .MuiLinearProgress-bar': { bgcolor: '#ef4444' },
                }}
              />
            </Box>

            {/* Action Buttons: Train, Feed, Evolve */}
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<UpgradeIcon />}
                onClick={handleTrain}
                sx={{
                  bgcolor: '#38bdf8',
                  color: '#000',
                  fontWeight: 900,
                  borderRadius: 2,
                  '&:hover': { bgcolor: '#0284c7' },
                }}
              >
                HUẤN LUYỆN LÊN CẤP ({activeBeast.level * 150} 🪙)
              </Button>

              <Button
                variant="outlined"
                startIcon={<FeedIcon />}
                onClick={handleFeed}
                sx={{
                  borderColor: '#ef4444',
                  color: '#ef4444',
                  fontWeight: 800,
                  borderRadius: 2,
                  '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.1)', borderColor: '#ef4444' },
                }}
              >
                CHO ĂN (CÒN {resources.foodBait} 🍖)
              </Button>

              {species.evolvesTo && (
                <Button
                  variant="contained"
                  startIcon={<EvolveIcon />}
                  onClick={handleEvolve}
                  disabled={!canEvolve}
                  sx={{
                    background: canEvolve ? 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)' : 'rgba(255,255,255,0.1)',
                    color: canEvolve ? '#000' : '#64748b',
                    fontWeight: 900,
                    borderRadius: 2,
                  }}
                >
                  TIẾN HÓA {canEvolve ? 'SẴN SÀNG ⚡' : `(CẦN CẤP ${species.evolveLevel || 16})`}
                </Button>
              )}
            </Box>

            {/* Action feedback alert */}
            {actionFeedback && (
              <Typography variant="body2" sx={{ mt: 1.5, color: '#38bdf8', fontWeight: 700 }}>
                {actionFeedback}
              </Typography>
            )}
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};
