import { useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  IconButton,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Close as CloseIcon,
  AutoAwesome as SparkleIcon,
  Diamond as DiamondIcon,
  Storefront as ShopIcon,
  AccountBalance as RelicIcon,
} from '@mui/icons-material';
import type { GachaPullResult } from '../types/beast.types';
import {
  beastInventoryService,
  type CosmeticPullResult,
  type UserResources,
} from '../services/beastInventoryService';
import { getLiveOpsFeature } from '../services/liveOpsCalendar';
import { getTopWinSpecies } from '../services/beastTelemetry';
import { GACHA_PALETTE } from './gacha/gachaPalette';
import { detectPrefersReducedMotion, resolveRevealDurationMs } from './gacha/gachaUtils';
import { GachaRevealStage } from './gacha/GachaRevealStage';
import { GachaRatesHistoryPanel, GachaRelicsPanel } from './gacha/GachaRatesHistoryPanel';

export interface BeastGachaModalProps {
  open: boolean;
  onClose?: () => void;
  resources: UserResources;
  onResourcesUpdated: () => void;
  fullScreenMode?: boolean;
}

export const BeastGachaModal: React.FC<BeastGachaModalProps> = ({
  open,
  onClose,
  resources,
  onResourcesUpdated,
  fullScreenMode = false,
}) => {
  const [activeTab, setActiveTab] = useState<'summon' | 'relics' | 'shop'>('summon');
  const [pullResults, setPullResults] = useState<GachaPullResult[] | null>(null);
  const [relicResults, setRelicResults] = useState<CosmeticPullResult[] | null>(null);
  const [isRevealing, setIsRevealing] = useState(false);
  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [pullFeedback, setPullFeedback] = useState<string | null>(null);
  const [equipFeedback, setEquipFeedback] = useState<string | null>(null);
  const [, setCosmeticTick] = useState(0);
  const revealTimerRef = useRef<number | null>(null);

  const clearPendingReveal = () => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!open && !fullScreenMode) {
      clearPendingReveal();
      setIsRevealing(false);
    }
  }, [open, fullScreenMode]);

  useEffect(() => {
    return () => {
      clearPendingReveal();
    };
  }, []);

  const pityCount = beastInventoryService.getPity();
  const liveOps = getLiveOpsFeature();
  const topWins = getTopWinSpecies(3);
  const ownedSpeciesIds = new Set(beastInventoryService.getBeasts().map((beast) => beast.speciesId));
  const unlockedPedestals = new Set(beastInventoryService.getUnlockedPedestals?.() ?? ['stone_moss']);
  const unlockedArenas = new Set(beastInventoryService.getUnlockedArenas?.() ?? ['meadow_glade']);
  const unlockedBiomes = new Set(beastInventoryService.getUnlockedBiomes?.() ?? ['forest']);
  const biomeLevels = beastInventoryService.getBiomeLevels?.() ?? {
    forest: 1,
    volcano: 1,
    ocean: 1,
    thunder: 1,
    aurora: 1,
    celestial: 1,
  };
  const equippedPedestal = beastInventoryService.getEquippedPedestal?.() ?? 'stone_moss';
  const equippedArena = beastInventoryService.getEquippedArena?.() ?? 'meadow_glade';

  const handlePull = (count: 1 | 10) => {
    clearPendingReveal();
    setPullResults(null);
    setPullFeedback(null);

    const res = beastInventoryService.pullGacha(count);
    if (!res.success) {
      setPullFeedback(res.message);
      setIsRevealing(false);
      return;
    }

    const duration = resolveRevealDurationMs(900, detectPrefersReducedMotion());
    if (duration === 0) {
      setPullResults(res.pulls);
      setIsRevealing(false);
      onResourcesUpdated();
      return;
    }

    setIsRevealing(true);
    revealTimerRef.current = window.setTimeout(() => {
      revealTimerRef.current = null;
      setPullResults(res.pulls);
      setIsRevealing(false);
      onResourcesUpdated();
    }, duration);
  };

  const handlePullRelics = (count: 1 | 10) => {
    clearPendingReveal();
    setRelicResults(null);
    setPullFeedback(null);
    setEquipFeedback(null);

    const res = beastInventoryService.pullCosmeticGacha(count);
    if (!res.success) {
      setPullFeedback(res.message);
      setIsRevealing(false);
      return;
    }

    const duration = resolveRevealDurationMs(750, detectPrefersReducedMotion());
    if (duration === 0) {
      setRelicResults(res.pulls);
      setIsRevealing(false);
      setCosmeticTick((t) => t + 1);
      onResourcesUpdated();
      return;
    }

    setIsRevealing(true);
    revealTimerRef.current = window.setTimeout(() => {
      revealTimerRef.current = null;
      setRelicResults(res.pulls);
      setIsRevealing(false);
      setCosmeticTick((t) => t + 1);
      onResourcesUpdated();
    }, duration);
  };

  const handleBuyFromShop = (speciesId: string) => {
    const res = beastInventoryService.buyFromShardShop(speciesId);
    setShopFeedback(res.message);
    if (res.success) {
      onResourcesUpdated();
    }
  };

  const handleClose = () => {
    clearPendingReveal();
    setIsRevealing(false);
    onClose?.();
  };

  const modalContent = (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Tabs
          value={activeTab}
          onChange={(_, val) => {
            setActiveTab(val);
            setPullFeedback(null);
            setEquipFeedback(null);
          }}
          sx={{
            '& .MuiTab-root': { color: GACHA_PALETTE.textMuted, fontWeight: 900, minHeight: 40, textTransform: 'none', fontSize: '0.8rem' },
            '& .Mui-selected': { color: GACHA_PALETTE.cyan },
            '& .MuiTabs-indicator': { bgcolor: GACHA_PALETTE.cyan },
          }}
        >
          <Tab icon={<SparkleIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Linh Thú" aria-label="Triệu hồi" value="summon" />
          <Tab icon={<RelicIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Bục · Sàn · Chuồng" aria-label="Quay kiến trúc" value="relics" />
          <Tab icon={<ShopIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Đổi Mảnh" aria-label="Đổi thú" value="shop" />
        </Tabs>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, bgcolor: GACHA_PALETTE.subtleSurface, px: 1.2, py: 0.4, borderRadius: 2 }}>
            <DiamondIcon sx={{ color: GACHA_PALETTE.cyan, fontSize: 18 }} />
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: GACHA_PALETTE.cyan }}>
              {resources.gems}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, bgcolor: GACHA_PALETTE.subtleSurface, px: 1.2, py: 0.4, borderRadius: 2 }}>
            <Typography variant="caption" sx={{ color: GACHA_PALETTE.gold, fontWeight: 900 }}>
              {resources.shards}
            </Typography>
          </Box>
          {!fullScreenMode && onClose && (
            <IconButton onClick={handleClose} size="small" aria-label="Đóng triệu hồi" sx={{ color: GACHA_PALETTE.textMuted }}>
              <CloseIcon />
            </IconButton>
          )}
        </Box>
      </Box>

      {activeTab === 'summon' && (
        <GachaRevealStage
          liveOpsTitle={liveOps.title}
          liveOpsSpeciesIds={liveOps.speciesIds}
          topWinSpeciesIds={topWins.map((row) => row.speciesId)}
          pityCount={pityCount}
          gems={resources.gems}
          isRevealing={isRevealing}
          pullResults={pullResults}
          pullFeedback={pullFeedback}
          onPull={handlePull}
        />
      )}

      {activeTab === 'relics' && (
        <GachaRelicsPanel
          gems={resources.gems}
          isRevealing={isRevealing}
          relicResults={relicResults}
          equipFeedback={equipFeedback}
          unlockedPedestals={unlockedPedestals}
          unlockedArenas={unlockedArenas}
          unlockedBiomes={unlockedBiomes}
          biomeLevels={biomeLevels}
          equippedPedestal={equippedPedestal}
          equippedArena={equippedArena}
          onPullRelics={handlePullRelics}
          onEquipPedestal={(pId) => {
            const r = beastInventoryService.equipPedestal(pId);
            setEquipFeedback(r.message);
            setCosmeticTick((t) => t + 1);
            onResourcesUpdated();
          }}
          onEquipArena={(aId) => {
            const r = beastInventoryService.equipArena(aId);
            setEquipFeedback(r.message);
            setCosmeticTick((t) => t + 1);
            onResourcesUpdated();
          }}
        />
      )}

      {activeTab === 'shop' && (
        <GachaRatesHistoryPanel
          shards={resources.shards}
          ownedSpeciesIds={ownedSpeciesIds}
          shopFeedback={shopFeedback}
          onBuyFromShop={handleBuyFromShop}
        />
      )}
    </>
  );

  if (fullScreenMode) {
    return (
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          p: { xs: 1.5, sm: 2.5 },
          bgcolor: GACHA_PALETTE.fullScreenBg,
          color: GACHA_PALETTE.textPrimary,
          borderRadius: 2.5,
          border: `1px solid ${GACHA_PALETTE.cyanBorder}`,
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        }}
      >
        {modalContent}
      </Box>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: GACHA_PALETTE.modalBg,
          color: GACHA_PALETTE.textPrimary,
          border: `1px solid ${GACHA_PALETTE.cyanModalBorder}`,
          borderRadius: 3,
          boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 40px rgba(56, 189, 248, 0.2)',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.12) 0%, transparent 60%)',
          minHeight: 540,
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>{modalContent}</DialogContent>
    </Dialog>
  );
};
