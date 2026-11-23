import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import type { PlayerBeast } from '../../types/beast.types';
import { BEAST_CATALOG } from '../../services/beastCatalog';
import { HABITAT_UNLOCK_COST, TEAM_BEAST_LIMIT } from '../../services/beastInventoryService';
import { BeastThumbnail } from '../BeastThumbnail';
import { BIOME_CONFIG, HABITAT_PREVIEW_ICON, SANCTUARY_COLORS, type HabitatBiome } from './sanctuaryPalette';
import { type HabitatConfirmAction, computeHabitatUpgradeCost } from './sanctuaryUtils';

export interface SanctuaryDialogsProps {
  habitatConfirm: HabitatConfirmAction | null;
  biomeLevels: Record<HabitatBiome, number>;
  openTeamModal: boolean;
  modeledBeasts: PlayerBeast[];
  team: (PlayerBeast | null)[];
  teamGhost: { x: number; y: number; label: string } | null;
  renderFormation: () => ReactNode;
  onCloseHabitatConfirm: () => void;
  onConfirmHabitatAction: () => void;
  onCloseTeamModal: () => void;
  onBeginTeamDrag: (event: ReactPointerEvent, instanceId: string, fromSlot: number | null) => void;
}

export function SanctuaryDialogs({
  habitatConfirm,
  biomeLevels,
  openTeamModal,
  modeledBeasts,
  team,
  teamGhost,
  renderFormation,
  onCloseHabitatConfirm,
  onConfirmHabitatAction,
  onCloseTeamModal,
  onBeginTeamDrag,
}: SanctuaryDialogsProps) {
  return (
    <>
      <Dialog
        open={habitatConfirm !== null}
        onClose={onCloseHabitatConfirm}
        maxWidth="xs"
        fullWidth
        aria-labelledby="habitat-confirm-title"
        PaperProps={{ sx: { bgcolor: SANCTUARY_COLORS.surfaceDark, border: '1px solid rgba(56,189,248,0.45)', borderRadius: 3, color: SANCTUARY_COLORS.textPrimary } }}
      >
        {habitatConfirm && (() => {
          const targetBiome = habitatConfirm.biome;
          const targetConfig = BIOME_CONFIG[targetBiome];
          const unlockCost = HABITAT_UNLOCK_COST[targetBiome];
          const upgradeCost = computeHabitatUpgradeCost(biomeLevels[targetBiome] || 1);
          const title = habitatConfirm.type === 'unlock' ? `Mở ${targetConfig.shortName}` : `Nâng ${targetConfig.shortName}`;
          return (
            <>
              <DialogTitle id="habitat-confirm-title" sx={{ color: targetConfig.accentColor, fontWeight: 900, pb: 0.5 }}>{title}</DialogTitle>
              <DialogContent>
                {habitatConfirm.type === 'unlock' && (
                  <Box sx={{ mb: 2, minHeight: 118, px: 2, py: 1.5, borderRadius: 2.5, overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', gap: 2, backgroundImage: targetConfig.skyBg, backgroundSize: 'cover', border: `1px solid ${targetConfig.fenceColor}88`, boxShadow: `inset 0 -28px 0 ${targetConfig.fenceColor}22` }}>
                    <Box aria-hidden sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '38%', backgroundImage: targetConfig.groundBg, backgroundSize: 'cover', opacity: 0.85 }} />
                    <Typography aria-hidden sx={{ fontSize: 54, lineHeight: 1, filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.4))' }}>{HABITAT_PREVIEW_ICON[targetBiome]}</Typography>
                    <Box sx={{ position: 'relative', zIndex: 1 }}>
                      <Typography fontWeight={900} sx={{ color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.8)' }}>{targetConfig.shortName}</Typography>
                      <Typography variant="caption" sx={{ display: 'block', color: SANCTUARY_COLORS.textPrimary, textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>Chuồng cấp 1 · tối đa 4 thú</Typography>
                    </Box>
                    <Box aria-hidden sx={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(2,6,23,0.1), rgba(2,6,23,0.55))' }} />
                  </Box>
                )}
                <Typography variant="body2" sx={{ color: SANCTUARY_COLORS.yellow, fontWeight: 900 }}>
                  {habitatConfirm.type === 'unlock'
                    ? `${unlockCost.gold.toLocaleString('vi-VN')} vàng${unlockCost.gems ? ` + ${unlockCost.gems}💎` : ''}`
                    : `${upgradeCost.toLocaleString('vi-VN')} vàng`}
                </Typography>
                {habitatConfirm.type === 'unlock' && (
                  <Typography variant="caption" sx={{ display: 'block', mt: 0.75, color: SANCTUARY_COLORS.textSecondary }}>
                    Mở chuồng tăng thưởng AFK; không mở khóa loài.
                  </Typography>
                )}
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onCloseHabitatConfirm} sx={{ color: SANCTUARY_COLORS.textSecondary, fontWeight: 800 }}>Để sau</Button>
                <Button onClick={onConfirmHabitatAction} variant="contained" sx={{ fontWeight: 900 }}>Xác nhận</Button>
              </DialogActions>
            </>
          );
        })()}
      </Dialog>

      <Dialog
        open={openTeamModal}
        onClose={onCloseTeamModal}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { bgcolor: SANCTUARY_COLORS.surfaceDark, border: `1px solid ${SANCTUARY_COLORS.cyan}`, borderRadius: 3, color: SANCTUARY_COLORS.textPrimary } }}
      >
        <DialogContent sx={{ p: 3 }}>
          <Typography variant="h6" fontWeight={900} sx={{ color: SANCTUARY_COLORS.cyan, mb: 0.4 }}>Đội hình 4vs4</Typography>
          <Typography variant="caption" sx={{ display: 'block', color: SANCTUARY_COLORS.textMuted, mb: 1 }}>
            Tối đa {TEAM_BEAST_LIMIT} thú · 4 ô trước, 4 ô sau.
          </Typography>
          <Box sx={{ mb: 1.5 }}>{renderFormation()}</Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {modeledBeasts.map((b) => {
              const bSpecies = BEAST_CATALOG[b.speciesId] || BEAST_CATALOG.ember_lizard;
              const posIndex = team.findIndex((t) => t?.instanceId === b.instanceId);
              return (
                <Box
                  key={b.instanceId}
                  onPointerDown={(event) => onBeginTeamDrag(event, b.instanceId, posIndex >= 0 ? posIndex : null)}
                  aria-label={`${b.nickname}, cấp ${b.level}`}
                  sx={{ width: 92, p: 0.6, borderRadius: 1.5, textAlign: 'center', cursor: 'grab', touchAction: 'none', position: 'relative', bgcolor: posIndex >= 0 ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255,255,255,0.03)', border: `1px solid ${posIndex >= 0 ? SANCTUARY_COLORS.cyan : 'rgba(255,255,255,0.08)'}` }}
                >
                  {posIndex >= 0 && (
                    <Box sx={{ position: 'absolute', top: 4, right: 4, width: 16, height: 16, borderRadius: '50%', bgcolor: SANCTUARY_COLORS.cyan, color: SANCTUARY_COLORS.cyanDark, fontSize: '0.62rem', fontWeight: 900, display: 'grid', placeItems: 'center' }}>
                      {posIndex + 1}
                    </Box>
                  )}
                  <Box sx={{ pointerEvents: 'none', display: 'flex', justifyContent: 'center' }}>
                    <BeastThumbnail speciesId={b.speciesId} element={bSpecies.element} size={56} alt={b.nickname} />
                  </Box>
                  <Typography variant="caption" sx={{ display: 'block', color: SANCTUARY_COLORS.textPrimary, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {b.nickname}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </DialogContent>
      </Dialog>

      {teamGhost && (
        <Box sx={{ position: 'fixed', left: teamGhost.x + 12, top: teamGhost.y + 12, zIndex: 2000, px: 1, py: 0.4, borderRadius: 1.5, bgcolor: SANCTUARY_COLORS.surfaceNavy, border: `1px solid ${SANCTUARY_COLORS.cyan}`, color: SANCTUARY_COLORS.textPrimary, fontSize: '0.75rem', fontWeight: 800, pointerEvents: 'none' }}>
          {teamGhost.label}
        </Box>
      )}
    </>
  );
}
