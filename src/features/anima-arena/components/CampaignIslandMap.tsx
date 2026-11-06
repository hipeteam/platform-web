import React, { useEffect, useState } from 'react';
import {
  Box,
  Chip,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Star as StarIcon,
  Paid as GoldIcon,
  Diamond as DiamondIcon,
  Edit as EditIcon,
  Bolt as BoltIcon,
} from '@mui/icons-material';
import type { PlayerBeast } from '../types/beast.types';
import { BEAST_CATALOG, ELEMENT_CONFIG, ROLE_CONFIG } from '../services/beastCatalog';
import { CAMPAIGN_REGIONS } from '../data/campaignStages';
import { GROUND_DIFF_URL } from '../services/groundAssets';
import { CampaignMap2D } from './CampaignMap2D';
import { beastInventoryService } from '../services/beastInventoryService';
import { CampaignOnboarding } from './CampaignOnboarding';
import { resolveBattlePayout, STAMINA_GEM_PACK } from '../services/beastEconomy';

export interface CampaignMapNode {
  id: number;
  shortLabel: string;
  title: string;
  theme: 'forest' | 'ocean' | 'volcano' | 'void';
  rewardGold: number;
  rewardGems: number;
  landmark?: string;
  objective?: string;
  encounterType?: string;
  kind?: 'normal' | 'elite' | 'boss' | 'final';
  team?: { speciesId: string; name: string; level: number; stage: number; rarity: string }[];
}

export interface CampaignIslandMapProps {
  nodes: CampaignMapNode[];
  selectedNodeId: number;
  unlockedThroughId: number;
  onSelectNode: (nodeId: number) => void;
  onStartStage?: (nodeId: number) => void;
  team?: PlayerBeast[];
  onOpenSanctuary?: () => void;
}

const regions = CAMPAIGN_REGIONS;

export const CampaignIslandMap: React.FC<CampaignIslandMapProps> = ({
  nodes,
  selectedNodeId,
  unlockedThroughId,
  onSelectNode,
  onStartStage,
  team = [],
  onOpenSanctuary,
}) => {
  const [previewedNodeId, setPreviewedNodeId] = useState(selectedNodeId);
  const [staminaDialogOpen, setStaminaDialogOpen] = useState(false);
  const [staminaError, setStaminaError] = useState<string | null>(null);
  const [userResources, setUserResources] = useState(() => beastInventoryService.getResources());
  const [showOnboarding, setShowOnboarding] = useState(
    () => !beastInventoryService.hasCompletedOnboarding() && unlockedThroughId === 0,
  );

  useEffect(() => {
    if (unlockedThroughId > 0 && !beastInventoryService.hasCompletedOnboarding()) {
      beastInventoryService.completeOnboarding();
    }
  }, [unlockedThroughId]);

  useEffect(() => {
    setPreviewedNodeId(selectedNodeId);
  }, [selectedNodeId]);

  const selected = nodes.find((node) => node.id === previewedNodeId) ?? nodes[0];
  const selectedRegion =
    regions.find((region) => selected.id >= region.from && selected.id <= region.to) || regions[0];
  const isUnlocked = selected.id <= unlockedThroughId;
  const isCompleted = selected.id < unlockedThroughId || beastInventoryService.isStageCleared(selected.id);
  const isFirstClear = !beastInventoryService.hasClaimedFirstClearReward('pve', selected.id);
  const stagePayout = resolveBattlePayout({
    mode: 'pve',
    firstClear: isFirstClear,
    kind: selected.kind || 'normal',
    listedGold: selected.rewardGold,
    listedGems: selected.rewardGems,
  });
  const totalStars = Math.min(unlockedThroughId * 3, nodes.length * 3);

  return (
    <Box component="section" sx={{ color: '#e2e8f0', height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Top Map Header Bar */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 1.2,
          px: 0.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            label={selectedRegion.name}
            size="small"
            sx={{
              height: 22,
              bgcolor: 'rgba(255,255,255,0.08)',
              color: selectedRegion.color,
              fontWeight: 900,
              fontSize: '0.68rem',
            }}
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 0.4,
              bgcolor: 'rgba(234, 179, 8, 0.15)',
              px: 1,
              py: 0.25,
              borderRadius: 2,
              border: '1px solid rgba(234, 179, 8, 0.3)',
            }}
          >
            <StarIcon sx={{ color: '#facc15', fontSize: 16 }} />
            <Typography variant="caption" fontWeight={900} sx={{ color: '#fef08a' }}>
              {totalStars} / {nodes.length * 3}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Campaign map (left) + quick dispatch card (right) */}
      <Box
        sx={{
          display: 'grid',
          flex: 1,
          minHeight: 0,
          gridTemplateColumns: { xs: '1fr', md: '1fr 310px', lg: '1fr 330px' },
          gap: 1.5,
          alignItems: 'stretch',
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            overflow: 'hidden',
            borderRadius: 2.5,
            border: '1.5px solid rgba(56, 189, 248, 0.25)',
            bgcolor: '#0a111a',
            minHeight: { xs: 420, sm: 0 },
            height: { xs: '52vh', md: '100%' },
            boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
          }}
        >
          <CampaignMap2D
            nodes={nodes}
            selectedNodeId={previewedNodeId}
            unlockedThroughId={unlockedThroughId}
            onSelectNode={(id) => {
              setPreviewedNodeId(id);
              onSelectNode(id);
            }}
          />
          {showOnboarding && (
            <CampaignOnboarding
              onSkip={() => {
                beastInventoryService.completeOnboarding();
                setShowOnboarding(false);
              }}
              onContinue={() => {
                beastInventoryService.completeOnboarding();
                setShowOnboarding(false);
                setPreviewedNodeId(0);
                onSelectNode(0);
              }}
            />
          )}
        </Box>

        {/* INTEGRATED STAGE DISPATCH CARD */}
        <Box
          sx={{
            borderRadius: 2.5,
            border: '1.5px solid rgba(56, 189, 248, 0.3)',
            bgcolor: 'rgba(15, 23, 42, 0.9)',
            backgroundImage: `linear-gradient(180deg, rgba(15, 23, 42, 0.88), rgba(15, 23, 42, 0.92)), url(${GROUND_DIFF_URL.dirt})`,
            backgroundSize: 'cover, 260px 260px',
            p: 1.5,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 1.2,
            boxShadow: '0 8px 30px rgba(0,0,0,0.45)',
          }}
        >
          {/* Stage Details */}
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
              <Typography variant="caption" fontWeight={900} sx={{ color: selectedRegion.color }}>
                {selectedRegion.name.toUpperCase()}
              </Typography>
              <Chip
                label={
                  isCompleted
                    ? '★ Đã xong'
                    : selected.kind === 'final' || selected.kind === 'boss'
                      ? isUnlocked
                        ? 'Trùm'
                        : 'Khóa'
                      : isUnlocked
                        ? 'Đang mở'
                        : 'Chưa tới'
                }
                size="small"
                sx={{
                  height: 20,
                  fontSize: '0.62rem',
                  fontWeight: 900,
                  bgcolor: isCompleted
                    ? 'rgba(34, 197, 94, 0.2)'
                    : isUnlocked
                    ? 'rgba(234, 179, 8, 0.2)'
                    : 'rgba(148, 163, 184, 0.15)',
                  color: isCompleted ? '#4ade80' : isUnlocked ? '#fde047' : '#94a3b8',
                }}
              />
            </Box>

            <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', lineHeight: 1.25 }}>
              {selected.shortLabel || selected.title.split(':')[1]?.trim() || selected.title}
            </Typography>

            {/* Rewards */}
            <Box sx={{ display: 'flex', gap: 1, mt: 0.8, alignItems: 'center', flexWrap: 'wrap' }}>
              {isFirstClear ? (
                <>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, bgcolor: 'rgba(255,255,255,0.06)', px: 0.8, py: 0.25, borderRadius: 1.5 }}>
                    <GoldIcon sx={{ color: '#eab308', fontSize: 14 }} />
                    <Typography variant="caption" fontWeight={800} sx={{ color: '#fde047' }}>
                      Lần đầu +{stagePayout.gold}
                    </Typography>
                  </Box>
                  {stagePayout.gems > 0 && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, bgcolor: 'rgba(255,255,255,0.06)', px: 0.8, py: 0.25, borderRadius: 1.5 }}>
                      <DiamondIcon sx={{ color: '#38bdf8', fontSize: 14 }} />
                      <Typography variant="caption" fontWeight={800} sx={{ color: '#38bdf8' }}>
                        +{stagePayout.gems}
                      </Typography>
                    </Box>
                  )}
                </>
              ) : (
                <Typography variant="caption" fontWeight={800} sx={{ color: '#94a3b8' }}>
                  Đánh lại
                </Typography>
              )}
            </Box>

            {/* Enemy Team Preview */}
            <Box sx={{ mt: 1.2 }}>
              <Typography variant="caption" fontWeight={900} sx={{ color: '#94a3b8', fontSize: '0.65rem', display: 'block', mb: 0.4 }}>
                Địch
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.6 }}>
                {selected.team?.map((enemy, idx) => {
                  const sp = BEAST_CATALOG[enemy.speciesId];
                  const elem = sp ? ELEMENT_CONFIG[sp.element] : null;
                  return (
                    <Box
                      key={idx}
                      sx={{
                        flex: 1,
                        p: 0.6,
                        borderRadius: 1.5,
                        bgcolor: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.08)',
                        textAlign: 'center',
                      }}
                    >
                      <Typography variant="caption" fontWeight={900} sx={{ color: elem?.color || '#cbd5e1', fontSize: '0.62rem', display: 'block' }}>
                        {elem?.badge.split(' ')[1] || '🔥'} Lv.{enemy.level}
                      </Typography>
                      <Typography variant="caption" noWrap sx={{ color: '#f8fafc', fontSize: '0.62rem', fontWeight: 800, display: 'block' }}>
                        {enemy.name}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            {/* Player Active Team Preview */}
            <Box sx={{ mt: 1.2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.4 }}>
                <Typography variant="caption" fontWeight={900} sx={{ color: '#94a3b8', fontSize: '0.65rem' }}>
                  Đội bạn
                </Typography>
                {onOpenSanctuary && (
                  <Button
                    size="small"
                    startIcon={<EditIcon sx={{ fontSize: 12 }} />}
                    onClick={onOpenSanctuary}
                    sx={{ p: 0, minWidth: 0, color: '#38bdf8', fontSize: '0.64rem', fontWeight: 800, textTransform: 'none' }}
                  >
                    Đổi
                  </Button>
                )}
              </Box>
              <Box sx={{ display: 'flex', gap: 0.6 }}>
                {team.slice(0, 3).map((beast, idx) => {
                  const sp = BEAST_CATALOG[beast.speciesId];
                  const role = sp ? ROLE_CONFIG[sp.role] : null;
                  return (
                    <Box
                      key={beast.instanceId || idx}
                      sx={{
                        flex: 1,
                        p: 0.6,
                        borderRadius: 1.5,
                        bgcolor: 'rgba(56, 189, 248, 0.08)',
                        border: '1px solid rgba(56, 189, 248, 0.25)',
                        textAlign: 'center',
                      }}
                    >
                      <Typography variant="caption" fontWeight={900} sx={{ color: '#38bdf8', fontSize: '0.62rem', display: 'block' }}>
                        {role?.icon || '⚔️'} Lv.{beast.level}
                      </Typography>
                      <Typography variant="caption" noWrap sx={{ color: '#f8fafc', fontSize: '0.62rem', fontWeight: 800, display: 'block' }}>
                        {beast.nickname}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          </Box>

          {/* Primary CTA: Launch Combat with Stamina check */}
          {(() => {
            const staminaCost = selected.kind === 'final' || selected.kind === 'boss' ? 15 : selected.kind === 'elite' ? 12 : 10;
            const handleLaunchBattle = () => {
              const res = beastInventoryService.consumeStamina(staminaCost);
              if (!res.success) {
                setStaminaError(res.message || 'Không đủ thể lực!');
                setStaminaDialogOpen(true);
                return;
              }
              setUserResources(beastInventoryService.getResources());
              onStartStage?.(selected.id);
            };

            return (
              <Button
                variant="contained"
                fullWidth
                disabled={!isUnlocked}
                onClick={handleLaunchBattle}
                startIcon={isUnlocked ? <BoltIcon sx={{ fontSize: 18 }} /> : undefined}
                sx={{
                  minHeight: 46,
                  borderRadius: 2,
                  fontWeight: 900,
                  fontSize: '0.88rem',
                  textTransform: 'none',
                  background: isUnlocked
                    ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                    : 'rgba(255,255,255,0.08)',
                  color: isUnlocked ? '#000' : '#64748b',
                  boxShadow: isUnlocked ? '0 0 18px rgba(34, 197, 94, 0.5)' : 'none',
                  '&:hover': {
                    background: isUnlocked
                      ? 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)'
                      : 'rgba(255,255,255,0.08)',
                  },
                }}
              >
                {isUnlocked ? `Chiến (${staminaCost} ⚡)` : `Xong ải ${selected.id} trước`}
              </Button>
            );
          })()}

          {/* Stamina Refill Dialog */}
          <Dialog open={staminaDialogOpen} onClose={() => setStaminaDialogOpen(false)} maxWidth="xs" fullWidth>
            <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 800 }}>
              Hết thể lực
            </DialogTitle>
            <DialogContent sx={{ textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Còn <b>{userResources.stamina ?? 100}/100 ⚡</b>. Hồi 1/3 phút, hoặc mua ngay.
              </Typography>
              {staminaError && (
                <Typography variant="caption" color="error" sx={{ display: 'block', mb: 1.5, fontWeight: 700 }}>
                  {staminaError}
                </Typography>
              )}
              <Button
                variant="contained"
                color="warning"
                fullWidth
                sx={{ fontWeight: 800, textTransform: 'none', py: 1 }}
                onClick={() => {
                  const buyRes = beastInventoryService.buyStaminaWithGems();
                  if (buyRes.success) {
                    setUserResources(beastInventoryService.getResources());
                    setStaminaDialogOpen(false);
                    setStaminaError(null);
                  } else {
                    setStaminaError(buyRes.message);
                  }
                }}
              >
                Hồi +{STAMINA_GEM_PACK.stamina} ⚡ Thể Lực ({STAMINA_GEM_PACK.gems} 💎)
              </Button>
            </DialogContent>
            <DialogActions sx={{ justifyContent: 'center', pb: 2 }}>
              <Button variant="outlined" onClick={() => setStaminaDialogOpen(false)} sx={{ textTransform: 'none' }}>
                Để Sau
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      </Box>
    </Box>
  );
};

export default CampaignIslandMap;
