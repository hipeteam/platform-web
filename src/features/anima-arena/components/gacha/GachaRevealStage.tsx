import { Box, Button, Chip, Grid, Typography } from '@mui/material';
import { AutoAwesome as SparkleIcon } from '@mui/icons-material';
import type { GachaPullResult } from '../../types/beast.types';
import { COSMETIC_GACHA_BANNER } from '../../services/arenaCosmeticsCatalog';
import {
  BEAST_CATALOG,
  GACHA_BANNER,
  GACHA_RARITY_RATES,
  GACHA_VARIANT_RATES,
  GROUP_CONFIG,
  ROLE_CONFIG,
} from '../../services/beastCatalog';
import { MythicBeastVisual } from '../MythicBeastVisual';
import { GACHA_PALETTE } from './gachaPalette';
import {
  RARITY_COLORS,
  SHORT_RARITY,
  SHORT_VARIANT,
  canAffordPull,
  computePityProgressPercent,
} from './gachaUtils';

export interface GachaRevealStageProps {
  liveOpsTitle: string;
  liveOpsSpeciesIds: readonly string[];
  topWinSpeciesIds: readonly string[];
  pityCount: number;
  gems: number;
  isRevealing: boolean;
  pullResults: GachaPullResult[] | null;
  pullFeedback: string | null;
  onPull: (count: 1 | 10) => void;
}

export function GachaRevealStage({
  liveOpsTitle,
  liveOpsSpeciesIds,
  topWinSpeciesIds,
  pityCount,
  gems,
  isRevealing,
  pullResults,
  pullFeedback,
  onPull,
}: GachaRevealStageProps) {
  const pityPct = computePityProgressPercent(pityCount, GACHA_BANNER.PITY_TARGET);
  const canAfford1x = canAffordPull(gems, 1, GACHA_BANNER.COST_1X, GACHA_BANNER.COST_10X);
  const canAfford10x = canAffordPull(gems, 10, GACHA_BANNER.COST_1X, GACHA_BANNER.COST_10X);

  return (
    <Box>
      <Box sx={{ mb: 1.5, p: 1.25, bgcolor: GACHA_PALETTE.panelBg, borderRadius: 2, border: `1px solid ${GACHA_PALETTE.goldBorder}` }}>
        <Typography variant="caption" sx={{ color: GACHA_PALETTE.goldSoftText, fontWeight: 800, display: 'block', mb: 0.6 }}>
          {liveOpsTitle} · nổi bật ×{GACHA_BANNER.FEATURED_WEIGHT} · quà trang trí {COSMETIC_GACHA_BANNER.BEAST_PULL_BONUS_CHANCE_PERCENT}%/lượt
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 0.8 }}>
          {GACHA_RARITY_RATES.map((tier) => (
            <Chip
              key={tier.rarity}
              size="small"
              label={`${SHORT_RARITY[tier.rarity]} ${tier.ratePercent}%`}
              sx={{ height: 20, fontWeight: 800, fontSize: '0.62rem', bgcolor: GACHA_PALETTE.subtleSurface, color: GACHA_PALETTE.textLight }}
            />
          ))}
          {GACHA_VARIANT_RATES.filter((tier) => tier.variant !== 'normal').map((tier) => (
            <Chip
              key={tier.variant}
              size="small"
              label={`${tier.label} ${tier.ratePercent}%`}
              sx={{ height: 20, fontWeight: 800, fontSize: '0.62rem', bgcolor: GACHA_PALETTE.goldChipBg, color: GACHA_PALETTE.goldChipText }}
            />
          ))}
        </Box>
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {liveOpsSpeciesIds.map((speciesId) => {
            const species = BEAST_CATALOG[speciesId];
            if (!species) return null;
            return (
              <Chip
                key={speciesId}
                size="small"
                label={species.name}
                sx={{ height: 22, fontWeight: 800, fontSize: '0.68rem', bgcolor: GACHA_PALETTE.goldChipBg, color: GACHA_PALETTE.goldChipText }}
              />
            );
          })}
        </Box>
        {topWinSpeciesIds.length > 0 && (
          <Typography variant="caption" sx={{ color: GACHA_PALETTE.textMuted, display: 'block', mt: 0.6 }}>
            Hay thắng: {topWinSpeciesIds.map((id) => BEAST_CATALOG[id]?.name || id).join(' · ')}
          </Typography>
        )}
      </Box>

      {/* Pity Progress Bar */}
      <Box sx={{ mb: 3, p: 1.5, bgcolor: GACHA_PALETTE.panelBg, borderRadius: 2, border: `1px solid ${GACHA_PALETTE.subtleBorder}` }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.6 }}>
          <Typography variant="caption" sx={{ color: GACHA_PALETTE.textSecondary, fontWeight: 600 }}>
            Mốc
          </Typography>
          <Typography variant="caption" sx={{ color: GACHA_PALETTE.gold, fontWeight: 800 }}>
            {pityCount} / {GACHA_BANNER.PITY_TARGET}
          </Typography>
        </Box>
        <Box sx={{ width: '100%', height: 6, bgcolor: GACHA_PALETTE.subtleSurfaceStrong, borderRadius: 1, overflow: 'hidden' }}>
          <Box
            sx={{
              width: `${pityPct}%`,
              height: '100%',
              bgcolor: GACHA_PALETTE.gold,
              boxShadow: `0 0 8px ${GACHA_PALETTE.gold}`,
              transition: 'width 0.3s ease',
              '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
            }}
          />
        </Box>
      </Box>

      {isRevealing && (
        <Box role="status" aria-live="polite" sx={{ py: 12, textAlign: 'center' }}>
          <SparkleIcon
            sx={{
              fontSize: 64,
              color: GACHA_PALETTE.gold,
              animation: 'spin 1.5s linear infinite',
              '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
            }}
          />
          <Typography variant="h6" fontWeight={800} sx={{ mt: 2, color: GACHA_PALETTE.textPrimary }}>
            Đang quay…
          </Typography>
          <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </Box>
      )}

      {!isRevealing && pullResults && (
        <Box role="region" aria-label="Kết quả triệu hồi" tabIndex={0} sx={{ mb: 3 }}>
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
                      bgcolor: GACHA_PALETTE.cardBg,
                      border: `2px solid ${meta.border}`,
                      boxShadow: `0 0 16px ${meta.glow}`,
                      textAlign: 'center',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'transform 0.2s',
                      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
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
                        color: GACHA_PALETTE.textOnBright,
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
                          bgcolor: GACHA_PALETTE.goldBright,
                          color: GACHA_PALETTE.textOnBright,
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
                      <Chip label={grp.icon} title={grp.label} size="small" sx={{ height: 16, fontSize: '0.62rem', bgcolor: `${grp.color}25`, color: grp.color, fontWeight: 800 }} />
                      <Chip label={role.icon} title={role.label} size="small" sx={{ height: 16, fontSize: '0.62rem', bgcolor: `${role.color}25`, color: role.color, fontWeight: 800 }} />
                    </Box>
                    <Typography variant="caption" sx={{ color: p.isNew ? GACHA_PALETTE.greenNew : GACHA_PALETTE.textMuted, display: 'block', fontWeight: 700 }}>
                      {p.isNew ? 'Mới' : `+${p.shardsReceived} mảnh`}
                    </Typography>
                    {p.bonusRelic && (
                      <Box sx={{ mt: 0.6, pt: 0.5, borderTop: `1px dashed ${GACHA_PALETTE.dashedDivider}` }}>
                        <Typography
                          variant="caption"
                          sx={{
                            color: p.bonusRelic.cssColor,
                            fontWeight: 800,
                            fontSize: '0.62rem',
                            display: 'block',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={`${p.bonusRelic.icon} ${p.bonusRelic.name}`}
                        >
                          🎁 {p.bonusRelic.icon} {p.bonusRelic.name}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      )}

      {!isRevealing && !pullResults && (
        <Box
          sx={{
            p: 3,
            borderRadius: 3,
            bgcolor: GACHA_PALETTE.panelBgDeep,
            border: `1px solid ${GACHA_PALETTE.subtleSurface}`,
            mb: 3,
            textAlign: 'center',
          }}
        >
          <Box sx={{ maxWidth: 480, mx: 'auto', mb: 2 }}>
            <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 3 }}>
              {GACHA_RARITY_RATES.map((tier) => (
                <Box
                  component="div"
                  key={tier.rarity}
                  sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.55, borderBottom: `1px solid ${GACHA_PALETTE.subtleBorder}` }}
                >
                  <Typography component="dt" variant="body2" sx={{ color: GACHA_PALETTE.textSecondary }}>
                    {SHORT_RARITY[tier.rarity]}
                  </Typography>
                  <Typography component="dd" variant="body2" sx={{ m: 0, color: GACHA_PALETTE.textPrimary, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                    {tier.ratePercent}%
                  </Typography>
                </Box>
              ))}
              {GACHA_VARIANT_RATES.map((tier) => (
                <Box
                  component="div"
                  key={tier.variant}
                  sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.55, borderBottom: `1px solid ${GACHA_PALETTE.subtleBorder}` }}
                >
                  <Typography component="dt" variant="body2" sx={{ color: GACHA_PALETTE.goldSoftText }}>
                    {tier.label}
                  </Typography>
                  <Typography component="dd" variant="body2" sx={{ m: 0, color: GACHA_PALETTE.textPrimary, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                    {tier.ratePercent}%
                  </Typography>
                </Box>
              ))}
            </Box>
            <Typography variant="caption" sx={{ color: GACHA_PALETTE.textMuted, display: 'block', mt: 1 }}>
              Thần thoại luôn là Thiên thể. Các độ hiếm khác theo bảng biến thể. Mỗi lượt có 35% rơi kèm Bục Đứng, Sàn Đấu hoặc Chuồng Thú!
            </Typography>
          </Box>
        </Box>
      )}

      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Button
          variant="outlined"
          onClick={() => onPull(1)}
          disabled={isRevealing || !canAfford1x}
          sx={{
            borderColor: GACHA_PALETTE.cyan,
            color: GACHA_PALETTE.cyan,
            fontWeight: 800,
            px: 3,
            py: 1.2,
            borderRadius: 2,
            '&:hover': { bgcolor: GACHA_PALETTE.cyanHoverBg, borderColor: GACHA_PALETTE.cyan },
          }}
        >
          1 lần · {GACHA_BANNER.COST_1X} 💎
        </Button>

        <Button
          variant="contained"
          onClick={() => onPull(10)}
          disabled={isRevealing || !canAfford10x}
          sx={{
            background: GACHA_PALETTE.goldGradient,
            color: GACHA_PALETTE.textOnBright,
            fontWeight: 900,
            px: 4,
            py: 1.2,
            borderRadius: 2,
            boxShadow: GACHA_PALETTE.goldShadow,
            '&:hover': { background: GACHA_PALETTE.goldGradientHover },
          }}
        >
          10 lần · {GACHA_BANNER.COST_10X} 💎
        </Button>
      </Box>

      {pullFeedback && (
        <Typography role="alert" variant="body2" sx={{ mt: 1.5, color: GACHA_PALETTE.errorText, fontWeight: 700, textAlign: 'center' }}>
          {pullFeedback}
        </Typography>
      )}
    </Box>
  );
}
