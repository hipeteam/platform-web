import { useCallback, useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import type { SocketEngine } from '@/core/realtime';
import {
  type PlayerCareerStats,
  loadCareerStats,
  saveMatchResult,
  submitMatchToBackend,
} from '../services/slitherCareerService';
import type { SlitherInboundEnvelope } from '../services/slitherRealtimeService';
import { beastInventoryService } from '../services/beastInventoryService';
import { generateRandomNickname } from '../services/nicknameService';
import {
  calculateBotDifficulty,
  checkWallCollision,
  detectSnakeHit,
  getCollisionBounds,
  isHeadNearBodyAabb,
  resolveHeadOnDeath,
  type CollisionBounds,
} from '../slitherCollision';
import { SlitherCareerModal } from './SlitherCareerModal';
import {
  BASE_SPEED,
  BOT_NAMES,
  INITIAL_LENGTH,
  MAX_FOOD_PELLETS,
  MAX_REMOTE_SEGMENTS,
  SEGMENT_DISTANCE,
  WORLD_SIZE,
  type EarnedReward,
  type KillFeedEntry,
  type LeaderboardEntry,
  type Point,
  type SlitherGameState,
  type SlitherQualityMode,
  type Snake,
} from './slither/slitherTypes';
import { REPLENISH_FOOD_COLORS, SKINS, SLITHER_HUD_COLORS } from './slither/slitherPalette';
import { slitherSfx } from './slither/slitherSoundFx';
import {
  computeCorpseFoods,
  computeDesiredBotCount,
  computeLeaderboard,
  computeMatchReward,
  createDeterministicFoods,
  stepBotAi,
  stepSnakeMotion,
} from './slither/slitherMath';
import { renderSlitherFrame, renderSlitherIdleCanvas } from './slither/slitherRenderer';
import { useSlitherRealtime } from './slither/useSlitherRealtime';
import { useSlitherInput } from './slither/useSlitherInput';
import { SlitherHud } from './slither/SlitherHud';
import { SlitherLobbyOverlay } from './slither/SlitherLobbyOverlay';
import { SlitherGameOverOverlay } from './slither/SlitherGameOverOverlay';

export { SKINS } from './slither/slitherPalette';
export type { SnakeSkin } from './slither/slitherTypes';

function initPlayerName(): string {
  try {
    const saved = localStorage.getItem('slither_player_name');
    if (saved && saved.trim() && saved.trim() !== 'Tân Thủ Chiến Xà' && !saved.includes('#')) {
      return saved.trim();
    }
  } catch { /* ignore */ }
  const fresh = generateRandomNickname();
  try { localStorage.setItem('slither_player_name', fresh); } catch { /* ignore */ }
  return fresh;
}

function initSessionPlayerId(): string {
  try {
    const sid = sessionStorage.getItem('slither_session_player_id');
    if (sid) return sid;
    const newId = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    sessionStorage.setItem('slither_session_player_id', newId);
    return newId;
  } catch { /* ignore */ }
  return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

function initRoomId(): string {
  try {
    localStorage.removeItem('slither_room_id');
    const qRoom = new URLSearchParams(window.location.search).get('room');
    if (qRoom && qRoom.trim()) return qRoom.trim().toLowerCase();
  } catch { /* ignore */ }
  return 'arena';
}

export function SlitherArena() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [playerName, setPlayerName] = useState(initPlayerName);
  const [isRollingDice, setIsRollingDice] = useState(false);
  const [selectedSkin, setSelectedSkin] = useState<string>('gold');
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [isWsConnected, setIsWsConnected] = useState<boolean>(false);
  const [roomId] = useState<string>(initRoomId);
  const [copySuccess, setCopySuccess] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDead, setIsDead] = useState(false);
  const [deathReason, setDeathReason] = useState('Va thân đối thủ.');
  const [finalScore, setFinalScore] = useState(0);
  const [finalKills, setFinalKills] = useState(0);
  const [earnedReward, setEarnedReward] = useState<EarnedReward | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [playerStats, setPlayerStats] = useState({ length: INITIAL_LENGTH, score: 0, kills: 0 });
  const [careerStats, setCareerStats] = useState<PlayerCareerStats>(() => loadCareerStats());
  const [openCareerModal, setOpenCareerModal] = useState(false);
  const [newBadgeUnlocked, setNewBadgeUnlocked] = useState<string | null>(null);
  const [isRecordMatch, setIsRecordMatch] = useState(false);
  const [killFeed, setKillFeed] = useState<KillFeedEntry[]>([]);
  const [qualityMode, setQualityMode] = useState<SlitherQualityMode>(
    () => (localStorage.getItem('slither_quality') as SlitherQualityMode) || 'smooth',
  );

  const socketEngineRef = useRef<SocketEngine<SlitherInboundEnvelope> | null>(null);
  const matchReceiptRef = useRef<string | null>(null);
  const pendingMatchRecordRef = useRef<Omit<Parameters<typeof submitMatchToBackend>[0], 'player_id' | 'match_receipt'> | null>(null);
  const playerNameRef = useRef(playerName);
  const selectedSkinRef = useRef(selectedSkin);
  const playerIdRef = useRef<string>(initSessionPlayerId());
  const matchStartTimeRef = useRef<number>(Date.now());
  const recentKillMessagesRef = useRef<Map<string, number>>(new Map());
  const pendingRespawnRef = useRef(true);

  const gameStateRef = useRef<SlitherGameState>({
    player: null,
    bots: [],
    remoteSnakes: new Map(),
    foods: [],
    nextFoodId: 1,
    mousePos: { x: 0, y: 0 },
    camera: { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 },
    zoom: 0.85,
    targetZoom: 0.85,
    broadcastChannel: null,
    quality: 'smooth',
    careerStats: loadCareerStats(),
    leaderboard: [],
    pendingEatenFoods: new Set<number>(),
    botRespawnTimers: new Map<number, number>(),
    pendingPeerDeath: null,
  });

  useEffect(() => {
    playerNameRef.current = playerName;
    if (gameStateRef.current.player) gameStateRef.current.player.name = playerName;
  }, [playerName]);

  useEffect(() => {
    selectedSkinRef.current = selectedSkin;
    if (gameStateRef.current.player) gameStateRef.current.player.skinId = selectedSkin;
  }, [selectedSkin]);

  useEffect(() => {
    gameStateRef.current.careerStats = careerStats;
  }, [careerStats]);

  const handleRerollNickname = () => {
    setIsRollingDice(true);
    window.setTimeout(() => setIsRollingDice(false), 400);
    const usedNames: string[] = [playerName];
    gameStateRef.current.remoteSnakes.forEach((s) => usedNames.push(s.name));
    gameStateRef.current.bots.forEach((b) => usedNames.push(b.name));
    const nextName = generateRandomNickname(usedNames);
    setPlayerName(nextName);
    try { localStorage.setItem('slither_player_name', nextName); } catch { /* ignore */ }
  };

  const handlePlayerNameChange = (value: string) => {
    setPlayerName(value);
    try { localStorage.setItem('slither_player_name', value); } catch { /* ignore */ }
  };

  const handleCopyRoomLink = () => {
    try {
      const url = new URL(window.location.href);
      if (roomId && roomId !== 'arena') url.searchParams.set('room', roomId);
      else url.searchParams.delete('room');
      void navigator.clipboard.writeText(url.toString());
      setCopySuccess(true);
      window.setTimeout(() => setCopySuccess(false), 2000);
    } catch { /* ignore */ }
  };

  const triggerKillNotification = useCallback((text: string) => {
    const now = Date.now();
    if (now - (recentKillMessagesRef.current.get(text) ?? 0) < 1800) return;
    recentKillMessagesRef.current.set(text, now);
    const id = now + Math.random();
    setKillFeed((prev) => [...prev.filter((item) => item.text !== text).slice(-1), { id, text, time: now }]);
    window.setTimeout(() => {
      setKillFeed((prev) => prev.filter((item) => item.id !== id));
      if (Date.now() - (recentKillMessagesRef.current.get(text) ?? 0) > 5000) recentKillMessagesRef.current.delete(text);
    }, 3200);
  }, []);

  const handleExitGame = useCallback(() => {
    setOpenCareerModal(false);
    setIsPlaying(false);
    setIsDead(false);
    setDeathReason('Va thân đối thủ.');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.code === 'Escape') handleExitGame(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleExitGame]);

  const toggleQuality = () => {
    setQualityMode((prev) => {
      const next: SlitherQualityMode = prev === 'smooth' ? 'high' : 'smooth';
      localStorage.setItem('slither_quality', next);
      gameStateRef.current.quality = next;
      return next;
    });
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    slitherSfx.enabled = next;
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) containerRef.current.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  };

  // Synchronize canvas internal buffer dimensions with container
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    handleResize();
    const observer = new ResizeObserver(handleResize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  const spawnInitialFood = useCallback((count = 320) => {
    const foods = createDeterministicFoods(roomId, count);
    gameStateRef.current.foods = foods;
    gameStateRef.current.nextFoodId = count + 1;
  }, [roomId]);

  const spawnFoodFromCorpse = useCallback((segments: Point[], skinId: string) => {
    const gState = gameStateRef.current;
    const { foods, nextFoodId } = computeCorpseFoods(segments, skinId, gState.foods.length, gState.nextFoodId);
    gState.nextFoodId = nextFoodId;
    gState.foods.push(...foods);
  }, []);

  const spawnBot = useCallback((id: string, name: string): Snake => {
    let x = Math.random() * (WORLD_SIZE - 400) + 200;
    let y = Math.random() * (WORLD_SIZE - 400) + 200;
    let angle = Math.random() * Math.PI * 2;
    const curPlayer = gameStateRef.current.player;
    const livingSnakes: Snake[] = [];
    if (curPlayer && !curPlayer.isDead) livingSnakes.push(curPlayer);
    gameStateRef.current.bots.forEach((b) => { if (!b.isDead) livingSnakes.push(b); });
    gameStateRef.current.remoteSnakes.forEach((r) => { if (!r.isDead) livingSnakes.push(r); });

    for (let attempt = 0; attempt < 12; attempt++) {
      let isSafe = true;
      for (const other of livingSnakes) {
        const dx = x - other.x;
        const dy = y - other.y;
        const minSafeDist = other === curPlayer ? 500 : 280;
        if (dx * dx + dy * dy < minSafeDist * minSafeDist) { isSafe = false; break; }
      }
      if (isSafe) break;
      x = Math.random() * (WORLD_SIZE - 400) + 200;
      y = Math.random() * (WORLD_SIZE - 400) + 200;
      angle = Math.random() * Math.PI * 2;
    }

    const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
    const initialLen = Math.floor(Math.random() * 25) + 15;
    const segments: Point[] = Array.from({ length: initialLen }, (_, i) => ({
      x: x - Math.cos(angle) * i * SEGMENT_DISTANCE,
      y: y - Math.sin(angle) * i * SEGMENT_DISTANCE,
    }));
    const survivalSec = matchStartTimeRef.current ? Math.max(0, (Date.now() - matchStartTimeRef.current) / 1000) : 0;
    const botDiff = calculateBotDifficulty(survivalSec);
    const personality = Math.random() < botDiff.aggressiveRatio ? 'aggressive' : (Math.random() < 0.5 ? 'smart' : 'balanced');

    return {
      id, name, isBot: true, botPersonality: personality, skinId: skin.id, x, y, prevX: x, prevY: y,
      angle, targetAngle: angle, speed: BASE_SPEED, isBoosting: false, segments,
      score: initialLen * 10, kills: 0, isDead: false, shieldTimer: 2.5,
    };
  }, []);

  const startGame = () => {
    const trimmedName = playerName.trim() || 'Tân Thủ Chiến Xà';
    matchReceiptRef.current = null;
    pendingMatchRecordRef.current = null;
    matchStartTimeRef.current = Date.now();
    pendingRespawnRef.current = true;
    setDeathReason('Va thân đối thủ.');
    localStorage.setItem('slither_player_name', trimmedName);

    const startX = Math.random() * (WORLD_SIZE - 600) + 300;
    const startY = Math.random() * (WORLD_SIZE - 600) + 300;
    const startAngle = Math.random() * Math.PI * 2;
    const segments: Point[] = Array.from({ length: INITIAL_LENGTH }, (_, i) => ({
      x: startX - Math.cos(startAngle) * i * SEGMENT_DISTANCE,
      y: startY - Math.sin(startAngle) * i * SEGMENT_DISTANCE,
    }));

    gameStateRef.current.player = {
      id: playerIdRef.current, name: trimmedName, isBot: false, skinId: selectedSkin,
      x: startX, y: startY, prevX: startX, prevY: startY, angle: startAngle, targetAngle: startAngle,
      speed: BASE_SPEED, isBoosting: false, segments, score: INITIAL_LENGTH * 10, kills: 0, isDead: false, shieldTimer: 2.5,
    };
    gameStateRef.current.pendingPeerDeath = null;
    gameStateRef.current.camera = { x: startX, y: startY };

    if (gameStateRef.current.bots.length === 0) {
      gameStateRef.current.bots = BOT_NAMES.slice(0, 13).map((botName, idx) => spawnBot(`bot_${idx}`, botName));
    }
    if (gameStateRef.current.foods.length < 180) spawnInitialFood(300);

    setIsPlaying(true);
    setIsDead(false);
    setEarnedReward(null);
  };

  useSlitherRealtime({
    roomId,
    selectedSkin,
    playerIdRef,
    playerNameRef,
    selectedSkinRef,
    gameStateRef,
    socketEngineRef,
    matchReceiptRef,
    pendingMatchRecordRef,
    onOnlineCountChange: setOnlineCount,
    onWsConnectedChange: setIsWsConnected,
    onSpawnFoodFromCorpse: spawnFoodFromCorpse,
    onKillNotification: triggerKillNotification,
  });

  useSlitherInput(canvasRef, gameStateRef);

  // Main Game Loop (60 FPS)
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let broadcastTimer = 0;
    let leaderboardTimer = 0;
    let botAiTimer = 0;

    if (gameStateRef.current.foods.length === 0) spawnInitialFood(450);

    const renderLoop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (document.hidden || !canvas || !ctx || canvas.width === 0 || canvas.height === 0) {
        if (isPlaying) animId = requestAnimationFrame(renderLoop);
        return;
      }

      const gState = gameStateRef.current;
      const { player, bots, remoteSnakes, foods } = gState;
      if (!player || player.isDead) {
        renderSlitherIdleCanvas(ctx, canvas.width, canvas.height);
        if (isPlaying) animId = requestAnimationFrame(renderLoop);
        return;
      }

      const allActiveSnakes: Snake[] = [];
      if (!player.isDead) allActiveSnakes.push(player);
      bots.forEach((b) => { if (!b.isDead) allActiveSnakes.push(b); });
      remoteSnakes.forEach((r) => { if (!r.isDead) allActiveSnakes.push(r); });

      const bodyBoundsBySnake = new Map<Snake, CollisionBounds>();
      const refreshBodyBounds = () => {
        bodyBoundsBySnake.clear();
        allActiveSnakes.forEach((s) => {
          const bounds = getCollisionBounds(s.segments);
          if (bounds) bodyBoundsBySnake.set(s, bounds);
        });
      };
      refreshBodyBounds();

      // 1. Bot AI & Snake Motion
      botAiTimer += dt;
      if (botAiTimer >= 0.05) {
        botAiTimer %= 0.05;
        const survivalSec = matchStartTimeRef.current ? Math.max(0, (Date.now() - matchStartTimeRef.current) / 1000) : 0;
        stepBotAi(bots, allActiveSnakes, foods, bodyBoundsBySnake, survivalSec);
      }
      allActiveSnakes.forEach((snake) => stepSnakeMotion(snake, dt, now, foods, gState));

      // 2. Food Eating & Replenishment
      refreshBodyBounds();
      const headRadius = 14;
      for (let i = foods.length - 1; i >= 0; i--) {
        const food = foods[i];
        let eaten = false;
        let eater: Snake | null = null;
        for (let sIdx = 0; sIdx < allActiveSnakes.length; sIdx++) {
          const snake = allActiveSnakes[sIdx];
          const dx = snake.x - food.x;
          const dy = snake.y - food.y;
          const maxD = headRadius + food.radius;
          if (Math.abs(dx) <= maxD && Math.abs(dy) <= maxD && dx * dx + dy * dy <= maxD * maxD) {
            eaten = true;
            eater = snake;
            snake.score += food.value * 10;
            if (snake.score % 25 === 0 || food.value >= 3) {
              const tail = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y };
              snake.segments.push({ x: tail.x, y: tail.y });
            }
            if (snake === player) slitherSfx.playEat();
            break;
          }
        }
        if (eaten) {
          foods.splice(i, 1);
          if (eater === player) gState.pendingEatenFoods.add(food.id);
        }
      }
      if (foods.length < 240 && foods.length < MAX_FOOD_PELLETS) {
        for (let i = 0; i < Math.min(20, MAX_FOOD_PELLETS - foods.length); i++) {
          foods.push({
            id: gState.nextFoodId++,
            x: Math.random() * (WORLD_SIZE - 200) + 100,
            y: Math.random() * (WORLD_SIZE - 200) + 100,
            radius: Math.random() * 2.5 + 3,
            color: REPLENISH_FOOD_COLORS[Math.floor(Math.random() * REPLENISH_FOOD_COLORS.length)],
            value: Math.floor(Math.random() * 3) + 1,
          });
        }
      }

      // 3. Collision Detection & Death Handling
      const onSnakeDie = (victim: Snake, killer: Snake) => {
        if (victim.isDead) return;
        victim.isDead = true;
        killer.kills += 1;
        killer.score += 250;
        spawnFoodFromCorpse(victim.segments, victim.skinId);

        if (victim.isRemote) {
          gState.remoteSnakes.delete(victim.id);
          setOnlineCount(Math.max(1, gState.remoteSnakes.size + 1));
        }
        if (killer === player && victim !== player && !victim.isRemote) {
          slitherSfx.playKill();
          triggerKillNotification(`Bạn đã hạ gục ${victim.name}! +250đ`);
        }
        if (victim === player) {
          if (socketEngineRef.current) {
            const reason = killer.id === 'barrier_wall' ? 'wall' : killer.isBot ? 'bot' : 'self_collision';
            socketEngineRef.current.sendNow({ type: 'SNAKE_DIED', data: { reason, x: player.x, y: player.y } });
          }
          slitherSfx.playDeath();
          setDeathReason(
            killer.id === 'barrier_wall'
              ? '💥 Bạn đã húc vào Rào Chắn Năng Lượng!'
              : `Bạn đã va vào ${killer.name || 'thân đối thủ'}.`,
          );
          setIsDead(true);
          setIsPlaying(false);
          setFinalScore(player.score);
          setFinalKills(player.kills);

          const reward = computeMatchReward(player.score, player.kills);
          if (reward.food > 0) beastInventoryService.addFoodBait(reward.food);
          if (reward.gold > 0) beastInventoryService.addGold(reward.gold);
          setEarnedReward(reward);

          const wasTop1 = gState.leaderboard.length > 0 && gState.leaderboard[0].isMe;
          const result = saveMatchResult(gState.careerStats, {
            score: player.score, kills: player.kills, length: player.segments.length, skinId: player.skinId, wasTop1,
          });
          setCareerStats(result.updatedStats);
          setIsRecordMatch(result.isNewRecord);
          if (result.newAchievements.length > 0) setNewBadgeUnlocked(result.newAchievements[0].title);

          const matchSecs = Math.max(1, Math.round((Date.now() - matchStartTimeRef.current) / 1000));
          pendingMatchRecordRef.current = {
            player_name: player.name, score: player.score, kills: player.kills,
            max_length: player.segments.length, skin_id: player.skinId, match_duration_seconds: matchSecs, was_top1: wasTop1,
          };
          if (matchReceiptRef.current) {
            void submitMatchToBackend({ ...pendingMatchRecordRef.current, player_id: playerIdRef.current, match_receipt: matchReceiptRef.current });
            pendingMatchRecordRef.current = null;
            matchReceiptRef.current = null;
          }
          triggerKillNotification(
            killer.id === 'barrier_wall' ? '💥 Bạn đã húc vào Rào Chắn Năng Lượng!' : `${killer.name} đã tiêu diệt bạn!`,
          );
        }
      };

      for (const snake of allActiveSnakes) {
        if (snake.isDead || (snake.shieldTimer && snake.shieldTimer > 0)) continue;
        if (checkWallCollision({ x: snake.x, y: snake.y }, WORLD_SIZE, 14)) {
          snake.x = Math.max(12, Math.min(WORLD_SIZE - 12, snake.x));
          snake.y = Math.max(12, Math.min(WORLD_SIZE - 12, snake.y));
          onSnakeDie(snake, {
            id: 'barrier_wall', name: 'Rào Chắn Năng Lượng ⚡', isBot: true, skinId: 'neon_red',
            x: snake.x, y: snake.y, angle: 0, targetAngle: 0, speed: 0, isBoosting: false,
            segments: [], score: 0, kills: 0, isDead: false,
          });
        }
      }

      const pendingPeerDeath = gState.pendingPeerDeath;
      gState.pendingPeerDeath = null;
      if (pendingPeerDeath && !player.isDead) {
        const killer = allActiveSnakes.find((s) => s.id === pendingPeerDeath.killerId) || ({
          id: pendingPeerDeath.killerId || 'peer', name: pendingPeerDeath.killerName || 'Đối thủ', kills: 0, score: 0,
        } as Snake);
        onSnakeDie(player, killer);
      }

      for (const snake of allActiveSnakes) {
        if (snake.isDead || snake.isRemote) continue;
        for (const other of allActiveSnakes) {
          if (snake.id === other.id || other.isDead || other.isRemote) continue;
          const prevX = snake.prevX ?? snake.x;
          const prevY = snake.prevY ?? snake.y;
          const sweep = Math.hypot(snake.x - prevX, snake.y - prevY);
          if (!isHeadNearBodyAabb(snake.x, snake.y, prevX, prevY, other.segments, sweep, bodyBoundsBySnake.get(other))) continue;
          const hit = detectSnakeHit(snake, other, bodyBoundsBySnake.get(other));
          if (!hit) continue;
          if (hit === 'head-on') {
            const verdict = resolveHeadOnDeath(snake.score, other.score);
            if (verdict.attackerDies) onSnakeDie(snake, other);
            if (verdict.defenderDies) onSnakeDie(other, snake);
            if (snake.isDead) break;
            continue;
          }
          onSnakeDie(snake, other);
          break;
        }
      }

      // Adaptive Bot Balancing
      const desiredBots = computeDesiredBotCount(remoteSnakes.size);
      const currentTimeMs = Date.now();
      if (bots.length > desiredBots) {
        bots.splice(desiredBots);
      } else {
        bots.forEach((bot, idx) => {
          if (bot.isDead && idx < desiredBots) {
            const respawnTime = gState.botRespawnTimers.get(idx);
            if (!respawnTime) gState.botRespawnTimers.set(idx, currentTimeMs + 3500);
            else if (currentTimeMs >= respawnTime) {
              gState.botRespawnTimers.delete(idx);
              bots[idx] = spawnBot(`bot_${currentTimeMs}_${idx}`, BOT_NAMES[idx % BOT_NAMES.length]);
            }
          }
        });
      }

      // 4. Camera, Broadcast & Leaderboard
      if (!player.isDead) {
        gState.camera.x += (player.x - gState.camera.x) * 0.1;
        gState.camera.y += (player.y - gState.camera.y) * 0.1;
      }

      broadcastTimer += dt;
      if (broadcastTimer > 0.12 && !player.isDead) {
        broadcastTimer = 0;
        const eatenList = Array.from(gState.pendingEatenFoods);
        gState.pendingEatenFoods.clear();
        const syncMsg = {
          type: 'SYNC_POSITION',
          data: {
            id: player.id, name: player.name, skinId: player.skinId,
            x: Math.round(player.x * 10) / 10, y: Math.round(player.y * 10) / 10,
            angle: Math.round(player.angle * 100) / 100, speed: Math.round(player.speed * 10) / 10,
            isBoosting: player.isBoosting, score: player.score, kills: player.kills,
            respawn: pendingRespawnRef.current,
            segments: player.segments.slice(0, MAX_REMOTE_SEGMENTS).map((pt) => ({ x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10 })),
            eatenFoods: eatenList.length > 0 ? eatenList : undefined,
          },
        };
        if (socketEngineRef.current?.sendNow(syncMsg)) pendingRespawnRef.current = false;
        if (gState.broadcastChannel) {
          try { gState.broadcastChannel.postMessage(syncMsg); } catch { /* ignore */ }
        }
      }

      leaderboardTimer += dt;
      if (leaderboardTimer > 1.0) {
        leaderboardTimer = 0;
        const board = computeLeaderboard(allActiveSnakes, player.id, 10);
        gState.leaderboard = board;
        setLeaderboard(board);
        setPlayerStats({ length: player.segments.length, score: player.score, kills: player.kills });
      }

      // 5. Render Frame
      gState.zoom += (gState.targetZoom - gState.zoom) * 0.1;
      renderSlitherFrame(ctx, {
        viewW: canvas.width, viewH: canvas.height, camera: gState.camera, zoom: gState.zoom,
        quality: gState.quality, player, bots, remoteSnakes, allActiveSnakes, foods, nowMs: currentTimeMs,
      });

      if (isPlaying) animId = requestAnimationFrame(renderLoop);
    };

    if (isPlaying) {
      animId = requestAnimationFrame(renderLoop);
    } else {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) renderSlitherIdleCanvas(ctx, canvas.width, canvas.height);
    }
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, spawnInitialFood, spawnBot, spawnFoodFromCorpse, triggerKillNotification]);

  return (
    <Box
      ref={containerRef}
      sx={{
        position: 'relative', width: '100%',
        height: { xs: 'calc(100vh - 180px)', sm: 'calc(100vh - 170px)', md: 'calc(100vh - 150px)' },
        minHeight: { xs: 560, sm: 640, md: 740 }, maxHeight: 960,
        bgcolor: SLITHER_HUD_COLORS.containerBg, borderRadius: 3, overflow: 'hidden',
        boxShadow: '0 12px 32px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', userSelect: 'none',
      }}
    >
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%', cursor: isPlaying ? 'crosshair' : 'default' }} />

      <SlitherHud
        isPlaying={isPlaying} isWsConnected={isWsConnected} onlineCount={onlineCount}
        playerStats={playerStats} leaderboard={leaderboard} killFeed={killFeed}
        qualityMode={qualityMode} soundEnabled={soundEnabled}
        onCopyRoomLink={handleCopyRoomLink} onOpenCareer={() => setOpenCareerModal(true)}
        onToggleQuality={toggleQuality} onToggleSound={toggleSound}
        onToggleFullscreen={toggleFullscreen} onExitGame={handleExitGame}
      />

      {!isPlaying && !isDead && (
        <SlitherLobbyOverlay
          onlineCount={onlineCount} copySuccess={copySuccess} careerStats={careerStats}
          playerName={playerName} isRollingDice={isRollingDice} selectedSkin={selectedSkin}
          onCopyRoomLink={handleCopyRoomLink} onOpenCareer={() => setOpenCareerModal(true)}
          onPlayerNameChange={handlePlayerNameChange} onRerollNickname={handleRerollNickname}
          onSelectSkin={setSelectedSkin} onStartGame={startGame}
        />
      )}

      {isDead && (
        <SlitherGameOverOverlay
          deathReason={deathReason} finalScore={finalScore} finalKills={finalKills}
          earnedReward={earnedReward} isRecordMatch={isRecordMatch} newBadgeUnlocked={newBadgeUnlocked}
          onOpenCareer={() => setOpenCareerModal(true)} onRespawn={startGame}
        />
      )}

      <SlitherCareerModal open={openCareerModal} onClose={() => setOpenCareerModal(false)} careerStats={careerStats} />
    </Box>
  );
}
