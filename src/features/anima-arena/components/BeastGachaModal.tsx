import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  Grid,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Close as CloseIcon,
  AutoAwesome as SparkleIcon,
  Diamond as DiamondIcon,
  Storefront as ShopIcon,
  ShoppingBag as BuyIcon,
} from '@mui/icons-material';
import type { GachaPullResult } from '../types/beast.types';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';
import { GACHA_BANNER, GACHA_RARITY_RATES, GACHA_VARIANT_RATES, SHARD_SHOP_CATALOG, SHARD_SHOP_COST_BY_RARITY, BEAST_CATALOG, GROUP_CONFIG, ROLE_CONFIG, RARITY_CONFIG } from '../services/beastCatalog';
import { getLiveOpsFeature } from '../services/liveOpsCalendar';
import { getTopWinSpecies } from '../services/beastTelemetry';
import { MythicBeastVisual } from './MythicBeastVisual';

export interface BeastGachaModalProps {
  open: boolean;
  onClose: () => void;
  resources: UserResources;
  onResourcesUpdated: () => void;
}

const SHORT_RARITY: Record<string, string> = {
  Mythic: 'Thần',
  Legendary: 'Huyền',
  Epic: 'Sử',
  Rare: 'Hiếm',
  Common: 'Thường',
};

const SHORT_VARIANT: Record<string, string> = {
  celestial: 'Thiên',
  shiny: 'Lấp',
  corrupted: 'Ám',
  ancient: 'Cổ',
};

const RARITY_COLORS: Record<string, { border: string; glow: string; label: string; text: string }> = Object.fromEntries(
  Object.entries(RARITY_CONFIG).map(([key, cfg]) => [
    key,
    { border: cfg.color, glow: cfg.glow, label: SHORT_RARITY[key] || cfg.label, text: cfg.text },
  ]),
);

export const BeastGachaModal: React.FC<BeastGachaModalProps> = ({
  open,
  onClose,
  resources,
  onResourcesUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'summon' | 'shop'>('summon');
  const [pullResults, setPullResults] = useState<GachaPullResult[] | null>(null);
  const [isRevealing, setIsRevealing] = useState(false);
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [pullFeedback, setPullFeedback] = useState<string | null>(null);
  const pityCount = beastInventoryService.getPity();
  const liveOps = getLiveOpsFeature();
  const topWins = getTopWinSpecies(3);
  const ownedSpeciesIds = new Set(beastInventoryService.getBeasts().map((beast) => beast.speciesId));
  const rarityPools = GACHA_RARITY_RATES.map((tier) => ({
    ...tier,
    speciesCount: Object.values(BEAST_CATALOG).filter((species) => species.rarity === tier.rarity).length,
  }));

  const handlePull = (count: 1 | 10) => {
    setIsRevealing(true);
    setPullResults(null);
    setPullFeedback(null);

    const res = beastInventoryService.pullGacha(count);
    if (!res.success) {
      setPullFeedback(res.message);
      setIsRevealing(false);
      return;
    }

    setTimeout(() => {
      setPullResults(res.pulls);
      setIsRevealing(false);
      onResourcesUpdated();
    }, 900);
  };

  const handleBuyFromShop = (speciesId: string) => {
    const res = beastInventoryService.buyFromShardShop(speciesId);
    setShopFeedback(res.message);
    if (res.success) {
      onResourcesUpdated();
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#090e17',
          color: '#f8fafc',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          borderRadius: 3,
          boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 40px rgba(56, 189, 248, 0.2)',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.12) 0%, transparent 60%)',
          minHeight: 540,
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
        {/* Header Bar */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            sx={{
              '& .MuiTab-root': { color: '#94a3b8', fontWeight: 900, minHeight: 40 },
              '& .Mui-selected': { color: '#38bdf8' },
              '& .MuiTabs-indicator': { bgcolor: '#38bdf8' },
            }}
          >
            <Tab icon={<SparkleIcon sx={{ fontSize: 18 }} />} aria-label="Triệu hồi" value="summon" />
            <Tab icon={<ShopIcon sx={{ fontSize: 18 }} />} aria-label="Đổi thú" value="shop" />
          </Tabs>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, bgcolor: 'rgba(255,255,255,0.06)', px: 1.2, py: 0.4, borderRadius: 2 }}>
              <DiamondIcon sx={{ color: '#38bdf8', fontSize: 18 }} />
              <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#38bdf8' }}>
                {resources.gems}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, bgcolor: 'rgba(255,255,255,0.06)', px: 1.2, py: 0.4, borderRadius: 2 }}>
              <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 900 }}>
                {resources.shards}
              </Typography>
            </Box>
            <IconButton onClick={onClose} size="small" sx={{ color: '#94a3b8' }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>

        {/* TAB 1: GACHA SUMMON */}
        {activeTab === 'summon' && (
          <Box>
            <Box sx={{ mb: 1.5, p: 1.25, bgcolor: 'rgba(15, 23, 42, 0.7)', borderRadius: 2, border: '1px solid rgba(250,204,21,0.25)' }}>
              <Typography variant="caption" sx={{ color: '#fde68a', fontWeight: 800, display: 'block', mb: 0.6 }}>
                {liveOps.title} · nổi bật ×{GACHA_BANNER.FEATURED_WEIGHT}
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 0.8 }}>
                {GACHA_RARITY_RATES.map((tier) => (
                  <Chip
                    key={tier.rarity}
                    size="small"
                    label={`${SHORT_RARITY[tier.rarity]} ${tier.ratePercent}%`}
                    sx={{ height: 20, fontWeight: 800, fontSize: '0.62rem', bgcolor: 'rgba(255,255,255,0.06)', color: '#e2e8f0' }}
                  />
                ))}
                {GACHA_VARIANT_RATES.filter((tier) => tier.variant !== 'normal').map((tier) => (
                  <Chip
                    key={tier.variant}
                    size="small"
                    label={`${tier.label} ${tier.ratePercent}%`}
                    sx={{ height: 20, fontWeight: 800, fontSize: '0.62rem', bgcolor: 'rgba(253, 224, 71, 0.12)', color: '#fef9c3' }}
                  />
                ))}
              </Box>
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
                {liveOps.speciesIds.map((speciesId) => {
                  const species = BEAST_CATALOG[speciesId];
                  if (!species) return null;
                  return (
                    <Chip key={speciesId} size="small" label={species.name} sx={{ height: 22, fontWeight: 800, fontSize: '0.68rem', bgcolor: 'rgba(250,204,21,0.12)', color: '#fef9c3' }} />
                  );
                })}
              </Box>
              {topWins.length > 0 && (
                <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 0.6 }}>
                  Hay thắng: {topWins.map((row) => BEAST_CATALOG[row.speciesId]?.name || row.speciesId).join(' · ')}
                </Typography>
              )}
            </Box>
            {/* Pity Progress Bar */}
            <Box sx={{ mb: 3, p: 1.5, bgcolor: 'rgba(15, 23, 42, 0.7)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.08)' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.6 }}>
                <Typography variant="caption" sx={{ color: '#cbd5e1', fontWeight: 600 }}>
                  Mốc
                </Typography>
                <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 800 }}>
                  {pityCount} / {GACHA_BANNER.PITY_TARGET}
                </Typography>
              </Box>
              <Box sx={{ width: '100%', height: 6, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 1, overflow: 'hidden' }}>
                <Box
                  sx={{
                    width: `${(pityCount / GACHA_BANNER.PITY_TARGET) * 100}%`,
                    height: '100%',
                    bgcolor: '#eab308',
                    boxShadow: '0 0 8px #eab308',
                    transition: 'width 0.3s ease',
                  }}
                />
              </Box>
            </Box>

            {/* Revealing Animation */}
            {isRevealing && (
              <Box sx={{ py: 12, textAlign: 'center' }}>
                <SparkleIcon sx={{ fontSize: 64, color: '#eab308', animation: 'spin 1.5s linear infinite' }} />
                <Typography variant="h6" fontWeight={800} sx={{ mt: 2, color: '#f8fafc' }}>
                  Đang quay…
                </Typography>
                <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
              </Box>
            )}

            {/* Results Screen */}
            {!isRevealing && pullResults && (
              <Box sx={{ mb: 3 }}>
                <Grid container spacing={1.5} justifyContent="center">
                  {pullResults.map((p, idx) => {
                    const meta = RARITY_COLORS[p.species.rarity] || RARITY_COLORS.Rare;
                    const grp = GROUP_CONFIG[p.species.group] || GROUP_CONFIG.beast;
                    const role = ROLE_CONFIG[p.species.role] || ROLE_CONFIG.fighter;
                    return (
                      <Grid item xs={6} sm={4} md={2.4} key={idx}>
                        <Box
                          sx={{
                            p: 1.5,
                            borderRadius: 2,
                            bgcolor: 'rgba(15, 23, 42, 0.9)',
                            border: `2px solid ${meta.border}`,
                            boxShadow: `0 0 16px ${meta.glow}`,
                            textAlign: 'center',
                            position: 'relative',
                            overflow: 'hidden',
                            transition: 'transform 0.2s',
                            '&:hover': { transform: 'scale(1.05)' },
                          }}
                        >
                          <Chip
                            label={meta.label}
                            size="small"
                            sx={{
                              position: 'absolute',
                              top: 6,
                              left: 6,
                              fontSize: '0.58rem',
                              height: 18,
                              bgcolor: meta.border,
                              color: '#000',
                              fontWeight: 900,
                              zIndex: 5,
                            }}
                          />
                          {p.isNew && p.beast.variant && p.beast.variant !== 'normal' && (
                            <Chip
                              label={SHORT_VARIANT[p.beast.variant] || p.beast.variant}
                              size="small"
                              sx={{
                                position: 'absolute',
                                top: 6,
                                right: 6,
                                fontSize: '0.58rem',
                                height: 18,
                                bgcolor: '#fde047',
                                color: '#000',
                                fontWeight: 900,
                                zIndex: 5,
                              }}
                            />
                          )}
                          <Box sx={{ display: 'flex', justifyContent: 'center', my: 1.5 }}>
                            <MythicBeastVisual
                              speciesId={p.species.id}
                              element={p.species.element}
                              rarity={p.species.rarity}
                              isShiny={p.beast.isShiny}
                              variant={p.beast.variant}
                              size={84}
                            />
                          </Box>
                          <Typography
                            variant="subtitle2"
                            fontWeight={800}
                            title={p.species.name}
                            sx={{ color: meta.text, fontSize: '0.78rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                          >
                            {p.species.name}
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.4, my: 0.4 }}>
                            <Chip
                              label={grp.icon}
                              title={grp.label}
                              size="small"
                              sx={{ height: 16, fontSize: '0.62rem', bgcolor: `${grp.color}25`, color: grp.color, fontWeight: 800 }}
                            />
                            <Chip
                              label={role.icon}
                              title={role.label}
                              size="small"
                              sx={{ height: 16, fontSize: '0.62rem', bgcolor: `${role.color}25`, color: role.color, fontWeight: 800 }}
                            />
                          </Box>
                          <Typography variant="caption" sx={{ color: p.isNew ? '#22c55e' : '#94a3b8', display: 'block', fontWeight: 700 }}>
                            {p.isNew ? 'Mới' : `+${p.shardsReceived} mảnh`}
                          </Typography>
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            )}

            {/* Current summon pool and published rates */}
            {!isRevealing && !pullResults && (
              <Box
                sx={{
                  p: 3,
                  borderRadius: 3,
                  bgcolor: 'rgba(15, 23, 42, 0.8)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  mb: 3,
                  textAlign: 'center',
                }}
              >
                <Box sx={{ maxWidth: 480, mx: 'auto', mb: 2 }}>
                  <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 3 }}>
                    {rarityPools.map((tier) => (
                      <Box
                        component="div"
                        key={tier.rarity}
                        sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.55, borderBottom: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        <Typography component="dt" variant="body2" sx={{ color: '#cbd5e1' }}>
                          {SHORT_RARITY[tier.rarity]}
                        </Typography>
                        <Typography component="dd" variant="body2" sx={{ m: 0, color: '#f8fafc', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                          {tier.ratePercent}%
                        </Typography>
                      </Box>
                    ))}
                    {GACHA_VARIANT_RATES.map((tier) => (
                      <Box
                        component="div"
                        key={tier.variant}
                        sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.55, borderBottom: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        <Typography component="dt" variant="body2" sx={{ color: '#fde68a' }}>
                          {tier.label}
                        </Typography>
                        <Typography component="dd" variant="body2" sx={{ m: 0, color: '#f8fafc', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                          {tier.ratePercent}%
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                  <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mt: 1 }}>
                    Thần thoại luôn là Thiên thể. Các độ hiếm khác theo bảng biến thể.
                  </Typography>
                </Box>
              </Box>
            )}

            {/* Action Pull Buttons */}
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={() => handlePull(1)}
                disabled={isRevealing || resources.gems < GACHA_BANNER.COST_1X}
                sx={{
                  borderColor: '#38bdf8',
                  color: '#38bdf8',
                  fontWeight: 800,
                  px: 3,
                  py: 1.2,
                  borderRadius: 2,
                  '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.1)', borderColor: '#38bdf8' },
                }}
              >
                1 lần · {GACHA_BANNER.COST_1X} 💎
              </Button>

              <Button
                variant="contained"
                onClick={() => handlePull(10)}
                disabled={isRevealing || resources.gems < GACHA_BANNER.COST_10X}
                sx={{
                  background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
                  color: '#000',
                  fontWeight: 900,
                  px: 4,
                  py: 1.2,
                  borderRadius: 2,
                  boxShadow: '0 0 20px rgba(234, 179, 8, 0.5)',
                  '&:hover': { background: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)' },
                }}
              >
                10 lần · {GACHA_BANNER.COST_10X} 💎
              </Button>
            </Box>
            {pullFeedback && (
              <Typography role="alert" variant="body2" sx={{ mt: 1.5, color: '#fca5a5', fontWeight: 700, textAlign: 'center' }}>
                {pullFeedback}
              </Typography>
            )}
          </Box>
        )}

        {/* TAB 2: SHARD EXCHANGE SHOP */}
        {activeTab === 'shop' && (
          <Box>
            <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 1.5, fontWeight: 700 }}>
              Thần không đổi. Huyền {SHARD_SHOP_COST_BY_RARITY.Legendary} mảnh · Sử {SHARD_SHOP_COST_BY_RARITY.Epic} mảnh.
            </Typography>
            <Grid container spacing={2}>
              {SHARD_SHOP_CATALOG.map((item) => {
                const s = BEAST_CATALOG[item.speciesId];
                const canAfford = resources.shards >= item.shardsCost;
                const isOwned = ownedSpeciesIds.has(item.speciesId);
                return (
                  <Grid item xs={12} sm={6} md={4} key={item.speciesId}>
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 2.5,
                        bgcolor: 'rgba(15, 23, 42, 0.85)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        textAlign: 'center',
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
                        <MythicBeastVisual
                          speciesId={s.id}
                          element={s.element}
                          rarity={s.rarity}
                          isShiny={s.rarity === 'Mythic'}
                          size={90}
                        />
                      </Box>
                      <Typography variant="subtitle2" fontWeight={900} title={s.name} sx={{ color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {s.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#38bdf8', display: 'block', mb: 1.5 }}>
                        {SHORT_RARITY[s.rarity] || s.rarity}
                      </Typography>

                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<BuyIcon />}
                        disabled={!canAfford || isOwned}
                        onClick={() => handleBuyFromShop(item.speciesId)}
                        sx={{
                          background: canAfford && !isOwned ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'rgba(255,255,255,0.08)',
                          color: canAfford && !isOwned ? '#000' : '#64748b',
                          fontWeight: 900,
                          borderRadius: 2,
                        }}
                      >
                        {isOwned ? 'Đã có' : `Đổi · ${item.shardsCost}`}
                      </Button>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>

            {shopFeedback && (
              <Typography role="status" variant="body2" sx={{ mt: 2, color: shopFeedback.startsWith('Nhận') ? '#4ade80' : '#fca5a5', fontWeight: 800, textAlign: 'center' }}>
                {shopFeedback}
              </Typography>
            )}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
