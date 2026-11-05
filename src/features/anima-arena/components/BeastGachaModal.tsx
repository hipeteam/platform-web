import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  Grid,
} from '@mui/material';
import {
  Close as CloseIcon,
  AutoAwesome as SparkleIcon,
  Diamond as DiamondIcon,
} from '@mui/icons-material';
import type { GachaPullResult, BeastRarity } from '../types/beast.types';
import { beastInventoryService, type UserResources } from '../services/beastInventoryService';
import { getBeastArtworkUrl, GACHA_BANNER } from '../services/beastCatalog';

export interface BeastGachaModalProps {
  open: boolean;
  onClose: () => void;
  resources: UserResources;
  onResourcesUpdated: () => void;
}

const RARITY_COLORS: Record<BeastRarity, { border: string; glow: string; label: string; text: string }> = {
  UR: { border: '#ef4444', glow: 'rgba(239, 68, 68, 0.8)', label: 'THẦN THOẠI (UR)', text: '#fca5a5' },
  SSR: { border: '#eab308', glow: 'rgba(234, 179, 8, 0.8)', label: 'HUYỀN THOẠI (SSR)', text: '#fef08a' },
  SR: { border: '#a855f7', glow: 'rgba(168, 85, 247, 0.6)', label: 'SỬ THI (SR)', text: '#e9d5ff' },
  R: { border: '#38bdf8', glow: 'rgba(56, 189, 248, 0.4)', label: 'HIẾM (R)', text: '#bae6fd' },
};

export const BeastGachaModal: React.FC<BeastGachaModalProps> = ({
  open,
  onClose,
  resources,
  onResourcesUpdated,
}) => {
  const [pullResults, setPullResults] = useState<GachaPullResult[] | null>(null);
  const [isRevealing, setIsRevealing] = useState(false);
  const pityCount = beastInventoryService.getPity();

  const handlePull = (count: 1 | 10) => {
    setIsRevealing(true);
    setPullResults(null);

    const res = beastInventoryService.pullGacha(count);
    if (!res.success) {
      alert(res.message);
      setIsRevealing(false);
      return;
    }

    setTimeout(() => {
      setPullResults(res.pulls);
      setIsRevealing(false);
      onResourcesUpdated();
    }, 900);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#090e17',
          color: '#f8fafc',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          borderRadius: 3,
          boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 40px rgba(56, 189, 248, 0.2)',
          backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.12) 0%, transparent 60%)',
          minHeight: 520,
        },
      }}
    >
      <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
        {/* Header Bar */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SparkleIcon sx={{ color: '#eab308' }} />
            <Typography variant="h6" fontWeight={900} sx={{ letterSpacing: '-0.01em' }}>
              CỔNG TRIỆU HỒI THẦN THÚ (GACHA SUMMON)
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, bgcolor: 'rgba(255,255,255,0.06)', px: 1.5, py: 0.5, borderRadius: 2 }}>
              <DiamondIcon sx={{ color: '#38bdf8', fontSize: 18 }} />
              <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#38bdf8' }}>
                {resources.gems}
              </Typography>
            </Box>
            <IconButton onClick={onClose} size="small" sx={{ color: '#94a3b8' }}>
              <CloseIcon />
            </IconButton>
          </Box>
        </Box>

        {/* Pity Progress Bar */}
        <Box sx={{ mb: 3, p: 1.5, bgcolor: 'rgba(15, 23, 42, 0.7)', borderRadius: 2, border: '1px solid rgba(255,255,255,0.08)' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.6 }}>
            <Typography variant="caption" sx={{ color: '#cbd5e1', fontWeight: 600 }}>
              Bảo hiểm Pity (Chắc chắn nổ SSR/UR mỗi 40 lượt):
            </Typography>
            <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 800 }}>
              {pityCount} / {GACHA_BANNER.PITY_TARGET}
            </Typography>
          </Box>
          <Box sx={{ width: '100%', height: 6, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 1, overflow: 'hidden' }}>
            <Box
              sx={{
                width: `${(pityCount / GACHA_BANNER.PITY_TARGET) * 100}%`,
                height: '100%',
                bgcolor: '#eab308',
                boxShadow: '0 0 8px #eab308',
                transition: 'width 0.3s ease',
              }}
            />
          </Box>
        </Box>

        {/* Revealing Animation State */}
        {isRevealing && (
          <Box sx={{ py: 12, textAlign: 'center' }}>
            <SparkleIcon sx={{ fontSize: 64, color: '#eab308', animation: 'spin 1.5s linear infinite' }} />
            <Typography variant="h6" fontWeight={800} sx={{ mt: 2, color: '#f8fafc' }}>
              Đang mở Cổng Triệu Hồi Không Gian...
            </Typography>
            <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
          </Box>
        )}

        {/* Results Screen */}
        {!isRevealing && pullResults && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 2, color: '#38bdf8', textAlign: 'center' }}>
              ✨ KẾT QUẢ TRIỆU HỒI
            </Typography>
            <Grid container spacing={1.5} justifyContent="center">
              {pullResults.map((p, idx) => {
                const meta = RARITY_COLORS[p.species.rarity];
                return (
                  <Grid item xs={6} sm={4} md={2.4} key={idx}>
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: 'rgba(15, 23, 42, 0.9)',
                        border: `2px solid ${meta.border}`,
                        boxShadow: `0 0 16px ${meta.glow}`,
                        textAlign: 'center',
                        position: 'relative',
                        overflow: 'hidden',
                        transition: 'transform 0.2s',
                        '&:hover': { transform: 'scale(1.05)' },
                      }}
                    >
                      <Chip
                        label={meta.label}
                        size="small"
                        sx={{
                          position: 'absolute',
                          top: 6,
                          left: 6,
                          fontSize: '0.65rem',
                          height: 18,
                          bgcolor: meta.border,
                          color: '#000',
                          fontWeight: 900,
                        }}
                      />
                      {p.beast.isShiny && (
                        <Chip
                          label="SHINY ✨"
                          size="small"
                          sx={{
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            fontSize: '0.65rem',
                            height: 18,
                            bgcolor: '#fde047',
                            color: '#000',
                            fontWeight: 900,
                          }}
                        />
                      )}
                      <Box
                        component="img"
                        src={getBeastArtworkUrl(p.species.pokedexId)}
                        alt={p.species.name}
                        sx={{
                          width: 80,
                          height: 80,
                          objectFit: 'contain',
                          my: 1.5,
                          filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.5))',
                        }}
                      />
                      <Typography variant="subtitle2" fontWeight={800} sx={{ color: meta.text, fontSize: '0.85rem' }}>
                        {p.species.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: p.isNew ? '#22c55e' : '#94a3b8', display: 'block', fontWeight: 700 }}>
                        {p.isNew ? 'MỚI 🌟' : `Trùng (+${p.shardsReceived} Mảnh)`}
                      </Typography>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        )}

        {/* Banner Artwork Preview when not pulled */}
        {!isRevealing && !pullResults && (
          <Box
            sx={{
              p: 3,
              borderRadius: 3,
              bgcolor: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid rgba(255,255,255,0.06)',
              mb: 3,
              textAlign: 'center',
            }}
          >
            <Typography variant="h6" fontWeight={800} sx={{ color: '#f8fafc', mb: 1 }}>
              BANNER ĐẶC BIỆT: HƯ KHÔNG SIÊU THẦN & HẮC HỎA LONG
            </Typography>
            <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2, maxWidth: 520, mx: 'auto' }}>
              Tỉ lệ triệu hồi Thần Thoại UR (2%), Huyền Thoại SSR (8%), Sử Thi SR (30%). Bảo hiểm nổ SSR/UR chắc chắn mỗi 40 lượt quay!
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, my: 1 }}>
              <Box
                component="img"
                src={getBeastArtworkUrl(150)}
                alt="Void Emperor"
                sx={{ width: 100, height: 100, objectFit: 'contain', filter: 'drop-shadow(0 0 16px rgba(168,85,247,0.7))' }}
              />
              <Box
                component="img"
                src={getBeastArtworkUrl(6)}
                alt="Inferno Dragon"
                sx={{ width: 100, height: 100, objectFit: 'contain', filter: 'drop-shadow(0 0 16px rgba(239,68,68,0.7))' }}
              />
              <Box
                component="img"
                src={getBeastArtworkUrl(9)}
                alt="Leviathan Cannon"
                sx={{ width: 100, height: 100, objectFit: 'contain', filter: 'drop-shadow(0 0 16px rgba(56,189,248,0.7))' }}
              />
            </Box>
          </Box>
        )}

        {/* Action Pull Buttons */}
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}>
          <Button
            variant="outlined"
            onClick={() => handlePull(1)}
            disabled={isRevealing || resources.gems < GACHA_BANNER.COST_1X}
            sx={{
              borderColor: '#38bdf8',
              color: '#38bdf8',
              fontWeight: 800,
              px: 3,
              py: 1.2,
              borderRadius: 2,
              '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.1)', borderColor: '#38bdf8' },
            }}
          >
            QUAY 1 LẦN ({GACHA_BANNER.COST_1X} 💎)
          </Button>

          <Button
            variant="contained"
            onClick={() => handlePull(10)}
            disabled={isRevealing || resources.gems < GACHA_BANNER.COST_10X}
            sx={{
              background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
              color: '#000',
              fontWeight: 900,
              px: 4,
              py: 1.2,
              borderRadius: 2,
              boxShadow: '0 0 20px rgba(234, 179, 8, 0.5)',
              '&:hover': { background: 'linear-gradient(135deg, #facc15 0%, #eab308 100%)' },
            }}
          >
            QUAY 10 LẦN ({GACHA_BANNER.COST_10X} 💎)
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
};
