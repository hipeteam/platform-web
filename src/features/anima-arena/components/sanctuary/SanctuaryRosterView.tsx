import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Box, Button, Tooltip, Typography } from '@mui/material';
import type { CreatureGroup, PlayerBeast, SpiritRuneType } from '../../types/beast.types';
import { BEAST_CATALOG, ELEMENT_CONFIG, GROUP_CONFIG } from '../../services/beastCatalog';
import type { UserResources } from '../../services/beastInventoryService';
import { MythicBeastVisual } from '../MythicBeastVisual';
import { BeastDetailPanel } from '../BeastDetailPanel';
import { SANCTUARY_COLORS } from './sanctuaryPalette';
import { getElementAdvantageTooltip } from './sanctuaryUtils';

export interface SanctuaryRosterViewProps {
  beasts: PlayerBeast[];
  filteredBeasts: PlayerBeast[];
  activeBeast: PlayerBeast;
  team: (PlayerBeast | null)[];
  resources: UserResources;
  selectedGroup: CreatureGroup | 'all';
  codexDiscoveredCount: number;
  codexTotalCount: number;
  actionFeedback: string | null;
  prefersReducedMotion: boolean;
  renderFormation: () => ReactNode;
  onSelectGroup: (group: CreatureGroup | 'all') => void;
  onOpenCodex: () => void;
  onSelectActiveBeast: (beast: PlayerBeast) => void;
  onBeginTeamDrag: (event: ReactPointerEvent, instanceId: string, fromSlot: number | null, keepScroll?: boolean) => void;
  onTrain: () => void;
  onStarUp: () => void;
  onFeed: () => void;
  onPet: () => void;
  onEvolve: () => void;
  onEquipRune: (rune: SpiritRuneType) => void;
  onForgeRune: (rune: SpiritRuneType) => void;
}

export function SanctuaryRosterView({
  beasts,
  filteredBeasts,
  activeBeast,
  team,
  resources,
  selectedGroup,
  codexDiscoveredCount,
  codexTotalCount,
  actionFeedback,
  prefersReducedMotion,
  renderFormation,
  onSelectGroup,
  onOpenCodex,
  onSelectActiveBeast,
  onBeginTeamDrag,
  onTrain,
  onStarUp,
  onFeed,
  onPet,
  onEvolve,
  onEquipRune,
  onForgeRune,
}: SanctuaryRosterViewProps) {
  return (
    <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1.2, overflow: { xs: 'auto', sm: 'hidden' } }}>
      <Box sx={{ width: { sm: 460, md: 500, lg: 540 }, flex: { xs: '0 1 auto', sm: '0 0 460px', md: '0 0 500px', lg: '0 0 540px' }, maxHeight: { xs: '45%', sm: 'none' }, minHeight: 0, minWidth: 0, display: 'flex' }}>
        <Box sx={{ p: 1.2, borderRadius: 3, bgcolor: SANCTUARY_COLORS.surfaceRoster, border: '1px solid rgba(255,255,255,0.08)', flex: 1, minHeight: 0, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle1" fontWeight={800} sx={{ color: SANCTUARY_COLORS.textPrimary }}>Thú ({beasts.length})</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.gold, fontWeight: 800 }}>{resources.shards} mảnh</Typography>
              <Button component="a" href="/beast-evolution-matrix.html" target="_blank" rel="noopener noreferrer" size="small" variant="outlined" sx={{ color: SANCTUARY_COLORS.cyanLight, borderColor: SANCTUARY_COLORS.skyBorder, fontWeight: 900, textTransform: 'none', whiteSpace: 'nowrap' }}>
                Cây tiến hóa
              </Button>
              <Button size="small" variant="outlined" onClick={onOpenCodex} sx={{ color: SANCTUARY_COLORS.violetLight, borderColor: SANCTUARY_COLORS.violet, fontWeight: 900, textTransform: 'none' }}>
                Sổ tay {codexDiscoveredCount}/{codexTotalCount}
              </Button>
            </Box>
          </Box>

          <Box sx={{ mb: 1.5, p: { xs: 0.6, sm: 1 }, borderRadius: 2.5, bgcolor: 'rgba(9, 14, 23, 0.9)', border: '1px solid rgba(56, 189, 248, 0.35)' }}>
            {renderFormation()}
          </Box>

          <Box sx={{ display: 'flex', gap: 0.6, mb: 1.2, overflowX: 'auto', pb: 0.4, '::-webkit-scrollbar': { height: 4 }, '::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.15)', borderRadius: 2 } }} role="group" aria-label="Lọc theo tộc linh thú">
            <Tooltip title="Tất cả" arrow>
              <Button size="small" aria-pressed={selectedGroup === 'all'} aria-label="Tất cả" onClick={() => onSelectGroup('all')} sx={{ px: 1.1, py: 0.35, borderRadius: 2, fontSize: '0.72rem', fontWeight: 800, whiteSpace: 'nowrap', textTransform: 'none', bgcolor: selectedGroup === 'all' ? SANCTUARY_COLORS.cyan : 'rgba(255,255,255,0.04)', color: selectedGroup === 'all' ? SANCTUARY_COLORS.cyanDark : SANCTUARY_COLORS.textMuted, border: '1px solid', borderColor: selectedGroup === 'all' ? SANCTUARY_COLORS.cyan : 'rgba(255,255,255,0.14)', flexShrink: 0, '&:hover': { bgcolor: selectedGroup === 'all' ? SANCTUARY_COLORS.cyan : 'rgba(255,255,255,0.08)' } }}>
                ✦ Tất cả
              </Button>
            </Tooltip>
            {(Object.keys(GROUP_CONFIG) as CreatureGroup[]).map((grpKey) => {
              const gCfg = GROUP_CONFIG[grpKey];
              const isAct = selectedGroup === grpKey;
              return (
                <Tooltip key={grpKey} title={gCfg.label} arrow>
                  <Button size="small" aria-pressed={isAct} aria-label={gCfg.label} onClick={() => onSelectGroup(grpKey)} sx={{ px: 1.1, py: 0.35, borderRadius: 2, fontSize: '0.72rem', fontWeight: 800, whiteSpace: 'nowrap', textTransform: 'none', bgcolor: isAct ? gCfg.color : 'rgba(255,255,255,0.04)', color: isAct ? SANCTUARY_COLORS.surfaceNavy : SANCTUARY_COLORS.textLight, border: '1px solid', borderColor: isAct ? gCfg.color : 'rgba(255,255,255,0.14)', flexShrink: 0, '&:hover': { bgcolor: isAct ? gCfg.color : 'rgba(255,255,255,0.08)' } }}>
                    {gCfg.icon} {gCfg.label}
                  </Button>
                </Tooltip>
              );
            })}
          </Box>

          <Box sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', alignContent: 'start', gap: { xs: 0.5, sm: 0.7 }, overflowY: 'auto', pr: 0.4 }}>
            {filteredBeasts.map((b) => {
              const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
              const isSelected = b.instanceId === activeBeast.instanceId;
              const teamIndex = team.findIndex((member) => member?.instanceId === b.instanceId);
              const isInTeam = teamIndex >= 0;
              const bElem = ELEMENT_CONFIG[bSpecies.element] || ELEMENT_CONFIG.fire;
              return (
                <Box
                  key={b.instanceId}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={isInTeam ? `Kéo ${b.nickname}, ô ${teamIndex + 1}` : `Chọn ${b.nickname}`}
                  onPointerDown={(event) => onBeginTeamDrag(event, b.instanceId, isInTeam ? teamIndex : null, true)}
                  onKeyDown={(event) => { if (event.key !== 'Enter' && event.key !== ' ') return; event.preventDefault(); onSelectActiveBeast(b); }}
                  sx={{ minWidth: 0, p: 0.6, borderRadius: 1.5, textAlign: 'center', position: 'relative', cursor: 'grab', touchAction: { xs: 'pan-x', sm: 'pan-y' }, bgcolor: isSelected ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)', border: `1px solid ${isSelected ? SANCTUARY_COLORS.cyan : 'rgba(255,255,255,0.06)'}` }}
                >
                  <Box sx={{ position: 'relative', zIndex: 2, pointerEvents: 'none' }}>
                    <MythicBeastVisual speciesId={b.speciesId} element={bSpecies.element} stage={bSpecies.stage} level={b.level} rarity={bSpecies.rarity} isShiny={b.isShiny} variant={b.variant} size={72} />
                    {isInTeam && (
                      <Box sx={{ position: 'absolute', top: 0, right: 0, minWidth: 16, height: 16, borderRadius: '50%', bgcolor: SANCTUARY_COLORS.cyan, color: SANCTUARY_COLORS.cyanDark, fontSize: '0.62rem', fontWeight: 900, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
                        {teamIndex + 1}
                      </Box>
                    )}
                  </Box>
                  <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.gold, fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1 }}>
                    {'★'.repeat(Math.max(1, b.stars))}
                  </Typography>
                  <Typography variant="caption" fontWeight={800} title={b.nickname} sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', color: SANCTUARY_COLORS.textPrimary, lineHeight: 1.15, minHeight: 26, mt: 0.2, fontSize: { xs: '0.64rem', sm: '0.7rem' }, wordBreak: 'break-word' }}>
                    {b.nickname}
                  </Typography>
                  <Tooltip title={getElementAdvantageTooltip(bSpecies.element)} arrow>
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 0.3, px: 0.5, py: 0.15, borderRadius: 1, bgcolor: `${bElem.color}15`, border: `1px solid ${bElem.color}35`, cursor: 'help', mt: 0.3, maxWidth: '100%' }}>
                      <Typography variant="caption" sx={{ color: bElem.color, fontSize: { xs: '0.58rem', sm: '0.62rem' }, fontWeight: 800, whiteSpace: 'nowrap' }}>{bElem.icon} {bElem.label}</Typography>
                      <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.textMuted, fontSize: { xs: '0.55rem', sm: '0.6rem' }, fontWeight: 700, whiteSpace: 'nowrap' }}>· Lv.{b.level}</Typography>
                    </Box>
                  </Tooltip>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Box>

      <Box sx={{ flex: { xs: '1 0 auto', sm: '1 1 auto' }, minWidth: 0, minHeight: { xs: 'auto', sm: 0 }, display: 'flex' }}>
        <BeastDetailPanel
          beast={activeBeast}
          resources={resources}
          actionFeedback={actionFeedback}
          prefersReducedMotion={prefersReducedMotion}
          onTrain={onTrain}
          onStarUp={onStarUp}
          onFeed={onFeed}
          onPet={onPet}
          onEvolve={onEvolve}
          onEquipRune={onEquipRune}
          onForgeRune={onForgeRune}
        />
      </Box>
    </Box>
  );
}
