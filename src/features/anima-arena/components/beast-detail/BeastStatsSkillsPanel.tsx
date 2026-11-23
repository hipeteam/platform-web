import { Box, Button, Chip, LinearProgress, Tooltip, Typography } from '@mui/material';
import type { BeastSpeciesDef, PlayerBeast, SpiritRuneType } from '../../types/beast.types';
import { ELEMENT_CONFIG } from '../../services/beastCatalog';
import { FORGE_RUNE_COST } from '../../services/beastEconomy';
import { SPIRIT_RUNE_CONFIG, type UserResources } from '../../services/beastInventoryService';
import { getDetailedPassiveInfo, getRecommendedPosition } from '../../services/tacticalPositionEvaluator';
import { STAT_ROWS, skillMark } from './beastDetailUtils';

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

export interface BeastStatsSkillsPanelProps {
  beast: PlayerBeast;
  species: BeastSpeciesDef;
  evoSpecies: BeastSpeciesDef | null;
  stats: { hp: number; atk: number; def: number; spd: number };
  resources: UserResources;
  starUpCost: number;
  evolveReqLevel: number;
  evolveGold: number;
  evolveShards: number;
  canEvolve: boolean;
  forgeRune: SpiritRuneType;
  actionFeedback: string | null;
  onSelectForgeRune: (rune: SpiritRuneType) => void;
  onTrain: () => void;
  onFeed: () => void;
  onPet: () => void;
  onStarUp: () => void;
  onEvolve: () => void;
  onEquipRune: (rune: SpiritRuneType) => void;
  onForgeRune: (rune: SpiritRuneType) => void;
}

export function BeastStatsSkillsPanel({
  beast,
  species,
  evoSpecies,
  stats,
  resources,
  starUpCost,
  evolveReqLevel,
  evolveGold,
  evolveShards,
  canEvolve,
  forgeRune,
  actionFeedback,
  onSelectForgeRune,
  onTrain,
  onFeed,
  onPet,
  onStarUp,
  onEvolve,
  onEquipRune,
  onForgeRune,
}: BeastStatsSkillsPanelProps) {
  const elemInfo = ELEMENT_CONFIG[species.element] || ELEMENT_CONFIG.fire;
  const recPos = getRecommendedPosition(species);
  const detailedPassive = getDetailedPassiveInfo(species);

  return (
    <>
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

      <Box sx={{ minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 0.8 }}>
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
                    onSelectForgeRune(rKey);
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
    </>
  );
}
