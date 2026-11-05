import { useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Button,
  Chip,
  LinearProgress,
  IconButton,
  Dialog,
  DialogContent,
} from '@mui/material';
import {
  Upgrade as UpgradeIcon,
  Restaurant as FeedIcon,
  AutoMode as EvolveIcon,
  Star as StarIcon,
  Savings as AfkIcon,
  Group as TeamIcon,
  CheckCircle as SelectedIcon,
} from '@mui/icons-material';
import type { PlayerBeast } from '../types/beast.types';
import { BEAST_CATALOG, getBeastArtworkUrl, getBeastFrontSpriteUrl } from '../services/beastCatalog';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';

export interface BeastSanctuaryProps {
  beasts: PlayerBeast[];
  activeBeast: PlayerBeast;
  onSelectActiveBeast: (beast: PlayerBeast) => void;
  team: PlayerBeast[];
  onUpdateTeam: (teamIds: string[]) => void;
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
  team,
  onUpdateTeam,
  resources,
  onRefreshData,
}) => {
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [openTeamModal, setOpenTeamModal] = useState(false);

  const species = BEAST_CATALOG[activeBeast.speciesId] || BEAST_CATALOG.ember_lizard;
  const elemBadge = ELEMENT_BADGES[species.element] || ELEMENT_BADGES.fire;

  // Habitat AFK Harvest
  const handleCollectAfk = () => {
    const res = beastInventoryService.collectAfkHabitatRewards();
    setActionFeedback(`🌾 Đã thu hoạch Chuồng Sinh Thái sau ${res.hours} giờ: +${res.gold} 🪙 Vàng, +${res.food} 🍖 Thức Ăn!`);
    onRefreshData();
  };

  const handleTrain = () => {
    const res = beastInventoryService.trainBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  const handleStarUp = () => {
    const res = beastInventoryService.starUpBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  const handleFeed = () => {
    const res = beastInventoryService.feedBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  const handleEvolve = () => {
    const res = beastInventoryService.evolveBeast(activeBeast.instanceId);
    setActionFeedback(res.message);
    if (res.success && res.beast) onSelectActiveBeast(res.beast);
    onRefreshData();
  };

  const canEvolve = !!species.evolvesTo && activeBeast.level >= (species.evolveLevel || 16);
  const starUpCost = activeBeast.stars * 20;

  // Toggle Beast in 3v3 Team
  const toggleTeamMember = (instanceId: string) => {
    let currentTeamIds = team.map((b) => b.instanceId);
    if (currentTeamIds.includes(instanceId)) {
      if (currentTeamIds.length <= 1) {
        alert('Đội hình chiến đấu cần ít nhất 1 thần thú!');
        return;
      }
      currentTeamIds = currentTeamIds.filter((id) => id !== instanceId);
    } else {
      if (currentTeamIds.length >= 3) {
        alert('Đội hình tối đa 3 thần thú (3v3)! Hãy bỏ bớt 1 con trước khi thêm.');
        return;
      }
      currentTeamIds.push(instanceId);
    }
    beastInventoryService.saveActiveTeam(currentTeamIds);
    onUpdateTeam(currentTeamIds);
  };

  return (
    <Box sx={{ width: '100%', py: 1 }}>
      {/* Top Habitat Banner (Interactive AFK Sanctuary) */}
      <Box
        sx={{
          mb: 3,
          p: 2.2,
          borderRadius: 3,
          background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.95) 100%)',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h6" fontWeight={900} sx={{ color: '#38bdf8' }}>
              🏡 NÔNG TRẠI & CHUỒNG SINH THÁI THẦN THÚ (AFK SANCTUARY)
            </Typography>
            <Chip label="TỰ ĐỘNG SẢN XUẤT" size="small" sx={{ bgcolor: 'rgba(34, 197, 94, 0.2)', color: '#4ade80', fontWeight: 800 }} />
          </Box>
          <Typography variant="body2" sx={{ color: '#94a3b8', mt: 0.3 }}>
            Các thần thú tự do đi dạo và tích lũy Vàng & Thức Ăn theo thời gian thực (tối đa 8 giờ tích trữ).
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button
            variant="contained"
            startIcon={<AfkIcon />}
            onClick={handleCollectAfk}
            sx={{
              background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
              color: '#000',
              fontWeight: 900,
              borderRadius: 2,
            }}
          >
            THU HOẠCH TÀI NGUYÊN AFK
          </Button>

          <Button
            variant="outlined"
            startIcon={<TeamIcon />}
            onClick={() => setOpenTeamModal(true)}
            sx={{
              borderColor: '#38bdf8',
              color: '#38bdf8',
              fontWeight: 800,
              borderRadius: 2,
            }}
          >
            XẾP ĐỘI HÌNH 3V3 ({team.length}/3)
          </Button>
        </Box>
      </Box>

      {/* Roster & Main Beast Studio */}
      <Grid container spacing={3}>
        {/* LEFT: Beast Roster */}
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
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Typography variant="subtitle1" fontWeight={800} sx={{ color: '#f8fafc' }}>
                KHO THẦN THÚ ({beasts.length})
              </Typography>
              <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 800 }}>
                {resources.shards} Mảnh 💎
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2, maxHeight: 440, overflowY: 'auto', pr: 0.5 }}>
              {beasts.map((b) => {
                const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
                const isSelected = b.instanceId === activeBeast.instanceId;
                const isInTeam = team.some((t) => t.instanceId === b.instanceId);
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
                      position: 'relative',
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
                        Lv.{b.level} • {b.stars}⭐ • {bSpecies.rarity}
                      </Typography>
                    </Box>

                    {isInTeam && (
                      <Chip
                        label="ĐỘI HÌNH"
                        size="small"
                        sx={{ bgcolor: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', fontSize: '0.62rem', height: 18, fontWeight: 900 }}
                      />
                    )}
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Grid>

        {/* RIGHT: Active Beast Detail, Training, Star-Up & Evolution */}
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
                {/* Passive Trait Info */}
                <Typography variant="caption" sx={{ color: '#eab308', display: 'block', fontWeight: 700 }}>
                  ⚡ Nội Tại Tộc Hệ: [{species.passiveTrait.name}] — {species.passiveTrait.description}
                </Typography>
              </Box>

              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="h6" fontWeight={900} sx={{ color: '#38bdf8' }}>
                  CẤP {activeBeast.level}
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.2, justifyContent: 'flex-end', mt: 0.3 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <StarIcon
                      key={s}
                      sx={{
                        fontSize: 18,
                        color: s <= activeBeast.stars ? '#eab308' : 'rgba(255,255,255,0.15)',
                      }}
                    />
                  ))}
                </Box>
              </Box>
            </Box>

            {/* Beast Visual Showcase with Crisp Anti-Aliased Artwork */}
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', my: 2 }}>
              <Box
                component="img"
                src={getBeastArtworkUrl(species.pokedexId)}
                alt={species.name}
                sx={{
                  width: { xs: 150, sm: 190 },
                  height: { xs: 150, sm: 190 },
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 10px 28px rgba(56, 189, 248, 0.35))',
                }}
              />
            </Box>

            {/* Stat Bars with Star Multiplier Applied */}
            <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: '#ef4444', fontWeight: 700 }}>HP Sinh Lực</Typography>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(species.baseStats.hp * (1 + (activeBeast.level - 1) * 0.04) * (1 + (activeBeast.stars - 1) * 0.15))}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: '#f97316', fontWeight: 700 }}>ATK Tấn Công</Typography>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(species.baseStats.atk * (1 + (activeBeast.level - 1) * 0.04) * (1 + (activeBeast.stars - 1) * 0.15))}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 700 }}>DEF Phòng Thủ</Typography>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.2 }}>
                    {Math.round(species.baseStats.def * (1 + (activeBeast.level - 1) * 0.04) * (1 + (activeBeast.stars - 1) * 0.15))}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box sx={{ p: 1.2, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: '#a855f7', fontWeight: 700 }}>SPD Tốc Độ</Typography>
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

            {/* Action Buttons: Train, Star-Up, Feed, Evolve */}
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
                LÊN CẤP ({activeBeast.level * 150} 🪙)
              </Button>

              <Button
                variant="contained"
                startIcon={<StarIcon />}
                onClick={handleStarUp}
                disabled={activeBeast.stars >= 5 || resources.shards < starUpCost}
                sx={{
                  background: activeBeast.stars < 5 ? 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)' : 'rgba(255,255,255,0.1)',
                  color: '#000',
                  fontWeight: 900,
                  borderRadius: 2,
                }}
              >
                ĐỘT PHÁ {activeBeast.stars + 1}⭐ ({starUpCost} 💎 Mảnh)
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
                    background: canEvolve ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'rgba(255,255,255,0.1)',
                    color: canEvolve ? '#000' : '#64748b',
                    fontWeight: 900,
                    borderRadius: 2,
                  }}
                >
                  TIẾN HÓA {canEvolve ? 'SẴN SÀNG ⚡' : `(CẦN CẤP ${species.evolveLevel || 16})`}
                </Button>
              )}
            </Box>

            {actionFeedback && (
              <Typography variant="body2" sx={{ mt: 1.5, color: '#38bdf8', fontWeight: 700 }}>
                {actionFeedback}
              </Typography>
            )}
          </Box>
        </Grid>
      </Grid>

      {/* 3v3 Team Selection Modal */}
      <Dialog
        open={openTeamModal}
        onClose={() => setOpenTeamModal(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { bgcolor: '#090e17', border: '1px solid #38bdf8', borderRadius: 3, color: '#f8fafc' } }}
      >
        <DialogContent sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={900} sx={{ color: '#38bdf8', mb: 1 }}>
            THIẾT LẬP ĐỘI HÌNH CHIẾN ĐẤU 3V3 ({team.length}/3)
          </Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
            Chọn tối đa 3 thần thú mạnh nhất để đem vào Đấu Trường Tháp & Đấu Elo Xếp Hạng.
          </Typography>

          <Grid container spacing={1.5}>
            {beasts.map((b) => {
              const bSpecies = BEAST_CATALOG[b.speciesId];
              const isSelected = team.some((t) => t.instanceId === b.instanceId);
              return (
                <Grid item xs={12} sm={6} key={b.instanceId}>
                  <Box
                    onClick={() => toggleTeamMember(b.instanceId)}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)',
                      border: `2px solid ${isSelected ? '#38bdf8' : 'rgba(255,255,255,0.08)'}`,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.1)' },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box
                        component="img"
                        src={getBeastFrontSpriteUrl(bSpecies.pokedexId, b.isShiny)}
                        alt={b.nickname}
                        sx={{ width: 40, height: 40, objectFit: 'contain' }}
                      />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={800}>{b.nickname}</Typography>
                        <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                          Lv.{b.level} • {b.stars}⭐ • {bSpecies.element.toUpperCase()}
                        </Typography>
                      </Box>
                    </Box>
                    {isSelected && <SelectedIcon sx={{ color: '#38bdf8' }} />}
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </DialogContent>
      </Dialog>
    </Box>
  );
};
