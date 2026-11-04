import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
  Chip,
  Tooltip,
} from '@mui/material';
import {
  VolumeUp as SoundOnIcon,
  VolumeOff as SoundMuteIcon,
  Timer as TimerIcon,
  FlashOn as CritIcon,
} from '@mui/icons-material';
import type { Creature, PetSkill, ElementType } from '../types';
import { CreatureBattleSprite } from './CreatureBattleSprite';
import { combatAudio } from '../services/combatAudio';

export interface CombatArena2DProps {
  playerPet: Creature;
  opponentPet: {
    petId: string;
    speciesId?: string;
    name: string;
    maxHp: number;
    currentHp: number;
    element?: ElementType;
  };
  currentTurn: number;
  turnSecondsLeft: number;
  isActionSubmitted: boolean;
  onSelectSkill: (skillId: string) => void;
  combatLogs?: string[];
}

export const CombatArena2D: React.FC<CombatArena2DProps> = ({
  playerPet,
  opponentPet,
  currentTurn,
  turnSecondsLeft,
  isActionSubmitted,
  onSelectSkill,
  combatLogs = [],
}) => {
  // Sound mute state
  const [isMuted, setIsMuted] = useState(() => combatAudio.getMuted());
  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    combatAudio.setMuted(next);
  };

  // Combat Animation States
  const [playerState, setPlayerState] = useState<'idle' | 'attacking' | 'hurt' | 'fainted'>('idle');
  const [oppState, setOppState] = useState<'idle' | 'attacking' | 'hurt' | 'fainted'>('idle');
  const [screenShake, setScreenShake] = useState(false);

  // Floating Combat Texts
  const [playerFloating, setPlayerFloating] = useState<{ text: string; isCrit?: boolean; id: number } | null>(null);
  const [oppFloating, setOppFloating] = useState<{ text: string; isCrit?: boolean; id: number } | null>(null);

  // Active VFX projectile
  const [vfx, setVfx] = useState<{ type: 'fire' | 'lightning' | 'water' | 'earth'; dir: 'to_opp' | 'to_me'; id: number } | null>(null);

  // Delayed Ghost Health bars
  const [oppGhostHp, setOppGhostHp] = useState(opponentPet.currentHp);
  const [playerGhostHp, setPlayerGhostHp] = useState(playerPet.current_hp);

  // Sync ghost HP smoothly with delay
  useEffect(() => {
    const t = setTimeout(() => {
      setOppGhostHp(opponentPet.currentHp);
    }, 450);
    return () => clearTimeout(t);
  }, [opponentPet.currentHp]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPlayerGhostHp(playerPet.current_hp);
    }, 450);
    return () => clearTimeout(t);
  }, [playerPet.current_hp]);

  // Track combat logs to trigger hit animations & sounds automatically
  const lastLogRef = useRef<string>('');
  useEffect(() => {
    if (combatLogs.length === 0) return;
    const latestLog = combatLogs[combatLogs.length - 1];
    if (latestLog === lastLogRef.current) return;
    lastLogRef.current = latestLog;

    const isCrit = latestLog.includes('CHÍ MẠNG') || latestLog.includes('CRITICAL');
    const matchDmg = latestLog.match(/(\d+)\s*(sát thương|damage|DMG)/i);
    const dmg = matchDmg ? matchDmg[1] : '120';

    // If opponent attacked player
    if (latestLog.includes(opponentPet.name) && latestLog.includes('tấn công')) {
      setOppState('attacking');
      combatAudio.playWhoosh();

      setTimeout(() => {
        setOppState('idle');
        setPlayerState('hurt');
        setScreenShake(true);
        combatAudio.playHit(isCrit);
        setPlayerFloating({ text: `-${dmg} ${isCrit ? '💥' : ''}`, isCrit, id: Date.now() });

        setTimeout(() => {
          setPlayerState('idle');
          setScreenShake(false);
        }, 500);
      }, 350);
    }
    // If player attacked opponent
    else if (latestLog.includes(playerPet.nickname || playerPet.name)) {
      setPlayerState('attacking');
      combatAudio.playWhoosh();

      setTimeout(() => {
        setPlayerState('idle');
        setOppState('hurt');
        setScreenShake(true);
        combatAudio.playHit(isCrit);
        setOppFloating({ text: `-${dmg} ${isCrit ? '💥' : ''}`, isCrit, id: Date.now() });

        setTimeout(() => {
          setOppState('idle');
          setScreenShake(false);
        }, 500);
      }, 350);
    }
  }, [combatLogs, opponentPet.name, playerPet.name, playerPet.nickname]);

  // Skill trigger with instant visual and audio gratification
  const handleCastSkill = (skill: PetSkill) => {
    if (isActionSubmitted) return;

    // Trigger player lunging animation
    setPlayerState('attacking');
    combatAudio.playWhoosh();

    const elem = (playerPet.element || 'fire').toLowerCase();
    if (elem.includes('fire')) combatAudio.playFire();
    else if (elem.includes('lightning')) combatAudio.playLightning();
    else if (elem.includes('water') || elem.includes('ice')) combatAudio.playWaterIce();
    else combatAudio.playHit();

    // Trigger projectile VFX
    const vfxType: 'fire' | 'lightning' | 'water' | 'earth' = elem.includes('fire')
      ? 'fire'
      : elem.includes('lightning')
      ? 'lightning'
      : elem.includes('water')
      ? 'water'
      : 'earth';

    setVfx({ type: vfxType, dir: 'to_opp', id: Date.now() });

    // Impact opponent
    setTimeout(() => {
      setPlayerState('idle');
      setOppState('hurt');
      setScreenShake(true);
      combatAudio.playHit(true);

      const estDmg = skill.power ? Math.round(skill.power * (playerPet.attack / 50)) : 110;
      setOppFloating({ text: `-${estDmg} 💥`, isCrit: true, id: Date.now() });

      setTimeout(() => {
        setOppState('idle');
        setScreenShake(false);
        setVfx(null);
      }, 500);
    }, 400);

    onSelectSkill(skill.id);
  };

  const oppHpPct = Math.max(0, Math.min(100, (opponentPet.currentHp / opponentPet.maxHp) * 100));
  const oppGhostHpPct = Math.max(0, Math.min(100, (oppGhostHp / opponentPet.maxHp) * 100));

  const myHpPct = Math.max(0, Math.min(100, (playerPet.current_hp / playerPet.max_hp) * 100));
  const myGhostHpPct = Math.max(0, Math.min(100, (playerGhostHp / playerPet.max_hp) * 100));

  return (
    <Box
      sx={{
        position: 'relative',
        borderRadius: '24px',
        overflow: 'hidden',
        bgcolor: '#0a0f1d',
        border: '1px solid rgba(56, 189, 248, 0.25)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)',
        animation: screenShake ? 'screenShake 0.4s cubic-bezier(.36,.07,.19,.97) both' : 'none',
        '@keyframes screenShake': {
          '10%, 90%': { transform: 'translate3d(-3px, 1px, 0)' },
          '20%, 80%': { transform: 'translate3d(4px, -2px, 0)' },
          '30%, 50%, 70%': { transform: 'translate3d(-5px, 2px, 0)' },
          '40%, 60%': { transform: 'translate3d(5px, -1px, 0)' },
        },
      }}
    >
      {/* 1. Battlefield Arena Stage (Perspective 2D Platform with Lighting) */}
      <Box
        sx={{
          position: 'relative',
          height: { xs: 340, sm: 380, md: 420 },
          width: '100%',
          background: 'linear-gradient(180deg, #091224 0%, #0d1e3a 50%, #152238 100%)',
          overflow: 'hidden',
        }}
      >
        {/* Background Ambient Mist & Arena Lighting */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(circle at 50% 30%, rgba(56, 189, 248, 0.15) 0%, transparent 60%),
                              radial-gradient(circle at 80% 20%, rgba(239, 68, 68, 0.1) 0%, transparent 50%),
                              linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
                              linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)`,
            backgroundSize: '100% 100%, 100% 100%, 40px 40px, 40px 40px',
            opacity: 0.8,
          }}
        />

        {/* Floating Arena Spark Particles */}
        <Box
          sx={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            '&::before, &::after': {
              content: '""',
              position: 'absolute',
              width: 4,
              height: 4,
              borderRadius: '50%',
              bgcolor: '#fbbf24',
              boxShadow: '0 0 10px #fbbf24, 80px -60px 0 #38bdf8, 240px -120px 0 #f43f5e, 400px -40px 0 #34d399',
              animation: 'sparkDrift 6s linear infinite',
            },
            '@keyframes sparkDrift': {
              '0%': { transform: 'translateY(100px)', opacity: 0 },
              '30%': { opacity: 0.8 },
              '100%': { transform: 'translateY(-300px)', opacity: 0 },
            },
          }}
        />

        {/* Perspective Combat Stage Rings (Ground) */}
        {/* Opponent Ground Ring (Top-Right) */}
        <Box
          sx={{
            position: 'absolute',
            top: { xs: '38%', sm: '36%' },
            right: { xs: '12%', sm: '18%' },
            width: { xs: 130, sm: 160 },
            height: { xs: 45, sm: 55 },
            borderRadius: '50%',
            border: '2px solid rgba(239, 68, 68, 0.4)',
            background: 'radial-gradient(ellipse, rgba(239, 68, 68, 0.25) 0%, transparent 70%)',
            transform: 'rotateX(60deg)',
            boxShadow: '0 0 25px rgba(239, 68, 68, 0.3)',
          }}
        />

        {/* Player Ground Ring (Bottom-Left) */}
        <Box
          sx={{
            position: 'absolute',
            bottom: { xs: '20%', sm: '18%' },
            left: { xs: '10%', sm: '16%' },
            width: { xs: 150, sm: 190 },
            height: { xs: 55, sm: 65 },
            borderRadius: '50%',
            border: '2px solid rgba(56, 189, 248, 0.5)',
            background: 'radial-gradient(ellipse, rgba(56, 189, 248, 0.3) 0%, transparent 70%)',
            transform: 'rotateX(60deg)',
            boxShadow: '0 0 30px rgba(56, 189, 248, 0.4)',
          }}
        />

        {/* Audio Mute & Arena Controls Overlay */}
        <Box sx={{ position: 'absolute', top: 14, right: 14, zIndex: 12 }}>
          <Tooltip title={isMuted ? 'Bật âm thanh chiến đấu' : 'Tắt âm thanh chiến đấu'}>
            <IconButton
              size="small"
              onClick={toggleMute}
              sx={{
                bgcolor: 'rgba(15, 23, 42, 0.75)',
                color: isMuted ? '#94a3b8' : '#38bdf8',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                '&:hover': { bgcolor: 'rgba(56, 189, 248, 0.2)' },
              }}
            >
              {isMuted ? <SoundMuteIcon fontSize="small" /> : <SoundOnIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        </Box>

        {/* Turn & Countdown Center Badge */}
        <Box
          sx={{
            position: 'absolute',
            top: 14,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 12,
            px: 2,
            py: 0.5,
            borderRadius: '16px',
            bgcolor: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid rgba(56, 189, 248, 0.4)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            gap: 1.2,
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 900, color: '#38bdf8', letterSpacing: '0.05em' }}>
            ⚔️ HIỆP {currentTurn}
          </Typography>
          <Box sx={{ width: 1, height: 12, bgcolor: 'rgba(255,255,255,0.2)' }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
            <TimerIcon sx={{ fontSize: '0.9rem', color: turnSecondsLeft <= 5 ? '#ef4444' : '#fbbf24' }} />
            <Typography
              variant="caption"
              sx={{
                fontWeight: 900,
                color: turnSecondsLeft <= 5 ? '#ef4444' : '#ffffff',
                minWidth: 22,
              }}
            >
              {turnSecondsLeft}s
            </Typography>
          </Box>
        </Box>

        {/* OPPONENT HUD & FIGHTER (Top Right) */}
        <Box
          sx={{
            position: 'absolute',
            top: { xs: 55, sm: 60 },
            right: { xs: 16, sm: 30 },
            width: { xs: 180, sm: 240 },
            zIndex: 11,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#ffffff', fontSize: '0.9rem' }}>
              {opponentPet.name}
            </Typography>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#f87171' }}>
              {opponentPet.currentHp}/{opponentPet.maxHp} HP
            </Typography>
          </Box>

          {/* Health Bar with Delayed Ghost Bar */}
          <Box sx={{ position: 'relative', width: '100%', height: 10, borderRadius: 5, bgcolor: 'rgba(0,0,0,0.6)', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.15)' }}>
            {/* Ghost Bar (orange/yellow delayed) */}
            <Box sx={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${oppGhostHpPct}%`, bgcolor: '#f59e0b', transition: 'width 0.5s ease-out' }} />
            {/* Real Bar */}
            <Box sx={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${oppHpPct}%`, background: 'linear-gradient(90deg, #ef4444, #f87171)', transition: 'width 0.2s ease-in' }} />
          </Box>
        </Box>

        {/* Opponent 2D Sprite on Ground */}
        <Box
          sx={{
            position: 'absolute',
            top: { xs: '20%', sm: '18%' },
            right: { xs: '15%', sm: '21%' },
            zIndex: oppState === 'attacking' ? 15 : 5,
          }}
        >
          <CreatureBattleSprite
            name={opponentPet.name}
            speciesId={opponentPet.speciesId || 'ember_wolf'}
            element={opponentPet.element || 'fire'}
            isOpponent
            state={oppState}
            floatingText={oppFloating}
          />
        </Box>

        {/* PLAYER HUD & FIGHTER (Bottom Left) */}
        <Box
          sx={{
            position: 'absolute',
            bottom: { xs: 80, sm: 90 },
            left: { xs: 16, sm: 30 },
            width: { xs: 190, sm: 260 },
            zIndex: 11,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
              <Typography variant="body2" sx={{ fontWeight: 800, color: '#ffffff', fontSize: '0.92rem' }}>
                {playerPet.nickname || playerPet.name}
              </Typography>
              <Chip label={`Lv.${playerPet.level}`} size="small" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800, bgcolor: 'rgba(56, 189, 248, 0.25)', color: '#38bdf8' }} />
            </Box>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#34d399' }}>
              {playerPet.current_hp}/{playerPet.max_hp} HP
            </Typography>
          </Box>

          {/* Health Bar with Delayed Ghost Bar */}
          <Box sx={{ position: 'relative', width: '100%', height: 11, borderRadius: 5.5, bgcolor: 'rgba(0,0,0,0.6)', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.15)' }}>
            {/* Ghost Bar */}
            <Box sx={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${myGhostHpPct}%`, bgcolor: '#f59e0b', transition: 'width 0.5s ease-out' }} />
            {/* Real Bar */}
            <Box sx={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${myHpPct}%`, background: 'linear-gradient(90deg, #10b981, #34d399)', transition: 'width 0.2s ease-in' }} />
          </Box>
        </Box>

        {/* Player 2D Sprite on Ground */}
        <Box
          sx={{
            position: 'absolute',
            bottom: { xs: '15%', sm: '12%' },
            left: { xs: '13%', sm: '20%' },
            zIndex: playerState === 'attacking' ? 15 : 6,
          }}
        >
          <CreatureBattleSprite
            name={playerPet.nickname || playerPet.name}
            speciesId={playerPet.species_id}
            element={playerPet.element}
            state={playerState}
            floatingText={playerFloating}
          />
        </Box>

        {/* Dynamic Elemental Spell VFX Missile */}
        {vfx && (
          <Box
            key={vfx.id}
            sx={{
              position: 'absolute',
              width: 38,
              height: 38,
              borderRadius: '50%',
              fontSize: '1.8rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              filter: 'drop-shadow(0 0 16px rgba(249, 115, 22, 0.9))',
              animation: 'spellFly 0.4s cubic-bezier(0.2, 0.8, 0.4, 1) forwards',
              zIndex: 20,
              '@keyframes spellFly': {
                '0%': {
                  left: '28%',
                  bottom: '30%',
                  transform: 'scale(0.5) rotate(0deg)',
                  opacity: 0,
                },
                '20%': { opacity: 1, transform: 'scale(1.3) rotate(90deg)' },
                '100%': {
                  left: '68%',
                  bottom: '65%',
                  transform: 'scale(1.8) rotate(360deg)',
                  opacity: 0.9,
                },
              },
            }}
          >
            {vfx.type === 'fire' ? '🔥' : vfx.type === 'lightning' ? '⚡' : vfx.type === 'water' ? '🌊' : '🪨'}
          </Box>
        )}
      </Box>

      {/* 2. Tactical Skill Bar & Controls (Dưới sàn đấu) */}
      <Box
        sx={{
          p: { xs: 2, sm: 2.5 },
          background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.98), #090e1a)',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Typography variant="caption" sx={{ fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {isActionSubmitted
              ? '⏳ ĐÃ CHỌN CHIÊU THỨC! ĐANG ĐỢI ĐỐI THỦ RA ĐÒN...'
              : 'CHỌN CHIÊU THỨC CHIẾN ĐẤU (CLICK ĐỂ TUNG CHIÊU & KÍCH HOẠT ANIMATION):'}
          </Typography>
        </Box>

        {/* 3 Action Skill Buttons */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
            gap: 1.5,
          }}
        >
          {playerPet.skills.map((skill, idx) => {
            const isUlti = skill.type === 'ultimate';
            return (
              <Button
                key={skill.id}
                variant="contained"
                disabled={isActionSubmitted}
                onClick={() => handleCastSkill(skill)}
                sx={{
                  py: 1.4,
                  px: 2,
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textTransform: 'none',
                  background: isUlti
                    ? 'linear-gradient(135deg, #7c3aed 0%, #d946ef 100%)'
                    : idx === 0
                    ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)'
                    : 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)',
                  boxShadow: isUlti
                    ? '0 4px 18px rgba(168, 85, 247, 0.4)'
                    : '0 4px 14px rgba(0, 0, 0, 0.3)',
                  border: isUlti ? '1px solid #d946ef' : '1px solid rgba(255, 255, 255, 0.15)',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&:hover': {
                    transform: 'translateY(-2px) scale(1.02)',
                    boxShadow: '0 6px 22px rgba(56, 189, 248, 0.4)',
                  },
                }}
              >
                <Box sx={{ textAlign: 'left' }}>
                  <Typography variant="body2" sx={{ fontWeight: 800, color: '#ffffff', fontSize: '0.9rem' }}>
                    {skill.name}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.72rem' }}>
                    {isUlti ? 'Tuyệt kỹ Tối thượng' : skill.type === 'skill' ? 'Kỹ năng đặc biệt' : 'Đòn đánh cơ bản'}
                  </Typography>
                </Box>

                <Chip
                  icon={<CritIcon sx={{ fontSize: '0.75rem !important', color: '#ffffff !important' }} />}
                  label={`${skill.power || 50} PWR`}
                  size="small"
                  sx={{
                    fontWeight: 900,
                    fontSize: '0.7rem',
                    bgcolor: 'rgba(0, 0, 0, 0.3)',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                  }}
                />
              </Button>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};
