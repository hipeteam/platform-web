import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Button,
  LinearProgress,
  Chip,
  keyframes,
  IconButton,
} from '@mui/material';
import {
  FitnessCenter as TrainIcon,
  Close as CloseIcon,
  FlashOn as EnergyIcon,
  Bolt as SparkIcon,
  TouchApp as TapIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import { PlayerCreature } from '@/services/battlePetsApi';
import { petSound } from '../utils/petSoundFx';
import { useLanguage } from '@/lib/language-context';
import { formatElement, formatRole, translateSpeciesName } from '../utils/petI18n';

const dojoPulse = keyframes`
  0%, 100% { transform: scale(1); opacity: 0.8; }
  50% { transform: scale(1.06); opacity: 1; }
`;

const orbFloat = keyframes`
  0%, 100% { transform: translateY(0px) scale(1); filter: drop-shadow(0 0 10px rgba(245, 158, 11, 0.7)); }
  50% { transform: translateY(-8px) scale(1.1); filter: drop-shadow(0 0 20px rgba(239, 68, 68, 0.9)); }
`;

const energySurge = keyframes`
  0% { transform: scale(0.6); opacity: 1; }
  100% { transform: scale(2.2); opacity: 0; }
`;

interface TrainingDojoModalProps {
  open: boolean;
  onClose: () => void;
  creature: PlayerCreature;
  loading: boolean;
  onConfirmTraining: () => Promise<void>;
}

export function TrainingDojoModal({
  open,
  onClose,
  creature,
  loading,
  onConfirmTraining,
}: TrainingDojoModalProps) {
  const { t, lang } = useLanguage();

  const [tapsDone, setTapsDone] = useState(0);
  const totalTapsRequired = 4;
  const [activeOrbIndex, setActiveOrbIndex] = useState(0);
  const [creatureState, setCreatureState] = useState<'idle' | 'happy' | 'attacking'>('idle');
  const [shockwave, setShockwave] = useState(false);
  const [tapEffects, setTapEffects] = useState<Array<{ id: number; x: number; y: number; text: string }>>([]);

  // Reset progress when opened
  useEffect(() => {
    if (open) {
      setTapsDone(0);
      setActiveOrbIndex(0);
      setCreatureState('idle');
      setShockwave(false);
      setTapEffects([]);
    }
  }, [open]);

  // Orb coordinates relative to creature center (circle radius ~130px)
  const orbPositions = [
    { x: -110, y: -45, label: t('Huyệt Đan Điền', 'Core Rune'), icon: '🔥' },
    { x: 110, y: -45, label: t('Huyệt Phong Trì', 'Gale Rune'), icon: '⚡' },
    { x: -95, y: 75, label: t('Huyệt Dũng Tuyền', 'Earth Rune'), icon: '💎' },
    { x: 95, y: 75, label: t('Huyệt Bách Hội', 'Crown Rune'), icon: '🌟' },
  ];

  const handleOrbTap = async (index: number, e: React.MouseEvent) => {
    if (loading || tapsDone >= totalTapsRequired) return;
    if (index !== activeOrbIndex) return;

    petSound.playChannelling();

    const rect = e.currentTarget.getBoundingClientRect();
    const newEffect = {
      id: Date.now(),
      x: rect.width / 2,
      y: -15,
      text: `+25% ${t('Nguyên Khí!', 'Qi!')}`,
    };
    setTapEffects((prev) => [...prev, newEffect]);

    const nextTaps = tapsDone + 1;
    setTapsDone(nextTaps);
    setCreatureState(nextTaps % 2 === 0 ? 'attacking' : 'happy');

    if (nextTaps < totalTapsRequired) {
      setActiveOrbIndex(nextTaps);
      setTimeout(() => setCreatureState('idle'), 400);
    } else {
      // Completed all 4 orbs! Trigger Grand Shockwave and execute training!
      setShockwave(true);
      petSound.playCritHit();
      setCreatureState('attacking');

      setTimeout(async () => {
        await onConfirmTraining();
      }, 700);
    }
  };

  const handleFastForward = async () => {
    if (loading) return;
    setShockwave(true);
    petSound.playCritHit();
    await onConfirmTraining();
  };

  const progressPercent = Math.min(100, (tapsDone / totalTapsRequired) * 100);

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 6,
          background: 'linear-gradient(180deg, #18181b 0%, #09090b 100%)',
          border: '2px solid rgba(249, 115, 22, 0.4)',
          boxShadow: '0 25px 60px -15px rgba(249, 115, 22, 0.5)',
          overflow: 'hidden',
          position: 'relative',
        },
      }}
    >
      <Box sx={{ position: 'absolute', top: 16, right: 16, zIndex: 10 }}>
        <IconButton onClick={onClose} disabled={loading} size="small" sx={{ color: 'text.secondary' }}>
          <CloseIcon />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: { xs: 2.5, sm: 4 }, textAlign: 'center' }}>
        {/* Header */}
        <Chip
          icon={<EnergyIcon sx={{ color: '#f59e0b !important' }} />}
          label={t('VÕ ĐƯỜNG RÈN LUYỆN NGUYÊN TỐ', 'ELEMENTAL TRAINING DOJO')}
          sx={{
            fontWeight: 800,
            fontSize: '0.78rem',
            background: 'rgba(249, 115, 22, 0.15)',
            color: '#f97316',
            border: '1px solid rgba(249, 115, 22, 0.3)',
            mb: 1.5,
          }}
        />

        <Typography variant="h5" sx={{ fontWeight: 900 }}>
          {t('Nghi Thức Truyền Chân Khí Cho', 'Channelling Qi Into')} {creature.nickname}
        </Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
          {t(
            'Chạm lần lượt vào 4 điểm tụ khí nguyên tố xung quanh để kích hoạt dòng chảy sức mạnh tiềm ẩn!',
            'Tap all 4 elemental rune points around your creature to awaken their inner potential!',
          )}
        </Typography>

        {/* Channelling Progress Bar */}
        <Box sx={{ maxWidth: 360, mx: 'auto', mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700 }}>
              {t('Tụ Khí Đột Phá:', 'Channelling Progress:')} {tapsDone} / {totalTapsRequired}
            </Typography>
            <Typography variant="caption" sx={{ color: '#f59e0b', fontWeight: 800 }}>
              {progressPercent}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={progressPercent}
            color="warning"
            sx={{ height: 10, borderRadius: 5, bgcolor: 'rgba(255, 255, 255, 0.08)' }}
          />
        </Box>

        {/* Central Dojo Circle Stage */}
        <Box
          sx={{
            position: 'relative',
            width: 300,
            height: 300,
            mx: 'auto',
            my: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Outer Magic Array Ring */}
          <Box
            sx={{
              position: 'absolute',
              width: 270,
              height: 270,
              borderRadius: '50%',
              border: '2px dashed rgba(249, 115, 22, 0.4)',
              animation: `${dojoPulse} 3s ease-in-out infinite`,
            }}
          />

          {/* Shockwave Burst on Completion */}
          {shockwave && (
            <Box
              sx={{
                position: 'absolute',
                width: 280,
                height: 280,
                borderRadius: '50%',
                border: '4px solid #facc15',
                bgcolor: 'rgba(250, 204, 21, 0.25)',
                animation: `${energySurge} 0.6s ease-out forwards`,
                pointerEvents: 'none',
              }}
            />
          )}

          {/* Central Creature */}
          <CreatureVisual
            speciesId={creature.species_id}
            element={creature.element}
            size={160}
            state={creatureState}
            evolutionTier={creature.evolution_tier}
          />

          {/* 4 Interactive Channelling Orbs */}
          {orbPositions.map((orb, idx) => {
            const isCompleted = idx < tapsDone;
            const isCurrentTarget = idx === activeOrbIndex && tapsDone < totalTapsRequired;

            return (
              <Box
                key={idx}
                onClick={(e) => handleOrbTap(idx, e)}
                sx={{
                  position: 'absolute',
                  transform: `translate(${orb.x}px, ${orb.y}px)`,
                  cursor: isCurrentTarget ? 'pointer' : 'default',
                  zIndex: 5,
                  userSelect: 'none',
                }}
              >
                <Box
                  sx={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.4rem',
                    bgcolor: isCompleted
                      ? '#22c55e'
                      : isCurrentTarget
                      ? '#f59e0b'
                      : 'rgba(255, 255, 255, 0.1)',
                    border: isCurrentTarget
                      ? '3px solid #facc15'
                      : isCompleted
                      ? '2px solid #86efac'
                      : '1px solid rgba(255, 255, 255, 0.2)',
                    boxShadow: isCurrentTarget
                      ? '0 0 25px #f59e0b'
                      : isCompleted
                      ? '0 0 15px rgba(34, 197, 94, 0.5)'
                      : 'none',
                    animation: isCurrentTarget ? `${orbFloat} 1.5s ease-in-out infinite` : 'none',
                    transition: 'all 0.25s ease',
                    '&:active': isCurrentTarget ? { transform: 'scale(0.85)' } : undefined,
                  }}
                >
                  {isCompleted ? '✓' : orb.icon}
                </Box>

                {isCurrentTarget && (
                  <Chip
                    icon={<TapIcon sx={{ fontSize: '12px !important', color: '#fff !important' }} />}
                    label={t('Chạm!', 'Tap!')}
                    size="small"
                    sx={{
                      position: 'absolute',
                      bottom: -20,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      fontSize: '0.62rem',
                      fontWeight: 900,
                      bgcolor: '#ef4444',
                      color: '#fff',
                      height: 18,
                    }}
                  />
                )}
              </Box>
            );
          })}
        </Box>

        {/* Floating XP / Energy Effects */}
        {tapEffects.map((eff) => (
          <Typography
            key={eff.id}
            variant="caption"
            sx={{
              position: 'absolute',
              color: '#facc15',
              fontWeight: 900,
              fontSize: '0.85rem',
              textShadow: '0 0 8px rgba(0,0,0,0.9)',
              pointerEvents: 'none',
            }}
          >
            {eff.text}
          </Typography>
        ))}

        {/* Fast-forward Button */}
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center', gap: 1.5 }}>
          <Button
            variant="text"
            size="small"
            onClick={handleFastForward}
            disabled={loading}
            startIcon={<SparkIcon />}
            sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '0.8rem' }}
          >
            {loading ? t('Đang rèn luyện...', 'Training...') : t('⚡ Rèn luyện tức thì (Bỏ qua chạm)', '⚡ Instant Complete (Skip)')}
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
}
