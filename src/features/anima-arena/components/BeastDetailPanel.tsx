import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Tooltip,
  Typography,
} from '@mui/material';
import { Star as StarIcon, AutoStories as BookIcon, Close as CloseIcon } from '@mui/icons-material';
import type { BeastSkill, PlayerBeast, SpiritRuneType } from '../types/beast.types';
import {
  BEAST_CATALOG,
  ELEMENT_CONFIG,
  GROUP_CONFIG,
  RARITY_CONFIG,
  ROLE_CONFIG,
  getSpeciesObtainPaths,
} from '../services/beastCatalog';
import { CAMPAIGN_SPECIES_IDS } from '../data/campaignStages';
import { speciesLore } from '../services/beastDex';
import { getRecommendedPosition, getDetailedPassiveInfo } from '../services/tacticalPositionEvaluator';
import { resolveBeastModelUrl } from '../services/beastModelCatalog';
import { evolveGoldCost, evolveShardCost, starUpShardCost, FORGE_RUNE_COST } from '../services/beastEconomy';
import {
  getExpNeededForLevel,
  MAX_BEAST_LEVEL,
  SPIRIT_RUNE_CONFIG,
  type UserResources,
} from '../services/beastInventoryService';
import { MythicBeastVisual } from './MythicBeastVisual';

const OBTAIN_LABEL: Record<string, string> = {
  gacha: 'Triệu',
  shard: 'Mảnh',
  campaign: 'Ải',
};

const STAT_ROWS: { key: 'hp' | 'atk' | 'def' | 'spd'; icon: string; label: string; hint: string }[] = [
  { key: 'hp', icon: '❤️', label: 'Máu', hint: 'Hết HP: ngất, mất lượt.' },
  { key: 'atk', icon: '⚔️', label: 'Đánh', hint: 'Tăng sát thương kỹ năng.' },
  { key: 'def', icon: '🛡️', label: 'Giáp', hint: 'Giáp giảm sát thương nhận vào.' },
  { key: 'spd', icon: '💨', label: 'Tốc', hint: 'Quyết định thứ tự hành động.' },
];

function skillMark(skill: BeastSkill): { icon: string; label: string; hint: string } {
  switch (skill.effectType) {
    case 'burn':
      return { icon: '🔥', label: 'Thiêu', hint: 'Có thể thiêu đốt.' };
    case 'freeze':
      return { icon: '❄️', label: 'Đóng băng', hint: 'Có thể đóng băng.' };
    case 'stun':
      return { icon: '💫', label: 'Choáng', hint: 'Có thể làm choáng.' };
    case 'barrier':
      return { icon: '🛡️', label: 'Khiên', hint: 'Tạo khiên hấp thụ sát thương.' };
    case 'def_break':
      return { icon: '💔', label: 'Phá giáp', hint: 'Làm giảm giáp.' };
    case 'atk_up':
      return { icon: '⚔️', label: 'Tăng đánh', hint: 'Tăng sức đánh.' };
    case 'lifesteal':
      return { icon: '🩸', label: 'Hút máu', hint: 'Hút một phần sát thương thành máu.' };
    case 'cleanse':
      return { icon: '💧', label: 'Gột', hint: 'Gột hiệu ứng xấu.' };
    case 'taunt':
      return { icon: '📣', label: 'Khiêu khích', hint: 'Kéo đòn về phía mình.' };
    case 'mark':
      return { icon: '◎', label: 'Dấu ấn', hint: 'Đánh dấu, đòn sau nặng hơn.' };
    case 'counter':
      return { icon: '↩️', label: 'Phản đòn', hint: 'Phản lại một phần sát thương.' };
    default:
      break;
  }
  if (skill.healTarget || skill.healPercent) return { icon: '💚', label: 'Hồi máu', hint: 'Hồi máu cho đồng đội.' };
  if (skill.barrierPercent) return { icon: '🛡️', label: 'Khiên', hint: 'Tạo khiên hấp thụ sát thương.' };
  if (skill.power > 0 && skill.targeting === 'all_enemies') {
    return { icon: '💥', label: 'Cả hàng', hint: 'Trúng mọi địch còn sống.' };
  }
  if (skill.power === 0) return { icon: '✨', label: 'Hiệu ứng', hint: 'Không gây sát thương. Gắn hiệu ứng.' };
  if (skill.energyCost === 0) return { icon: '🐾', label: 'Đòn thường', hint: 'Đòn đánh thường, hồi năng lượng.' };
  return { icon: '✴️', label: 'Đòn đơn', hint: 'Hàng trước chặn đòn, trừ Xạ Thủ/Sát Thủ.' };
}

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

function costButtonSx(accent: string, filled = false) {
  return {
    minWidth: 0,
    width: '100%',
    height: '100%',
    px: 0.4,
    py: 0,
    bgcolor: filled ? accent : 'rgba(8,12,20,0.72)',
    border: '1px solid',
    borderColor: filled ? accent : `${accent}66`,
    color: filled ? '#082f49' : '#f8fafc',
    fontWeight: 800,
    textTransform: 'none',
    borderRadius: 1.5,
    lineHeight: 1.1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0.3,
    boxShadow: 'none',
    '&:hover': { bgcolor: filled ? accent : 'rgba(15,23,42,0.92)', boxShadow: 'none' },
    '&.Mui-disabled': { color: '#64748b', borderColor: 'rgba(148,163,184,0.25)', bgcolor: 'rgba(8,12,20,0.45)' },
  } as const;
}

function GoldMark() {
  return (
    <Box component="svg" viewBox="0 0 16 16" aria-hidden sx={{ width: 16, height: 16, flexShrink: 0, display: 'block' }}>
      <circle cx="8" cy="8" r="7" fill="#fde047" stroke="#a16207" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="4.2" fill="none" stroke="#a16207" strokeWidth="1.2" />
    </Box>
  );
}

function BaitMark() {
  return (
    <Box component="svg" viewBox="0 0 16 16" aria-hidden sx={{ width: 16, height: 16, flexShrink: 0, display: 'block' }}>
      <path d="M3 10.5c0-3 2.2-6.2 5-7.2 2.8 1 5 4.2 5 7.2a5 5 0 0 1-10 0Z" fill="#fb7185" stroke="#9f1239" strokeWidth="1.2" />
      <path d="M8 3.2c.2-1.4 1.2-2 1.2-2" fill="none" stroke="#65a30d" strokeWidth="1.3" strokeLinecap="round" />
    </Box>
  );
}

function HeartMark() {
  return (
    <Box component="svg" viewBox="0 0 16 16" aria-hidden sx={{ width: 16, height: 16, flexShrink: 0, display: 'block' }}>
      <path d="M8 13.2 3.2 8.4a2.6 2.6 0 0 1 3.7-3.7L8 5.8l1.1-1.1a2.6 2.6 0 0 1 3.7 3.7L8 13.2Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="1.1" />
    </Box>
  );
}

function ShardMark() {
  return (
    <Box component="svg" viewBox="0 0 16 16" aria-hidden sx={{ width: 16, height: 16, flexShrink: 0, display: 'block' }}>
      <path d="M8 1.5 13.5 6 8 14.5 2.5 6 8 1.5Z" fill="#c084fc" stroke="#6b21a8" strokeWidth="1.2" />
    </Box>
  );
}

const COST_MARK = {
  gold: { icon: <GoldMark />, unit: 'vàng' },
  bait: { icon: <BaitMark />, unit: 'mồi' },
  shard: { icon: <ShardMark />, unit: 'mảnh' },
} as const;

function CostLine({ kind, amount }: { kind: keyof typeof COST_MARK; amount: number }) {
  const mark = COST_MARK[kind];
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '4px',
        fontSize: '0.78rem',
        fontWeight: 900,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      {mark.icon}
      {amount.toLocaleString('vi-VN')}
      <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        {mark.unit}
      </Box>
    </Box>
  );
}

function starAppearance(stars: number): { stage: 1 | 2 | 3; level: number } {
  if (stars >= 5) return { stage: 3, level: 16 };
  if (stars >= 4) return { stage: 2, level: 12 };
  if (stars >= 3) return { stage: 2, level: 8 };
  if (stars >= 2) return { stage: 1, level: 6 };
  return { stage: 1, level: 1 };
}

export function evolutionLine(speciesId: string): string[] {
  const previous = new Map<string, string>();
  for (const entry of Object.values(BEAST_CATALOG)) {
    if (entry.evolvesTo) previous.set(entry.evolvesTo, entry.id);
  }
  let root = speciesId;
  const guard = new Set<string>();
  while (previous.has(root) && !guard.has(root)) {
    guard.add(root);
    root = previous.get(root) || root;
  }
  const line = [root];
  const seen = new Set(line);
  let cursor = BEAST_CATALOG[root];
  while (cursor?.evolvesTo && !seen.has(cursor.evolvesTo)) {
    seen.add(cursor.evolvesTo);
    line.push(cursor.evolvesTo);
    cursor = BEAST_CATALOG[cursor.evolvesTo];
  }
  return line;
}

export function formSlides(speciesId: string) {
  return evolutionLine(speciesId).filter((id) => resolveBeastModelUrl(id) !== null).flatMap((id) =>
    [1, 2, 3, 4, 5].map((stars) => ({ speciesId: id, stars, ...starAppearance(stars) })),
  );
}

function scaledStats(beast: PlayerBeast) {
  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
  const lv = 1 + (beast.level - 1) * 0.04;
  const st = 1 + (beast.stars - 1) * 0.15;
  const bondMult = 1 + (beast.bond / 100) * 0.10;
  const shinyMult = beast.isShiny || (beast.variant && beast.variant !== 'normal') ? 1.15 : 1;
  const rune = beast.equippedRune;
  return {
    hp: Math.round(species.baseStats.hp * lv * st * bondMult * shinyMult * (rune === 'vitality' ? 1.25 : 1)),
    atk: Math.round(
      species.baseStats.atk * lv * st * bondMult * shinyMult * (rune === 'fury' ? 1.25 : rune === 'vampire' ? 1.1 : 1),
    ),
    def: Math.round(species.baseStats.def * lv * st * bondMult * shinyMult * (rune === 'vitality' ? 1.15 : 1)),
    spd: Math.round((species.baseStats.spd + beast.level * 2 + (rune === 'swift' ? 22 : 0)) * (beast.isShiny ? 1.05 : 1)),
  };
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
  const [forgeRune, setForgeRune] = useState<SpiritRuneType>(beast.equippedRune || 'fury');
  const slides = useMemo(() => formSlides(beast.speciesId), [beast.speciesId]);
  const [slideIndex, setSlideIndex] = useState(0);
  const portraitYaw = useRef(0);
  const drag = useRef<{ x: number; yaw: number; pointerId: number } | null>(null);
  const holdFacingTimerRef = useRef<number | null>(null);
  const [yawOffset, setYawOffset] = useState(0);
  const [holdFacing, setHoldFacing] = useState(false);
  const [dragging, setDragging] = useState(false);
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
  const groupInfo = GROUP_CONFIG[species.group] || GROUP_CONFIG.beast;
  const roleInfo = ROLE_CONFIG[species.role] || ROLE_CONFIG.fighter;
  const elemInfo = ELEMENT_CONFIG[species.element] || ELEMENT_CONFIG.fire;
  const rarityInfo = RARITY_CONFIG[species.rarity] || RARITY_CONFIG.Rare;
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
  const [openLoreModal, setOpenLoreModal] = useState(false);
  const recPos = getRecommendedPosition(species);
  const detailedPassive = getDetailedPassiveInfo(species);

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
      <Box
        sx={{
          minWidth: 0,
          minHeight: 0,
          overflow: 'hidden',
          display: 'grid',
          gridTemplateRows: '22px 18px 20px',
          rowGap: '6px',
          alignItems: 'center',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, minWidth: 0 }}>
            <Typography fontWeight={900} noWrap sx={{ color: '#f8fafc', fontSize: '1.05rem', lineHeight: '22px' }}>
              {beast.nickname}
            </Typography>
            <Button
              size="small"
              variant="outlined"
              startIcon={<BookIcon sx={{ fontSize: '0.85rem !important' }} />}
              onClick={() => setOpenLoreModal(true)}
              sx={{
                py: 0.1,
                px: 0.8,
                fontSize: '0.66rem',
                fontWeight: 800,
                color: '#cbd5e1',
                borderColor: 'rgba(255,255,255,0.2)',
                borderRadius: 1.5,
                textTransform: 'none',
                height: 22,
                minWidth: 0,
                '&:hover': { borderColor: '#38bdf8', color: '#38bdf8' },
              }}
            >
              Tiểu sử
            </Button>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.2, flexShrink: 0 }} aria-label={`${rarityInfo.label}, ${beast.stars} sao`}>
            {[1, 2, 3, 4, 5].map((s) => (
              <StarIcon key={s} sx={{ fontSize: 16, color: s <= beast.stars ? rarityInfo.color : 'rgba(255,255,255,0.15)' }} />
            ))}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap' }}>
          <Typography component="span" noWrap sx={{ color: '#94a3b8', fontSize: '0.72rem', fontWeight: 700, lineHeight: '18px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {species.name} · {species.title}
          </Typography>
          <Box component="span" aria-hidden sx={{ color: '#475569', flexShrink: 0 }}>·</Box>
            <Box component="span" aria-label={elemInfo.label} sx={{ color: elemInfo.color, fontSize: '1rem', lineHeight: 1, flexShrink: 0 }}>{elemInfo.icon}</Box>
            <Typography component="span" sx={{ color: elemInfo.color, fontSize: '0.78rem', fontWeight: 800, flexShrink: 0 }}>{elemInfo.label}</Typography>
            <Box component="span" aria-hidden sx={{ color: '#475569', flexShrink: 0 }}>·</Box>
            <Box component="span" aria-hidden sx={{ fontSize: '0.9rem', lineHeight: 1, flexShrink: 0 }}>{roleInfo.icon}</Box>
            <Typography component="span" sx={{ color: '#cbd5e1', fontSize: '0.78rem', fontWeight: 700, flexShrink: 0 }}>{roleInfo.label}</Typography>
            {species.group !== 'beast' && (
              <>
                <Box component="span" aria-hidden sx={{ color: '#475569', flexShrink: 0 }}>·</Box>
                <Typography component="span" sx={{ color: groupInfo.color, fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap' }}>{groupInfo.icon} {groupInfo.label}</Typography>
              </>
            )}
            {beast.variant && beast.variant !== 'normal' && (
              <Typography component="span" sx={{ color: '#fde047', fontSize: '0.72rem', fontWeight: 800 }}>{beast.variant}</Typography>
            )}
          </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, minWidth: 0, overflow: 'hidden' }}>
        <Typography sx={{ color: '#38bdf8', fontWeight: 900, fontSize: '0.95rem', lineHeight: 1, flexShrink: 0 }}>
          Lv.{beast.level}
        </Typography>
        <LinearProgress
          variant="determinate"
          value={xpPct}
          aria-label={atLevelCap ? `Đã đạt cấp ${MAX_BEAST_LEVEL}` : `Kinh nghiệm ${xpHave} trên ${xpNeed}`}
          aria-valuenow={atLevelCap ? xpNeed : xpHave}
          aria-valuemin={0}
          aria-valuemax={xpNeed}
          sx={{
            flex: 1,
            height: 10,
            borderRadius: 99,
            bgcolor: 'rgba(255,255,255,0.1)',
            '& .MuiLinearProgress-bar': { bgcolor: '#38bdf8', borderRadius: 99 },
          }}
        />
        <Typography sx={{ color: '#e2e8f0', fontWeight: 800, fontSize: '0.68rem', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
          {atLevelCap ? `Cấp ${MAX_BEAST_LEVEL}` : `${xpHave} / ${xpNeed}`}
        </Typography>
        </Box>
      </Box>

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

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            height: '100%',
            minHeight: 0,
            borderRadius: 1.5,
            overflow: 'hidden',
            bgcolor: 'rgba(8,12,20,0.72)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {STAT_ROWS.map((row, index) => (
            <Tooltip key={row.key} title={row.hint} arrow>
              <Box
                component="span"
                tabIndex={0}
                aria-label={`${row.label} ${stats[row.key]}. ${row.hint}`}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.2,
                  height: '100%',
                  borderLeft: index === 0 ? 'none' : '1px solid rgba(255,255,255,0.08)',
                  cursor: 'help',
                }}
              >
                <Typography component="span" sx={{ color: '#94a3b8', fontSize: '0.68rem', fontWeight: 800, lineHeight: 1 }}>
                  <Box component="span" aria-hidden sx={{ mr: 0.4 }}>{row.icon}</Box>
                  {row.label}
                </Typography>
                <Typography component="span" sx={{ color: '#f8fafc', fontSize: '1.15rem', fontWeight: 900, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                  {stats[row.key]}
                </Typography>
              </Box>
            </Tooltip>
          ))}
        </Box>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                  gap: 0.5,
                  height: '100%',
                  minHeight: 0,
                }}
              >
                <Tooltip title={`Đang có ${resources.gold.toLocaleString('vi-VN')} vàng.`} arrow>
                  <Button fullWidth size="small" variant="contained" onClick={onTrain} aria-label={`Cấp cộng 1, ${beast.level * 120} vàng`} sx={costButtonSx('#38bdf8', true)}>
                    Cấp +1
                    <CostLine kind="gold" amount={beast.level * 120} />
                  </Button>
                </Tooltip>
                <Tooltip title={`Còn ${resources.foodBait} mồi.`} arrow>
                  <Box component="span" sx={{ display: 'flex', minWidth: 0, height: '100%' }}>
                    <Button fullWidth size="small" variant="contained" onClick={onFeed} disabled={resources.foodBait < 1} aria-label="Cho ăn, 1 mồi" sx={costButtonSx('#fb7185')}>
                      Cho ăn
                      <CostLine kind="bait" amount={1} />
                    </Button>
                  </Box>
                </Tooltip>
                <Button size="small" variant="contained" onClick={onPet} aria-label="Vuốt ve" sx={costButtonSx('#f9a8d4')}>
                  Vuốt ve
                  <HeartMark />
                </Button>
                <Tooltip title={beast.stars >= 5 ? 'Đã đủ 5 sao.' : `Đang có ${resources.shards} mảnh.`} arrow>
                  <Box component="span" sx={{ display: 'flex', minWidth: 0, height: '100%' }}>
                    <Button fullWidth size="small" variant="contained" onClick={onStarUp} disabled={beast.stars >= 5 || resources.shards < starUpCost} aria-label={`Tăng sao, ${starUpCost} mảnh`} sx={costButtonSx('#fde047')}>
                      Sao
                      <CostLine kind="shard" amount={starUpCost} />
                    </Button>
                  </Box>
                </Tooltip>
                <Tooltip title={species.evolvesTo ? (evoSpecies ? `${evoSpecies.name}. Cần cấp ${evolveReqLevel}. Đang có ${resources.gold.toLocaleString('vi-VN')} vàng và ${resources.shards} mảnh.` : `Cần cấp ${evolveReqLevel}.`) : 'Không còn tiến hóa.'} arrow>
                  <Box component="span" sx={{ display: 'flex', minWidth: 0, height: '100%' }}>
                    <Button fullWidth size="small" variant="contained" onClick={onEvolve} disabled={!species.evolvesTo || !canEvolve} aria-label={species.evolvesTo ? `Tiến hóa, ${evolveGold} vàng và ${evolveShards} mảnh` : 'Dạng hoàn chỉnh'} sx={costButtonSx('#7dd3fc')}>
                      Tiến hóa
                      {species.evolvesTo ? (
                        <Box component="span" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.45 }}>
                          <CostLine kind="gold" amount={evolveGold} />
                          <CostLine kind="shard" amount={evolveShards} />
                        </Box>
                      ) : (
                        <Box component="span" sx={{ visibility: 'hidden', height: 16 }}>
                          <CostLine kind="gold" amount={0} />
                        </Box>
                      )}
                    </Button>
                  </Box>
                </Tooltip>
              </Box>

      <Box
        sx={{
          minWidth: 0,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.8,
        }}
      >
        {/* Prominent Passive Trait Card */}
        <Box
          sx={{
            p: 0.8,
            borderRadius: 1.8,
            bgcolor: 'rgba(234, 179, 8, 0.08)',
            border: '1px solid rgba(234, 179, 8, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            gap: 0.3,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.6, flexWrap: 'wrap' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
              <Typography sx={{ color: '#facc15', fontWeight: 900, fontSize: '0.78rem', lineHeight: 1 }}>
                ⚡ NỘI TẠI · {species.passiveTrait.name}
              </Typography>
              <Chip
                size="small"
                label={recPos.recommendedRow === 'front' ? '🛡️ Khuyên Hàng Trước' : '🏹 Khuyên Hàng Sau'}
                sx={{
                  height: 18,
                  fontSize: '0.62rem',
                  fontWeight: 800,
                  bgcolor: recPos.recommendedRow === 'front' ? 'rgba(56, 189, 248, 0.2)' : 'rgba(192, 132, 252, 0.2)',
                  color: recPos.recommendedRow === 'front' ? '#38bdf8' : '#c084fc',
                  border: '1px solid',
                  borderColor: recPos.recommendedRow === 'front' ? 'rgba(56, 189, 248, 0.4)' : 'rgba(192, 132, 252, 0.4)',
                }}
              />
            </Box>
            {detailedPassive.trigger && (
              <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.62rem' }}>
                {detailedPassive.trigger}
              </Typography>
            )}
          </Box>
          <Typography variant="caption" sx={{ color: '#fef08a', fontSize: '0.72rem', lineHeight: 1.35, fontWeight: 600 }}>
            {detailedPassive.effect}
          </Typography>
          {detailedPassive.tacticalTip && (
            <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.65rem', fontStyle: 'italic', lineHeight: 1.2 }}>
              {detailedPassive.tacticalTip}
            </Typography>
          )}
        </Box>

        {/* 3 Active Skills Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 0.6, minHeight: 0 }}>
          {[0, 1, 2].map((slot) => {
            const skill = species.skills[slot];
            if (!skill) {
              return <Box key={`empty-skill-${slot}`} aria-hidden sx={{ height: 60, borderRadius: 1.5, border: '1px solid rgba(255,255,255,0.06)' }} />;
            }
            const mark = skillMark(skill);
            const skillElem = ELEMENT_CONFIG[skill.element] || elemInfo;
            return (
              <Tooltip key={skill.id} title={`${skillElem.label} · ${mark.label}. ${skill.description}`} arrow>
                <Box
                  tabIndex={0}
                  aria-label={`${skill.name}. ${mark.label}. ${skill.energyCost === 0 ? 'Hồi 1 năng lượng' : `${skill.energyCost} năng lượng`}. ${skill.description}`}
                  sx={{
                    minWidth: 0,
                    height: 58,
                    px: 0.7,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.7,
                    borderRadius: 1.5,
                    bgcolor: 'rgba(8,12,20,0.72)',
                    border: `1px solid ${skillElem.color}55`,
                    cursor: 'help',
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{
                      width: 34,
                      height: 34,
                      flexShrink: 0,
                      borderRadius: 1.2,
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '1.2rem',
                      bgcolor: `${skillElem.color}22`,
                      position: 'relative',
                    }}
                  >
                    {mark.icon}
                    <Box sx={{ position: 'absolute', right: -4, bottom: -4, minWidth: 16, height: 16, px: 0.3, borderRadius: 99, bgcolor: '#0f172a', color: '#fde047', fontSize: '0.62rem', fontWeight: 900, display: 'grid', placeItems: 'center', lineHeight: 1 }}>
                      {skill.energyCost === 0 ? '+1' : skill.energyCost}
                    </Box>
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ color: '#f8fafc', fontSize: '0.76rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {skill.name}
                    </Typography>
                    <Typography sx={{ color: skillElem.color, fontSize: '0.66rem', fontWeight: 800 }}>{mark.label}</Typography>
                  </Box>
                </Box>
              </Tooltip>
            );
          })}
        </Box>

        {/* Spirit Runes & Bond Bar */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0, minHeight: 0 }}>
          {(Object.keys(SPIRIT_RUNE_CONFIG) as SpiritRuneType[]).map((rKey) => {
            const rCfg = SPIRIT_RUNE_CONFIG[rKey];
            const isEquipped = beast.equippedRune === rKey;
            const stock = resources.runeStock?.[rKey] ?? 0;
            return (
              <Tooltip key={rKey} title={`${rCfg.label} · Còn ${stock}. Bấm để gắn.`} arrow>
                <Button
                  size="small"
                  aria-pressed={isEquipped}
                  aria-label={`${rCfg.label}, trong túi ${stock}${isEquipped ? ', đang gắn' : ''}`}
                  onClick={() => {
                    setForgeRune(rKey);
                    onEquipRune(rKey);
                  }}
                  sx={{
                    minWidth: 38,
                    width: 38,
                    height: 38,
                    p: 0,
                    borderRadius: '50%',
                    textTransform: 'none',
                    fontWeight: 900,
                    fontSize: '1rem',
                    lineHeight: 1,
                    bgcolor: isEquipped ? `${rCfg.color}33` : 'rgba(8,12,20,0.72)',
                    border: '2px solid',
                    borderColor: isEquipped ? rCfg.color : 'rgba(255,255,255,0.12)',
                    color: '#fff',
                    position: 'relative',
                  }}
                >
                  {rCfg.icon}
                  <Box component="span" sx={{ position: 'absolute', right: -4, bottom: -4, minWidth: 16, height: 16, px: 0.3, borderRadius: 99, bgcolor: '#0f172a', color: rCfg.color, fontSize: '0.62rem', fontWeight: 900, display: 'grid', placeItems: 'center' }}>
                    {stock}
                  </Box>
                </Button>
              </Tooltip>
            );
          })}
          <Tooltip title={`Rèn ${SPIRIT_RUNE_CONFIG[forgeRune].label}. Tốn ${FORGE_RUNE_COST.gold} vàng và ${FORGE_RUNE_COST.shards} mảnh.`} arrow>
            <Button
              size="small"
              onClick={() => onForgeRune(forgeRune)}
              aria-label={`Rèn ${SPIRIT_RUNE_CONFIG[forgeRune].label}, ${FORGE_RUNE_COST.gold} vàng và ${FORGE_RUNE_COST.shards} mảnh`}
              sx={{ minWidth: 0, height: 38, px: 0.7, py: 0, borderRadius: 1.5, textTransform: 'none', fontWeight: 800, fontSize: '0.68rem', color: '#fde68a', border: '1px solid rgba(253,230,138,0.35)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 0.2, lineHeight: 1.1, overflow: 'hidden' }}
            >
              Rèn
              <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                <CostLine kind="gold" amount={FORGE_RUNE_COST.gold} />
                <CostLine kind="shard" amount={FORGE_RUNE_COST.shards} />
              </Box>
            </Button>
          </Tooltip>
          <Box sx={{ flex: 1, minWidth: 72 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800, fontSize: '0.62rem' }}>Thân mật</Typography>
              <Typography variant="caption" sx={{ color: '#ef4444', fontWeight: 800, fontSize: '0.62rem' }}>{beast.bond}/100</Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={beast.bond}
              aria-label={`Thân mật ${beast.bond} trên 100`}
              sx={{
                height: 6,
                borderRadius: 1,
                bgcolor: 'rgba(255,255,255,0.08)',
                '& .MuiLinearProgress-bar': { bgcolor: '#ef4444' },
              }}
            />
          </Box>
        </Box>

        <Typography variant="caption" noWrap sx={{ height: 16, lineHeight: '16px', color: '#38bdf8', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {actionFeedback || '\u00a0'}
        </Typography>
      </Box>

      {/* Lore & Background Modal */}
      <Dialog
        open={openLoreModal}
        onClose={() => setOpenLoreModal(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            bgcolor: '#0f172a',
            border: `1.5px solid ${elemInfo.color}`,
            borderRadius: 3,
            p: 1.5,
            color: '#f8fafc',
            boxShadow: `0 0 30px ${elemInfo.color}33`,
          },
        }}
      >
        <DialogTitle sx={{ p: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h6" fontWeight={900} sx={{ color: elemInfo.color, fontSize: '1.05rem' }}>
              📖 {species.name} · {species.title}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setOpenLoreModal(false)} sx={{ color: '#94a3b8' }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip size="small" label={`${elemInfo.icon} ${elemInfo.label}`} sx={{ bgcolor: `${elemInfo.color}22`, color: elemInfo.color, fontWeight: 800, border: `1px solid ${elemInfo.color}55` }} />
            <Chip size="small" label={`${roleInfo.icon} ${roleInfo.label}`} sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: '#cbd5e1', fontWeight: 800 }} />
            <Chip size="small" label={rarityInfo.label} sx={{ bgcolor: `${rarityInfo.color}22`, color: rarityInfo.color, fontWeight: 800 }} />
          </Box>

          <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Typography variant="caption" sx={{ color: '#38bdf8', fontWeight: 900, display: 'block', mb: 0.5 }}>
              📜 Truyền Thuyết Cổ Xưa
            </Typography>
            <Typography variant="body2" sx={{ color: '#cbd5e1', fontSize: '0.82rem', lineHeight: 1.6 }}>
              {speciesLore(species)}
            </Typography>
          </Box>

          <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 900, display: 'block', mb: 0.5 }}>
              🗺️ Nguồn Gốc & Thu Thập
            </Typography>
            <Typography variant="body2" sx={{ color: '#cbd5e1', fontSize: '0.8rem' }}>
              Phương thức: <strong>{obtainPaths.map((p) => OBTAIN_LABEL[p] || p).join(', ') || 'Triệu hồi'}</strong>
              <br />
              Tiến hóa: {evoSpecies ? `Có thể tiến hóa thành ${evoSpecies.name} khi đạt Cấp ${evolveReqLevel}.` : 'Đã đạt dạng hoàn chỉnh tối thượng.'}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 1 }}>
          <Button onClick={() => setOpenLoreModal(false)} variant="contained" size="small" sx={{ bgcolor: elemInfo.color, color: '#000', fontWeight: 800, '&:hover': { bgcolor: elemInfo.color } }}>
            Đóng
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
