import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Paid as GoldIcon,
  Diamond as DiamondIcon,
  Bolt as BoltIcon,
} from '@mui/icons-material';
import type { PlayerBeast } from '../types/beast.types';
import { BEAST_CATALOG } from '../services/beastCatalog';
import { CAMPAIGN_STAGES, stageEncounter } from '../data/campaignStages';
import { CampaignMap2D } from './CampaignMap2D';
import { MythicBeastVisual } from './MythicBeastVisual';
import { resolveBeastModelUrl } from '../services/beastModelCatalog';
import { beastInventoryService } from '../services/beastInventoryService';
import { MAX_STAMINA, resolveBattlePayout, resolveStaminaCost, STAMINA_GEM_PACK } from '../services/beastEconomy';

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

export const CampaignIslandMap: React.FC<CampaignIslandMapProps> = ({
  nodes,
  selectedNodeId,
  unlockedThroughId,
  onSelectNode,
  onStartStage,
  onOpenSanctuary,
}) => {
  const [previewedNodeId, setPreviewedNodeId] = useState(selectedNodeId);
  const [staminaDialogOpen, setStaminaDialogOpen] = useState(false);
  const [staminaError, setStaminaError] = useState<string | null>(null);
  const [userResources, setUserResources] = useState(() => beastInventoryService.getResources());
  useEffect(() => {
    setPreviewedNodeId(selectedNodeId);
  }, [selectedNodeId]);

  const selected = nodes.find((node) => node.id === previewedNodeId) ?? nodes[0];
  const isUnlocked = selected.id <= unlockedThroughId;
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
      {/* Campaign map (left) + quick dispatch card (right) */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: 0,
          gap: 1,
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
            minHeight: 0,
            flex: 1,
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
        </Box>

        <Box
          sx={{
            flexShrink: 0,
            borderRadius: 2.5,
            border: '1px solid rgba(255,255,255,0.12)',
            bgcolor: 'rgba(15, 23, 42, 0.94)',
            px: 1.2,
            py: 0.8,
            display: 'flex',
            alignItems: 'center',
            gap: 1.2,
            minHeight: 64,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ color: '#f8fafc', fontWeight: 900, fontSize: '1rem', lineHeight: 1.1 }}>
              {selected.shortLabel || `Ải ${selected.id + 1}`}
            </Typography>
            <Typography variant="caption" sx={{ color: '#fef08a', fontWeight: 800 }}>
              Sao {totalStars}/{nodes.length * 3}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#fde047', fontWeight: 800, fontSize: '0.8rem' }}>
            {isFirstClear ? (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
                  <GoldIcon sx={{ fontSize: 16 }} />
                  {stagePayout.gold}
                </Box>
                {stagePayout.gems > 0 && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3, color: '#7dd3fc' }}>
                    <DiamondIcon sx={{ fontSize: 16 }} />
                    {stagePayout.gems}
                  </Box>
                )}
              </>
            ) : (
              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800 }}>Đánh lại</Typography>
            )}
          </Box>
          <Box sx={{ display: 'flex', gap: 0.6, flex: 1, minWidth: 0 }}>
            {(CAMPAIGN_STAGES[selected.id] ? stageEncounter(CAMPAIGN_STAGES[selected.id]) : selected.team || []).filter((enemy) => Boolean(resolveBeastModelUrl(enemy.speciesId))).map((enemy, idx) => {
              const sp = BEAST_CATALOG[enemy.speciesId];
              return (
                <Box key={idx} title={enemy.name} aria-label={enemy.name} sx={{ width: 44, height: 44, borderRadius: 1.5, overflow: 'hidden', bgcolor: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <MythicBeastVisual
                    speciesId={enemy.speciesId}
                    element={sp?.element || 'fire'}
                    stage={(sp?.stage || 1) as 1 | 2 | 3}
                    rarity={sp?.rarity}
                    size={44}
                  />
                </Box>
              );
            })}
          </Box>

          {/* Primary CTA: Launch Combat with Stamina check */}
          {(() => {
            const staminaCost = resolveStaminaCost('pve', selected.kind);
            const handleLaunchBattle = () => {
              const current = beastInventoryService.getResources().stamina ?? MAX_STAMINA;
              if (current < staminaCost) {
                setStaminaError(`Thiếu thể lực: cần ${staminaCost}, còn ${current}.`);
                setStaminaDialogOpen(true);
                return;
              }
              onStartStage?.(selected.id);
            };

            return (
              <>
              <Button
                variant="contained"
                disabled={!isUnlocked}
                onClick={handleLaunchBattle}
                startIcon={isUnlocked ? <BoltIcon sx={{ fontSize: 18 }} /> : undefined}
                sx={{
                  minHeight: 46,
                  ml: 'auto',
                  flexShrink: 0,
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
                {isUnlocked ? `Chiến (${staminaCost} ⚡)` : `Vượt ải ${selected.id} trước`}
              </Button>
              {onOpenSanctuary && (
                <Button onClick={onOpenSanctuary} sx={{ color: '#e2e8f0', fontWeight: 800, textTransform: 'none' }}>
                  Sửa đội
                </Button>
              )}
              </>
            );
          })()}

          {/* Stamina Refill Dialog */}
          <Dialog open={staminaDialogOpen} onClose={() => setStaminaDialogOpen(false)} maxWidth="xs" fullWidth>
            <DialogTitle sx={{ textAlign: 'center', pb: 1, fontWeight: 800 }}>
              Hết thể lực
            </DialogTitle>
            <DialogContent sx={{ textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Còn <b>{userResources.stamina ?? MAX_STAMINA}/{MAX_STAMINA} ⚡</b>. Hồi 1 điểm mỗi 3 phút hoặc nạp ngay.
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
