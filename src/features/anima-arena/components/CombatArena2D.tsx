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
  GpsFixed as ReticleIcon,
} from '@mui/icons-material';
import type { Creature, PetSkill, ElementType, TurnCombatEvent } from '../types';
import { CreatureBattleSprite } from './CreatureBattleSprite';
import { combatAudio } from '../services/combatAudio';
import { GROUND_DIFF_URL } from '../services/groundAssets';
import { BEAST_CATALOG, RARITY_CONFIG, GROUP_CONFIG, ELEMENT_CONFIG } from '../services/beastCatalog';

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
  playerTeam?: Creature[];
  opponentTeam?: Array<{
    petId: string;
    speciesId?: string;
    name: string;
    element: string;
    maxHp: number;
    currentHp: number;
    atk?: number;
    def?: number;
    spd?: number;
    skills?: Array<{ id: string; name?: string; power?: number }>;
    formationSlot?: number;
    level?: number;
    stars?: number;
  }>;
  currentTurn: number;
  turnSecondsLeft: number;
  isActionSubmitted: boolean;
  onSelectSkill: (skillId: string, targetId?: string) => void;
  combatLogs?: string[];
  recentEvents?: TurnCombatEvent[];
  isAuthoritativePvp?: boolean;
}

export const CombatArena2D: React.FC<CombatArena2DProps> = ({
  playerPet,
  opponentPet,
  playerTeam,
  opponentTeam,
  currentTurn,
  turnSecondsLeft,
  isActionSubmitted,
  onSelectSkill,
  combatLogs = [],
  recentEvents = [],
  isAuthoritativePvp = false,
}) => {
  // Auto-battle state (Default: OFF in authoritative PvP so player keeps full target/skill control)
  const [isAuto, setIsAuto] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('anima_arena_pvp_auto_combat');
      if (isAuthoritativePvp) return stored === 'true';
      return stored !== 'false';
    } catch {
      return !isAuthoritativePvp;
    }
  });

  const toggleAuto = () => {
    setIsAuto((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('anima_arena_pvp_auto_combat', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Selected Target in 4vs4
  const [selectedTargetId, setSelectedTargetId] = useState<string>(() => opponentPet.petId);
  const [selectedAllyId, setSelectedAllyId] = useState<string>(() => playerPet.id || (playerPet as { petId?: string }).petId || '');
  const [hoveredSkill, setHoveredSkill] = useState<PetSkill | null>(null);

  const isHealSkill = (skill?: PetSkill | null) =>
    Boolean(
      skill &&
        (skill.healPercent ||
          skill.shieldPercent ||
          skill.category === 'status' ||
          skill.effectType === 'heal' ||
          skill.power === 0),
    );

  const selectedTarget = opponentTeam?.find((p) => p.petId === selectedTargetId) || opponentPet;
  const selectedAlly = playerTeam?.find((p) => (p.id || (p as { petId?: string }).petId) === selectedAllyId) || playerPet;
  const selectedAllyName = (selectedAlly as { nickname?: string; name?: string }).nickname || (selectedAlly as { name?: string }).name || 'đồng minh';
  const interactionPrompt = isActionSubmitted
    ? { title: 'Đã chọn hành động', detail: 'Đang chờ đối thủ/giải quyết lượt.', tone: 'warning' as const }
    : isAuto
    ? { title: 'Tự đánh: BẬT', detail: 'Hệ thống sẽ tự chọn kỹ năng. Tắt để điều khiển tay.', tone: 'neutral' as const }
    : { title: 'Lượt của bạn', detail: `Chọn kỹ năng · Mục tiêu địch: ${selectedTarget?.name || opponentPet.name}${playerTeam && playerTeam.length > 1 ? ` · Đồng minh hỗ trợ: ${selectedAllyName}` : ''}`, tone: 'success' as const };

  useEffect(() => {
    if (opponentTeam && opponentTeam.length > 0) {
      const current = opponentTeam.find((p) => p.petId === selectedTargetId);
      if (!current || current.currentHp <= 0) {
        const firstLiving = opponentTeam.find((p) => p.currentHp > 0);
        if (firstLiving) setSelectedTargetId(firstLiving.petId);
      }
    }
  }, [opponentTeam, selectedTargetId]);

  useEffect(() => {
    if (playerTeam && playerTeam.length > 0) {
      const current = playerTeam.find((p) => (p.id || (p as { petId?: string }).petId) === selectedAllyId);
      const hp = current ? ('current_hp' in current ? current.current_hp : (current as { currentHp?: number }).currentHp || 0) : 0;
      if (!current || hp <= 0) {
        const firstLiving = playerTeam.find((p) => {
          const h = 'current_hp' in p ? p.current_hp : (p as { currentHp?: number }).currentHp || 0;
          return h > 0;
        });
        if (firstLiving) setSelectedAllyId(firstLiving.id || (firstLiving as { petId?: string }).petId || '');
      }
    }
  }, [playerTeam, selectedAllyId]);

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

  // Animate authoritative server turn events (never fabricate damage/heal locally)
  const lastEventsSigRef = useRef<string>('');
  useEffect(() => {
    if (!isAuthoritativePvp || recentEvents.length === 0) return;
    const sig = `${currentTurn}:${recentEvents
      .map((ev) => `${ev.actorPetId}:${ev.targetPetId}:${ev.damageDealt}:${ev.healAmount ?? 0}:${ev.targetHpRemaining}`)
      .join('|')}`;
    if (sig === lastEventsSigRef.current) return;
    lastEventsSigRef.current = sig;

    const myIds = new Set(
      (playerTeam && playerTeam.length > 0 ? playerTeam : [playerPet]).map(
        (p) => p.id || (p as { petId?: string }).petId || '',
      ),
    );
    const oppIds = new Set(
      (opponentTeam && opponentTeam.length > 0 ? opponentTeam : [opponentPet]).map((p) => p.petId),
    );

    const matchesTarget = (ids: Set<string>, targetPetId?: string): boolean =>
      Boolean(targetPetId && ids.has(targetPetId));

    const lastAttackToOpp = [...recentEvents]
      .reverse()
      .find((ev) => ev.damageDealt > 0 && matchesTarget(oppIds, ev.targetPetId));
    const lastAttackToMe = [...recentEvents]
      .reverse()
      .find((ev) => ev.damageDealt > 0 && matchesTarget(myIds, ev.targetPetId));
    const lastHealToMe = [...recentEvents]
      .reverse()
      .find(
        (ev) =>
          ((ev.healAmount ?? 0) > 0 || (ev.shieldAmount ?? 0) > 0) &&
          matchesTarget(myIds, ev.targetPetId),
      );
    const lastHealToOpp = [...recentEvents]
      .reverse()
      .find(
        (ev) =>
          ((ev.healAmount ?? 0) > 0 || (ev.shieldAmount ?? 0) > 0) &&
          matchesTarget(oppIds, ev.targetPetId),
      );

    if (lastAttackToOpp) {
      setOppState('hurt');
      setScreenShake(true);
      combatAudio.playHit(lastAttackToOpp.isCrit);
      setOppFloating({
        text: `-${lastAttackToOpp.damageDealt}${lastAttackToOpp.isCrit ? ' 💥' : ''}`,
        isCrit: lastAttackToOpp.isCrit,
        id: Date.now(),
      });
    }
    if (lastAttackToMe) {
      setPlayerState('hurt');
      setScreenShake(true);
      combatAudio.playHit(lastAttackToMe.isCrit);
      setPlayerFloating({
        text: `-${lastAttackToMe.damageDealt}${lastAttackToMe.isCrit ? ' 💥' : ''}`,
        isCrit: lastAttackToMe.isCrit,
        id: Date.now() + 1,
      });
    }
    if (lastHealToMe && !lastAttackToMe) {
      const text =
        (lastHealToMe.healAmount ?? 0) > 0
          ? `+${lastHealToMe.healAmount} 💚`
          : `🛡️ +${lastHealToMe.shieldAmount ?? 0}`;
      setPlayerFloating({ text, isCrit: false, id: Date.now() + 2 });
    }
    if (lastHealToOpp && !lastAttackToOpp) {
      const text =
        (lastHealToOpp.healAmount ?? 0) > 0
          ? `+${lastHealToOpp.healAmount} 💚`
          : `🛡️ +${lastHealToOpp.shieldAmount ?? 0}`;
      setOppFloating({ text, isCrit: false, id: Date.now() + 3 });
    }

    const resetTimer = setTimeout(() => {
      setOppState('idle');
      setPlayerState('idle');
      setScreenShake(false);
    }, 500);
    return () => clearTimeout(resetTimer);
  }, [currentTurn, isAuthoritativePvp, opponentPet, opponentTeam, playerPet, playerTeam, recentEvents]);

  // Track combat logs to trigger hit animations & sounds for local Practice mode
  const lastLogRef = useRef<string>('');
  useEffect(() => {
    if (isAuthoritativePvp || combatLogs.length === 0) return;
    const latestLog = combatLogs[combatLogs.length - 1];
    if (latestLog === lastLogRef.current) return;
    lastLogRef.current = latestLog;

    const isHealLog = latestLog.includes('trị liệu') || latestLog.includes('hồi phục') || latestLog.includes('Hồi') || latestLog.includes('💚');
    if (isHealLog) {
      const matchHeal = latestLog.match(/Hồi\s+(\d+)\s*máu/i);
      const healAmt = matchHeal ? matchHeal[1] : '50';
      if (latestLog.includes(playerPet.nickname || playerPet.name)) {
        setPlayerFloating({ text: `+${healAmt} 💚`, isCrit: false, id: Date.now() });
      } else {
        setOppFloating({ text: `+${healAmt} 💚`, isCrit: false, id: Date.now() });
      }
      return;
    }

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
  }, [combatLogs, isAuthoritativePvp, opponentPet.name, playerPet.name, playerPet.nickname]);

  // Skill trigger with visual/audio feedback (server computes HP/damage in authoritative PvP)
  const handleCastSkill = (skill: PetSkill) => {
    if (isActionSubmitted) return;

    const isHeal = isHealSkill(skill);

    if (isHeal) {
      let targetAlly = playerTeam?.find((p) => (p.id || (p as { petId?: string }).petId) === selectedAllyId);
      const allyHp = targetAlly ? ('current_hp' in targetAlly ? targetAlly.current_hp : (targetAlly as { currentHp?: number }).currentHp || 0) : 0;
      if (!targetAlly || allyHp <= 0) {
        const livingAllies = (playerTeam || [playerPet]).filter((p) => {
          const h = 'current_hp' in p ? p.current_hp : (p as { currentHp?: number }).currentHp || 0;
          return h > 0;
        });
        if (livingAllies.length > 0) {
          targetAlly = [...livingAllies].sort((a, b) => {
            const hA = 'current_hp' in a ? a.current_hp : (a as { currentHp?: number }).currentHp || 0;
            const mA = 'max_hp' in a ? a.max_hp : (a as { maxHp?: number }).maxHp || 1;
            const hB = 'current_hp' in b ? b.current_hp : (b as { currentHp?: number }).currentHp || 0;
            const mB = 'max_hp' in b ? b.max_hp : (b as { maxHp?: number }).maxHp || 1;
            return (hA / (mA || 1)) - (hB / (mB || 1));
          })[0];
        }
      }
      const targetId = targetAlly ? (targetAlly.id || (targetAlly as { petId?: string }).petId || '') : (playerPet.id || '');

      combatAudio.playWhoosh();
      if (!isAuthoritativePvp) {
        const estHeal = Math.max(1, Math.round((playerPet.max_hp || 500) * ((skill.healPercent || 10) / 100)));
        setPlayerFloating({ text: `+${estHeal} 💚`, isCrit: false, id: Date.now() });
      }

      onSelectSkill(skill.id, targetId);
      return;
    }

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

    setTimeout(() => {
      setPlayerState('idle');
      if (!isAuthoritativePvp) {
        setOppState('hurt');
        setScreenShake(true);
        combatAudio.playHit(true);
        const estDmg = skill.power ? Math.round(skill.power * (playerPet.attack / 50)) : 110;
        setOppFloating({ text: `-${estDmg} 💥`, isCrit: true, id: Date.now() });
      }

      setTimeout(() => {
        if (!isAuthoritativePvp) {
          setOppState('idle');
          setScreenShake(false);
        }
        setVfx(null);
      }, 450);
    }, 350);

    onSelectSkill(skill.id, selectedTargetId);
  };

  const handleCastSkillRef = useRef(handleCastSkill);
  handleCastSkillRef.current = handleCastSkill;

  // Auto-battle loop: automatically casts best skill when action is needed
  useEffect(() => {
    if (!isAuto || isActionSubmitted || !playerPet?.skills || playerPet.skills.length === 0) return;

    const allAllies = playerTeam && playerTeam.length > 0 ? playerTeam : [playerPet];
    const injuredAlly = allAllies.find((p) => {
      const cur = 'current_hp' in p ? p.current_hp : (p as { currentHp?: number }).currentHp || 0;
      const max = 'max_hp' in p ? p.max_hp : (p as { maxHp?: number }).maxHp || 1;
      return cur > 0 && cur < max * 0.45;
    });

    const healSkill = playerPet.skills.find(isHealSkill);
    const attackSkills = [...playerPet.skills].filter((s) => (s.power || 0) > 0).sort((a, b) => (b.power || 0) - (a.power || 0));

    let chosen = attackSkills[0] || playerPet.skills[0];
    if (injuredAlly && healSkill) {
      chosen = healSkill;
    }

    const timer = setTimeout(() => {
      if (!isActionSubmitted) {
        handleCastSkillRef.current(chosen);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [isAuto, isActionSubmitted, currentTurn, playerPet, playerTeam, selectedTargetId]);

  const oppHpPct = Math.max(0, Math.min(100, (opponentPet.currentHp / opponentPet.maxHp) * 100));
  const oppGhostHpPct = Math.max(0, Math.min(100, (oppGhostHp / opponentPet.maxHp) * 100));

  const myHpPct = Math.max(0, Math.min(100, (playerPet.current_hp / playerPet.max_hp) * 100));
  const myGhostHpPct = Math.max(0, Math.min(100, (playerGhostHp / playerPet.max_hp) * 100));

  const playerSpecies = BEAST_CATALOG[playerPet.species_id];
  const playerRarityCfg = (playerSpecies ? RARITY_CONFIG[playerSpecies.rarity] : null) || RARITY_CONFIG.Common;
  const playerGroupCfg = playerSpecies ? GROUP_CONFIG[playerSpecies.group] : null;
  const playerElemCfg = ELEMENT_CONFIG[playerSpecies?.element || (playerPet.element as unknown as keyof typeof ELEMENT_CONFIG)] || ELEMENT_CONFIG.fire;

  const oppSpecies = opponentPet.speciesId ? BEAST_CATALOG[opponentPet.speciesId] : null;
  const oppRarityCfg = (oppSpecies ? RARITY_CONFIG[oppSpecies.rarity] : null) || RARITY_CONFIG.Rare;
  const oppGroupCfg = oppSpecies ? GROUP_CONFIG[oppSpecies.group] : null;
  const oppElemCfg = ELEMENT_CONFIG[oppSpecies?.element || (opponentPet.element as unknown as keyof typeof ELEMENT_CONFIG)] || ELEMENT_CONFIG.water;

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
          backgroundImage: `linear-gradient(180deg, rgba(186, 214, 168, 0.28) 0%, rgba(120, 150, 96, 0.18) 100%), url(${GROUND_DIFF_URL.moss})`,
          backgroundSize: 'cover, 320px 320px',
          backgroundPosition: 'center, center 70%',
          overflow: 'hidden',
        }}
      >
        {/* Background Ambient Mist & Arena Lighting */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `radial-gradient(circle at 50% 30%, rgba(56, 189, 248, 0.12) 0%, transparent 60%),
                              radial-gradient(circle at 80% 20%, rgba(239, 68, 68, 0.08) 0%, transparent 50%)`,
            backgroundSize: '100% 100%, 100% 100%',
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

        {/* Perspective Combat Stage Rings (Ground with Rarity Aura) */}
        {/* Opponent Ground Ring (Top-Right) */}
        <Box
          sx={{
            position: 'absolute',
            top: { xs: '38%', sm: '36%' },
            right: { xs: '12%', sm: '18%' },
            width: { xs: 130, sm: 160 },
            height: { xs: 45, sm: 55 },
            borderRadius: '50%',
            border: `2px solid ${oppRarityCfg.color}`,
            background: `radial-gradient(ellipse, ${oppRarityCfg.glow} 0%, transparent 70%)`,
            transform: 'rotateX(60deg)',
            boxShadow: `0 0 25px ${oppRarityCfg.color}88`,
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
            border: `2px solid ${playerRarityCfg.color}`,
            background: `radial-gradient(ellipse, ${playerRarityCfg.glow} 0%, transparent 70%)`,
            transform: 'rotateX(60deg)',
            boxShadow: `0 0 30px ${playerRarityCfg.color}88`,
          }}
        />

        {/* Top HUD Bar: Opponent Squad Roster + Turn Badge + Mute (non-overlapping flex layout) */}
        <Box
          sx={{
            position: 'absolute',
            top: 10,
            left: 12,
            right: 12,
            zIndex: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 0.75,
            flexWrap: 'wrap',
            pointerEvents: 'none',
          }}
        >
          {/* Opponent Squad Roster (3v3/4v4 Team Bar) */}
          {opponentTeam && opponentTeam.length > 1 && (
            <Box
              sx={{
                pointerEvents: 'auto',
                maxWidth: '100%',
                minWidth: 0,
                overflowX: 'auto',
                display: 'flex',
                alignItems: 'center',
                gap: 0.6,
                p: 0.5,
                borderRadius: 2,
                bgcolor: 'rgba(15, 23, 42, 0.85)',
                border: isHealSkill(hoveredSkill) ? '1px solid rgba(239, 68, 68, 0.2)' : '1.5px solid rgba(239, 68, 68, 0.6)',
                boxShadow: isHealSkill(hoveredSkill) ? 'none' : '0 0 8px rgba(239, 68, 68, 0.35)',
                backdropFilter: 'blur(8px)',
                transition: 'all 0.2s ease',
              }}
            >
              <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 900, color: '#f87171', px: 0.4, whiteSpace: 'nowrap' }}>
                Địch {opponentTeam.length}v{opponentTeam.length}:
              </Typography>
              {opponentTeam.map((unit, idx) => {
                const isDead = unit.currentHp <= 0;
                const isSelected = selectedTargetId === unit.petId;
                const hpPercent = Math.max(0, Math.min(100, Math.round((unit.currentHp / unit.maxHp) * 100)));
                return (
                  <Tooltip key={unit.petId || idx} title={`${unit.name} (${unit.currentHp}/${unit.maxHp} HP)`}>
                    <Box
                      role="button"
                      data-testid={`pvp-opp-unit-${idx}`}
                      aria-label={`Chọn mục tiêu ${unit.name} (${unit.currentHp}/${unit.maxHp} HP)`}
                      onClick={() => !isDead && setSelectedTargetId(unit.petId)}
                      sx={{
                        cursor: isDead ? 'not-allowed' : 'pointer',
                        opacity: isDead ? 0.35 : 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 0.2,
                        px: 0.6,
                        py: 0.3,
                        borderRadius: 1.2,
                        bgcolor: isSelected ? 'rgba(239, 68, 68, 0.25)' : 'rgba(255,255,255,0.04)',
                        border: isSelected ? '1.5px solid #ef4444' : '1px solid rgba(255,255,255,0.1)',
                        boxShadow: isSelected ? '0 0 8px rgba(239, 68, 68, 0.5)' : 'none',
                        transition: 'all 0.15s ease',
                        position: 'relative',
                      }}
                    >
                      {isSelected && (
                        <Box sx={{ position: 'absolute', top: -6, right: -4, color: '#ef4444', fontSize: '0.7rem', lineHeight: 1 }}>
                          <ReticleIcon sx={{ fontSize: 13 }} />
                        </Box>
                      )}
                      <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 800, color: isDead ? '#64748b' : '#ffffff', maxWidth: 48 }} noWrap>
                        {unit.name}
                      </Typography>
                      <Box sx={{ width: 36, height: 4, borderRadius: 2, bgcolor: 'rgba(0,0,0,0.5)', overflow: 'hidden' }}>
                        <Box sx={{ width: `${hpPercent}%`, height: '100%', bgcolor: hpPercent > 40 ? '#22c55e' : '#ef4444' }} />
                      </Box>
                    </Box>
                  </Tooltip>
                );
              })}
            </Box>
          )}

          {/* Turn & Countdown Badge + Audio Mute */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, ml: 'auto', flexShrink: 0, pointerEvents: 'auto' }}>
            <Box
              sx={{
                px: 1.5,
                py: 0.4,
                borderRadius: '16px',
                bgcolor: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 900, color: '#38bdf8', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
                Hiệp {currentTurn}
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

            <Tooltip title={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}>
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
        </Box>

        {/* OPPONENT HUD & FIGHTER (Top Right) */}
        <Box
          sx={{
            position: 'absolute',
            top: { xs: opponentTeam && opponentTeam.length > 1 ? 88 : 55, sm: 64 },
            right: { xs: 16, sm: 30 },
            width: { xs: 200, sm: 260 },
            zIndex: 11,
            p: 1,
            borderRadius: 2,
            bgcolor: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(8px)',
            border: `1.5px solid ${oppRarityCfg.color}`,
            boxShadow: `0 4px 16px rgba(0,0,0,0.65), 0 0 12px ${oppRarityCfg.glow}`,
          }}
        >
          {/* Header Row: Rarity Badge + Group (Tộc) + Element (Hệ) */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box
                component="span"
                sx={{
                  fontSize: '0.58rem',
                  fontWeight: 900,
                  px: 0.5,
                  py: 0.05,
                  borderRadius: 0.6,
                  bgcolor: `${oppRarityCfg.color}22`,
                  color: oppRarityCfg.color,
                  border: `1px solid ${oppRarityCfg.color}66`,
                  lineHeight: 1.1,
                  letterSpacing: '0.02em',
                }}
              >
                {oppRarityCfg.label}
              </Box>
              {oppGroupCfg && (
                <Chip
                  size="small"
                  label={`${oppGroupCfg.icon} ${oppGroupCfg.label}`}
                  sx={{
                    height: 18,
                    fontSize: '0.58rem',
                    fontWeight: 800,
                    bgcolor: `${oppGroupCfg.color}25`,
                    color: '#e2e8f0',
                    border: `1px solid ${oppGroupCfg.color}55`,
                  }}
                />
              )}
            </Box>
            <Chip
              size="small"
              label={`${oppElemCfg.icon} ${oppElemCfg.label}`}
              sx={{
                height: 18,
                fontSize: '0.58rem',
                fontWeight: 900,
                bgcolor: `${oppElemCfg.color}25`,
                color: oppElemCfg.color,
                border: `1px solid ${oppElemCfg.color}55`,
              }}
            />
          </Box>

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
            width: { xs: 210, sm: 270 },
            zIndex: 11,
            p: 1,
            borderRadius: 2,
            bgcolor: 'rgba(15, 23, 42, 0.88)',
            backdropFilter: 'blur(8px)',
            border: `1.5px solid ${playerRarityCfg.color}`,
            boxShadow: `0 4px 16px rgba(0,0,0,0.65), 0 0 12px ${playerRarityCfg.glow}`,
          }}
        >
          {/* Header Row: Rarity Badge + Group (Tộc) + Element (Hệ) */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box
                component="span"
                sx={{
                  fontSize: '0.58rem',
                  fontWeight: 900,
                  px: 0.5,
                  py: 0.05,
                  borderRadius: 0.6,
                  bgcolor: `${playerRarityCfg.color}22`,
                  color: playerRarityCfg.color,
                  border: `1px solid ${playerRarityCfg.color}66`,
                  lineHeight: 1.1,
                  letterSpacing: '0.02em',
                }}
              >
                {playerRarityCfg.label}
              </Box>
              {playerGroupCfg && (
                <Chip
                  size="small"
                  label={`${playerGroupCfg.icon} ${playerGroupCfg.label}`}
                  sx={{
                    height: 18,
                    fontSize: '0.58rem',
                    fontWeight: 800,
                    bgcolor: `${playerGroupCfg.color}25`,
                    color: '#e2e8f0',
                    border: `1px solid ${playerGroupCfg.color}55`,
                  }}
                />
              )}
            </Box>
            <Chip
              size="small"
              label={`${playerElemCfg.icon} ${playerElemCfg.label}`}
              sx={{
                height: 18,
                fontSize: '0.58rem',
                fontWeight: 900,
                bgcolor: `${playerElemCfg.color}25`,
                color: playerElemCfg.color,
                border: `1px solid ${playerElemCfg.color}55`,
              }}
            />
          </Box>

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

        {/* Player / Allied Squad Roster (3v3/4v4 Team Bar & Support Ally Targeter) */}
        {playerTeam && playerTeam.length > 1 && (
          <Box
            sx={{
              position: 'absolute',
              bottom: 14,
              right: 14,
              maxWidth: 'calc(100% - 28px)',
              overflowX: 'auto',
              zIndex: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 0.6,
              p: 0.5,
              borderRadius: 2,
              bgcolor: 'rgba(15, 23, 42, 0.85)',
              border: isHealSkill(hoveredSkill) ? '1.5px solid #10b981' : '1px solid rgba(56, 189, 248, 0.35)',
              boxShadow: isHealSkill(hoveredSkill) ? '0 0 12px rgba(16, 185, 129, 0.4)' : 'none',
              backdropFilter: 'blur(8px)',
              transition: 'all 0.2s ease',
            }}
          >
            <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 900, color: isHealSkill(hoveredSkill) ? '#34d399' : '#38bdf8', px: 0.4, whiteSpace: 'nowrap' }}>
              Đội ta {playerTeam.length}v{playerTeam.length}:
            </Typography>
            {playerTeam.map((unit, idx) => {
              const uId = unit.id || (unit as { petId?: string }).petId || String(idx);
              const uName = unit.nickname || unit.name;
              const curHp = 'current_hp' in unit ? unit.current_hp : (unit as { currentHp?: number }).currentHp || 0;
              const maxHp = 'max_hp' in unit ? unit.max_hp : (unit as { maxHp?: number }).maxHp || 1;
              const isDead = curHp <= 0;
              const isSelected = selectedAllyId === uId;
              const isLead = unit.id === playerPet.id;
              const hpPercent = Math.max(0, Math.min(100, Math.round((curHp / maxHp) * 100)));
              return (
                <Tooltip key={uId} title={`${uName} (${curHp}/${maxHp} HP)`}>
                  <Box
                    role="button"
                    aria-label={`Chọn đồng minh ${uName} (${curHp}/${maxHp} HP)`}
                    onClick={() => !isDead && setSelectedAllyId(uId)}
                    sx={{
                      cursor: isDead ? 'not-allowed' : 'pointer',
                      opacity: isDead ? 0.35 : 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 0.2,
                      px: 0.6,
                      py: 0.3,
                      borderRadius: 1.2,
                      bgcolor: isSelected
                        ? 'rgba(16, 185, 129, 0.25)'
                        : isLead
                          ? 'rgba(56, 189, 248, 0.22)'
                          : 'rgba(255,255,255,0.04)',
                      border: isSelected
                        ? '1.5px solid #10b981'
                        : isLead
                          ? '1.5px solid #38bdf8'
                          : '1px solid rgba(255,255,255,0.1)',
                      boxShadow: isSelected
                        ? '0 0 8px rgba(16, 185, 129, 0.5)'
                        : isLead
                          ? '0 0 8px rgba(56, 189, 248, 0.5)'
                          : 'none',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                    }}
                  >
                    {isSelected && (
                      <Box sx={{ position: 'absolute', top: -6, right: -4, color: '#10b981', fontSize: '0.7rem', lineHeight: 1 }}>
                        <ReticleIcon sx={{ fontSize: 13 }} />
                      </Box>
                    )}
                    <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 800, color: isDead ? '#64748b' : '#ffffff', maxWidth: 48 }} noWrap>
                      {uName}
                    </Typography>
                    <Box sx={{ width: 36, height: 4, borderRadius: 2, bgcolor: 'rgba(0,0,0,0.5)', overflow: 'hidden' }}>
                      <Box sx={{ width: `${hpPercent}%`, height: '100%', bgcolor: hpPercent > 40 ? '#10b981' : '#ef4444' }} />
                    </Box>
                  </Box>
                </Tooltip>
              );
            })}
          </Box>
        )}
      </Box>

      {/* 2. Tactical Skill Bar & Controls (Dưới sàn đấu) */}
      <Box
        sx={{
          p: { xs: 1.4, sm: 2 },
          background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.98), #090e1a)',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <Box
          data-testid="pvp-interaction-prompt"
          sx={{
            mb: 0.8,
            px: 1,
            py: 0.55,
            borderRadius: 1.5,
            bgcolor: 'rgba(8, 12, 22, 0.72)',
            border: `1px solid ${interactionPrompt.tone === 'warning' ? 'rgba(251,191,36,0.4)' : interactionPrompt.tone === 'success' ? 'rgba(74,222,128,0.35)' : 'rgba(148,163,184,0.3)'}`,
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 900, color: '#f8fafc', display: 'block', lineHeight: 1.2 }}>
            {interactionPrompt.title}
          </Typography>
          <Typography variant="caption" sx={{ color: '#cbd5e1', display: 'block', lineHeight: 1.25, mt: 0.15 }}>
            {interactionPrompt.detail}
          </Typography>
        </Box>
        {isActionSubmitted && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 0.8 }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#38bdf8' }}>
              Đã gửi hành động · chờ xử lý
            </Typography>
          </Box>
        )}

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 0.7,
            flexWrap: 'wrap',
          }}
        >
          {/* Auto Fight Toggle Button */}
          <Button
            size="small"
            variant="outlined"
            onClick={toggleAuto}
            aria-pressed={isAuto}
            aria-label={isAuto ? 'Tự đánh đang bật' : 'Tự đánh đang tắt'}
            sx={{
              minHeight: 36,
              px: 1.2,
              py: 0.4,
              borderRadius: 1.5,
              textTransform: 'none',
              fontWeight: 900,
              fontSize: '0.74rem',
              color: isAuto ? '#fde047' : '#94a3b8',
              bgcolor: isAuto ? 'rgba(234, 179, 8, 0.16)' : 'rgba(255,255,255,0.05)',
              border: isAuto ? '1px solid rgba(250, 204, 21, 0.6)' : '1px solid rgba(255,255,255,0.15)',
              boxShadow: isAuto ? '0 0 10px rgba(250, 204, 21, 0.25)' : 'none',
              '&:hover': {
                bgcolor: isAuto ? 'rgba(234, 179, 8, 0.25)' : 'rgba(255,255,255,0.1)',
              },
            }}
          >
            ⚡ {isAuto ? 'Tự đánh: BẬT' : 'Tự đánh: TẮT'}
          </Button>

          {playerPet.skills.map((skill, idx) => {
            const isUlti = skill.type === 'ultimate';
            const isHeal = isHealSkill(skill);
            const scopeLabel = isHeal
              ? skill.isAoe
                ? 'Hỗ trợ cả đội'
                : 'Đồng minh/Hỗ trợ'
              : skill.isAoe
                ? 'Toàn đội địch'
                : 'Đơn mục tiêu địch';
            const powerLabel = isHeal
              ? skill.healPercent && skill.shieldPercent
                ? `Hồi ${skill.healPercent}% · Giáp ${skill.shieldPercent}%`
                : skill.healPercent
                  ? `Hồi ${skill.healPercent}% HP`
                  : skill.shieldPercent
                    ? `Giáp ${skill.shieldPercent}% HP`
                    : 'Hỗ trợ/Hồi HP'
              : `Uy lực: ${skill.power || 50}`;
            const disabledReason = isActionSubmitted ? 'Đã gửi hành động' : isAuto ? 'Đang tự đánh' : '';
            return (
              <Button
                key={skill.id}
                data-testid={`pvp-skill-${skill.id}`}
                variant="contained"
                disabled={isActionSubmitted}
                onClick={() => handleCastSkill(skill)}
                onMouseEnter={() => setHoveredSkill(skill)}
                onMouseLeave={() => setHoveredSkill(null)}
                aria-label={`${skill.name}, ${scopeLabel}${disabledReason ? `, ${disabledReason}` : ''}`}
                title={`${skill.name} · ${scopeLabel}${disabledReason ? ` · ${disabledReason}` : ''}`}
                sx={{
                  minWidth: 88,
                  maxWidth: 124,
                  minHeight: 40,
                  py: 0.45,
                  px: 0.9,
                  borderRadius: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  textTransform: 'none',
                  opacity: isActionSubmitted ? 0.72 : 1,
                  background: isHeal
                    ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
                    : isUlti
                    ? 'linear-gradient(135deg, #7c3aed 0%, #d946ef 100%)'
                    : idx === 0
                    ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)'
                    : 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)',
                  border: isHeal
                    ? '1px solid #34d399'
                    : isUlti
                    ? '1px solid #d946ef'
                    : '1px solid rgba(255, 255, 255, 0.15)',
                  boxShadow: isHeal ? '0 0 8px rgba(16, 185, 129, 0.4)' : undefined,
                }}
              >
                <Typography variant="caption" sx={{ fontWeight: 800, color: '#ffffff', fontSize: '0.68rem', lineHeight: 1.2 }} noWrap>
                  {isHeal ? `💚 ${skill.name}` : skill.name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.56rem', lineHeight: 1.2 }}>
                  {scopeLabel}
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.82)', fontSize: '0.54rem' }}>
                  {powerLabel}
                </Typography>
              </Button>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};
