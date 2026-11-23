import type React from 'react';
import { Box, Button, Chip, Tooltip, Typography } from '@mui/material';
import {
  CardGiftcard as GiftIcon,
  Favorite as PetIcon,
  Group as TeamIcon,
  Restaurant as FeedIcon,
} from '@mui/icons-material';
import type { PlayerBeast } from '../../types/beast.types';
import { BEAST_CATALOG } from '../../services/beastCatalog';
import { AFK_MAX_HOURS } from '../../services/beastEconomy';
import { HABITAT_UNLOCK_COST, type UserResources } from '../../services/beastInventoryService';
import { MythicBeastVisual } from '../MythicBeastVisual';
import { HabitatNextStep } from '../CampaignOnboarding';
import { BIOME_CONFIG, HABITAT_PREVIEW_ICON, SANCTUARY_COLORS, type HabitatBiome } from './sanctuaryPalette';
import type { DroppedFood, PenMotion, RoamingAgent } from './sanctuaryUtils';

export interface SanctuaryHabitatViewProps {
  biome: HabitatBiome;
  unlockedBiomes: HabitatBiome[];
  biomeLevels: Record<HabitatBiome, number>;
  beasts: PlayerBeast[];
  activeBeast: PlayerBeast;
  team: (PlayerBeast | null)[];
  resources: UserResources;
  inspectedRoamingId: string | null;
  roamingAgents: RoamingAgent[];
  droppedFoods: DroppedFood[];
  afkPeek: { gold: number; food: number; hours: number };
  checkInCanClaim: boolean;
  actionFeedback: string | null;
  wayTick: number;
  habitatCanvasRef: React.RefObject<HTMLCanvasElement>;
  penMotionRef: React.MutableRefObject<Map<string, PenMotion>>;
  penNodeRef: React.MutableRefObject<Map<string, { root: HTMLDivElement; face: HTMLDivElement | null }>>;
  onSelectBiome: (bKey: HabitatBiome) => void;
  onRequestUnlockBiome: (bKey: HabitatBiome) => void;
  onUpgradeBiome: () => void;
  onCollectAfk: () => void;
  onDropFood: () => void;
  onClickBeast: (b: PlayerBeast) => void;
  onOpenCheckIn: () => void;
  onOpenTeam: () => void;
  onOpenSlither?: () => void;
  onWayClaimed: () => void;
  onWayGo: (place: 'roster' | 'map' | 'summon') => void;
}

export function SanctuaryHabitatView({
  biome,
  unlockedBiomes,
  biomeLevels,
  beasts,
  activeBeast,
  team,
  resources,
  inspectedRoamingId,
  roamingAgents,
  droppedFoods,
  afkPeek,
  checkInCanClaim,
  actionFeedback,
  wayTick,
  habitatCanvasRef,
  penMotionRef,
  penNodeRef,
  onSelectBiome,
  onRequestUnlockBiome,
  onUpgradeBiome,
  onCollectAfk,
  onDropFood,
  onClickBeast,
  onOpenCheckIn,
  onOpenTeam,
  onOpenSlither,
  onWayClaimed,
  onWayGo,
}: SanctuaryHabitatViewProps) {
  const currentBiome = BIOME_CONFIG[biome];
  const currentBiomeLevel = biomeLevels[biome] || 1;
  const maxRoamingCapacity = 3 + currentBiomeLevel;
  const isCurrentBiomeUnlocked = unlockedBiomes.includes(biome);
  const roamingVisibleCount = Math.min(beasts.length, maxRoamingCapacity);
  const afkReady = afkPeek.gold > 0 || afkPeek.food > 0;
  const afkProgress = Math.min(1, afkPeek.hours / AFK_MAX_HOURS);
  const upgradeCost = currentBiomeLevel * 800;
  const canAffordUnlock =
    resources.gold >= (HABITAT_UNLOCK_COST[biome]?.gold ?? 0) &&
    resources.gems >= (HABITAT_UNLOCK_COST[biome]?.gems ?? 0);

  const primaryAction = !isCurrentBiomeUnlocked
    ? { key: 'unlock' as const, label: 'Mở khóa chuồng', onClick: () => onRequestUnlockBiome(biome), disabled: !canAffordUnlock }
    : afkReady
      ? { key: 'afk' as const, label: `Thu hoạch +${afkPeek.gold} vàng${afkPeek.food > 0 ? ` +${afkPeek.food} thịt` : ''}`, onClick: onCollectAfk, disabled: false }
      : currentBiomeLevel < 5
        ? { key: 'upgrade' as const, label: `Nâng cấp Lv.${currentBiomeLevel + 1}`, onClick: onUpgradeBiome, disabled: false }
        : resources.foodBait >= 1
          ? { key: 'feed' as const, label: `Cho ${activeBeast.nickname} ăn`, onClick: onDropFood, disabled: false }
          : { key: 'pet' as const, label: `Vuốt ve ${activeBeast.nickname}`, onClick: () => onClickBeast(activeBeast), disabled: false };

  const habitatSummary = `Chuồng ${currentBiome.name}, ${isCurrentBiomeUnlocked ? `mở khóa, cấp ${currentBiomeLevel}, sức chứa ${roamingVisibleCount}/${maxRoamingCapacity}` : 'đang xem trước, chưa mở khóa'}. Thú đang chăm: ${activeBeast.nickname}. AFK: ${afkReady ? `${afkPeek.gold} vàng${afkPeek.food > 0 ? `, ${afkPeek.food} thịt` : ''}, ${afkPeek.hours.toFixed(1)}/${AFK_MAX_HOURS} giờ` : `chưa có thưởng, ${afkPeek.hours.toFixed(1)}/${AFK_MAX_HOURS} giờ`}.`;

  return (
    <Box sx={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column', bgcolor: SANCTUARY_COLORS.surfaceDark, overflow: 'hidden' }}>
      <Box aria-label="Tóm tắt chuồng" sx={{ position: 'absolute', width: 1, height: 1, p: 0, m: -1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 }}>
        {habitatSummary}
      </Box>

      {/* 3D viewport zone */}
      <Box sx={{ position: 'relative', flex: 1, minHeight: 0, width: '100%', background: currentBiome.skyBg, overflow: 'hidden', userSelect: 'none' }}>
        <canvas ref={habitatCanvasRef} width={1600} height={900} aria-label={habitatSummary} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }} />

        {/* Status/header zone */}
        <Box sx={{ position: 'absolute', top: 8, left: 8, right: 8, zIndex: 50, display: 'flex', flexDirection: 'column', gap: 0.75, maxHeight: { xs: 'calc(100% - 16px)', sm: 'none' }, '@media (max-height: 700px)': { maxHeight: 'min(46vh, calc(100% - 16px))' }, overflowY: { xs: 'auto', sm: 'visible' }, pr: { xs: 0.25, sm: 0 } }}>
          <Box sx={{ p: { xs: 0.75, sm: 1 }, borderRadius: 2, background: 'linear-gradient(90deg, rgba(15,23,42,0.9) 0%, rgba(30,41,59,0.84) 100%)', border: '1px solid rgba(255,255,255,0.12)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4, minWidth: 0 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                <Typography variant="subtitle1" fontWeight={900} sx={{ color: currentBiome.accentColor }}>{currentBiome.name}</Typography>
                <Chip size="small" label={isCurrentBiomeUnlocked ? `Lv.${currentBiomeLevel}` : 'Chưa mở khóa'} sx={{ bgcolor: isCurrentBiomeUnlocked ? 'rgba(255,255,255,0.08)' : 'rgba(250,204,21,0.15)', color: isCurrentBiomeUnlocked ? currentBiome.accentColor : SANCTUARY_COLORS.yellow, fontWeight: 900 }} />
                {isCurrentBiomeUnlocked && (
                  <Chip size="small" label={`Sức chứa ${roamingVisibleCount}/${maxRoamingCapacity}`} sx={{ bgcolor: 'rgba(15,23,42,0.75)', color: SANCTUARY_COLORS.textLight, fontWeight: 800, border: `1px solid ${currentBiome.fenceColor}` }} />
                )}
              </Box>
              <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.textSecondary, fontWeight: 700 }}>
                {isCurrentBiomeUnlocked
                  ? `Chuồng đang hoạt động · tối đa ${maxRoamingCapacity} thú dạo chơi (Lv.${currentBiomeLevel}).${currentBiomeLevel < 5 ? ` Nâng Lv.${currentBiomeLevel + 1}: ${upgradeCost.toLocaleString('vi-VN')} vàng, sức chứa ${3 + currentBiomeLevel + 1}.` : ' Đã đạt cấp tối đa.'}`
                  : `Xem trước ${currentBiome.shortName} · mở khóa để tăng sức chứa và thưởng AFK theo dữ liệu chuồng hiện có.`}
              </Typography>
              <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.cyanLight, fontWeight: 800 }}>
                Đang chăm: {activeBeast.nickname} (Lv.{activeBeast.level}){inspectedRoamingId && inspectedRoamingId !== activeBeast.instanceId ? ` · Đang xem: ${beasts.find((b) => b.instanceId === inspectedRoamingId)?.nickname || 'thú'}` : ''}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignItems: { xs: 'flex-start', sm: 'flex-end' }, minWidth: 0 }}>
              <Box sx={{ px: 1, py: 0.5, borderRadius: 1.5, bgcolor: afkReady ? 'rgba(34,197,94,0.18)' : 'rgba(15,23,42,0.72)', border: `1px solid ${afkReady ? 'rgba(74,222,128,0.55)' : 'rgba(148,163,184,0.3)'}` }}>
                <Typography variant="caption" sx={{ color: afkReady ? SANCTUARY_COLORS.greenMint : SANCTUARY_COLORS.textSecondary, fontWeight: 900, display: 'block' }}>
                  {afkReady ? `AFK sẵn sàng: +${afkPeek.gold} vàng${afkPeek.food > 0 ? ` +${afkPeek.food} thịt` : ''}` : 'AFK: chưa có thưởng để thu'}
                </Typography>
                <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.textMuted, fontWeight: 700 }}>
                  Tích lũy {afkPeek.hours.toFixed(1)}/{AFK_MAX_HOURS} giờ (dữ liệu hiện có)
                </Typography>
                <Box sx={{ mt: 0.4, height: 6, borderRadius: 999, bgcolor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <Box sx={{ width: `${afkProgress * 100}%`, height: '100%', bgcolor: afkReady ? SANCTUARY_COLORS.green : SANCTUARY_COLORS.cyan }} />
                </Box>
              </Box>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', gap: 0.6, flexWrap: 'wrap' }} role="group" aria-label="Chọn hoặc xem trước chuồng">
            {(Object.keys(BIOME_CONFIG) as HabitatBiome[]).map((bKey) => {
              const cfg = BIOME_CONFIG[bKey];
              const active = biome === bKey;
              const isUnlocked = unlockedBiomes.includes(bKey);
              const cost = HABITAT_UNLOCK_COST[bKey];
              const tooltipText = isUnlocked
                ? `${cfg.name} (Cấp ${biomeLevels[bKey] || 1}) · Bấm để chuyển`
                : `${cfg.name} · Chưa mở khóa, chi phí ${cost ? `${cost.gold.toLocaleString('vi-VN')} vàng${cost.gems ? ` + ${cost.gems} ngọc` : ''}` : 'xem chi tiết'}. Bấm để xem trước.`;
              return (
                <Tooltip key={bKey} title={tooltipText} arrow>
                  <Button
                    size="small"
                    variant={active ? 'contained' : 'outlined'}
                    onClick={() => onSelectBiome(bKey)}
                    aria-label={isUnlocked ? `Chuồng ${cfg.shortName}, cấp ${biomeLevels[bKey] || 1}` : `Xem trước chuồng ${cfg.shortName}, chưa mở khóa`}
                    sx={{ minHeight: 34, fontWeight: 800, fontSize: '0.72rem', borderRadius: 2, textTransform: 'none', bgcolor: active ? cfg.fenceColor : isUnlocked ? 'rgba(15,23,42,0.78)' : 'rgba(15,23,42,0.92)', color: active ? '#000' : isUnlocked ? SANCTUARY_COLORS.textSecondary : SANCTUARY_COLORS.yellow, borderColor: isUnlocked ? cfg.fenceColor : 'rgba(250,204,21,0.45)', '&:hover': { bgcolor: active ? cfg.fenceColor : 'rgba(255,255,255,0.08)' } }}
                  >
                    {isUnlocked ? `${cfg.shortName} Lv.${biomeLevels[bKey] || 1}` : active ? `Xem: ${cfg.shortName}` : cfg.shortName}
                  </Button>
                </Tooltip>
              );
            })}
          </Box>
        </Box>

        {/* Locked preview / unlock overlay */}
        {!isCurrentBiomeUnlocked && (
          <Box sx={{ position: 'absolute', inset: 0, zIndex: 45, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(9,14,23,0.42)', backdropFilter: 'blur(3px)', p: 2 }}>
            <Box sx={{ maxWidth: 460, width: '100%', p: { xs: 2, sm: 2.5 }, textAlign: 'center', borderRadius: 3, bgcolor: 'rgba(15,23,42,0.95)', border: `2px solid ${currentBiome.fenceColor}`, boxShadow: `0 24px 60px rgba(0,0,0,0.85), 0 0 40px ${currentBiome.fenceColor}40`, color: SANCTUARY_COLORS.textPrimary }}>
              <Typography aria-hidden sx={{ fontSize: { xs: 40, sm: 48 }, lineHeight: 1, mb: 1 }}>{HABITAT_PREVIEW_ICON[biome]}</Typography>
              <Typography variant="h6" fontWeight={900} sx={{ color: currentBiome.accentColor, mb: 0.25 }}>{currentBiome.name}</Typography>
              <Chip size="small" label="Đang xem trước · Chưa mở khóa" sx={{ mb: 1.25, bgcolor: 'rgba(250,204,21,0.14)', color: SANCTUARY_COLORS.yellow, fontWeight: 900 }} />
              <Typography variant="body2" sx={{ color: SANCTUARY_COLORS.textSecondary, mb: 1.25, fontSize: '0.84rem' }}>
                {HABITAT_UNLOCK_COST[biome]?.label || currentBiome.name} · Mở khóa để chuồng hoạt động (sức chứa Lv.1: 4 thú). Thưởng AFK/sức chứa thực tế theo logic hiện có.
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1.25, py: 1, px: 1.5, bgcolor: 'rgba(255,255,255,0.06)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.1)', flexWrap: 'wrap' }}>
                <Typography variant="body2" fontWeight={900} sx={{ color: SANCTUARY_COLORS.yellow }}>{(HABITAT_UNLOCK_COST[biome]?.gold ?? 0).toLocaleString('vi-VN')} vàng</Typography>
                {(HABITAT_UNLOCK_COST[biome]?.gems ?? 0) > 0 && <Typography variant="body2" fontWeight={900} sx={{ color: SANCTUARY_COLORS.cyan }}>+ {HABITAT_UNLOCK_COST[biome]?.gems} ngọc</Typography>}
                <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.textMuted }}>Đang có: {resources.gold.toLocaleString('vi-VN')} vàng{(HABITAT_UNLOCK_COST[biome]?.gems ?? 0) > 0 ? ` · ${resources.gems} ngọc` : ''}</Typography>
              </Box>
              {!canAffordUnlock && (
                <Typography variant="caption" sx={{ display: 'block', mb: 1, color: SANCTUARY_COLORS.roseLight, fontWeight: 800 }}>
                  Chưa đủ tài nguyên để mở khóa chuồng này.
                </Typography>
              )}
              <Button fullWidth variant="contained" size="large" onClick={() => onRequestUnlockBiome(biome)} aria-label={`Mở khóa ${currentBiome.name}`} sx={{ py: 1.1, borderRadius: 2, fontWeight: 900, bgcolor: currentBiome.accentColor, color: '#000', '&:hover': { bgcolor: currentBiome.fenceColor } }}>
                Mở khóa {currentBiome.shortName}
              </Button>
            </Box>
          </Box>
        )}

        {/* Roaming viewport layer */}
        <Box sx={{ position: 'absolute', inset: 0, zIndex: 10, overflow: 'visible' }}>
          {droppedFoods.map((food) => (
            <Box key={food.id} aria-hidden sx={{ position: 'absolute', left: `${food.x}%`, top: `${food.y}%`, transform: 'translate(-50%, -50%)', zIndex: 15, width: 16, height: 16, borderRadius: '50% 46% 48% 52%', background: 'radial-gradient(circle at 32% 28%, #fde68a 0%, #ea580c 58%, #7c2d12 100%)', boxShadow: '0 3px 6px rgba(0,0,0,0.55)', animation: 'foodBounce 0.8s ease-in-out infinite alternate', '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }} />
          ))}
          {roamingAgents.map((agent) => {
            const b = beasts.find((item) => item.instanceId === agent.instanceId);
            if (!b) return null;
            const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
            const isCareTarget = b.instanceId === activeBeast.instanceId;
            const isInspected = inspectedRoamingId === b.instanceId;
            const isInTeam = team.some((t) => t?.instanceId === b.instanceId);
            return (
              <Box
                key={b.instanceId}
                ref={(node: HTMLDivElement | null) => {
                  if (!node) { penNodeRef.current.delete(b.instanceId); return; }
                  const spot = penMotionRef.current.get(b.instanceId);
                  const current = penNodeRef.current.get(b.instanceId);
                  penNodeRef.current.set(b.instanceId, { root: node, face: current?.face ?? null });
                  if (spot && node.dataset.placed !== '1') {
                    node.style.left = `${spot.x}%`;
                    node.style.top = `${spot.y}%`;
                    node.dataset.placed = '1';
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`${b.nickname}, Lv.${b.level}${isCareTarget ? ', mục tiêu chăm sóc hiện tại' : ''}${isInTeam ? ', trong đội' : ''}`}
                onClick={() => onClickBeast(b)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClickBeast(b); } }}
                sx={{ position: 'absolute', transform: 'translate(-50%, -50%)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', filter: isInspected ? 'drop-shadow(0 0 10px rgba(125,211,252,0.8))' : undefined, '&:hover': { filter: 'brightness(1.15)' }, '&:focus-visible': { outline: `2px solid ${SANCTUARY_COLORS.cyanLight}`, outlineOffset: 2, borderRadius: 2 } }}
              >
                {agent.moodBubble && (
                  <Box aria-hidden sx={{ mb: -0.5, px: 0.8, py: 0.1, borderRadius: 2, bgcolor: 'rgba(15,23,42,0.9)', border: `1px solid ${currentBiome.fenceColor}`, fontSize: '0.68rem', fontWeight: 900, color: SANCTUARY_COLORS.yellow, whiteSpace: 'nowrap', boxShadow: '0 2px 6px rgba(0,0,0,0.6)' }}>
                    {agent.moodBubble}
                  </Box>
                )}
                <Box ref={(node: HTMLDivElement | null) => {
                  const current = penNodeRef.current.get(b.instanceId);
                  if (current) current.face = node;
                  else if (node) penNodeRef.current.set(b.instanceId, { root: node, face: node });
                }} sx={{ display: 'flex', justifyContent: 'center' }}>
                  <MythicBeastVisual speciesId={b.speciesId} element={bSpecies.element} stage={bSpecies.stage} level={b.level} rarity={bSpecies.rarity} isShiny={b.isShiny} variant={b.variant} size={84} isWalking facingDirection="right" />
                </Box>
                <Box sx={{ mt: -0.6, minWidth: 76, maxWidth: 112, px: 0.7, py: 0.3, borderRadius: 1.2, bgcolor: isCareTarget ? 'rgba(248,250,252,0.96)' : 'rgba(9,14,23,0.9)', border: `1px solid ${isCareTarget ? SANCTUARY_COLORS.cyan : 'rgba(255,255,255,0.38)'}`, textAlign: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.55)' }}>
                  <Typography variant="caption" noWrap sx={{ display: 'block', fontSize: '0.7rem', fontWeight: 900, color: isCareTarget ? SANCTUARY_COLORS.surfaceNavy : SANCTUARY_COLORS.textPrimary, lineHeight: 1.15 }}>{b.nickname}</Typography>
                  <Typography variant="caption" sx={{ display: 'block', fontSize: '0.58rem', fontWeight: 800, color: isCareTarget ? '#0369a1' : SANCTUARY_COLORS.textSecondary, lineHeight: 1.15 }}>
                    Lv.{b.level}{isInTeam ? ' · Đội' : ''}{isCareTarget ? ' · Đang chăm' : isInspected ? ' · Đang xem' : ''}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Feedback zone */}
      <Box aria-live="polite" aria-atomic="true" sx={{ px: { xs: 1, sm: 1.5 }, pt: 0.75, pb: 0.25, bgcolor: SANCTUARY_COLORS.surfaceFooter, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <HabitatNextStep key={wayTick} onClaimed={onWayClaimed} onGo={onWayGo} />
        <Typography variant="caption" sx={{ color: actionFeedback ? SANCTUARY_COLORS.yellow : SANCTUARY_COLORS.textMuted, fontWeight: 800, display: 'block', minHeight: 18 }}>
          {actionFeedback || `Mục tiêu chăm sóc: ${activeBeast.nickname}. Bấm một thú trong chuồng để chọn và vuốt ve.`}
        </Typography>
      </Box>

      {/* Action zones */}
      <Box sx={{ px: { xs: 1, sm: 1.5 }, py: 1, bgcolor: SANCTUARY_COLORS.surfaceActionBar, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        {isCurrentBiomeUnlocked ? (
          <>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
              <Button variant="contained" color={primaryAction.key === 'afk' ? 'success' : 'primary'} onClick={primaryAction.onClick} disabled={primaryAction.disabled} aria-label={primaryAction.label} sx={{ minHeight: 40, fontWeight: 900, textTransform: 'none', flex: { xs: '1 1 100%', sm: '0 0 auto' } }}>
                {primaryAction.label}
              </Button>
              {currentBiomeLevel < 5 && primaryAction.key !== 'upgrade' && (
                <Button variant="outlined" onClick={onUpgradeBiome} aria-label={`Nâng cấp ${currentBiome.name} lên cấp ${currentBiomeLevel + 1}, chi phí ${upgradeCost} vàng`} sx={{ minHeight: 40, fontWeight: 800, textTransform: 'none', color: SANCTUARY_COLORS.yellow, borderColor: 'rgba(253,224,71,0.45)' }}>
                  Nâng Lv.{currentBiomeLevel + 1} · {upgradeCost.toLocaleString('vi-VN')} vàng
                </Button>
              )}
              <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.textMuted, fontWeight: 700 }}>
                {`Lv.${currentBiomeLevel}→${Math.min(5, currentBiomeLevel + 1)} · Sức chứa ${maxRoamingCapacity}${currentBiomeLevel < 5 ? `→${3 + currentBiomeLevel + 1}` : ''}`}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
              <Button size="small" variant="contained" startIcon={<FeedIcon />} onClick={onDropFood} disabled={resources.foodBait < 1} aria-label={`Cho ${activeBeast.nickname} ăn, còn ${resources.foodBait} thức ăn`} sx={{ minHeight: 36, bgcolor: SANCTUARY_COLORS.orange, color: '#000', fontWeight: 900, textTransform: 'none', '&:hover': { bgcolor: SANCTUARY_COLORS.orangeHover }, '&.Mui-disabled': { bgcolor: 'rgba(255,255,255,0.12)', color: SANCTUARY_COLORS.textDim } }}>
                Cho ăn ({activeBeast.nickname}) · {resources.foodBait}🥩
              </Button>
              <Button size="small" variant="contained" startIcon={<PetIcon />} onClick={() => onClickBeast(activeBeast)} aria-label={`Vuốt ve ${activeBeast.nickname}`} sx={{ minHeight: 36, bgcolor: SANCTUARY_COLORS.pink, color: '#fff', fontWeight: 900, textTransform: 'none', '&:hover': { bgcolor: SANCTUARY_COLORS.pinkHover } }}>
                Vuốt ve ({activeBeast.nickname})
              </Button>
              <Button size="small" variant="outlined" startIcon={<GiftIcon />} onClick={onOpenCheckIn} aria-label={checkInCanClaim ? 'Mở điểm danh, có quà' : 'Mở điểm danh'} sx={{ minHeight: 36, color: checkInCanClaim ? SANCTUARY_COLORS.yellow : SANCTUARY_COLORS.textMuted, borderColor: checkInCanClaim ? 'rgba(253,224,71,0.6)' : 'rgba(148,163,184,0.3)', bgcolor: checkInCanClaim ? 'rgba(253,224,71,0.12)' : 'transparent', fontWeight: 900, textTransform: 'none' }}>
                {checkInCanClaim ? 'Điểm danh (có quà)' : 'Điểm danh'}
              </Button>
              <Button size="small" variant="outlined" startIcon={<TeamIcon />} onClick={onOpenTeam} aria-label="Mở đội hình 4vs4" sx={{ minHeight: 36, borderColor: SANCTUARY_COLORS.cyan, color: SANCTUARY_COLORS.cyan, fontWeight: 900, textTransform: 'none' }}>
                Đội hình 4vs4
              </Button>
              {onOpenSlither && (
                <Button size="small" variant="outlined" onClick={onOpenSlither} aria-label="Mở săn mồi để kiếm thức ăn" sx={{ minHeight: 36, borderColor: 'rgba(56,189,248,0.4)', color: SANCTUARY_COLORS.cyanLight, fontWeight: 900, textTransform: 'none' }}>
                  Kiếm thịt (Săn mồi)
                </Button>
              )}
            </Box>
          </>
        ) : (
          <Box sx={{ width: '100%', display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1, py: 0.5 }}>
            <Typography variant="body2" sx={{ color: SANCTUARY_COLORS.textLight, fontWeight: 800 }}>
              Đang xem trước {currentBiome.name}. Mở khóa để sử dụng chuồng và thưởng AFK theo logic hiện có.
            </Typography>
            <Button variant="contained" onClick={() => onRequestUnlockBiome(biome)} sx={{ minHeight: 40, fontWeight: 900, textTransform: 'none', bgcolor: currentBiome.accentColor, color: '#000' }}>
              Mở khóa {currentBiome.shortName}
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  );
}
