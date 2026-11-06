import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import {
  AutoMode as EvolveIcon,
  Favorite as PetIcon,
  Restaurant as FeedIcon,
  Star as StarIcon,
  Upgrade as UpgradeIcon,
} from '@mui/icons-material';
import type { PlayerBeast, SpiritRuneType } from '../types/beast.types';
import {
  BEAST_CATALOG,
  ELEMENT_CONFIG,
  GROUP_CONFIG,
  RARITY_CONFIG,
  ROLE_CONFIG,
  getSpeciesObtainPaths,
} from '../services/beastCatalog';
import { CAMPAIGN_SPECIES_IDS } from '../data/campaignStages';
import { evolveGoldCost, evolveShardCost, starUpShardCost, FORGE_RUNE_COST } from '../services/beastEconomy';
import {
  getExpNeededForLevel,
  SPIRIT_RUNE_CONFIG,
  type UserResources,
} from '../services/beastInventoryService';
import { MythicBeastVisual } from './MythicBeastVisual';

const OBTAIN_LABEL: Record<string, string> = {
  gacha: 'Gacha',
  shard: 'Mảnh',
  campaign: 'Ải',
};

type DetailTab = 'overview' | 'skills' | 'nurture';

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
}

function scaledStats(beast: PlayerBeast) {
  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
  const lv = 1 + (beast.level - 1) * 0.04;
  const st = 1 + (beast.stars - 1) * 0.15;
  const rune = beast.equippedRune;
  return {
    hp: Math.round(species.baseStats.hp * lv * st * (rune === 'vitality' ? 1.25 : 1)),
    atk: Math.round(
      species.baseStats.atk * lv * st * (rune === 'fury' ? 1.25 : rune === 'vampire' ? 1.1 : 1),
    ),
    def: Math.round(species.baseStats.def * lv * st * (rune === 'vitality' ? 1.15 : 1)),
    spd: species.baseStats.spd + beast.level * 2 + (rune === 'swift' ? 22 : 0),
  };
}

function skillTargetLabel(skill: { targeting?: string; healTarget?: string; power: number }): string {
  if (skill.healTarget === 'all_allies') return 'Đội';
  if (skill.healTarget === 'lowest_hp_ally') return 'Đồng đội yếu';
  if (skill.healTarget === 'self') return 'Bản thân';
  if (skill.targeting === 'all_enemies') return 'Cả hàng';
  if (skill.power === 0) return 'Trạng thái';
  return '1 địch';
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
}: BeastDetailPanelProps) {
  const [tab, setTab] = useState<DetailTab>('overview');
  const species = BEAST_CATALOG[beast.speciesId] || BEAST_CATALOG.ember_lizard;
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
  const xpNeed = getExpNeededForLevel(beast.level);
  const xpPct = Math.min(100, Math.round(((beast.xp || 0) / xpNeed) * 100));

  return (
    <Box
      sx={{
        p: { xs: 1.5, sm: 2.2 },
        borderRadius: 3,
        bgcolor: 'rgba(15, 23, 42, 0.85)',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" fontWeight={900} sx={{ color: '#f8fafc', lineHeight: 1.15 }}>
            {beast.nickname}
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 700, display: 'block', mt: 0.2 }}>
            {species.name} · {species.title}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mt: 0.7, flexWrap: 'wrap' }}>
            <Chip size="small" label={groupInfo.label} sx={{ bgcolor: `${groupInfo.color}22`, color: groupInfo.color, fontWeight: 800, fontSize: '0.68rem' }} />
            <Chip size="small" label={roleInfo.label} sx={{ bgcolor: `${roleInfo.color}22`, color: roleInfo.color, fontWeight: 800, fontSize: '0.68rem' }} />
            <Chip size="small" label={elemInfo.label} sx={{ bgcolor: elemInfo.color, color: '#000', fontWeight: 900, fontSize: '0.68rem' }} />
            <Chip size="small" label={rarityInfo.label} sx={{ bgcolor: 'rgba(255,255,255,0.08)', color: rarityInfo.color, fontWeight: 900, fontSize: '0.68rem' }} />
            {beast.variant && beast.variant !== 'normal' && (
              <Chip size="small" label={beast.variant} sx={{ bgcolor: '#fde047', color: '#000', fontWeight: 900 }} />
            )}
          </Box>
        </Box>
        <Box sx={{ textAlign: 'right', minWidth: 104 }}>
          <Typography variant="h6" fontWeight={900} sx={{ color: '#38bdf8', lineHeight: 1.1 }}>
            Lv.{beast.level}
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.62rem', fontWeight: 800 }}>
            {beast.xp || 0} / {xpNeed} EXP
          </Typography>
          <Box sx={{ width: 104, height: 4, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 1, overflow: 'hidden', mt: 0.25, ml: 'auto' }}>
            <Box sx={{ width: `${xpPct}%`, height: '100%', bgcolor: '#38bdf8' }} />
          </Box>
          <Box sx={{ display: 'flex', gap: 0.2, justifyContent: 'flex-end', mt: 0.35 }}>
            {[1, 2, 3, 4, 5].map((s) => (
              <StarIcon key={s} sx={{ fontSize: 16, color: s <= beast.stars ? '#eab308' : 'rgba(255,255,255,0.15)' }} />
            ))}
          </Box>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'center', my: 1.2 }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={beast.instanceId}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{ minHeight: 220, display: 'grid', placeItems: 'center' }}
          >
            <MythicBeastVisual
              speciesId={beast.speciesId}
              element={species.element}
              stage={species.stage}
              level={beast.level}
              rarity={species.rarity}
              isShiny={beast.isShiny}
              variant={beast.variant}
              size={220}
            />
          </motion.div>
        </AnimatePresence>
      </Box>

      <Tabs
        value={tab}
        onChange={(_, next: DetailTab) => setTab(next)}
        variant="fullWidth"
        sx={{
          minHeight: 36,
          mb: 1.4,
          '& .MuiTab-root': {
            minHeight: 36,
            py: 0,
            textTransform: 'none',
            fontWeight: 800,
            fontSize: '0.78rem',
            color: '#94a3b8',
          },
          '& .Mui-selected': { color: '#38bdf8' },
          '& .MuiTabs-indicator': { bgcolor: '#38bdf8', height: 2 },
        }}
      >
        <Tab label="Tổng quan" value="overview" />
        <Tab label="Chiêu" value="skills" />
        <Tab label="Nuôi" value="nurture" />
      </Tabs>

      {tab === 'overview' && (
        <Box>
          <Typography variant="body2" sx={{ color: '#cbd5e1', lineHeight: 1.45, mb: 1.2 }}>
            {species.description}
          </Typography>
          <Box sx={{ mb: 1.2, p: 1.1, borderRadius: 2, bgcolor: 'rgba(250,204,21,0.08)', border: '1px solid rgba(250,204,21,0.25)' }}>
            <Typography variant="caption" sx={{ color: '#fde68a', fontWeight: 800, display: 'block' }}>
              Nội tại · có hiệu lực trận
            </Typography>
            <Typography variant="body2" fontWeight={900} sx={{ color: '#f8fafc' }}>
              {species.passiveTrait.name}
            </Typography>
            <Typography variant="caption" sx={{ color: '#cbd5e1' }}>
              {species.passiveTrait.description}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.6, flexWrap: 'wrap', mb: 1.4 }}>
            {obtainPaths.map((path) => (
              <Chip key={path} size="small" label={OBTAIN_LABEL[path] || path} sx={{ height: 22, fontWeight: 800, fontSize: '0.65rem', bgcolor: 'rgba(255,255,255,0.06)', color: '#e2e8f0' }} />
            ))}
          </Box>
          <Grid container spacing={1} sx={{ mb: 1.5 }}>
            {[
              { k: 'HP', v: stats.hp, c: '#ef4444' },
              { k: 'ATK', v: stats.atk, c: '#f97316' },
              { k: 'DEF', v: stats.def, c: '#38bdf8' },
              { k: 'SPD', v: stats.spd, c: '#a855f7' },
            ].map((row) => (
              <Grid item xs={6} sm={3} key={row.k}>
                <Box sx={{ p: 1.1, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.06)' }}>
                  <Typography variant="caption" sx={{ color: row.c, fontWeight: 700 }}>
                    {row.k}
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={900} sx={{ color: '#f8fafc', mt: 0.15 }}>
                    {row.v}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
          {evoSpecies && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, mb: 1.5, p: 1, borderRadius: 2, bgcolor: 'rgba(56,189,248,0.08)' }}>
              <MythicBeastVisual
                speciesId={evoSpecies.id}
                element={evoSpecies.element}
                stage={evoSpecies.stage}
                rarity={evoSpecies.rarity}
                size={56}
              />
              <Box>
                <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800 }}>
                  Tiến hóa · Lv.{evolveReqLevel}
                </Typography>
                <Typography variant="body2" fontWeight={900} sx={{ color: '#f8fafc' }}>
                  {evoSpecies.name}
                </Typography>
              </Box>
            </Box>
          )}
          <Button
            variant="contained"
            startIcon={<UpgradeIcon />}
            onClick={onTrain}
            sx={{ bgcolor: '#38bdf8', color: '#000', fontWeight: 900, borderRadius: 2, '&:hover': { bgcolor: '#0284c7' } }}
          >
            Cấp +1 · {beast.level * 150} vàng
          </Button>
        </Box>
      )}

      {tab === 'skills' && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: 'rgba(250,204,21,0.08)', border: '1px solid rgba(250,204,21,0.28)' }}>
            <Typography variant="caption" fontWeight={900} sx={{ color: '#fde047', display: 'block' }}>
              Nội tại · {species.passiveTrait.name}
            </Typography>
            <Typography variant="body2" sx={{ color: '#e2e8f0', mt: 0.35, lineHeight: 1.4 }}>
              {species.passiveTrait.description}
            </Typography>
          </Box>
          {species.skills.map((skill) => {
            const skillElem = ELEMENT_CONFIG[skill.element] || elemInfo;
            return (
              <Box
                key={skill.id}
                sx={{ p: 1.2, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, alignItems: 'baseline' }}>
                  <Typography variant="body2" fontWeight={900} sx={{ color: '#f8fafc' }}>
                    {skill.name}
                  </Typography>
                  <Typography variant="caption" fontWeight={800} sx={{ color: '#fde047' }}>
                    {skill.energyCost === 0 ? '+1 NL' : `${skill.energyCost} NL`}
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{ color: skillElem.color, fontWeight: 800, display: 'block', mt: 0.2 }}>
                  {skillElem.label} · {skillTargetLabel(skill)}
                  {skill.power > 0 ? ` · lực ${skill.power}` : ''}
                </Typography>
                <Typography variant="body2" sx={{ color: '#cbd5e1', mt: 0.4, lineHeight: 1.4 }}>
                  {skill.description}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}

      {tab === 'nurture' && (
        <Box>
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800, display: 'block', mb: 0.8 }}>
            Lò rune · {FORGE_RUNE_COST.gold} vàng · {FORGE_RUNE_COST.shards} mảnh
          </Typography>
          <Grid container spacing={1} sx={{ mb: 1.6 }}>
            {(Object.keys(SPIRIT_RUNE_CONFIG) as SpiritRuneType[]).map((rKey) => {
              const rCfg = SPIRIT_RUNE_CONFIG[rKey];
              const isEquipped = beast.equippedRune === rKey;
              const stock = resources.runeStock?.[rKey] ?? 0;
              return (
                <Grid item xs={6} sm={3} key={rKey}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                    <Button
                      fullWidth
                      size="small"
                      variant={isEquipped ? 'contained' : 'outlined'}
                      onClick={() => onEquipRune(rKey)}
                      sx={{
                        py: 0.7,
                        borderRadius: 2,
                        textTransform: 'none',
                        bgcolor: isEquipped ? `${rCfg.color}28` : 'rgba(255,255,255,0.02)',
                        borderColor: isEquipped ? rCfg.color : 'rgba(255,255,255,0.1)',
                        color: isEquipped ? rCfg.color : '#cbd5e1',
                      }}
                    >
                      <Typography variant="caption" fontWeight={900} sx={{ fontSize: '0.7rem', color: isEquipped ? '#fff' : rCfg.color }}>
                        {rCfg.label} · {stock}
                      </Typography>
                    </Button>
                    <Button
                      size="small"
                      onClick={() => onForgeRune(rKey)}
                      sx={{ minWidth: 0, py: 0.2, fontSize: '0.62rem', fontWeight: 800, textTransform: 'none', color: '#fde68a' }}
                    >
                      Rèn
                    </Button>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
          <Box sx={{ mb: 1.8 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
              <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 800 }}>
                Thân mật
              </Typography>
              <Typography variant="caption" sx={{ color: '#ef4444', fontWeight: 800 }}>
                {beast.bond}/100
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={beast.bond}
              sx={{
                height: 6,
                borderRadius: 1,
                bgcolor: 'rgba(255,255,255,0.08)',
                '& .MuiLinearProgress-bar': { bgcolor: '#ef4444' },
              }}
            />
          </Box>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              startIcon={<UpgradeIcon />}
              onClick={onTrain}
              sx={{ bgcolor: '#38bdf8', color: '#000', fontWeight: 900, borderRadius: 2 }}
            >
              Cấp +1 · {beast.level * 150} vàng
            </Button>
            <Button
              variant="contained"
              startIcon={<StarIcon />}
              onClick={onStarUp}
              disabled={beast.stars >= 5 || resources.shards < starUpCost}
              sx={{
                background: beast.stars < 5 ? 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)' : 'rgba(255,255,255,0.1)',
                color: '#000',
                fontWeight: 900,
                borderRadius: 2,
              }}
            >
              Sao · {starUpCost} mảnh
            </Button>
            <Button
              variant="outlined"
              startIcon={<PetIcon />}
              onClick={onPet}
              sx={{ borderColor: '#f472b6', color: '#f472b6', fontWeight: 800, borderRadius: 2 }}
            >
              Vuốt ve
            </Button>
            <Button
              variant="outlined"
              startIcon={<FeedIcon />}
              onClick={onFeed}
              sx={{ borderColor: '#ef4444', color: '#ef4444', fontWeight: 800, borderRadius: 2 }}
            >
              Cho ăn · {resources.foodBait}
            </Button>
            {species.evolvesTo && (
              <Button
                variant="contained"
                startIcon={<EvolveIcon />}
                onClick={onEvolve}
                disabled={!canEvolve}
                sx={{
                  background: canEvolve ? 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)' : 'rgba(255,255,255,0.1)',
                  color: canEvolve ? '#000' : '#64748b',
                  fontWeight: 900,
                  borderRadius: 2,
                }}
              >
                Tiến hóa {canEvolve ? `· ${evolveGold} vàng` : `· Lv.${evolveReqLevel}`}
              </Button>
            )}
          </Box>
        </Box>
      )}

      {actionFeedback && (
        <Typography variant="body2" sx={{ mt: 1.5, color: '#38bdf8', fontWeight: 700 }}>
          {actionFeedback}
        </Typography>
      )}
    </Box>
  );
}
