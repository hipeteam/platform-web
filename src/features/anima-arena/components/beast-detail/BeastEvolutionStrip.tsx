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
  Typography,
} from '@mui/material';
import { Star as StarIcon, AutoStories as BookIcon, Close as CloseIcon } from '@mui/icons-material';
import type { BeastSpeciesDef, PlayerBeast } from '../../types/beast.types';
import {
  ELEMENT_CONFIG,
  GROUP_CONFIG,
  RARITY_CONFIG,
  ROLE_CONFIG,
} from '../../services/beastCatalog';
import { speciesLore } from '../../services/beastDex';
import { MAX_BEAST_LEVEL } from '../../services/beastInventoryService';
import { OBTAIN_LABEL } from './beastDetailUtils';

interface BeastHeaderStripProps {
  beast: PlayerBeast;
  species: BeastSpeciesDef;
  xpHave: number;
  xpNeed: number;
  xpPct: number;
  atLevelCap: boolean;
  onOpenLore: () => void;
}

export function BeastEvolutionStrip({
  beast,
  species,
  xpHave,
  xpNeed,
  xpPct,
  atLevelCap,
  onOpenLore,
}: BeastHeaderStripProps) {
  const groupInfo = GROUP_CONFIG[species.group] || GROUP_CONFIG.beast;
  const roleInfo = ROLE_CONFIG[species.role] || ROLE_CONFIG.fighter;
  const elemInfo = ELEMENT_CONFIG[species.element] || ELEMENT_CONFIG.fire;
  const rarityInfo = RARITY_CONFIG[species.rarity] || RARITY_CONFIG.Rare;

  return (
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
            onClick={onOpenLore}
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
        <Typography
          component="span"
          noWrap
          sx={{ color: '#94a3b8', fontSize: '0.72rem', fontWeight: 700, lineHeight: '18px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
        >
          {species.name} · {species.title}
        </Typography>
        <Box component="span" aria-hidden sx={{ color: '#475569', flexShrink: 0 }}>·</Box>
        <Box component="span" aria-label={elemInfo.label} sx={{ color: elemInfo.color, fontSize: '1rem', lineHeight: 1, flexShrink: 0 }}>
          {elemInfo.icon}
        </Box>
        <Typography component="span" sx={{ color: elemInfo.color, fontSize: '0.78rem', fontWeight: 800, flexShrink: 0 }}>
          {elemInfo.label}
        </Typography>
        <Box component="span" aria-hidden sx={{ color: '#475569', flexShrink: 0 }}>·</Box>
        <Box component="span" aria-hidden sx={{ fontSize: '0.9rem', lineHeight: 1, flexShrink: 0 }}>
          {roleInfo.icon}
        </Box>
        <Typography component="span" sx={{ color: '#cbd5e1', fontSize: '0.78rem', fontWeight: 700, flexShrink: 0 }}>
          {roleInfo.label}
        </Typography>
        {species.group !== 'beast' && (
          <>
            <Box component="span" aria-hidden sx={{ color: '#475569', flexShrink: 0 }}>·</Box>
            <Typography component="span" sx={{ color: groupInfo.color, fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
              {groupInfo.icon} {groupInfo.label}
            </Typography>
          </>
        )}
        {beast.variant && beast.variant !== 'normal' && (
          <Typography component="span" sx={{ color: '#fde047', fontSize: '0.72rem', fontWeight: 800 }}>
            {beast.variant}
          </Typography>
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
  );
}

interface BeastLoreDialogProps {
  open: boolean;
  onClose: () => void;
  species: BeastSpeciesDef;
  evoSpecies: BeastSpeciesDef | null;
  evolveReqLevel: number;
  obtainPaths: string[];
}

export function BeastLoreDialog({
  open,
  onClose,
  species,
  evoSpecies,
  evolveReqLevel,
  obtainPaths,
}: BeastLoreDialogProps) {
  const roleInfo = ROLE_CONFIG[species.role] || ROLE_CONFIG.fighter;
  const elemInfo = ELEMENT_CONFIG[species.element] || ELEMENT_CONFIG.fire;
  const rarityInfo = RARITY_CONFIG[species.rarity] || RARITY_CONFIG.Rare;

  return (
    <Dialog
      open={open}
      onClose={onClose}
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
        <IconButton size="small" onClick={onClose} aria-label="Đóng tiểu sử" sx={{ color: '#94a3b8' }}>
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
        <Button onClick={onClose} variant="contained" size="small" sx={{ bgcolor: elemInfo.color, color: '#000', fontWeight: 800, '&:hover': { bgcolor: elemInfo.color } }}>
          Đóng
        </Button>
      </DialogActions>
    </Dialog>
  );
}
