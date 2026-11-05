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
import { GACHA_BANNER, GACHA_RARITY_RATES, SHARD_SHOP_CATALOG, BEAST_CATALOG, GROUP_CONFIG, ROLE_CONFIG } from '../services/beastCatalog';
import { MythicBeastVisual } from './MythicBeastVisual';

export interface BeastGachaModalProps {
  open: boolean;
  onClose: () => void;
  resources: UserResources;
  onResourcesUpdated: () => void;
}

const RARITY_COLORS: Record<string, { border: string; glow: string; label: string; text: string }> = {
  Mythic: { border: '#ef4444', glow: 'rgba(239, 68, 68, 0.8)', label: 'THẦN THOẠI (UR)', text: '#fca5a5' },
  UR: { border: '#ef4444', glow: 'rgba(239, 68, 68, 0.8)', label: 'THẦN THOẠI (UR)', text: '#fca5a5' },
  Legendary: { border: '#eab308', glow: 'rgba(234, 179, 8, 0.8)', label: 'HUYỀN THOẠI (SSR)', text: '#fef08a' },
  SSR: { border: '#eab308', glow: 'rgba(234, 179, 8, 0.8)', label: 'HUYỀN THOẠI (SSR)', text: '#fef08a' },
  Epic: { border: '#a855f7', glow: 'rgba(168, 85, 247, 0.6)', label: 'SỬ THI (SR)', text: '#e9d5ff' },
  SR: { border: '#a855f7', glow: 'rgba(168, 85, 247, 0.6)', label: 'SỬ THI (SR)', text: '#e9d5ff' },
  Rare: { border: '#38bdf8', glow: 'rgba(56, 189, 248, 0.4)', label: 'HIẾM (R)', text: '#bae6fd' },
  R: { border: '#38bdf8', glow: 'rgba(56, 189, 248, 0.4)', label: 'HIẾM (R)', text: '#bae6fd' },
  Uncommon: { border: '#22c55e', glow: 'rgba(34, 197, 94, 0.4)', label: 'CAO CẤP (U)', text: '#bbf7d0' },
  Common: { border: '#94a3b8', glow: 'rgba(148, 163, 184, 0.4)', label: 'THƯỜNG (C)', text: '#cbd5e1' },
};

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
  const pityCount = beastInventoryService.getPity();

  const handlePull = (count: 1 | 10) => {
    setIsRevealing(true);
    setPullResults(null);

    const res = beastInventoryService.pullGacha(count);
    if (!res.success) {
      alert(res.message);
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
            <Tab icon={<SparkleIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Cổng Triệu Hồi (Gacha)" value="summon" />
            <Tab icon={<ShopIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Cửa Hàng Tinh Hồn (Đổi Thú)" value="shop" />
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
                {resources.shards} 💎 Mảnh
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
            {/* Pity Progress Bar */}
            <Box sx={{ mb: 3, p: 1.5, bgcolor: 'rgba(15, 23, 42, 0.7)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.08)' }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.6 }}>
                <Typography variant="caption" sx={{ color: '#cbd5e1', fontWeight: 600 }}>
                  Bảo hiểm Pity (Chắc chắn nổ SSR/UR mỗi 40 lượt):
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
                  Đang mở Cổng Triệu Hồi Không Gian...
                </Typography>
                <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
              </Box>
            )}

            {/* Results Screen */}
            {!isRevealing && pullResults && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 2, color: '#38bdf8', textAlign: 'center' }}>
                  ✨ KẾT QUẢ TRIỆU HỒI LINH THÚ ĐỘC QUYỀN
                </Typography>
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
                          {p.beast.variant && p.beast.variant !== 'normal' && (
                            <Chip
                              label={`${p.beast.variant.toUpperCase()} ✨`}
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
                          <Typography variant="subtitle2" fontWeight={800} sx={{ color: meta.text, fontSize: '0.84rem' }}>
                            {p.species.name}
                          </Typography>
                          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.4, my: 0.4, flexWrap: 'wrap' }}>
                            <Chip
                              label={`${grp.icon} ${grp.label}`}
                              size="small"
                              sx={{ height: 16, fontSize: '0.58rem', bgcolor: `${grp.color}25`, color: grp.color, fontWeight: 800 }}
                            />
                            <Chip
                              label={`${role.icon} ${role.label}`}
                              size="small"
                              sx={{ height: 16, fontSize: '0.58rem', bgcolor: `${role.color}25`, color: role.color, fontWeight: 800 }}
                            />
                          </Box>
                          <Typography variant="caption" sx={{ color: p.isNew ? '#22c55e' : '#94a3b8', display: 'block', fontWeight: 700 }}>
                            {p.isNew ? 'MỚI 🌟' : `Trùng (+${p.shardsReceived} Mảnh)`}
                          </Typography>
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            )}

            {/* Banner Artwork Preview (100% Custom Mythic Beasts) */}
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
                <Typography variant="h6" fontWeight={800} sx={{ color: '#f8fafc', mb: 1 }}>
                  BANNER ĐẶC BIỆT: HƯ KHÔNG SIÊU THẦN & HẮC HỎA LONG
                </Typography>
                <Box sx={{ maxWidth: 560, mx: 'auto', mb: 2 }}>
                  <Typography variant="body2" sx={{ color: '#cbd5e1', mb: 1 }}>
                    Tỷ lệ cơ bản cho mỗi lượt quay. Bảo hiểm được tính riêng và thay thế tỷ lệ cơ bản ở lượt kích hoạt.
                  </Typography>
                  <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 3 }}>
                    {GACHA_RARITY_RATES.map((tier) => (
                      <Box
                        component="div"
                        key={tier.rarity}
                        sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.55, borderBottom: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        <Typography component="dt" variant="body2" sx={{ color: '#cbd5e1' }}>
                          {tier.label}
                        </Typography>
                        <Typography component="dd" variant="body2" sx={{ m: 0, color: '#f8fafc', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                          {tier.ratePercent}%
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                  <Typography variant="caption" sx={{ display: 'block', color: '#94a3b8', mt: 1.2 }}>
                    Lượt thứ {GACHA_BANNER.PITY_TARGET} đảm bảo SSR hoặc UR. Khi bảo hiểm kích hoạt: UR {GACHA_BANNER.PITY_MYTHIC_CHANCE_PERCENT}% và SSR {100 - GACHA_BANNER.PITY_MYTHIC_CHANCE_PERCENT}%.
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, my: 1, flexWrap: 'wrap' }}>
                  <MythicBeastVisual speciesId="void_emperor" element="dark" rarity="UR" isShiny={true} size={105} />
                  <MythicBeastVisual speciesId="inferno_dragon" element="fire" rarity="SSR" size={105} />
                  <MythicBeastVisual speciesId="leviathan_cannon" element="water" rarity="SSR" size={105} />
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
                QUAY 1 LẦN ({GACHA_BANNER.COST_1X} 💎)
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
                QUAY 10 LẦN ({GACHA_BANNER.COST_10X} 💎)
              </Button>
            </Box>
          </Box>
        )}

        {/* TAB 2: SHARD EXCHANGE SHOP */}
        {activeTab === 'shop' && (
          <Box>
            <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>
              Dùng Mảnh Tinh Hồn tích lũy khi quay trùng để đổi trực tiếp các Thần Thú cấp SSR và UR Thần Thoại!
            </Typography>

            <Grid container spacing={2}>
              {SHARD_SHOP_CATALOG.map((item) => {
                const s = BEAST_CATALOG[item.speciesId];
                const canAfford = resources.shards >= item.shardsCost;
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
                          isShiny={s.rarity === 'UR'}
                          size={90}
                        />
                      </Box>
                      <Typography variant="subtitle2" fontWeight={900} sx={{ color: '#f8fafc' }}>
                        {s.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#38bdf8', display: 'block', mb: 1.5 }}>
                        Hệ {s.element.toUpperCase()} • {s.rarity}
                      </Typography>

                      <Button
                        fullWidth
                        variant="contained"
                        startIcon={<BuyIcon />}
                        disabled={!canAfford}
                        onClick={() => handleBuyFromShop(item.speciesId)}
                        sx={{
                          background: canAfford ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'rgba(255,255,255,0.08)',
                          color: canAfford ? '#000' : '#64748b',
                          fontWeight: 900,
                          borderRadius: 2,
                        }}
                      >
                        ĐỔI ({item.shardsCost} MẢNH)
                      </Button>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>

            {shopFeedback && (
              <Typography variant="body2" sx={{ mt: 2, color: '#4ade80', fontWeight: 800, textAlign: 'center' }}>
                {shopFeedback}
              </Typography>
            )}
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};
