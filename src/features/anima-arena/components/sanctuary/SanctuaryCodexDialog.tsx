import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { ChevronLeft as ChevronLeftIcon, ChevronRight as ChevronRightIcon } from '@mui/icons-material';
import type { BeastElement, BeastRarity, BeastSeason, CreatureGroup, PlayerBeast } from '../../types/beast.types';
import {
  BEAST_CATALOG,
  ELEMENT_CONFIG,
  GROUP_CONFIG,
  RARITY_CONFIG,
  ROLE_CONFIG,
  SEASON_CONFIG,
  SEASON_ROAD,
  getSpeciesObtainPaths,
} from '../../services/beastCatalog';
import { CAMPAIGN_SPECIES_IDS } from '../../data/campaignStages';
import { resolveBeastModelUrl } from '../../services/beastModelCatalog';
import { speciesLore, speciesPassiveText } from '../../services/beastDex';
import { MythicBeastVisual } from '../MythicBeastVisual';
import { BeastThumbnail } from '../BeastThumbnail';
import { evolutionLine } from '../BeastDetailPanel';
import { SANCTUARY_COLORS } from './sanctuaryPalette';
import { type CodexSort, RARITY_RANK, compareCodexEntries } from './sanctuaryUtils';

function CodexSelect<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  const labelId = `codex-${label}`;
  return (
    <FormControl size="small" sx={{ minWidth: 132, flex: '1 1 132px' }}>
      <InputLabel id={labelId} sx={{ color: SANCTUARY_COLORS.textSecondary }}>{label}</InputLabel>
      <Select
        labelId={labelId}
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        sx={{
          color: SANCTUARY_COLORS.textPrimary,
          '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(148,163,184,0.35)' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: SANCTUARY_COLORS.violetLight },
        }}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

function CodexFormLook({ speciesId, beasts }: { speciesId: string; beasts: PlayerBeast[] }) {
  const evoStages = useMemo(() => evolutionLine(speciesId), [speciesId]);
  const [stageIndex, setStageIndex] = useState(0);
  const [dragYaw, setDragYaw] = useState(0);
  const [isRotating, setIsRotating] = useState(false);
  const drag = useRef<{ x: number; yaw: number; pointerId: number } | null>(null);

  useEffect(() => {
    setStageIndex(0);
    setDragYaw(0);
  }, [speciesId]);

  const shownId = evoStages[Math.min(stageIndex, Math.max(0, evoStages.length - 1))] || speciesId;
  const species = BEAST_CATALOG[shownId] || BEAST_CATALOG.ember_lizard;
  const shownBeast = beasts.find((beast) => beast.speciesId === shownId);

  return (
    <Box sx={{ p: 1, borderRadius: 2, border: '1px solid rgba(56,189,248,0.35)', bgcolor: SANCTUARY_COLORS.surfaceDark, boxShadow: '0 12px 28px rgba(0,0,0,0.45)' }}>
      <Box
        sx={{ position: 'relative', height: 185, width: '100%', touchAction: 'pan-y', cursor: isRotating ? 'grabbing' : 'grab', userSelect: 'none' }}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && event.button !== 0) return;
          drag.current = { x: event.clientX, yaw: dragYaw, pointerId: event.pointerId };
          setIsRotating(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const session = drag.current;
          if (!session || session.pointerId !== event.pointerId) return;
          setDragYaw(session.yaw + (event.clientX - session.x) * 0.012);
        }}
        onPointerUp={() => { drag.current = null; setIsRotating(false); }}
        onPointerCancel={() => { drag.current = null; setIsRotating(false); }}
        onLostPointerCapture={() => { drag.current = null; setIsRotating(false); }}
      >
        <MythicBeastVisual
          key={species.id}
          speciesId={species.id}
          element={species.element}
          stage={species.stage}
          level={shownBeast?.level || (species.stage === 3 ? 30 : species.stage === 2 ? 15 : 1)}
          rarity={species.rarity}
          isShiny={shownBeast?.isShiny || false}
          variant={shownBeast?.variant || 'normal'}
          size={185}
          fill
          zoom={shownId === 'moss_slug' ? 1.4 : shownId === 'ember_parrot' ? 1.3 : 1}
          holdFacing={isRotating}
          yawOffset={dragYaw}
        />

        {evoStages.length > 1 && (
          <>
            <Box sx={{ position: 'absolute', top: 6, right: 8, bgcolor: 'rgba(9, 14, 23, 0.85)', px: 1, py: 0.2, borderRadius: 1.5, border: '1px solid rgba(56, 189, 248, 0.3)', pointerEvents: 'none' }}>
              <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.cyan, fontWeight: 900, fontSize: '0.68rem' }}>
                Bậc {stageIndex + 1}/{evoStages.length}
              </Typography>
            </Box>
            <IconButton
              aria-label="Xem bậc trước"
              size="small"
              disabled={stageIndex <= 0}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setStageIndex((val) => Math.max(0, val - 1)); setDragYaw(0); }}
              sx={{ position: 'absolute', left: 6, top: '50%', transform: 'translateY(-50%)', color: SANCTUARY_COLORS.textLight, bgcolor: 'rgba(9,14,23,0.85)', border: '1px solid rgba(56,189,248,0.35)', '&:hover': { bgcolor: 'rgba(56,189,248,0.2)', borderColor: SANCTUARY_COLORS.cyan }, '&.Mui-disabled': { opacity: 0.15 } }}
            >
              <ChevronLeftIcon fontSize="small" />
            </IconButton>
            <IconButton
              aria-label="Xem bậc tiếp theo"
              size="small"
              disabled={stageIndex >= evoStages.length - 1}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setStageIndex((val) => Math.min(evoStages.length - 1, val + 1)); setDragYaw(0); }}
              sx={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', color: SANCTUARY_COLORS.textLight, bgcolor: 'rgba(9,14,23,0.85)', border: '1px solid rgba(56,189,248,0.35)', '&:hover': { bgcolor: 'rgba(56,189,248,0.2)', borderColor: SANCTUARY_COLORS.cyan }, '&.Mui-disabled': { opacity: 0.15 } }}
            >
              <ChevronRightIcon fontSize="small" />
            </IconButton>
          </>
        )}
      </Box>

      <Typography variant="caption" sx={{ display: 'block', color: SANCTUARY_COLORS.amberLight, fontWeight: 800, textAlign: 'center', my: 0.5 }}>
        {shownBeast ? 'Đã có' : 'Chưa có'} · {species.name} (Bậc {species.stage}{evoStages.length > 1 ? `/${evoStages.length}` : ''}) · {shownBeast?.stars || 1} sao
      </Typography>

      <Box sx={{ mt: 1, p: 1.25, bgcolor: 'rgba(255,255,255,0.03)', borderRadius: 1.5, border: '1px solid rgba(148,163,184,0.18)' }}>
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', alignItems: 'center', mb: 1 }}>
          <Chip label={species.rarity} size="small" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 900, bgcolor: `${RARITY_CONFIG[species.rarity].color}25`, color: RARITY_CONFIG[species.rarity].color, border: `1px solid ${RARITY_CONFIG[species.rarity].color}` }} />
          <Chip label={`${GROUP_CONFIG[species.group].icon} ${GROUP_CONFIG[species.group].label}`} size="small" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800, bgcolor: `${GROUP_CONFIG[species.group].color}25`, color: SANCTUARY_COLORS.textLight }} />
          <Chip label={`${ELEMENT_CONFIG[species.element].icon} ${ELEMENT_CONFIG[species.element].label}`} size="small" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800, bgcolor: `${ELEMENT_CONFIG[species.element].color}25`, color: ELEMENT_CONFIG[species.element].color }} />
          <Chip label={ROLE_CONFIG[species.role].label} size="small" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 800, bgcolor: `${ROLE_CONFIG[species.role].color}25`, color: ROLE_CONFIG[species.role].color }} />
        </Box>

        {evoStages.length > 1 ? (
          <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
            <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.textMuted, fontWeight: 800, mr: 0.5 }}>Tiến hóa:</Typography>
            {evoStages.map((stId, idx) => {
              const stSpec = BEAST_CATALOG[stId];
              const isCurrent = stId === shownId;
              return (
                <Box key={stId} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Chip
                    clickable
                    onClick={() => setStageIndex(idx)}
                    label={`Bậc ${idx + 1}: ${stSpec?.name || stId}${stSpec?.evolveLevel ? ` (Lv.${stSpec.evolveLevel})` : ''}`}
                    size="small"
                    sx={{ height: 22, fontSize: '0.68rem', fontWeight: isCurrent ? 900 : 700, bgcolor: isCurrent ? 'rgba(56,189,248,0.25)' : 'rgba(255,255,255,0.05)', color: isCurrent ? SANCTUARY_COLORS.cyan : SANCTUARY_COLORS.textSecondary, border: isCurrent ? `1px solid ${SANCTUARY_COLORS.cyan}` : '1px solid rgba(148,163,184,0.2)' }}
                  />
                  {idx < evoStages.length - 1 && <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.textDim }}>➔</Typography>}
                </Box>
              );
            })}
          </Box>
        ) : (
          <Box sx={{ mb: 1 }}>
            <Typography variant="caption" sx={{ color: SANCTUARY_COLORS.purpleLight, fontWeight: 800 }}>✦ Dạng Linh Thú Độc Lập (Không tiến hóa)</Typography>
          </Box>
        )}

        <Typography variant="body2" sx={{ color: SANCTUARY_COLORS.textSecondary, fontSize: '0.78rem', fontStyle: 'italic', lineHeight: 1.45, mb: 0.75 }}>
          &quot;{speciesLore(species)}&quot;
        </Typography>
        <Typography variant="caption" sx={{ display: 'block', color: SANCTUARY_COLORS.yellow, fontWeight: 700 }}>
          ⚡ {species.passiveTrait.name}: {speciesPassiveText(species)}
        </Typography>
      </Box>
    </Box>
  );
}

export interface SanctuaryCodexDialogProps {
  open: boolean;
  beasts: PlayerBeast[];
  ownedSpeciesIds: Set<string>;
  codexDiscoveredCount: number;
  codexTotalCount: number;
  onClose: () => void;
}

export function SanctuaryCodexDialog({
  open,
  beasts,
  ownedSpeciesIds,
  codexDiscoveredCount,
  codexTotalCount,
  onClose,
}: SanctuaryCodexDialogProps) {
  const [codexSearch, setCodexSearch] = useState('');
  const [codexFilter, setCodexFilter] = useState<'all' | 'owned' | 'undiscovered'>('all');
  const [codexLookId, setCodexLookId] = useState<string | null>(null);
  const [codexGroup, setCodexGroup] = useState<CreatureGroup | 'all'>('all');
  const [codexElement, setCodexElement] = useState<BeastElement | 'all'>('all');
  const [codexRarity, setCodexRarity] = useState<BeastRarity | 'all'>('all');
  const [codexObtain, setCodexObtain] = useState<'all' | 'shard' | 'campaign'>('all');
  const [codexSeason, setCodexSeason] = useState<BeastSeason | 'all'>('all');
  const [codexSort, setCodexSort] = useState<CodexSort>('owned');
  const [codexFiltersOpen, setCodexFiltersOpen] = useState(false);

  const codexEntries = useMemo(() => {
    const species = Object.values(BEAST_CATALOG).filter(
      (s) => resolveBeastModelUrl(s.id) && s.stage === 1 && evolutionLine(s.id)[0] === s.id,
    );
    return species
      .filter((entry) => {
        const isOwned = ownedSpeciesIds.has(entry.id);
        if (codexFilter === 'owned' && !isOwned) return false;
        if (codexFilter === 'undiscovered' && isOwned) return false;
        if (codexGroup !== 'all' && entry.group !== codexGroup) return false;
        if (codexElement !== 'all' && entry.element !== codexElement) return false;
        if (codexRarity !== 'all' && entry.rarity !== codexRarity) return false;
        if (codexSeason !== 'all' && entry.season !== codexSeason) return false;
        if (codexObtain !== 'all' && !getSpeciesObtainPaths(entry.id, CAMPAIGN_SPECIES_IDS).includes(codexObtain)) return false;
        const query = codexSearch.trim().toLocaleLowerCase('vi');
        return !query || `${entry.name} ${entry.title} ${entry.id}`.toLocaleLowerCase('vi').includes(query);
      })
      .sort((a, b) => {
        if (codexSort === 'owned') {
          const byOwned = Number(ownedSpeciesIds.has(b.id)) - Number(ownedSpeciesIds.has(a.id));
          if (byOwned !== 0) return byOwned;
          const byRarity = (RARITY_RANK[a.rarity] ?? 0) - (RARITY_RANK[b.rarity] ?? 0);
          if (byRarity !== 0) return byRarity;
        }
        return compareCodexEntries(a, b, codexSort === 'owned' ? 'pokedex' : codexSort, false);
      });
  }, [ownedSpeciesIds, codexFilter, codexGroup, codexElement, codexRarity, codexSeason, codexObtain, codexSearch, codexSort]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      aria-labelledby="beast-handbook-title"
      PaperProps={{ sx: { bgcolor: SANCTUARY_COLORS.surfaceDark, border: '1px solid rgba(139,92,246,0.5)', borderRadius: 3, color: SANCTUARY_COLORS.textPrimary } }}
    >
      <DialogTitle id="beast-handbook-title" sx={{ color: SANCTUARY_COLORS.violetLight, fontWeight: 900, pb: 0.5 }}>
        Sổ tay {codexDiscoveredCount}/{codexTotalCount}
      </DialogTitle>
      <DialogContent>
        <Box sx={{ position: 'sticky', top: 0, zIndex: 5, bgcolor: SANCTUARY_COLORS.surfaceDark, pt: 0.5, pb: 1, mb: 1, borderBottom: '1px solid rgba(148,163,184,0.18)', boxShadow: '0 6px 12px rgba(0,0,0,0.42)' }}>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <TextField
              fullWidth
              size="small"
              value={codexSearch}
              onChange={(event) => setCodexSearch(event.target.value)}
              placeholder="Tìm loài"
              inputProps={{ 'aria-label': 'Tìm loài trong sổ tay' }}
              sx={{ '& .MuiOutlinedInput-root': { color: SANCTUARY_COLORS.textPrimary, bgcolor: 'rgba(255,255,255,0.04)' } }}
            />
            <Button
              size="small"
              variant={codexFiltersOpen ? 'contained' : 'outlined'}
              aria-expanded={codexFiltersOpen}
              onClick={() => setCodexFiltersOpen((v) => !v)}
              sx={{ flexShrink: 0, textTransform: 'none', fontWeight: 800, color: codexFiltersOpen ? SANCTUARY_COLORS.surfaceCodexBtnDark : SANCTUARY_COLORS.violetLight, borderColor: SANCTUARY_COLORS.violet }}
            >
              Lọc
            </Button>
          </Box>
        </Box>

        {codexFiltersOpen && (
          <Box sx={{ mb: 1.25 }}>
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1 }}>
              {([['all', `Tất cả (${codexTotalCount})`], ['owned', `Đã có (${codexDiscoveredCount})`], ['undiscovered', `Chưa có (${codexTotalCount - codexDiscoveredCount})`]] as const).map(([filter, label]) => (
                <Button key={filter} size="small" variant={codexFilter === filter ? 'contained' : 'outlined'} onClick={() => setCodexFilter(filter)} aria-pressed={codexFilter === filter} sx={{ textTransform: 'none', fontWeight: 800, color: codexFilter === filter ? SANCTUARY_COLORS.surfaceCodexBtnDark : SANCTUARY_COLORS.violetLight, borderColor: SANCTUARY_COLORS.violet }}>
                  {label}
                </Button>
              ))}
            </Box>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <CodexSelect label="Độ hiếm" value={codexRarity} onChange={setCodexRarity} options={[{ value: 'all', label: 'Mọi độ hiếm' }, ...Object.entries(RARITY_CONFIG).map(([id, cfg]) => ({ value: id as BeastRarity, label: cfg.label }))]} />
              <CodexSelect label="Tộc" value={codexGroup} onChange={setCodexGroup} options={[{ value: 'all', label: 'Mọi tộc' }, ...Object.entries(GROUP_CONFIG).map(([id, cfg]) => ({ value: id as CreatureGroup, label: cfg.label }))]} />
              <CodexSelect label="Hệ" value={codexElement} onChange={setCodexElement} options={[{ value: 'all', label: 'Mọi hệ' }, ...Object.entries(ELEMENT_CONFIG).map(([id, cfg]) => ({ value: id as BeastElement, label: `${cfg.icon} ${cfg.label}` }))]} />
              <CodexSelect label="Mùa" value={codexSeason} onChange={setCodexSeason} options={[{ value: 'all', label: 'Mọi mùa' }, ...Object.entries(SEASON_CONFIG).map(([id, cfg]) => ({ value: id as BeastSeason, label: `${cfg.icon} ${cfg.label}` }))]} />
              <CodexSelect label="Nguồn" value={codexObtain} onChange={setCodexObtain} options={[{ value: 'all', label: 'Mọi nguồn' }, { value: 'shard', label: 'Đổi mảnh' }, { value: 'campaign', label: 'Ải' }]} />
              <CodexSelect label="Sắp xếp" value={codexSort} onChange={setCodexSort} options={[{ value: 'owned', label: 'Đã có, thường trước' }, { value: 'pokedex', label: 'Số thứ tự' }, { value: 'name', label: 'Tên' }, { value: 'rarity', label: 'Hiếm dần' }, { value: 'element', label: 'Hệ' }]} />
              <Button size="small" onClick={() => { setCodexRarity('all'); setCodexGroup('all'); setCodexElement('all'); setCodexSeason('all'); setCodexObtain('all'); setCodexSort('owned'); setCodexSearch(''); }} sx={{ textTransform: 'none', fontWeight: 800, color: SANCTUARY_COLORS.violetLight }}>
                Xóa lọc
              </Button>
            </Box>
            <Box sx={{ mt: 1 }}>
              {SEASON_ROAD.map((beat) => {
                const season = SEASON_CONFIG[beat.id];
                const active = codexSeason === beat.id;
                return (
                  <Typography key={beat.id} variant="caption" display="block" sx={{ color: active ? SANCTUARY_COLORS.textPrimary : SANCTUARY_COLORS.textMuted, fontWeight: active ? 800 : 500, lineHeight: 1.45 }}>
                    {season.icon} {beat.text}
                  </Typography>
                );
              })}
            </Box>
          </Box>
        )}

        <Box>
          {codexLookId && (
            <Box sx={{ position: 'sticky', top: 64, zIndex: 4, mb: 1.25, bgcolor: SANCTUARY_COLORS.surfaceDark, borderRadius: 2 }}>
              <CodexFormLook speciesId={codexLookId} beasts={beasts} />
            </Box>
          )}
          {codexEntries.length === 0 && (
            <Typography variant="body2" sx={{ color: SANCTUARY_COLORS.textMuted, py: 2 }}>Không có loài khớp bộ lọc.</Typography>
          )}
          <Grid container spacing={1.25}>
            {codexEntries.map((entry) => {
              const owned = ownedSpeciesIds.has(entry.id);
              const entryRole = ROLE_CONFIG[entry.role] || ROLE_CONFIG.fighter;
              const entryElement = ELEMENT_CONFIG[entry.element] || ELEMENT_CONFIG.fire;
              const entryRarity = RARITY_CONFIG[entry.rarity] || RARITY_CONFIG.Rare;
              return (
                <Grid item xs={12} sm={6} key={entry.id}>
                  <Box
                    onClick={() => setCodexLookId(entry.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCodexLookId(entry.id); } }}
                    aria-pressed={codexLookId === entry.id}
                    aria-label={`${entry.name}, ${owned ? 'đã có' : 'chưa có'}`}
                    sx={{ height: '100%', p: 1.5, display: 'flex', gap: 1.25, alignItems: 'flex-start', borderRadius: 2, cursor: 'pointer', border: codexLookId === entry.id ? `2px solid ${SANCTUARY_COLORS.cyan}` : owned ? `2px solid ${SANCTUARY_COLORS.greenLight}` : '1px dashed rgba(148,163,184,0.72)', bgcolor: codexLookId === entry.id ? 'rgba(56,189,248,0.16)' : owned ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.02)' }}
                  >
                    <Box sx={{ width: 58, height: 58, flexShrink: 0, overflow: 'hidden', borderRadius: 1, display: 'grid', placeItems: 'center' }}>
                      <BeastThumbnail speciesId={entry.id} element={entry.element} size={58} />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" fontWeight={900} sx={{ color: SANCTUARY_COLORS.textPrimary }}>{entry.name}</Typography>
                      <Typography variant="caption" display="block" sx={{ color: owned ? SANCTUARY_COLORS.greenMint : SANCTUARY_COLORS.textMuted, fontWeight: 800 }}>{owned ? 'Đã có' : 'Chưa có'}</Typography>
                      <Typography variant="caption" display="block" sx={{ color: SANCTUARY_COLORS.textSecondary }}>{entryElement.icon} {entryElement.label} · {entryRole.label}</Typography>
                      <Typography variant="caption" display="block" sx={{ color: entryRarity.color, fontWeight: 800, mt: 0.25 }}>{entryRarity.label}</Typography>
                    </Box>
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} sx={{ color: SANCTUARY_COLORS.violetLight, fontWeight: 900 }}>Đóng</Button>
      </DialogActions>
    </Dialog>
  );
}
