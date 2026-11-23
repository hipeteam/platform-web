import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Box, Typography } from '@mui/material';
import type { PlayerBeast, SpiritRuneType } from '../types/beast.types';
import {
  BEAST_CATALOG,
  ELEMENT_CONFIG,
  getSpeciesObtainPaths,
} from '../services/beastCatalog';
import { CAMPAIGN_SPECIES_IDS } from '../data/campaignStages';
import { evolveGoldCost, evolveShardCost, starUpShardCost } from '../services/beastEconomy';
import {
  getExpNeededForLevel,
  MAX_BEAST_LEVEL,
  type UserResources,
} from '../services/beastInventoryService';
import { MythicBeastVisual } from './MythicBeastVisual';
import { evolutionLine, formSlides, scaledStats } from './beast-detail/beastDetailUtils';
import { BeastEvolutionStrip, BeastLoreDialog } from './beast-detail/BeastEvolutionStrip';
import { BeastStatsSkillsPanel } from './beast-detail/BeastStatsSkillsPanel';

export { evolutionLine, formSlides };

export interface BeastDetailPanelProps {
  beast: PlayerBeast;
  resources: UserResources;
  actionFeedback: string | null;
  prefersReducedMotion: boolean;
  onTrain: () => void;
  onStarUp: () => void;
  onFeed: () => void;
  onPet: () => void;
  onEvolve: () => void;
  onEquipRune: (rune: SpiritRuneType) => void;
  onForgeRune: (rune: SpiritRuneType) => void;
  unowned?: boolean;
}

export function BeastDetailPanel({
  beast,
  resources,
  actionFeedback,
  prefersReducedMotion,
  onTrain,
  onStarUp,
  onFeed,
  onPet,
  onEvolve,
  onEquipRune,
  onForgeRune,
  unowned: _unowned = false,
}: BeastDetailPanelProps) {
  void _unowned;
  const [forgeRune, setForgeRune] = useState<SpiritRuneType>(beast.equippedRune || 'fury');
  const slides = useMemo(() => formSlides(beast.speciesId), [beast.speciesId]);
  const [slideIndex, setSlideIndex] = useState(0);
  const portraitYaw = useRef(0);
  const drag = useRef<{ x: number; yaw: number; pointerId: number } | null>(null);
  const holdFacingTimerRef = useRef<number | null>(null);
  const [yawOffset, setYawOffset] = useState(0);
  const [holdFacing, setHoldFacing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [openLoreModal, setOpenLoreModal] = useState(false);

  useEffect(() => {
    return () => {
      if (holdFacingTimerRef.current !== null) {
        window.clearTimeout(holdFacingTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const liveStar = Math.min(5, Math.max(1, beast.stars));
    const live = slides.findIndex((slide) => slide.speciesId === beast.speciesId && slide.stars === liveStar);
    setSlideIndex(live >= 0 ? live : 0);
    portraitYaw.current = 0;
    setYawOffset(0);
    if (holdFacingTimerRef.current !== null) {
      window.clearTimeout(holdFacingTimerRef.current);
      holdFacingTimerRef.current = null;
    }
    setHoldFacing(false);
  }, [beast.instanceId, beast.speciesId, beast.stars, slides]);

  const slide = slides[Math.min(slideIndex, Math.max(0, slides.length - 1))] ?? {
    speciesId: beast.speciesId,
    stars: beast.stars,
    stage: 1 as const,
    level: beast.level,
  };
  const showingLive = slide.speciesId === beast.speciesId && slide.stars === beast.stars;

  useEffect(() => {
    portraitYaw.current = 0;
    setYawOffset(0);
    setHoldFacing(false);
  }, [slide.speciesId]);

  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
  const previewSpecies = BEAST_CATALOG[slide.speciesId] || species;
  const elemInfo = ELEMENT_CONFIG[species.element] || ELEMENT_CONFIG.fire;
  const stats = scaledStats(beast);
  const evolveReqLevel = species.evolveLevel || 16;
  const evolveGold = evolveGoldCost(evolveReqLevel);
  const evolveShards = evolveShardCost(species.rarity);
  const canEvolve =
    !!species.evolvesTo &&
    beast.level >= evolveReqLevel &&
    resources.gold >= evolveGold &&
    resources.shards >= evolveShards;
  const evoSpecies = species.evolvesTo ? BEAST_CATALOG[species.evolvesTo] : null;
  const starUpCost = starUpShardCost(beast.stars);
  const obtainPaths = getSpeciesObtainPaths(beast.speciesId, CAMPAIGN_SPECIES_IDS);
  const atLevelCap = beast.level >= MAX_BEAST_LEVEL;
  const xpNeed = getExpNeededForLevel(beast.level);
  const xpHave = beast.xp || 0;
  const xpPct = atLevelCap ? 100 : Math.min(100, Math.round((xpHave / xpNeed) * 100));

  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        height: '100%',
        p: { xs: 1, sm: 1.4 },
        borderRadius: 3,
        bgcolor: 'rgba(15, 23, 42, 0.85)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        position: 'relative',
        overflow: 'hidden',
        display: 'grid',
        gridTemplateRows: '72px minmax(180px, 1fr) 58px 56px minmax(185px, auto)',
        rowGap: '6px',
        alignContent: 'stretch',
      }}
    >
      <BeastEvolutionStrip
        beast={beast}
        species={species}
        xpHave={xpHave}
        xpNeed={xpNeed}
        xpPct={xpPct}
        atLevelCap={atLevelCap}
        onOpenLore={() => setOpenLoreModal(true)}
      />

      <Box sx={{ minWidth: 0, minHeight: 0, height: '100%', display: 'flex', overflow: 'hidden' }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={beast.instanceId}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{ width: '100%', height: '100%', minHeight: 0, display: 'flex' }}
          >
            <Box
              sx={{
                position: 'relative',
                width: '100%',
                height: '100%',
                minHeight: 0,
                borderRadius: 2,
                overflow: 'hidden',
                background: `radial-gradient(ellipse 48% 28% at 50% 78%, ${elemInfo.color}55 0%, transparent 72%), linear-gradient(180deg, rgba(2,6,23,0.15) 0%, rgba(2,6,23,0.45) 100%)`,
                touchAction: 'pan-y',
                cursor: dragging ? 'grabbing' : 'grab',
                userSelect: 'none',
              }}
              aria-label="Kéo để xoay; vuốt để đổi dạng."
              onPointerDown={(event) => {
                if (event.pointerType === 'mouse' && event.button !== 0) return;
                drag.current = { x: event.clientX, yaw: portraitYaw.current, pointerId: event.pointerId };
                setDragging(true);
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const session = drag.current;
                if (!session || session.pointerId !== event.pointerId) return;
                const next = session.yaw + (event.clientX - session.x) * 0.012;
                portraitYaw.current = next;
                setYawOffset(next);
              }}
              onPointerUp={(event) => {
                const session = drag.current;
                drag.current = null;
                setDragging(false);
                if (!session || session.pointerId !== event.pointerId) return;
                const delta = event.clientX - session.x;
                const formSwipe = 220;
                if (Math.abs(delta) >= formSwipe) {
                  portraitYaw.current = session.yaw;
                  setYawOffset(session.yaw);
                  if (delta <= -formSwipe) setSlideIndex((index) => Math.min(slides.length - 1, index + 1));
                  if (delta >= formSwipe) setSlideIndex((index) => Math.max(0, index - 1));
                  return;
                }
                if (Math.abs(delta) > 2) {
                  setHoldFacing(true);
                  if (holdFacingTimerRef.current !== null) {
                    window.clearTimeout(holdFacingTimerRef.current);
                  }
                  holdFacingTimerRef.current = window.setTimeout(() => {
                    holdFacingTimerRef.current = null;
                    setHoldFacing(false);
                  }, 3000);
                }
              }}
              onPointerCancel={() => {
                drag.current = null;
                setDragging(false);
              }}
              onLostPointerCapture={() => {
                drag.current = null;
                setDragging(false);
              }}
            >
              <MythicBeastVisual
                speciesId={previewSpecies.id}
                element={previewSpecies.element}
                stage={showingLive ? species.stage : slide.stage}
                level={showingLive ? beast.level : slide.level}
                rarity={previewSpecies.rarity}
                isShiny={showingLive ? beast.isShiny : false}
                variant={showingLive ? beast.variant : 'normal'}
                size={480}
                fill
                yawOffset={yawOffset}
                holdFacing={holdFacing}
              />
              {!showingLive && (
                <Typography
                  variant="caption"
                  sx={{
                    position: 'absolute',
                    left: 8,
                    right: 8,
                    bottom: 6,
                    textAlign: 'center',
                    color: '#fde68a',
                    fontWeight: 800,
                    px: 1,
                    py: 0.3,
                    borderRadius: 999,
                    bgcolor: 'rgba(8,12,20,0.82)',
                  }}
                >
                  Xem trước · {previewSpecies.name} · {slide.stars} sao
                </Typography>
              )}
            </Box>
          </motion.div>
        </AnimatePresence>
      </Box>

      <BeastStatsSkillsPanel
        beast={beast}
        species={species}
        evoSpecies={evoSpecies}
        stats={stats}
        resources={resources}
        starUpCost={starUpCost}
        evolveReqLevel={evolveReqLevel}
        evolveGold={evolveGold}
        evolveShards={evolveShards}
        canEvolve={canEvolve}
        forgeRune={forgeRune}
        actionFeedback={actionFeedback}
        onSelectForgeRune={setForgeRune}
        onTrain={onTrain}
        onFeed={onFeed}
        onPet={onPet}
        onStarUp={onStarUp}
        onEvolve={onEvolve}
        onEquipRune={onEquipRune}
        onForgeRune={onForgeRune}
      />

      <BeastLoreDialog
        open={openLoreModal}
        onClose={() => setOpenLoreModal(false)}
        species={species}
        evoSpecies={evoSpecies}
        evolveReqLevel={evolveReqLevel}
        obtainPaths={obtainPaths}
      />
    </Box>
  );
}
