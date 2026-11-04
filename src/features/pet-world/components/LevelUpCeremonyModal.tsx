import { useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Button,
  Grid,
  Chip,
  keyframes,
  Stack,
} from '@mui/material';
import {
  Favorite as HpIcon,
  FlashOn as AtkIcon,
  Shield as DefIcon,
  Speed as SpdIcon,
  AutoAwesome as SparkleIcon,
  CheckCircle as ConfirmIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import { PlayerCreature } from '@/services/battlePetsApi';
import { petSound } from '../utils/petSoundFx';
import { useLanguage } from '@/lib/language-context';
import { formatElement, formatRole, formatTier, translateSpeciesName } from '../utils/petI18n';

const celebrateRotate = keyframes`
  0% { transform: rotate(0deg) scale(1); }
  50% { transform: rotate(180deg) scale(1.1); }
  100% { transform: rotate(360deg) scale(1); }
`;

const pulseGlow = keyframes`
  0%, 100% { box-shadow: 0 0 25px rgba(249, 115, 22, 0.4), inset 0 0 20px rgba(249, 115, 22, 0.2); }
  50% { box-shadow: 0 0 50px rgba(234, 179, 8, 0.8), inset 0 0 35px rgba(234, 179, 8, 0.4); }
`;

const statPop = keyframes`
  0% { transform: scale(0.8); opacity: 0; }
  70% { transform: scale(1.1); }
  100% { transform: scale(1); opacity: 1; }
`;

interface LevelUpCeremonyModalProps {
  open: boolean;
  onClose: () => void;
  oldCreature: PlayerCreature | null;
  newCreature: PlayerCreature | null;
  isEvolution?: boolean;
}

export function LevelUpCeremonyModal({
  open,
  onClose,
  oldCreature,
  newCreature,
  isEvolution = false,
}: LevelUpCeremonyModalProps) {
  const { t, lang } = useLanguage();

  useEffect(() => {
    if (open) {
      if (isEvolution) {
        petSound.playEvolve();
      } else {
        petSound.playLevelUp();
      }
    }
  }, [open, isEvolution]);

  if (!oldCreature || !newCreature) return null;

  const hpDiff = newCreature.max_hp - oldCreature.max_hp;
  const atkDiff = newCreature.attack - oldCreature.attack;
  const defDiff = newCreature.defense - oldCreature.defense;
  const spdDiff = newCreature.speed - oldCreature.speed;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 6,
          background: 'linear-gradient(180deg, #18181b 0%, #09090b 100%)',
          border: isEvolution ? '2px solid #a855f7' : '2px solid #f59e0b',
          boxShadow: isEvolution
            ? '0 25px 60px -15px rgba(168, 85, 247, 0.6)'
            : '0 25px 60px -15px rgba(245, 158, 11, 0.6)',
          overflow: 'hidden',
          position: 'relative',
        },
      }}
    >
      {/* Background Rotating Aura Effect */}
      <Box
        sx={{
          position: 'absolute',
          top: '-15%',
          left: '50%',
          width: 480,
          height: 480,
          transform: 'translateX(-50%)',
          borderRadius: '50%',
          background: isEvolution
            ? 'radial-gradient(circle, rgba(168, 85, 247, 0.35) 0%, rgba(236, 72, 153, 0.15) 50%, transparent 70%)'
            : 'radial-gradient(circle, rgba(245, 158, 11, 0.4) 0%, rgba(239, 68, 68, 0.15) 50%, transparent 70%)',
          animation: `${celebrateRotate} 20s linear infinite`,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <DialogContent sx={{ p: { xs: 2.5, sm: 4 }, textAlign: 'center', zIndex: 1 }}>
        {/* Celebration Badges */}
        <Chip
          icon={<SparkleIcon sx={{ color: '#fff !important' }} />}
          label={
            isEvolution
              ? t('✨ ĐỘT PHÁ TIẾN HÓA THÀNH CÔNG ✨', '✨ EVOLUTION ASCENSION COMPLETED ✨')
              : t('⭐ THĂNG CẤP CHIẾN BINH THÀNH CÔNG ⭐', '⭐ LEVEL UP CEREMONY ⭐')
          }
          sx={{
            fontWeight: 900,
            fontSize: '0.8rem',
            letterSpacing: '0.05em',
            background: isEvolution
              ? 'linear-gradient(135deg, #a855f7, #ec4899)'
              : 'linear-gradient(135deg, #f59e0b, #ef4444)',
            color: '#fff',
            mb: 2,
            px: 1,
            py: 0.5,
          }}
        />

        <Typography
          variant="h4"
          sx={{
            fontWeight: 900,
            background: isEvolution
              ? 'linear-gradient(135deg, #c084fc, #f472b6, #e879f9)'
              : 'linear-gradient(135deg, #fde047, #f97316, #ef4444)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            mb: 0.5,
          }}
        >
          {newCreature.nickname}
        </Typography>

        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
          {translateSpeciesName(newCreature.species_id, lang)} • {formatElement(newCreature.element, lang)} • {formatRole(newCreature.role, lang)}
        </Typography>

        {/* Creature Hero Visual */}
        <Box
          sx={{
            my: 2,
            display: 'inline-block',
            p: 2,
            borderRadius: '50%',
            animation: `${pulseGlow} 2.5s ease-in-out infinite`,
          }}
        >
          <CreatureVisual
            speciesId={newCreature.species_id}
            element={newCreature.element}
            size={170}
            state="victory"
            evolutionTier={newCreature.evolution_tier}
          />
        </Box>

        {/* Level or Tier Progress Transition */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 2,
            my: 1.5,
          }}
        >
          {isEvolution ? (
            <>
              <Chip label={formatTier(oldCreature.evolution_tier, lang)} sx={{ fontWeight: 800, fontSize: '0.9rem' }} />
              <Typography variant="h6" sx={{ color: '#a855f7', fontWeight: 900 }}>➔</Typography>
              <Chip
                label={formatTier(newCreature.evolution_tier, lang)}
                color="secondary"
                sx={{ fontWeight: 900, fontSize: '1rem', px: 1, bgcolor: '#a855f7' }}
              />
            </>
          ) : (
            <>
              <Chip label={`Lv.${oldCreature.level}`} sx={{ fontWeight: 800, fontSize: '0.9rem' }} />
              <Typography variant="h6" sx={{ color: '#f59e0b', fontWeight: 900 }}>➔</Typography>
              <Chip
                label={`Lv.${newCreature.level}`}
                color="warning"
                sx={{ fontWeight: 900, fontSize: '1rem', px: 1 }}
              />
            </>
          )}
        </Box>

        {/* Stat Growth Breakdown Table */}
        <Box
          sx={{
            mt: 2.5,
            mb: 3,
            p: 2,
            borderRadius: 4,
            bgcolor: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 800, display: 'block', mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            {t('⚡ CHỈ SỐ CHIẾN BINH GIA TĂNG MẠNH MẼ ⚡', '⚡ COMBAT ATTRIBUTES EMPOWERED ⚡')}
          </Typography>

          <Grid container spacing={1.5}>
            {/* HP */}
            <Grid item xs={6} sm={3}>
              <Box sx={{ p: 1, borderRadius: 3, bgcolor: 'rgba(34, 197, 94, 0.08)', border: '1px solid rgba(34, 197, 94, 0.25)', animation: `${statPop} 0.5s ease-out` }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, mb: 0.5 }}>
                  <HpIcon sx={{ color: '#22c55e', fontSize: 16 }} />
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#22c55e' }}>HP</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 900 }}>
                  {oldCreature.max_hp} ➔ {newCreature.max_hp}
                </Typography>
                {hpDiff > 0 && (
                  <Typography variant="caption" sx={{ color: '#22c55e', fontWeight: 800, fontSize: '0.72rem' }}>
                    +{hpDiff}
                  </Typography>
                )}
              </Box>
            </Grid>

            {/* ATK */}
            <Grid item xs={6} sm={3}>
              <Box sx={{ p: 1, borderRadius: 3, bgcolor: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', animation: `${statPop} 0.6s ease-out` }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, mb: 0.5 }}>
                  <AtkIcon sx={{ color: '#ef4444', fontSize: 16 }} />
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#ef4444' }}>ATK</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 900 }}>
                  {oldCreature.attack} ➔ {newCreature.attack}
                </Typography>
                {atkDiff > 0 && (
                  <Typography variant="caption" sx={{ color: '#ef4444', fontWeight: 800, fontSize: '0.72rem' }}>
                    +{atkDiff}
                  </Typography>
                )}
              </Box>
            </Grid>

            {/* DEF */}
            <Grid item xs={6} sm={3}>
              <Box sx={{ p: 1, borderRadius: 3, bgcolor: 'rgba(59, 130, 246, 0.08)', border: '1px solid rgba(59, 130, 246, 0.25)', animation: `${statPop} 0.7s ease-out` }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, mb: 0.5 }}>
                  <DefIcon sx={{ color: '#3b82f6', fontSize: 16 }} />
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#3b82f6' }}>DEF</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 900 }}>
                  {oldCreature.defense} ➔ {newCreature.defense}
                </Typography>
                {defDiff > 0 && (
                  <Typography variant="caption" sx={{ color: '#3b82f6', fontWeight: 800, fontSize: '0.72rem' }}>
                    +{defDiff}
                  </Typography>
                )}
              </Box>
            </Grid>

            {/* SPD */}
            <Grid item xs={6} sm={3}>
              <Box sx={{ p: 1, borderRadius: 3, bgcolor: 'rgba(234, 179, 8, 0.08)', border: '1px solid rgba(234, 179, 8, 0.25)', animation: `${statPop} 0.8s ease-out` }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5, mb: 0.5 }}>
                  <SpdIcon sx={{ color: '#eab308', fontSize: 16 }} />
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#eab308' }}>SPD</Typography>
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 900 }}>
                  {oldCreature.speed} ➔ {newCreature.speed}
                </Typography>
                {spdDiff > 0 && (
                  <Typography variant="caption" sx={{ color: '#eab308', fontWeight: 800, fontSize: '0.72rem' }}>
                    +{spdDiff}
                  </Typography>
                )}
              </Box>
            </Grid>
          </Grid>

          {newCreature.level >= 5 && oldCreature.level < 5 && (
            <Box sx={{ mt: 1.5, p: 1, borderRadius: 2, bgcolor: 'rgba(168, 85, 247, 0.15)', border: '1px dashed #a855f7' }}>
              <Typography variant="caption" sx={{ color: '#c084fc', fontWeight: 800 }}>
                🔥 {t('CHÚC MỪNG! ĐÃ MỞ KHÓA ĐIỀU KIỆN ĐỘT PHÁ TIẾN HÓA (LV.5)!', 'CONGRATULATIONS! EVOLUTION CRITERIA UNLOCKED (LV.5)!')}
              </Typography>
            </Box>
          )}
        </Box>

        {/* CTA Button */}
        <Button
          variant="contained"
          size="large"
          fullWidth
          onClick={onClose}
          startIcon={<ConfirmIcon />}
          sx={{
            py: 1.4,
            borderRadius: 3.5,
            fontWeight: 900,
            fontSize: '1rem',
            textTransform: 'none',
            background: isEvolution
              ? 'linear-gradient(135deg, #a855f7, #ec4899)'
              : 'linear-gradient(135deg, #f59e0b, #ef4444)',
            boxShadow: isEvolution
              ? '0 10px 25px -5px rgba(168, 85, 247, 0.6)'
              : '0 10px 25px -5px rgba(245, 158, 11, 0.6)',
            '&:hover': {
              background: isEvolution
                ? 'linear-gradient(135deg, #9333ea, #db2777)'
                : 'linear-gradient(135deg, #d97706, #dc2626)',
            },
          }}
        >
          {t('Tiếp Tục Chinh Phục Thế Giới! ⚔️', 'Continue Your Battle Journey! ⚔️')}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
