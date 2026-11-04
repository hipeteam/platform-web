import { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  LinearProgress,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Tooltip,
  keyframes,
} from '@mui/material';
import {
  SportsEsports as BattleIcon,
  CheckCircle as VictoryIcon,
  Cancel as DefeatIcon,
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import {
  PlayerCreature,
  BattleResult,
  executePvEBattle,
} from '@/services/battlePetsApi';
import { petSound } from '../utils/petSoundFx';

const floatDamage = keyframes`
  0% { transform: translate(-50%, 0) scale(0.6); opacity: 0; }
  20% { transform: translate(-50%, -15px) scale(1.3); opacity: 1; }
  75% { transform: translate(-50%, -45px) scale(1.1); opacity: 1; }
  100% { transform: translate(-50%, -75px) scale(0.85); opacity: 0; }
`;

const arenaRumble = keyframes`
  0%, 100% { transform: translate(0, 0); }
  20% { transform: translate(-4px, 2px); }
  40% { transform: translate(4px, -2px); }
  60% { transform: translate(-3px, -1px); }
  80% { transform: translate(3px, 1px); }
`;

interface BattleArenaArenaProps {
  creature: PlayerCreature;
  guestId: string;
  onBattleFinished: (result: BattleResult) => void;
}

export function BattleArenaStage({
  creature,
  guestId,
  onBattleFinished,
}: BattleArenaArenaProps) {
  const [inBattle, setInBattle] = useState(false);
  const [battleResult, setBattleResult] = useState<BattleResult | null>(null);
  const [attacking, setAttacking] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [isMuted, setIsMuted] = useState(() => petSound.isMuted());
  const [floatingDamage, setFloatingDamage] = useState<{ id: number; text: string; isCrit?: boolean } | null>(null);

  const toggleMute = () => {
    setIsMuted(petSound.toggleMute());
  };

  const handleFight = async () => {
    setInBattle(true);
    setBattleResult(null);
    setAttacking(true);
    setFloatingDamage(null);

    // Initial attack sound
    const isCrit = Math.random() > 0.6;
    if (isCrit) {
      petSound.playCritHit();
    } else {
      petSound.playHit();
    }

    // Trigger visual hit impact
    setShaking(true);
    setTimeout(() => setShaking(false), 350);

    // Show floating damage over opponent
    const estimatedDmg = isCrit ? Math.floor(creature.attack * 1.6) : creature.attack;
    setFloatingDamage({
      id: Date.now(),
      text: `-${estimatedDmg} ${isCrit ? '💥 BẠO KÍCH!' : '⚔️'}`,
      isCrit,
    });

    try {
      const res = await executePvEBattle(guestId, creature.id);
      setTimeout(() => {
        setAttacking(false);
        setBattleResult(res);
        setInBattle(false);
        if (res.is_victory) {
          petSound.playVictory();
        } else {
          petSound.playDefeat();
        }
        onBattleFinished(res);
      }, 1100);
    } catch {
      setInBattle(false);
      setAttacking(false);
    }
  };

  return (
    <Box>
      {/* Header bar with Sound Toggle */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#ef4444' }}>
            ⚔️ Đấu Trường Nguyên Tố (Turn-Based PvE)
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Thách đấu quái thú hắc ám hoang dã. Kết quả chiến đấu và phần thưởng kinh nghiệm được tính toán trực tiếp từ máy chủ.
          </Typography>
        </Box>

        <Tooltip title={isMuted ? 'Bật âm thanh đấu trường' : 'Tắt âm thanh'}>
          <IconButton
            size="small"
            onClick={toggleMute}
            sx={{
              p: 1,
              borderRadius: '12px',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              bgcolor: isMuted ? 'rgba(0,0,0,0.2)' : 'rgba(239, 68, 68, 0.15)',
              color: isMuted ? 'text.secondary' : '#ef4444',
            }}
          >
            {isMuted ? <VolumeOffIcon fontSize="small" /> : <VolumeUpIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
      </Box>

      {/* Battlefield Display */}
      <Paper
        elevation={0}
        sx={{
          height: 380,
          borderRadius: 5,
          background: 'linear-gradient(180deg, #18181b 0%, #27272a 100%)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          p: 3,
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          overflow: 'hidden',
          animation: shaking ? `${arenaRumble} 0.35s ease-in-out` : 'none',
        }}
      >
        {/* Player Creature Side */}
        <Box sx={{ textAlign: 'center', zIndex: 2, minWidth: 200 }}>
          <Chip label="ĐỒNG MINH" color="primary" size="small" sx={{ fontWeight: 800, mb: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {creature.nickname}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
            Lv.{creature.level} • {creature.element.toUpperCase()}
          </Typography>

          <Box sx={{ width: 140, mx: 'auto', mb: 1 }}>
            <LinearProgress variant="determinate" value={100} color="success" sx={{ height: 6, borderRadius: 3 }} />
            <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>
              HP: {creature.max_hp} / {creature.max_hp}
            </Typography>
          </Box>

          <CreatureVisual
            speciesId={creature.species_id}
            element={creature.element}
            size={160}
            isAttacking={attacking}
          />
        </Box>

        {/* Center VS Indicator */}
        <Box sx={{ textAlign: 'center', zIndex: 2 }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 900,
              fontStyle: 'italic',
              background: 'linear-gradient(135deg, #f97316, #ef4444)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            VS
          </Typography>
          <Button
            variant="contained"
            disabled={inBattle}
            onClick={handleFight}
            startIcon={inBattle ? <CircularProgress size={16} color="inherit" /> : <BattleIcon />}
            sx={{
              mt: 2,
              px: 3.5,
              py: 1.2,
              borderRadius: 3,
              fontWeight: 800,
              textTransform: 'none',
              background: 'linear-gradient(135deg, #ef4444, #b91c1c)',
              boxShadow: '0 8px 20px -5px rgba(239, 68, 68, 0.6)',
              '&:hover': {
                background: 'linear-gradient(135deg, #dc2626, #991b1b)',
              },
            }}
          >
            {inBattle ? 'Đang quyết đấu...' : 'Giao đấu ngay!'}
          </Button>
        </Box>

        {/* Wild Opponent Side */}
        <Box sx={{ textAlign: 'center', zIndex: 2, minWidth: 200, position: 'relative' }}>
          {/* Floating Damage Number */}
          {floatingDamage && (
            <Box
              key={floatingDamage.id}
              sx={{
                position: 'absolute',
                top: 20,
                left: '50%',
                fontWeight: 900,
                fontSize: floatingDamage.isCrit ? '1.5rem' : '1.2rem',
                color: floatingDamage.isCrit ? '#facc15' : '#ef4444',
                textShadow: '0 0 10px rgba(0,0,0,0.8), 0 2px 4px rgba(0,0,0,0.6)',
                zIndex: 10,
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
                animation: `${floatDamage} 1s ease-out forwards`,
              }}
            >
              {floatingDamage.text}
            </Box>
          )}

          <Chip label="ĐỐI THỦ HOANG DÃ" color="error" size="small" sx={{ fontWeight: 800, mb: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {battleResult?.opponent_name || 'Bạch Hổ Hắc Ám'}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
            Tinh Anh Vực Thẳm • Dark
          </Typography>

          <Box sx={{ width: 140, mx: 'auto', mb: 1 }}>
            <LinearProgress
              variant="determinate"
              value={battleResult ? (battleResult.is_victory ? 0 : 35) : 100}
              color="error"
              sx={{
                height: 6,
                borderRadius: 3,
                transition: 'value 0.6s ease-out',
              }}
            />
            <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>
              HP: {battleResult?.is_victory ? '0 / 480' : '480 / 480'}
            </Typography>
          </Box>

          <CreatureVisual
            speciesId="shadow_abyss_tiger"
            element="dark"
            size={160}
          />
        </Box>
      </Paper>

      {/* Combat Log Record */}
      {battleResult && (
        <Paper
          elevation={0}
          sx={{
            mt: 3,
            p: 3,
            borderRadius: 4,
            background: 'rgba(255, 255, 255, 0.03)',
            border: battleResult.is_victory ? '1px solid #22c55e' : '1px solid #ef4444',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
            {battleResult.is_victory ? (
              <VictoryIcon sx={{ color: '#22c55e', fontSize: 32 }} />
            ) : (
              <DefeatIcon sx={{ color: '#ef4444', fontSize: 32 }} />
            )}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                {battleResult.is_victory ? 'CHIẾN THẮNG HUY HOÀNG!' : 'THẤT BẠI TIẾC NUỐI!'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Phần thưởng: +{battleResult.coins_reward} Xu • +{battleResult.xp_reward} XP
                {battleResult.level_up && ' • THĂNG CẤP! ⭐'}
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ my: 1.5, opacity: 0.1 }} />

          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#f59e0b' }}>
            📜 Nhật Ký Đòn Đánh Chi Tiết:
          </Typography>
          <Box sx={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {battleResult.combat_log.map((log, idx) => (
              <Typography key={idx} variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'text.secondary' }}>
                {log}
              </Typography>
            ))}
          </Box>
        </Paper>
      )}
    </Box>
  );
}
