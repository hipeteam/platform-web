import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Grid,
  LinearProgress,
  Chip,
  CircularProgress,
  Divider,
} from '@mui/material';
import {
  SportsEsports as BattleIcon,
  EmojiEvents as TrophyIcon,
  Shield as ShieldIcon,
  FlashOn as AttackIcon,
  CheckCircle as VictoryIcon,
  Cancel as DefeatIcon,
} from '@mui/icons-material';
import { CreatureVisual } from './CreatureVisual';
import {
  PlayerCreature,
  BattleResult,
  executePvEBattle,
} from '@/services/battlePetsApi';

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

  const handleFight = async () => {
    setInBattle(true);
    setBattleResult(null);
    setAttacking(true);

    try {
      const res = await executePvEBattle(guestId, creature.id);
      setTimeout(() => {
        setAttacking(false);
        setBattleResult(res);
        setInBattle(false);
        onBattleFinished(res);
      }, 1000);
    } catch {
      setInBattle(false);
      setAttacking(false);
    }
  };

  return (
    <Box>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#ef4444' }}>
          ⚔️ Elemental Battle Arena (Turn-Based PvE)
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Engage in tactical turn-based combat against wild abyssal monsters. Results and rewards are calculated directly on the server.
        </Typography>
      </Box>

      {/* Battlefield Display */}
      <Paper
        elevation={0}
        sx={{
          height: 360,
          borderRadius: 5,
          background: 'linear-gradient(180deg, #18181b 0%, #27272a 100%)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          p: 3,
          position: 'relative',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          overflow: 'hidden',
        }}
      >
        {/* Player Creature Side */}
        <Box sx={{ textAlign: 'center', zIndex: 2, minWidth: 200 }}>
          <Chip label="ALLY" color="primary" size="small" sx={{ fontWeight: 800, mb: 1 }} />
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
            }}
          >
            {inBattle ? 'Fighting...' : 'Battle Now!'}
          </Button>
        </Box>

        {/* Wild Opponent Side */}
        <Box sx={{ textAlign: 'center', zIndex: 2, minWidth: 200 }}>
          <Chip label="OPPONENT" color="error" size="small" sx={{ fontWeight: 800, mb: 1 }} />
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            {battleResult?.opponent_name || 'Wild Fiend'}
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
            Wild Abyss Elite
          </Typography>

          <Box sx={{ width: 140, mx: 'auto', mb: 1 }}>
            <LinearProgress
              variant="determinate"
              value={battleResult?.is_victory ? 0 : 100}
              color="error"
              sx={{ height: 6, borderRadius: 3 }}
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
                {battleResult.is_victory ? 'VICTORY ACHIEVED!' : 'DEFEATED!'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Reward: +{battleResult.coins_reward} Coins • +{battleResult.xp_reward} XP
                {battleResult.level_up && ' • LEVEL UP! ⭐'}
              </Typography>
            </Box>
          </Box>

          <Divider sx={{ my: 1.5, opacity: 0.1 }} />

          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#f59e0b' }}>
            📜 Server Battle Action Log:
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
