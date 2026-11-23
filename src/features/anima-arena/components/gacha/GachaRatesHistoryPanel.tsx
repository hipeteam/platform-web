import { Box, Button, Chip, Grid, Typography } from '@mui/material';
import { AutoAwesome as SparkleIcon, ShoppingBag as BuyIcon } from '@mui/icons-material';
import type { CosmeticPullResult } from '../../services/beastInventoryService';
import {
  ARENA_SKIN_CATALOG,
  COSMETIC_CATEGORY_RATES,
  COSMETIC_GACHA_BANNER,
  COSMETIC_RARITY_RATES,
  HABITAT_GACHA_CATALOG,
  PEDESTAL_CATALOG,
  type ArenaSkinId,
  type PedestalSkinId,
} from '../../services/arenaCosmeticsCatalog';
import {
  BEAST_CATALOG,
  SHARD_SHOP_CATALOG,
  SHARD_SHOP_COST_BY_RARITY,
} from '../../services/beastCatalog';
import { MythicBeastVisual } from '../MythicBeastVisual';
import { GACHA_PALETTE } from './gachaPalette';
import { RARITY_COLORS, SHORT_RARITY, canAffordPull } from './gachaUtils';

export interface GachaRelicsPanelProps {
  gems: number;
  isRevealing: boolean;
  relicResults: CosmeticPullResult[] | null;
  equipFeedback: string | null;
  unlockedPedestals: Set<string>;
  unlockedArenas: Set<string>;
  unlockedBiomes: Set<string>;
  biomeLevels: Record<string, number>;
  equippedPedestal: string;
  equippedArena: string;
  onPullRelics: (count: 1 | 10) => void;
  onEquipPedestal: (pedestalId: PedestalSkinId) => void;
  onEquipArena: (arenaId: ArenaSkinId) => void;
}

export function GachaRelicsPanel({
  gems,
  isRevealing,
  relicResults,
  equipFeedback,
  unlockedPedestals,
  unlockedArenas,
  unlockedBiomes,
  biomeLevels,
  equippedPedestal,
  equippedArena,
  onPullRelics,
  onEquipPedestal,
  onEquipArena,
}: GachaRelicsPanelProps) {
  const canAfford1x = canAffordPull(gems, 1, COSMETIC_GACHA_BANNER.COST_1X, COSMETIC_GACHA_BANNER.COST_10X);
  const canAfford10x = canAffordPull(gems, 10, COSMETIC_GACHA_BANNER.COST_1X, COSMETIC_GACHA_BANNER.COST_10X);

  return (
    <Box>
      <Box sx={{ mb: 2, p: 1.5, bgcolor: GACHA_PALETTE.panelBgDeep, borderRadius: 2, border: `1px solid ${GACHA_PALETTE.cyanBorder}` }}>
        <Typography variant="subtitle2" fontWeight={900} sx={{ color: GACHA_PALETTE.cyan, mb: 0.6 }}>
          Trang trí
        </Typography>
        <Typography variant="caption" sx={{ color: GACHA_PALETTE.textSecondary, display: 'block', mb: 1 }}>
          Bục đổi giao diện đội; sàn đổi cảnh đấu; chuồng tăng Vàng và thức ăn AFK. Chuồng trùng tăng 1 cấp.
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.6, flexWrap: 'wrap', mb: 0.8 }}>
          {COSMETIC_CATEGORY_RATES.map((cat) => (
            <Chip
              key={cat.category}
              size="small"
              label={`${cat.icon} ${cat.label}: ${cat.ratePercent}%`}
              sx={{ height: 22, fontWeight: 800, fontSize: '0.66rem', bgcolor: GACHA_PALETTE.cyanSoftBg, color: GACHA_PALETTE.cyanLight }}
            />
          ))}
        </Box>
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
          {COSMETIC_RARITY_RATES.map((tier) => (
            <Chip
              key={tier.rarity}
              size="small"
              label={`${SHORT_RARITY[tier.rarity]} ${tier.ratePercent}%`}
              sx={{ height: 20, fontWeight: 800, fontSize: '0.62rem', bgcolor: GACHA_PALETTE.subtleSurface, color: GACHA_PALETTE.textLight }}
            />
          ))}
        </Box>
      </Box>

      {isRevealing && (
        <Box role="status" aria-live="polite" sx={{ py: 8, textAlign: 'center' }}>
          <SparkleIcon
            sx={{
              fontSize: 56,
              color: GACHA_PALETTE.cyan,
              animation: 'spin 1.4s linear infinite',
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          />
          <Typography variant="h6" fontWeight={800} sx={{ mt: 1.5, color: GACHA_PALETTE.textPrimary }}>
            Đang tạo vật phẩm…
          </Typography>
        </Box>
      )}

      {!isRevealing && relicResults && (
        <Box role="region" aria-label="Kết quả quay trang trí" tabIndex={0} sx={{ mb: 2.5 }}>
          <Grid container spacing={1.2} justifyContent="center">
            {relicResults.map((res, idx) => {
              const meta = RARITY_COLORS[res.item.rarity] || RARITY_COLORS.Rare;
              return (
                <Grid item xs={6} sm={4} md={2.4} key={idx}>
                  <Box
                    sx={{
                      p: 1.4,
                      borderRadius: 2,
                      bgcolor: GACHA_PALETTE.cardBgDeep,
                      border: `2px solid ${meta.border}`,
                      boxShadow: `0 0 14px ${meta.glow}`,
                      textAlign: 'center',
                    }}
                  >
                    <Typography sx={{ fontSize: 32, lineHeight: 1.1, my: 0.5 }}>{res.item.icon}</Typography>
                    <Typography
                      variant="caption"
                      fontWeight={900}
                      sx={{ color: meta.text, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                      title={res.item.name}
                    >
                      {res.item.name}
                    </Typography>
                    <Chip
                      size="small"
                      label={res.item.category === 'pedestal' ? 'Bục 3D' : res.item.category === 'arena' ? 'Sàn 3D' : 'Chuồng'}
                      sx={{ height: 18, fontSize: '0.6rem', fontWeight: 800, my: 0.5, bgcolor: GACHA_PALETTE.subtleSurfaceStrong, color: res.item.cssColor }}
                    />
                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        fontWeight: 800,
                        fontSize: '0.64rem',
                        color: res.isNew
                          ? GACHA_PALETTE.green
                          : res.upgradedHabitatLevel
                            ? GACHA_PALETTE.goldBright
                            : GACHA_PALETTE.textMuted,
                      }}
                    >
                      {res.isNew
                        ? 'Mới mở khóa!'
                        : res.upgradedHabitatLevel
                          ? `Nâng Chuồng Lv.${res.upgradedHabitatLevel}!`
                          : `+${res.shardsReceived}🔮 +${res.goldReceived}🪙`}
                    </Typography>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap', mb: 2.5 }}>
        <Button
          variant="outlined"
          onClick={() => onPullRelics(1)}
          disabled={isRevealing || !canAfford1x}
          sx={{ borderColor: GACHA_PALETTE.cyan, color: GACHA_PALETTE.cyan, fontWeight: 800, px: 3, py: 1, borderRadius: 2 }}
        >
          Quay 1 lần · {COSMETIC_GACHA_BANNER.COST_1X} 💎
        </Button>
        <Button
          variant="contained"
          onClick={() => onPullRelics(10)}
          disabled={isRevealing || !canAfford10x}
          sx={{ background: GACHA_PALETTE.cyanGradient, color: GACHA_PALETTE.textOnBright, fontWeight: 900, px: 3.5, py: 1, borderRadius: 2 }}
        >
          Quay 10 lần · {COSMETIC_GACHA_BANNER.COST_10X} 💎 (Bảo hiểm Sử Thi+)
        </Button>
      </Box>

      {equipFeedback && (
        <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', color: GACHA_PALETTE.green, fontWeight: 800, mb: 1 }}>
          {equipFeedback}
        </Typography>
      )}

      <Typography variant="caption" sx={{ color: GACHA_PALETTE.goldBright, fontWeight: 900, display: 'block', mb: 0.8 }}>
        🏛️ Bộ Sưu Tập Bục Đứng 3D ({unlockedPedestals.size}/{Object.keys(PEDESTAL_CATALOG).length})
      </Typography>
      <Grid container spacing={1} sx={{ mb: 2 }}>
        {Object.values(PEDESTAL_CATALOG).map((ped) => {
          const pId = ped.pedestalId!;
          const owned = unlockedPedestals.has(pId);
          const active = equippedPedestal === pId;
          return (
            <Grid item xs={6} sm={3} key={ped.id}>
              <Box
                sx={{
                  p: 1,
                  borderRadius: 2,
                  bgcolor: active ? GACHA_PALETTE.cyanActiveBg : GACHA_PALETTE.panelBg,
                  border: `1px ${owned ? 'solid' : 'dashed'} ${active ? GACHA_PALETTE.cyan : owned ? ped.cssColor : GACHA_PALETTE.subtleBorderLight}`,
                  textAlign: 'center',
                  opacity: owned ? 1 : 0.6,
                }}
              >
                <Typography sx={{ fontSize: 22 }}>{ped.icon}</Typography>
                <Typography variant="caption" fontWeight={800} sx={{ color: GACHA_PALETTE.textPrimary, display: 'block', fontSize: '0.68rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {ped.name}
                </Typography>
                <Typography variant="caption" sx={{ color: ped.cssColor, display: 'block', fontSize: '0.58rem', mb: 0.5 }}>
                  {SHORT_RARITY[ped.rarity]}
                </Typography>
                <Button
                  size="small"
                  fullWidth
                  variant={active ? 'contained' : 'outlined'}
                  disabled={!owned || active}
                  onClick={() => onEquipPedestal(pId)}
                  sx={{ py: 0.2, fontSize: '0.62rem', fontWeight: 800, textTransform: 'none' }}
                >
                  {active ? 'Đang dùng' : owned ? 'Trang bị' : 'Chưa mở'}
                </Button>
              </Box>
            </Grid>
          );
        })}
      </Grid>

      <Typography variant="caption" sx={{ color: GACHA_PALETTE.cyan, fontWeight: 900, display: 'block', mb: 0.8 }}>
        🏟️ Bộ Sưu Tập Sàn Đấu 3D ({unlockedArenas.size}/{Object.keys(ARENA_SKIN_CATALOG).length})
      </Typography>
      <Grid container spacing={1} sx={{ mb: 2 }}>
        {Object.values(ARENA_SKIN_CATALOG).map((ar) => {
          const aId = ar.arenaId!;
          const owned = unlockedArenas.has(aId);
          const active = equippedArena === aId;
          return (
            <Grid item xs={6} sm={4} key={ar.id}>
              <Box
                sx={{
                  p: 1,
                  borderRadius: 2,
                  bgcolor: active ? GACHA_PALETTE.cyanActiveBg : GACHA_PALETTE.panelBg,
                  border: `1px ${owned ? 'solid' : 'dashed'} ${active ? GACHA_PALETTE.cyan : owned ? ar.cssColor : GACHA_PALETTE.subtleBorderLight}`,
                  textAlign: 'center',
                  opacity: owned ? 1 : 0.6,
                }}
              >
                <Typography sx={{ fontSize: 22 }}>{ar.icon}</Typography>
                <Typography variant="caption" fontWeight={800} sx={{ color: GACHA_PALETTE.textPrimary, display: 'block', fontSize: '0.68rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {ar.name}
                </Typography>
                <Typography variant="caption" sx={{ color: ar.cssColor, display: 'block', fontSize: '0.58rem', mb: 0.5 }}>
                  {SHORT_RARITY[ar.rarity]}
                </Typography>
                <Button
                  size="small"
                  fullWidth
                  variant={active ? 'contained' : 'outlined'}
                  disabled={!owned || active}
                  onClick={() => onEquipArena(aId)}
                  sx={{ py: 0.2, fontSize: '0.62rem', fontWeight: 800, textTransform: 'none' }}
                >
                  {active ? 'Đang dùng' : owned ? 'Trang bị' : 'Chưa mở'}
                </Button>
              </Box>
            </Grid>
          );
        })}
      </Grid>

      <Typography variant="caption" sx={{ color: GACHA_PALETTE.green, fontWeight: 900, display: 'block', mb: 0.8 }}>
        🏡 Bộ Sưu Tập Chuồng Linh Thú ({unlockedBiomes.size}/{Object.keys(HABITAT_GACHA_CATALOG).length})
      </Typography>
      <Grid container spacing={1}>
        {Object.values(HABITAT_GACHA_CATALOG).map((hb) => {
          const bId = hb.habitatBiomeId!;
          const owned = unlockedBiomes.has(bId);
          const lv = biomeLevels[bId] || 1;
          return (
            <Grid item xs={6} sm={4} key={hb.id}>
              <Box
                sx={{
                  p: 1,
                  borderRadius: 2,
                  bgcolor: owned ? GACHA_PALETTE.greenOwnedBg : GACHA_PALETTE.panelBg,
                  border: `1px ${owned ? 'solid' : 'dashed'} ${owned ? hb.cssColor : GACHA_PALETTE.subtleBorderLight}`,
                  textAlign: 'center',
                  opacity: owned ? 1 : 0.6,
                }}
              >
                <Typography sx={{ fontSize: 22 }}>{hb.icon}</Typography>
                <Typography variant="caption" fontWeight={800} sx={{ color: GACHA_PALETTE.textPrimary, display: 'block', fontSize: '0.68rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {hb.name}
                </Typography>
                <Typography variant="caption" sx={{ color: owned ? GACHA_PALETTE.green : GACHA_PALETTE.textMuted, display: 'block', fontSize: '0.62rem', fontWeight: 800 }}>
                  {owned ? `Đã mở · Lv.${lv}/5` : 'Quay mở khóa'}
                </Typography>
              </Box>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}

export interface GachaShardShopPanelProps {
  shards: number;
  ownedSpeciesIds: Set<string>;
  shopFeedback: string | null;
  onBuyFromShop: (speciesId: string) => void;
}

export function GachaRatesHistoryPanel({
  shards,
  ownedSpeciesIds,
  shopFeedback,
  onBuyFromShop,
}: GachaShardShopPanelProps) {
  return (
    <Box>
      <Typography variant="caption" sx={{ color: GACHA_PALETTE.textMuted, display: 'block', mb: 1.5, fontWeight: 700 }}>
        Không đổi Thần Thoại · Huyền Thoại: {SHARD_SHOP_COST_BY_RARITY.Legendary} mảnh · Sử Thi: {SHARD_SHOP_COST_BY_RARITY.Epic} mảnh.
      </Typography>
      <Grid container spacing={2}>
        {SHARD_SHOP_CATALOG.map((item) => {
          const s = BEAST_CATALOG[item.speciesId];
          const canAfford = shards >= item.shardsCost;
          const isOwned = ownedSpeciesIds.has(item.speciesId);
          return (
            <Grid item xs={12} sm={6} md={4} key={item.speciesId}>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 2.5,
                  bgcolor: GACHA_PALETTE.panelBgStrong,
                  border: `1px solid ${GACHA_PALETTE.subtleBorder}`,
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
                <Typography variant="subtitle2" fontWeight={900} title={s.name} sx={{ color: GACHA_PALETTE.textPrimary, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {s.name}
                </Typography>
                <Typography variant="caption" sx={{ color: GACHA_PALETTE.cyan, display: 'block', mb: 1.5 }}>
                  {SHORT_RARITY[s.rarity] || s.rarity}
                </Typography>

                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<BuyIcon />}
                  disabled={!canAfford || isOwned}
                  onClick={() => onBuyFromShop(item.speciesId)}
                  sx={{
                    background: canAfford && !isOwned ? GACHA_PALETTE.cyanGradient : GACHA_PALETTE.subtleSurfaceStrong,
                    color: canAfford && !isOwned ? GACHA_PALETTE.textOnBright : GACHA_PALETTE.textDisabled,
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
        <Typography
          role="status"
          variant="body2"
          sx={{
            mt: 2,
            color: shopFeedback.startsWith('Nhận') ? GACHA_PALETTE.green : GACHA_PALETTE.errorText,
            fontWeight: 800,
            textAlign: 'center',
          }}
        >
          {shopFeedback}
        </Typography>
      )}
    </Box>
  );
}
