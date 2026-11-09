import {
  PlayerCareerStats,
  loadCareerStats,
  saveMatchResult,
  getRankTier,
  submitMatchToBackend,
} from "../services/slitherCareerService";
import { beastInventoryService } from "../services/beastInventoryService";
import { generateRandomNickname } from "../services/nicknameService";
import { detectSnakeHit, resolveHeadOnDeath, checkWallCollision, getCollisionBounds, getWallProximity, calculateTurnSpeed, calculateBotDifficulty, isHeadNearBodyAabb, clampViewportToWorld, type CollisionBounds } from "../slitherCollision";
import { SlitherCareerModal } from "./SlitherCareerModal";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Button,
  TextField,
  Paper,
  Chip,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  VolumeUp as SoundOnIcon,
  VolumeOff as SoundOffIcon,
  Fullscreen as FullscreenIcon,
  Refresh as RespawnIcon,
  EmojiEvents as TrophyIcon,
  Speed as BoostIcon,
  Bolt as BoltIcon,
  ExitToApp as ExitIcon,
  ContentCopy as CopyIcon,
  Check as CheckIcon,
  Casino as DiceIcon,
} from "@mui/icons-material";

// ==========================================
// TYPES & CONSTANTS
// ==========================================
const WORLD_SIZE = 3000;
const MAX_FOOD_PELLETS = 1800;
const MAX_REMOTE_SEGMENTS = 48;
const MAX_SNAKES_PER_ROOM = 16;
const meadowFloor = new Image();
meadowFloor.src = "/assets/textures/ground/moss_diff_1k.jpg";
let meadowPattern: CanvasPattern | null = null;
const INITIAL_LENGTH = 16;
const BASE_SPEED = 3.6;
const BOOST_SPEED = 7.0;
const SEGMENT_DISTANCE = 11;

export interface SnakeSkin {
  id: string;
  name: string;
  headColor: string;
  bodyColors: string[];
  glowColor: string;
}

export const SKINS: SnakeSkin[] = [
  {
    id: "gold",
    name: "🌟 Kim Long Hoàng Gia",
    headColor: "#fbbf24",
    bodyColors: ["#f59e0b", "#d97706", "#b45309", "#78350f"],
    glowColor: "rgba(251, 191, 36, 0.45)",
  },
  {
    id: "water",
    name: "💧 Hải Xà Biển Sâu",
    headColor: "#38bdf8",
    bodyColors: ["#0284c7", "#0369a1", "#075985", "#0c4a6e"],
    glowColor: "rgba(56, 189, 248, 0.45)",
  },
  {
    id: "fire",
    name: "🔥 Hỏa Long Hỏa Ngục",
    headColor: "#f87171",
    bodyColors: ["#ef4444", "#dc2626", "#b91c1c", "#7f1d1d"],
    glowColor: "rgba(239, 68, 68, 0.45)",
  },
  {
    id: "nature",
    name: "🌿 Mộc Xà Rừng Thiêng",
    headColor: "#4ade80",
    bodyColors: ["#22c55e", "#16a34a", "#15803d", "#14532d"],
    glowColor: "rgba(34, 197, 94, 0.45)",
  },
  {
    id: "cosmic",
    name: "⚡ Lôi Vũ Tinh Vân",
    headColor: "#c084fc",
    bodyColors: ["#a855f7", "#9333ea", "#7e22ce", "#581c87"],
    glowColor: "rgba(168, 85, 247, 0.45)",
  },
  {
    id: "neon",
    name: "🌈 Thần Xà RGB Neon",
    headColor: "#f43f5e",
    bodyColors: ["#ec4899", "#8b5cf6", "#06b6d4", "#10b981", "#eab308"],
    glowColor: "rgba(236, 72, 153, 0.45)",
  },
  {
    id: "shadow",
    name: "🖤 Hắc Long Hư Không",
    headColor: "#94a3b8",
    bodyColors: ["#334155", "#1e293b", "#0f172a", "#020617"],
    glowColor: "rgba(148, 163, 184, 0.45)",
  },
  {
    id: "white",
    name: "🤍 Bạch Xà Băng Khiết",
    headColor: "#ffffff",
    bodyColors: ["#f1f5f9", "#e2e8f0", "#cbd5e1", "#94a3b8"],
    glowColor: "rgba(255, 255, 255, 0.6)",
  },
  {
    id: "sakura",
    name: "🌸 Hoa Đào Sakura",
    headColor: "#f472b6",
    bodyColors: ["#fb7185", "#f43f5e", "#fda4af", "#ffe4e6"],
    glowColor: "rgba(244, 114, 182, 0.45)",
  },
  {
    id: "magma",
    name: "🌋 Nham Thạch Núi Lửa",
    headColor: "#fb923c",
    bodyColors: ["#f97316", "#ea580c", "#7c2d12", "#431407"],
    glowColor: "rgba(251, 146, 60, 0.45)",
  },
  {
    id: "cyber",
    name: "🤖 Cyberpunk 2077",
    headColor: "#facc15",
    bodyColors: ["#06b6d4", "#3b82f6", "#f43f5e", "#10b981"],
    glowColor: "rgba(250, 204, 21, 0.45)",
  },
  {
    id: "matcha",
    name: "🍵 Trà Xanh Zen",
    headColor: "#a3e635",
    bodyColors: ["#84cc16", "#65a30d", "#4d7c0f", "#3f6212"],
    glowColor: "rgba(163, 230, 53, 0.45)",
  },
  {
    id: "diamond",
    name: "💎 Kim Cương Băng",
    headColor: "#67e8f9",
    bodyColors: ["#22d3ee", "#06b6d4", "#0891b2", "#155e75"],
    glowColor: "rgba(103, 232, 249, 0.45)",
  },
  {
    id: "toxic",
    name: "🧪 Độc Dược Biến Dị",
    headColor: "#22c55e",
    bodyColors: ["#84cc16", "#a855f7", "#6b21a8", "#15803d"],
    glowColor: "rgba(34, 197, 94, 0.45)",
  },
  {
    id: "halloween",
    name: "🎃 Bí Ngô Quỷ Bí",
    headColor: "#fb923c",
    bodyColors: ["#f97316", "#c2410c", "#7e22ce", "#1e1b4b"],
    glowColor: "rgba(249, 115, 22, 0.45)",
  },
  {
    id: "vietnam",
    name: "⭐ Chiến Binh Sao Vàng",
    headColor: "#ef4444",
    bodyColors: ["#dc2626", "#b91c1c", "#fbbf24", "#d97706"],
    glowColor: "rgba(239, 68, 68, 0.5)",
  },
];

interface Point {
  x: number;
  y: number;
}

interface FoodPellet {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  value: number;
}

interface Snake {
  id: string;
  name: string;
  isBot: boolean;
  isRemote?: boolean;
  skinId: string;
  x: number;
  y: number;
  prevX?: number;
  prevY?: number;
  angle: number;
  targetAngle: number;
  speed: number;
  isBoosting: boolean;
  segments: Point[];
  score: number;
  kills: number;
  isDead: boolean;
  shieldTimer?: number;
  botPersonality?: "aggressive" | "smart" | "scavenger" | "balanced";
  targetX?: number;
  targetY?: number;
  snapshotX?: number;
  snapshotY?: number;
  snapshotAt?: number;
  targetSegments?: Point[];
  serverVerified?: boolean;
}

// Procedural sound synthesizer using Web Audio API
class SlitherSoundFx {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  playEat() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      const now = this.ctx.currentTime;
      osc.frequency.setValueAtTime(440 + Math.random() * 200, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // Audio fallback
    }
  }

  playDeath() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sawtooth";
      const now = this.ctx.currentTime;
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {
      // Audio fallback
    }
  }

  playKill() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        gain.gain.setValueAtTime(0.12, now + i * 0.06);
        gain.gain.linearRampToValueAtTime(0.001, now + i * 0.06 + 0.15);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.16);
      });
    } catch {
      // Audio fallback
    }
  }
}

const sfx = new SlitherSoundFx();

// Bot name pool
const BOT_NAMES = [
  "Rồng Lửa Vô Cực",
  "Bạch Xà Vương",
  "Tam Vĩ Hỏa Hồ",
  "Chiến Thần Slither",
  "Huyền Vũ Quy",
  "Thanh Long Quá Hải",
  "Sát Thủ Bóng Đêm",
  "Ninja Phản Đòn",
  "Trùm Bo Vòng",
  "Thần Rắn Quấn Chặt",
  "Cá Mập Cắn Đuôi",
  "Gió Lốc Bứt Tốc",
  "Thiên Binh Xà Quân",
  "Bóng Ma Không Gian",
  "Tử Thần Bọc Đầu",
  "Xà Vương Lôi Đình",
  "Đại Bàng Săn Mồi",
  "Kỳ Lân Lướt Sóng",
  "Tê Giác Húc Đổ",
  "Sư Tử Hắc Ám",
  "Báo Gấm Siêu Tốc",
  "Cuồng Long Nộ Khí",
  "Ma Thú Tinh Vân",
  "Bách Thú Tiên Phong",
  "Thần Long Hộ Mệnh",
  "Chiến Xà Thần Phong",
];

export function SlitherArena() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // User Settings (auto-clears legacy "#" names so everyone gets natural rich names)
  const [playerName, setPlayerName] = useState(() => {
    try {
      const saved = localStorage.getItem("slither_player_name");
      if (
        saved &&
        saved.trim() &&
        saved.trim() !== "Tân Thủ Chiến Xà" &&
        !saved.includes("#")
      ) {
        return saved.trim();
      }
    } catch { /* ignore */ }
    const fresh = generateRandomNickname();
    try {
      localStorage.setItem("slither_player_name", fresh);
    } catch { /* ignore */ }
    return fresh;
  });
  const [isRollingDice, setIsRollingDice] = useState(false);

  const handleRerollNickname = () => {
    setIsRollingDice(true);
    setTimeout(() => setIsRollingDice(false), 400);

    const usedNames: string[] = [playerName];
    if (gameStateRef.current) {
      gameStateRef.current.remoteSnakes.forEach((s) => usedNames.push(s.name));
      gameStateRef.current.bots.forEach((b) => usedNames.push(b.name));
    }

    const nextName = generateRandomNickname(usedNames);
    setPlayerName(nextName);
    try {
      localStorage.setItem("slither_player_name", nextName);
    } catch { /* ignore */ }
  };
  const [selectedSkin, setSelectedSkin] = useState<string>("gold");
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [isWsConnected, setIsWsConnected] = useState<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);
  const matchReceiptRef = useRef<string | null>(null);
  const pendingMatchRecordRef = useRef<Omit<Parameters<typeof submitMatchToBackend>[0], "player_id" | "match_receipt"> | null>(null);

  // Synchronous refs to prevent WebSocket flapping on keystrokes
  const playerNameRef = useRef(playerName);
  const selectedSkinRef = useRef(selectedSkin);

  useEffect(() => {
    playerNameRef.current = playerName;
    if (gameStateRef.current.player) {
      gameStateRef.current.player.name = playerName;
    }
  }, [playerName]);

  useEffect(() => {
    selectedSkinRef.current = selectedSkin;
    if (gameStateRef.current.player) {
      gameStateRef.current.player.skinId = selectedSkin;
    }
  }, [selectedSkin]);

  // Unified Single Arena for all players: defaults to "arena" or optional query param ?room=xxx
  const [roomId] = useState<string>(() => {
    try {
      // Clear legacy segregated room storage to ensure everyone rejoins the same arena
      localStorage.removeItem("slither_room_id");
      const urlParams = new URLSearchParams(window.location.search);
      const qRoom = urlParams.get("room");
      if (qRoom && qRoom.trim()) return qRoom.trim().toLowerCase();
    } catch { /* ignore */ }
    return "arena";
  });
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  const handleCopyRoomLink = () => {
    try {
      const url = new URL(window.location.href);
      if (roomId && roomId !== "arena") {
        url.searchParams.set("room", roomId);
      } else {
        url.searchParams.delete("room");
      }
      navigator.clipboard.writeText(url.toString());
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch { /* ignore */ }
  };

  // Session-unique player ID per tab to allow distinct snakes in same room
  const playerIdRef = useRef<string>(
    (() => {
      try {
        const sid = sessionStorage.getItem("slither_session_player_id");
        if (sid) return sid;
        const newId = "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem("slither_session_player_id", newId);
        return newId;
      } catch { /* ignore */ }
      return "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
    })()
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDead, setIsDead] = useState(false);
  const [deathReason, setDeathReason] = useState("Va thân đối thủ.");
  const [finalScore, setFinalScore] = useState(0);
  const [finalKills, setFinalKills] = useState(0);
  const [earnedReward, setEarnedReward] = useState<{ food: number; gold: number } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [leaderboard, setLeaderboard] = useState<{ name: string; score: number; isMe: boolean }[]>([]);
  const [playerStats, setPlayerStats] = useState({ length: INITIAL_LENGTH, score: 0, kills: 0 });
  const [careerStats, setCareerStats] = useState<PlayerCareerStats>(() => loadCareerStats());
  const [openCareerModal, setOpenCareerModal] = useState(false);
  const [newBadgeUnlocked, setNewBadgeUnlocked] = useState<string | null>(null);
  const [isRecordMatch, setIsRecordMatch] = useState(false);
  const matchStartTimeRef = useRef<number>(Date.now());
  const [killFeed, setKillFeed] = useState<{ id: number; text: string; time: number }[]>([]);
  const recentKillMessagesRef = useRef<Map<string, number>>(new Map());
  const pendingRespawnRef = useRef(true);

  const triggerKillNotification = useCallback((text: string) => {
    const now = Date.now();
    const previousTime = recentKillMessagesRef.current.get(text) ?? 0;
    if (now - previousTime < 1800) return;
    recentKillMessagesRef.current.set(text, now);
    const id = Date.now() + Math.random();
    setKillFeed((prev) => [...prev.filter((item) => item.text !== text).slice(-1), { id, text, time: now }]);
    setTimeout(() => {
      setKillFeed((prev) => prev.filter((item) => item.id !== id));
      if (Date.now() - (recentKillMessagesRef.current.get(text) ?? 0) > 5000) recentKillMessagesRef.current.delete(text);
    }, 3200);
  }, []);

  const handleExitGame = useCallback(() => {
    setOpenCareerModal(false);
    setIsPlaying(false);
    setIsDead(false);
    setDeathReason("Va thân đối thủ.");
  }, []);

  // Global Escape key listener to exit game or modals
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.code === "Escape") {
        handleExitGame();
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [handleExitGame]);

  const [qualityMode, setQualityMode] = useState<"smooth" | "high">(() => {
    return (localStorage.getItem("slither_quality") as "smooth" | "high") || "smooth";
  });

  const toggleQuality = () => {
    setQualityMode((prev) => {
      const next = prev === "smooth" ? "high" : "smooth";
      localStorage.setItem("slither_quality", next);
      gameStateRef.current.quality = next;
      return next;
    });
  };

  // Game internal state references (to avoid re-renders at 60fps)
  const gameStateRef = useRef<{
    player: Snake | null;
    bots: Snake[];
    remoteSnakes: Map<string, Snake>;
    foods: FoodPellet[];
    nextFoodId: number;
    mousePos: Point;
    camera: Point;
    zoom: number;
    targetZoom: number;
    broadcastChannel: BroadcastChannel | null;
    quality: "smooth" | "high";
    careerStats: PlayerCareerStats;
    leaderboard: { name: string; score: number; isMe: boolean }[];
    pendingEatenFoods: Set<number>;
    botRespawnTimers: Map<number, number>;
    pendingPeerDeath: { killerId?: string; killerName?: string } | null;
  }>({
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
    quality: "smooth" as "smooth" | "high",
    careerStats: loadCareerStats(),
    leaderboard: [],
    pendingEatenFoods: new Set<number>(),
    botRespawnTimers: new Map<number, number>(),
    pendingPeerDeath: null,
  });

  useEffect(() => {
    gameStateRef.current.careerStats = careerStats;
  }, [careerStats]);

  // Synchronize canvas internal buffer dimensions with container to fix zoom-in blur
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const newWidth = Math.max(320, Math.floor(rect.width));
      const newHeight = Math.max(200, Math.floor(rect.height));
      if (canvas.width !== newWidth || canvas.height !== newHeight) {
        canvas.width = newWidth;
        canvas.height = newHeight;
      }
    };

    handleResize();
    const observer = new ResizeObserver(handleResize);
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Sound toggle
  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sfx.enabled = next;
  };

  // Fullscreen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Create initial foods (Deterministic PRNG seeded by roomId so all players see identical map foods)
  const spawnInitialFood = useCallback((count = 320) => {
    const foods: FoodPellet[] = [];
    const colors = ["#f87171", "#fbbf24", "#34d399", "#60a5fa", "#a78bfa", "#f472b6", "#38bdf8"];
    let seed = 0;
    const cleanRoom = (roomId || "lobby").trim().toLowerCase();
    for (let i = 0; i < cleanRoom.length; i++) {
      seed = (seed * 31 + cleanRoom.charCodeAt(i)) >>> 0;
    }
    const seededRandom = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      foods.push({
        id: i + 1,
        x: seededRandom() * (WORLD_SIZE - 200) + 100,
        y: seededRandom() * (WORLD_SIZE - 200) + 100,
        radius: seededRandom() * 2.5 + 3,
        color: colors[Math.floor(seededRandom() * colors.length)],
        value: Math.floor(seededRandom() * 4) + 1,
      });
    }
    gameStateRef.current.foods = foods;
    gameStateRef.current.nextFoodId = count + 1;
  }, [roomId]);

  // Spawn food from dead snake
  const spawnFoodFromCorpse = useCallback((segments: Point[], skinId: string) => {
    const skin = SKINS.find((s) => s.id === skinId) || SKINS[0];
    const newFoods: FoodPellet[] = [];
    const availableFood = Math.max(0, MAX_FOOD_PELLETS - gameStateRef.current.foods.length);
    const sampleStride = Math.max(2, Math.ceil(segments.length / Math.max(1, availableFood)));
    for (let i = 0; i < segments.length && newFoods.length < availableFood; i += sampleStride) {
      const seg = segments[i];
      const offset = (Math.random() - 0.5) * 16;
      newFoods.push({
        id: gameStateRef.current.nextFoodId++,
        x: Math.max(50, Math.min(WORLD_SIZE - 50, seg.x + offset)),
        y: Math.max(50, Math.min(WORLD_SIZE - 50, seg.y + offset)),
        radius: 5 + Math.random() * 3,
        color: skin.headColor,
        value: 5,
      });
    }
    gameStateRef.current.foods.push(...newFoods);
  }, []);

  // Spawn a Bot (with comprehensive anti-spawn kill safe distance across ALL snakes)
  const spawnBot = useCallback((id: string, name: string): Snake => {
    let x = Math.random() * (WORLD_SIZE - 400) + 200;
    let y = Math.random() * (WORLD_SIZE - 400) + 200;
    let angle = Math.random() * Math.PI * 2;

    // Comprehensive Safe Spawn: Check distance against ALL living snakes (player, bots, remotes)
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
        const minSafeDist = (other === curPlayer) ? 500 : 280;
        if (dx * dx + dy * dy < minSafeDist * minSafeDist) {
          isSafe = false;
          break;
        }
      }
      if (isSafe) {
        break;
      }
      x = Math.random() * (WORLD_SIZE - 400) + 200;
      y = Math.random() * (WORLD_SIZE - 400) + 200;
      angle = Math.random() * Math.PI * 2;
    }
    const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
    const initialLen = Math.floor(Math.random() * 25) + 15;
    const segments: Point[] = [];
    for (let i = 0; i < initialLen; i++) {
      segments.push({
        x: x - Math.cos(angle) * i * SEGMENT_DISTANCE,
        y: y - Math.sin(angle) * i * SEGMENT_DISTANCE,
      });
    }
    const survivalSec = matchStartTimeRef.current ? Math.max(0, (Date.now() - matchStartTimeRef.current) / 1000) : 0;
    const botDiff = calculateBotDifficulty(survivalSec);
    const isAggressive = Math.random() < botDiff.aggressiveRatio;
    const personality: "aggressive" | "smart" | "scavenger" | "balanced" = isAggressive
      ? "aggressive"
      : (Math.random() < 0.5 ? "smart" : "balanced");

    return {
      id,
      name,
      isBot: true,
      botPersonality: personality,
      skinId: skin.id,
      x,
      y,
      angle,
      targetAngle: angle,
      speed: BASE_SPEED,
      isBoosting: false,
      segments,
      score: initialLen * 10,
      kills: 0,
      isDead: false,
      prevX: x,
      prevY: y,
      shieldTimer: 2.5, // 2.5s invulnerability upon spawn
    };
  }, []);

  // Start / Respawn Game
  const startGame = () => {
    const trimmedName = playerName.trim() || "Tân Thủ Chiến Xà";
    matchReceiptRef.current = null;
    pendingMatchRecordRef.current = null;
    matchStartTimeRef.current = Date.now();
    pendingRespawnRef.current = true;
    setDeathReason("Va thân đối thủ.");
    localStorage.setItem("slither_player_name", trimmedName);

    const startX = Math.random() * (WORLD_SIZE - 600) + 300;
    const startY = Math.random() * (WORLD_SIZE - 600) + 300;
    const startAngle = Math.random() * Math.PI * 2;

    const segments: Point[] = [];
    for (let i = 0; i < INITIAL_LENGTH; i++) {
      segments.push({
        x: startX - Math.cos(startAngle) * i * SEGMENT_DISTANCE,
        y: startY - Math.sin(startAngle) * i * SEGMENT_DISTANCE,
      });
    }

    const player: Snake = {
      id: playerIdRef.current,
      name: trimmedName,
      isBot: false,
      skinId: selectedSkin,
      x: startX,
      y: startY,
      angle: startAngle,
      targetAngle: startAngle,
      speed: BASE_SPEED,
      isBoosting: false,
      segments,
      score: INITIAL_LENGTH * 10,
      kills: 0,
      isDead: false,
      prevX: startX,
      prevY: startY,
      shieldTimer: 2.5, // 2.5s spawn shield protection
    };

    gameStateRef.current.player = player;
    gameStateRef.current.pendingPeerDeath = null;
    gameStateRef.current.camera = { x: startX, y: startY };

    // Fill bots if empty (Target 14 total snakes in arena)
    if (gameStateRef.current.bots.length === 0) {
      const bots: Snake[] = [];
      BOT_NAMES.slice(0, 13).forEach((botName, idx) => {
        bots.push(spawnBot(`bot_${idx}`, botName));
      });
      gameStateRef.current.bots = bots;
    }

    if (gameStateRef.current.foods.length < 180) {
      spawnInitialFood(300);
    }

    setIsPlaying(true);
    setIsDead(false);
    setEarnedReward(null);
  };

  // Unified Realtime Multiplayer: WebSocket (cross-device room) + BroadcastChannel per room
  useEffect(() => {
    const playerId = playerIdRef.current;
    let ws: WebSocket | null = null;
    let pingInterval: ReturnType<typeof setInterval> | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    let channel: BroadcastChannel | null = null;
    let isDisposed = false;

    const cleanRoomId = (roomId || "lobby").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_") || "lobby";

    // Clear remote snakes when entering room
    gameStateRef.current.remoteSnakes.clear();

    const handlePeerMessage = (type: string, data: any) => {
        if (!data) return;

        if (type === "MATCH_RECEIPT") {
          const receipt = typeof data.receipt === "string" ? data.receipt : "";
          if (receipt) {
            matchReceiptRef.current = receipt;
            if (pendingMatchRecordRef.current) {
              void submitMatchToBackend({
                ...pendingMatchRecordRef.current,
                player_id: playerIdRef.current,
                match_receipt: receipt,
              });
              pendingMatchRecordRef.current = null;
              matchReceiptRef.current = null;
            }
          }
        } else if (type === "SYNC_POSITION") {
          if (data.id && data.id !== playerIdRef.current) {
            const existing = gameStateRef.current.remoteSnakes.get(data.id);
            if (existing) {
              existing.name = data.name;
              existing.skinId = data.skinId;
              existing.score = data.score;
              existing.kills = data.kills;
              existing.speed = data.speed;
              existing.isBoosting = data.isBoosting;
              existing.targetX = data.x;
              existing.targetY = data.y;
              existing.snapshotX = data.x;
              existing.snapshotY = data.y;
              existing.snapshotAt = performance.now();
              existing.targetAngle = data.angle;
              existing.targetSegments = data.segments;
            } else {
              gameStateRef.current.remoteSnakes.set(data.id, {
                ...data,
                isRemote: true,
                isBot: false,
                prevX: data.x,
                prevY: data.y,
                targetX: data.x,
                targetY: data.y,
                snapshotX: data.x,
                snapshotY: data.y,
                snapshotAt: performance.now(),
                targetAngle: data.angle,
                targetSegments: data.segments,
              });
              setOnlineCount(Math.max(1, gameStateRef.current.remoteSnakes.size + 1));
            }
          }

          // Realtime Food Synchronization: remove pellets eaten by remote players
          if (data.eatenFoods && Array.isArray(data.eatenFoods) && data.eatenFoods.length > 0) {
            const eatenSet = new Set(data.eatenFoods);
            gameStateRef.current.foods = gameStateRef.current.foods.filter((f) => !eatenSet.has(f.id));
          }
        } else if (type === "ROOM_WELCOME" || type === "MEMBER_JOINED" || type === "MEMBER_LEFT") {
          if (data.player_count !== undefined) {
            setOnlineCount(data.player_count);
          }
          if (type === "MEMBER_LEFT" && data.id) {
            gameStateRef.current.remoteSnakes.delete(data.id);
            setOnlineCount(Math.max(1, gameStateRef.current.remoteSnakes.size + 1));
          }
          if (type === "MEMBER_JOINED" && data.id !== playerIdRef.current) {
            // Reply with local player's position so the new player sees us immediately
            const p = gameStateRef.current.player;
            if (p && !p.isDead) {
              channel?.postMessage({
                type: "SYNC_POSITION",
                data: {
                  id: p.id,
                  name: p.name,
                  skinId: p.skinId,
                  x: Math.round(p.x * 10) / 10,
                  y: Math.round(p.y * 10) / 10,
                  angle: Math.round(p.angle * 100) / 100,
                  speed: Math.round(p.speed * 10) / 10,
                  isBoosting: p.isBoosting,
                  score: p.score,
                  kills: p.kills,
                  segments: p.segments.slice(0, 50).map((pt) => ({
                    x: Math.round(pt.x * 10) / 10,
                    y: Math.round(pt.y * 10) / 10,
                  })),
                },
              });
            }
          }
        } else if (type === "SNAKE_DIED") {
          if (!data.serverVerified) return;
          if (data.id && data.id === playerIdRef.current) {
            // Peer detected our head hitting their body — apply locally or snakes phase through.
            gameStateRef.current.pendingPeerDeath = {
              killerId: data.killerId,
              killerName: data.killerName,
            };
            return;
          }
          if (data.id && data.id !== playerIdRef.current) {
            const dead = gameStateRef.current.remoteSnakes.get(data.id);
            if (!dead) return;
            spawnFoodFromCorpse(
              data.segments || dead.segments,
              data.skinId || dead.skinId || "gold"
            );
            gameStateRef.current.remoteSnakes.delete(data.id);
            setOnlineCount(Math.max(1, gameStateRef.current.remoteSnakes.size + 1));

            // Credit remote eliminations here; the collision loop never owns a
            // remote snake's death, which prevents duplicate score and notices.
            const localPlayer = gameStateRef.current.player;
            const locallyCredited = Boolean(localPlayer && data.killerId === playerIdRef.current && !localPlayer.isDead);
            if (locallyCredited && localPlayer) {
              localPlayer.kills += 1;
              localPlayer.score += 250;
              sfx.playKill();
              triggerKillNotification(`⚔️ Bạn đã hạ gục ${data.victimName || "đối thủ"}! (+250 điểm)`);
            } else if (data.victimName && data.killerName) {
              triggerKillNotification(`💀 ${data.killerName} đã hạ gục ${data.victimName}!`);
            }
          }
        }
      };

    // Local BroadcastChannel for instant same-browser multi-tab sync per room
    try {
      channel = new BroadcastChannel(`slither_arena_room_${cleanRoomId}`);
      gameStateRef.current.broadcastChannel = channel;

      channel.postMessage({
        type: "MEMBER_JOINED",
        data: {
          id: playerIdRef.current,
          name: playerNameRef.current.trim() || "Chiến Xà",
          skinId: selectedSkinRef.current,
        },
      });

      channel.onmessage = (event) => {
        const { type, data } = event.data || {};
        handlePeerMessage(type, data);
      };
    } catch { /* ignore unsupported */ }

    // Trigger gentle background warm-up for cloud server (e.g. Render free tier cold-start)
    try {
      const envApi = import.meta.env.VITE_API_URL;
      const pingUrl = envApi && typeof envApi === "string" && envApi.startsWith("http")
        ? `${envApi.replace(/\/+$/, "")}/slither/online`
        : "/api/slither/online";
      fetch(pingUrl, { method: "GET", cache: "no-store" }).catch(() => {});
    } catch { /* ignore */ }

    let retryCount = 0;

    // Connect WebSocket to backend room with full VITE_API_URL and relative proxy support
    const connectWs = () => {
      if (isDisposed) return;
      try {
        const encName = encodeURIComponent(playerNameRef.current.trim() || "Chiến Xà");
        const params = `player_id=${playerIdRef.current}&player_name=${encName}&skin_id=${selectedSkinRef.current}`;
        const envApi = import.meta.env.VITE_API_URL;
        let url: string;
        if (envApi && typeof envApi === "string" && envApi.startsWith("http")) {
          try {
            const urlObj = new URL(envApi);
            const wsProto = urlObj.protocol === "https:" ? "wss:" : "ws:";
            const basePath = urlObj.pathname.replace(/\/+$/, "");
            url = `${wsProto}//${urlObj.host}${basePath}/slither/ws/${cleanRoomId}?${params}`;
          } catch {
            const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
            url = `${protocol}//${window.location.host}/api/slither/ws/${cleanRoomId}?${params}`;
          }
        } else {
          const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
          url = `${protocol}//${window.location.host}/api/slither/ws/${cleanRoomId}?${params}`;
        }

        ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          if (isDisposed) return;
          retryCount = 0;
          setIsWsConnected(true);
          pingInterval = setInterval(() => {
            if (ws && ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "PING" }));
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          if (isDisposed) return;
          try {
            const parsed = JSON.parse(event.data);
            const { type, data } = parsed || {};
            handlePeerMessage(type, data);
          } catch { /* ignore malformed */ }
        };

        ws.onclose = () => {
          if (isDisposed) return;
          setIsWsConnected(false);
          if (pingInterval) clearInterval(pingInterval);
          retryCount++;
          // Progressive backoff (2s, 3s, 4.5s... up to 10s max)
          const delay = Math.min(10000, Math.round(2000 * Math.pow(1.35, Math.min(retryCount, 6))));
          reconnectTimeout = setTimeout(connectWs, delay);
        };

        ws.onerror = () => {
          // Do not manually force ws.close() while connecting to prevent browser handshake abort warnings;
          // onclose will automatically handle retry cleanly.
        };
      } catch {
        setIsWsConnected(false);
      }
    };

    connectWs();

    return () => {
      isDisposed = true;
      if (pingInterval) clearInterval(pingInterval);
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        try {
          if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
            ws.close();
          }
        } catch { /* ignore */ }
      }
      if (channel) {
        channel.postMessage({
          type: "MEMBER_LEFT",
          data: { id: playerId },
        });
        channel.close();
      }
      wsRef.current = null;
    };
  }, [roomId, spawnFoodFromCorpse, triggerKillNotification]);

  // Handle Input (Mouse Move, Click/Space for Boost)
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      gameStateRef.current.mousePos = { x: mouseX, y: mouseY };

      const player = gameStateRef.current.player;
      if (!player || player.isDead) return;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const dx = mouseX - centerX;
      const dy = mouseY - centerY;
      player.targetAngle = Math.atan2(dy, dx);
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        const player = gameStateRef.current.player;
        if (player && !player.isDead) player.isBoosting = true;
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        const player = gameStateRef.current.player;
        if (player) player.isBoosting = false;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        const player = gameStateRef.current.player;
        if (player && !player.isDead) player.isBoosting = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        const player = gameStateRef.current.player;
        if (player) player.isBoosting = false;
      }
    };

    // Touch support for mobile / tablets
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const touchX = e.touches[0].clientX - rect.left;
      const touchY = e.touches[0].clientY - rect.top;

      const player = gameStateRef.current.player;
      if (!player || player.isDead) return;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      player.targetAngle = Math.atan2(touchY - centerY, touchX - centerX);
    };

    const handleTouchStart = () => {
      const player = gameStateRef.current.player;
      if (player && !player.isDead) player.isBoosting = true;
    };

    const handleTouchEnd = () => {
      const player = gameStateRef.current.player;
      if (player) player.isBoosting = false;
    };

    // Smooth Mouse Wheel Zoom (Phóng to / Thu nhỏ đấu trường)
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.06 : 0.06;
      gameStateRef.current.targetZoom = Math.max(
        0.45,
        Math.min(1.4, gameStateRef.current.targetZoom + delta)
      );
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener("touchmove", handleTouchMove, { passive: true });
      canvas.addEventListener("touchstart", handleTouchStart, { passive: true });
      canvas.addEventListener("touchend", handleTouchEnd, { passive: true });
      canvas.addEventListener("wheel", handleWheel, { passive: false });
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      if (canvas) {
        canvas.removeEventListener("touchmove", handleTouchMove);
        canvas.removeEventListener("touchstart", handleTouchStart);
        canvas.removeEventListener("touchend", handleTouchEnd);
        canvas.removeEventListener("wheel", handleWheel);
      }
    };
  }, []);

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
      if (document.hidden) {
        if (isPlaying) animId = requestAnimationFrame(renderLoop);
        return;
      }

      const canvas = canvasRef.current;
      if (!canvas) {
        if (isPlaying) animId = requestAnimationFrame(renderLoop);
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        if (isPlaying) animId = requestAnimationFrame(renderLoop);
        return;
      }

      // Render dimensions from canvas buffer (Zero layout reflow)
      if (canvas.width === 0 || canvas.height === 0) {
        if (isPlaying) animId = requestAnimationFrame(renderLoop);
        return;
      }

      const { player, bots, remoteSnakes, foods } = gameStateRef.current;

      if (!player || player.isDead) {
        ctx.fillStyle = "#090d16";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (isPlaying) animId = requestAnimationFrame(renderLoop);
        return;
      }

      // 1. UPDATE ALL SNAKES
      const allActiveSnakes: Snake[] = [];
      if (player && !player.isDead) allActiveSnakes.push(player);
      bots.forEach((b) => {
        if (!b.isDead) allActiveSnakes.push(b);
      });
      remoteSnakes.forEach((r) => {
        if (!r.isDead) allActiveSnakes.push(r);
      });
      const bodyBoundsBySnake = new Map<Snake, CollisionBounds>();
      const refreshBodyBounds = () => {
        bodyBoundsBySnake.clear();
        allActiveSnakes.forEach((snake) => {
          const bounds = getCollisionBounds(snake.segments);
          if (bounds) bodyBoundsBySnake.set(snake, bounds);
        });
      };
      refreshBodyBounds();

      // Update Smart Bot AI (Dynamic Interception, Obstacle Avoidance, Tactical Boosting)
      botAiTimer += dt;
      if (botAiTimer >= 0.05) {
        botAiTimer %= 0.05;
        bots.forEach((bot) => {
        if (bot.isDead) return;

        // Default no-boost unless executing aggressive maneuver
        bot.isBoosting = false;

        // 1. Boundary Avoidance (Highest priority)
        const margin = 200;
        if (bot.x < margin || bot.x > WORLD_SIZE - margin || bot.y < margin || bot.y > WORLD_SIZE - margin) {
          bot.targetAngle = Math.atan2(WORLD_SIZE / 2 - bot.y, WORLD_SIZE / 2 - bot.x);
          return;
        }

        // 2. Obstacle & Body Collision Avoidance (Raycast 70px in front of bot head)
        const lookAheadDist = bot.isBoosting ? 85 : 65;
        const rayX = bot.x + Math.cos(bot.angle) * lookAheadDist;
        const rayY = bot.y + Math.sin(bot.angle) * lookAheadDist;
        let imminentThreat = false;

        for (const other of allActiveSnakes) {
          if (other.id === bot.id || other.isDead) continue;
          const rayDx = rayX - other.x;
          const rayDy = rayY - other.y;
          if (rayDx * rayDx + rayDy * rayDy > 160000) continue;
          if (other.shieldTimer && other.shieldTimer > 0) continue;
          if (!isHeadNearBodyAabb(rayX, rayY, bot.x, bot.y, other.segments, 100, bodyBoundsBySnake.get(other))) continue;

          // Check if ray hits other snake's body segments
          for (let s = 1; s < other.segments.length; s += 2) {
            const seg = other.segments[s];
            const rDx = rayX - seg.x;
            const rDy = rayY - seg.y;
            if (rDx * rDx + rDy * rDy < 625) { // within 25px of ray
              imminentThreat = true;
              // Swerve sharply left or right away from obstacle
              const normalAngle = Math.atan2(bot.y - seg.y, bot.x - seg.x);
              bot.targetAngle = normalAngle + (Math.random() > 0.5 ? 1.4 : -1.4);
              break;
            }
          }
          if (imminentThreat) break;
        }

        if (imminentThreat) return;

        // 3. Combat & Hunting AI (Scales progressively with match survival time)
        const survivalSec = matchStartTimeRef.current ? Math.max(0, (Date.now() - matchStartTimeRef.current) / 1000) : 0;
        const botDiff = calculateBotDifficulty(survivalSec);
        let closestTarget: Snake | null = null;
        let minTargetDistSq = botDiff.huntRadius * botDiff.huntRadius;

        for (const other of allActiveSnakes) {
          if (other.id === bot.id || other.isDead) continue;
          if (other.shieldTimer && other.shieldTimer > 0) continue;
          const dx = other.x - bot.x;
          const dy = other.y - bot.y;
          const dSq = dx * dx + dy * dy;
          if (dSq >= minTargetDistSq || !isHeadNearBodyAabb(bot.x, bot.y, bot.x, bot.y, other.segments, botDiff.huntRadius, bodyBoundsBySnake.get(other))) continue;

          if (dSq < minTargetDistSq) {
            minTargetDistSq = dSq;
            closestTarget = other;
          }
        }

        // Tactical combat behavior based on personality and relative size
        if (closestTarget) {
          const tDist = Math.sqrt(minTargetDistSq);
          const isTargetSmaller = bot.score >= closestTarget.score * 0.9;
          const isAggressive = bot.botPersonality === "aggressive" || bot.score > 250;

          if (isTargetSmaller && isAggressive && tDist < 360) {
            // Predict target future position to cut them off (Chặn đầu đối thủ)
            const leadTime = (tDist / (BOOST_SPEED * 60)) * botDiff.leadFactor;
            const predictX = closestTarget.x + Math.cos(closestTarget.angle) * closestTarget.speed * leadTime;
            const predictY = closestTarget.y + Math.sin(closestTarget.angle) * closestTarget.speed * leadTime;

            const interceptAngle = Math.atan2(predictY - bot.y, predictX - bot.x);
            bot.targetAngle = interceptAngle;

            // Activate tactical boost sprint if aligned and long enough
            let angleDiff = Math.abs(bot.angle - interceptAngle);
            while (angleDiff > Math.PI) angleDiff = Math.abs(angleDiff - Math.PI * 2);
            if (angleDiff < botDiff.boostThrottle && bot.segments.length > 12 && tDist < (botDiff.huntRadius * 0.65)) {
              bot.isBoosting = true;
            }
            return;
          } else if (!isTargetSmaller && tDist < 220) {
            // Evade bigger predator
            const fleeAngle = Math.atan2(bot.y - closestTarget.y, bot.x - closestTarget.x);
            bot.targetAngle = fleeAngle + (Math.random() - 0.5) * 0.5;
            if (bot.segments.length > 18 && tDist < 160) {
              bot.isBoosting = true; // panic escape sprint
            }
            return;
          }
        }

        // 4. Food Seeking & Feast Scavenging
        if (Math.random() < 0.3) {
          let bestFood: FoodPellet | null = null;
          let bestScore = -999999;

          const sampleLimit = Math.min(foods.length, 60);
          for (let i = 0; i < sampleLimit; i++) {
            const f = foods[i];
            const dx = f.x - bot.x;
            const dy = f.y - bot.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < 160000) { // within 400px
              // Large dead snake corpse food has massive attraction weight
              const score = (f.value * 1500) - dSq;
              if (score > bestScore) {
                bestScore = score;
                bestFood = f;
              }
            }
          }

          if (bestFood) {
            bot.targetAngle = Math.atan2(bestFood.y - bot.y, bestFood.x - bot.x);
            if (bestFood.value >= 4 && bot.segments.length > 16 && bestScore > 0) {
              bot.isBoosting = true; // sprint to corpse feast!
            }
          } else {
            bot.targetAngle += (Math.random() - 0.5) * 0.8;
          }
        }
        });
      }

      // Update each snake's motion & shield
      allActiveSnakes.forEach((snake) => {
        snake.prevX = snake.x;
        snake.prevY = snake.y;
        if (snake.shieldTimer && snake.shieldTimer > 0) {
          snake.shieldTimer = Math.max(0, snake.shieldTimer - dt);
        }
        // Silky-Smooth Dead-Reckoning & Prediction for Remote Multiplayer Snakes
        if (snake.isRemote) {
          const currentSpeed = snake.isBoosting ? BOOST_SPEED : (snake.speed || BASE_SPEED);
          const step = currentSpeed * (dt * 60);

          if (snake.targetX !== undefined && snake.targetY !== undefined) {
            // Keep the network snapshot immutable between packets. Extrapolate a
            // short distance from it so packet jitter doesn't make the snake snap.
            const aimAngle = snake.targetAngle ?? snake.angle;
            const snapshotAge = Math.min(0.12, Math.max(0, (now - (snake.snapshotAt ?? now)) / 1000));
            const snapshotStep = currentSpeed * snapshotAge * 60;
            const predictedX = Math.max(20, Math.min(WORLD_SIZE - 20, (snake.snapshotX ?? snake.targetX) + Math.cos(aimAngle) * snapshotStep));
            const predictedY = Math.max(20, Math.min(WORLD_SIZE - 20, (snake.snapshotY ?? snake.targetY) + Math.sin(aimAngle) * snapshotStep));
            const lerpFactor = Math.min(1, dt * 12);
            snake.x += (predictedX - snake.x) * lerpFactor;
            snake.y += (predictedY - snake.y) * lerpFactor;
          } else {
            snake.x += Math.cos(snake.angle) * step;
            snake.y += Math.sin(snake.angle) * step;
          }

          if (snake.targetAngle !== undefined) {
            let diff = snake.targetAngle - snake.angle;
            while (diff < -Math.PI) diff += Math.PI * 2;
            while (diff > Math.PI) diff -= Math.PI * 2;
            snake.angle += diff * Math.min(1, dt * 16);
          }

          // Segments length adjustment
          const targetLength = snake.targetSegments ? snake.targetSegments.length : snake.segments.length;
          while (snake.segments.length < targetLength) {
            const last = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y };
            snake.segments.push({ x: last.x, y: last.y });
          }
          while (snake.segments.length > targetLength && snake.segments.length > 5) {
            snake.segments.pop();
          }

          // Interpolate the body toward network samples to prevent visible tail
          // snapping when packets arrive in bursts.
          if (snake.targetSegments?.length) {
            const sampledSegments = snake.targetSegments;
            const bodyLerp = Math.min(1, dt * 10);
            for (let i = 0; i < sampledSegments.length && i < snake.segments.length; i++) {
              const current = snake.segments[i];
              current.x += (sampledSegments[i].x - current.x) * bodyLerp;
              current.y += (sampledSegments[i].y - current.y) * bodyLerp;
            }
          }

          // Inverse Kinematics on remote snake segments
          if (snake.segments.length > 0) {
            snake.segments[0] = { x: snake.x, y: snake.y };
            for (let i = 1; i < snake.segments.length; i++) {
              const prev = snake.segments[i - 1];
              const curr = snake.segments[i];
              const dx = prev.x - curr.x;
              const dy = prev.y - curr.y;
              const distSq = dx * dx + dy * dy;
              if (distSq > SEGMENT_DISTANCE * SEGMENT_DISTANCE) {
                const dist = Math.sqrt(distSq);
                const ratio = SEGMENT_DISTANCE / dist;
                curr.x = prev.x - dx * ratio;
                curr.y = prev.y - dy * ratio;
              } else if (distSq < (SEGMENT_DISTANCE - 1) * (SEGMENT_DISTANCE - 1)) {
                const dist = Math.max(0.001, Math.sqrt(distSq));
                const ratio = SEGMENT_DISTANCE / dist;
                curr.x = prev.x - dx * ratio;
                curr.y = prev.y - dy * ratio;
              }
            }
          }
          return;
        }

        // Local Player & Bot Physics Simulation
        let diff = snake.targetAngle - snake.angle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        // Progressive Turn Inertia: heavier, slower steering for larger snakes
        const turnSpeed = calculateTurnSpeed(snake.segments.length);
        snake.angle += diff * Math.min(turnSpeed * dt, 1);

        // Progressive speed bonus based on score
        const speedBonus = Math.min(0.85, (snake.score / 5000) * 0.85);

        // Boost logic
        if (snake.isBoosting && snake.segments.length > 8) {
          snake.speed = BOOST_SPEED + speedBonus;
          // Slowly drop food pellets when boosting
          if (gameStateRef.current.foods.length < MAX_FOOD_PELLETS && Math.random() < 0.25) {
            const tail = snake.segments[snake.segments.length - 1];
            gameStateRef.current.foods.push({
              id: gameStateRef.current.nextFoodId++,
              x: tail.x + (Math.random() - 0.5) * 8,
              y: tail.y + (Math.random() - 0.5) * 8,
              radius: 3,
              color: "#fbbf24",
              value: 1,
            });
            if (snake.segments.length > 8 && Math.random() < 0.2) {
              snake.segments.pop();
              snake.score = Math.max(50, snake.score - 5);
            }
          }
        } else {
          snake.speed = BASE_SPEED + speedBonus;
        }

        // Move head — do not clamp here. Clamping to 20px kept the center
        // inside the 14px wall kill zone, so hitting the border never died.
        const step = snake.speed * (dt * 60);
        snake.x += Math.cos(snake.angle) * step;
        snake.y += Math.sin(snake.angle) * step;

        // Update segments using Inverse Kinematics constraint
        if (snake.segments.length > 0) {
          snake.segments[0] = { x: snake.x, y: snake.y };
          for (let i = 1; i < snake.segments.length; i++) {
            const prev = snake.segments[i - 1];
            const curr = snake.segments[i];
            const dx = prev.x - curr.x;
            const dy = prev.y - curr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > SEGMENT_DISTANCE * SEGMENT_DISTANCE) {
              const dist = Math.sqrt(distSq);
              const ratio = SEGMENT_DISTANCE / dist;
              curr.x = prev.x - dx * ratio;
              curr.y = prev.y - dy * ratio;
            } else if (distSq < (SEGMENT_DISTANCE - 1) * (SEGMENT_DISTANCE - 1)) {
              const dist = Math.max(0.001, Math.sqrt(distSq));
              const ratio = SEGMENT_DISTANCE / dist;
              curr.x = prev.x - dx * ratio;
              curr.y = prev.y - dy * ratio;
            }
          }
        }
      });

      // 2. CHECK FOOD EATING (Ultra-fast bounding box + squared distance)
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

          if (Math.abs(dx) <= maxD && Math.abs(dy) <= maxD && (dx * dx + dy * dy <= maxD * maxD)) {
            eaten = true;
            eater = snake;
            snake.score += food.value * 10;

            // Grow snake
            if (snake.score % 25 === 0 || food.value >= 3) {
              const tail = snake.segments[snake.segments.length - 1] || { x: snake.x, y: snake.y };
              snake.segments.push({ x: tail.x, y: tail.y });
            }

            if (snake === player) {
              sfx.playEat();
            }
            break;
          }
        }

        if (eaten) {
          foods.splice(i, 1);
          if (eater === player) {
            gameStateRef.current.pendingEatenFoods.add(food.id);
          }
        }
      }

      // Replenish food if depleted, with a hard ceiling to prevent long-session growth.
      if (foods.length < 240 && foods.length < MAX_FOOD_PELLETS) {
        const colors = ["#f87171", "#fbbf24", "#34d399", "#60a5fa", "#a78bfa", "#38bdf8"];
        for (let i = 0; i < Math.min(20, MAX_FOOD_PELLETS - foods.length); i++) {
          foods.push({
            id: gameStateRef.current.nextFoodId++,
            x: Math.random() * (WORLD_SIZE - 200) + 100,
            y: Math.random() * (WORLD_SIZE - 200) + 100,
            radius: Math.random() * 2.5 + 3,
            color: colors[Math.floor(Math.random() * colors.length)],
            value: Math.floor(Math.random() * 3) + 1,
          });
        }
      }

      // 3. COLLISION DETECTION (Fair Hitbox, Head-to-Head, Boundary Wall & Spawn Shield)
      const onSnakeDie = (victim: Snake, killer: Snake) => {
        if (victim.isDead) return;
        victim.isDead = true;
        killer.kills += 1;
        killer.score += 250;
        spawnFoodFromCorpse(victim.segments, victim.skinId);

        if (victim.isRemote) {
          gameStateRef.current.remoteSnakes.delete(victim.id);
          setOnlineCount(Math.max(1, gameStateRef.current.remoteSnakes.size + 1));
        }

        if (killer === player && victim !== player && !victim.isRemote) {
          sfx.playKill();
          triggerKillNotification(`Bạn đã hạ gục ${victim.name}! +250đ`);
        }

        if (victim === player) {
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            const isWallDeath = killer.id === "barrier_wall";
            try {
              wsRef.current.send(JSON.stringify({
                type: "SNAKE_DIED",
                data: {
                  reason: isWallDeath ? "wall" : "self_collision",
                  x: player.x,
                  y: player.y,
                },
              }));
            } catch { /* ignore disconnected socket */ }
          }
          sfx.playDeath();
          setDeathReason(
            killer.id === "barrier_wall"
              ? "💥 Bạn đã húc vào Rào Chắn Năng Lượng!"
              : `Bạn đã va vào ${killer.name || "thân đối thủ"}.`
          );
          setIsDead(true);
          setIsPlaying(false);
          setFinalScore(player.score);
          setFinalKills(player.kills);

          // Reward meat & gold to Sanctuary inventory (rebalanced to prevent economy inflation)
          const rawGold = Math.floor(player.score / 120) + player.kills * 10;
          const goldGained = player.score >= 80 ? Math.min(120, Math.max(5, rawGold)) : 0;
          const foodGained = player.score >= 150 ? Math.min(6, Math.max(1, Math.floor(player.score / 400))) : 0;
          if (foodGained > 0) beastInventoryService.addFoodBait(foodGained);
          if (goldGained > 0) beastInventoryService.addGold(goldGained);
          setEarnedReward({ food: foodGained, gold: goldGained });

          const currentCareer = gameStateRef.current.careerStats;
          const board = gameStateRef.current.leaderboard;
          const wasTop1 = board.length > 0 && board[0].isMe;
          const result = saveMatchResult(currentCareer, {
            score: player.score,
            kills: player.kills,
            length: player.segments.length,
            skinId: player.skinId,
            wasTop1,
          });
          setCareerStats(result.updatedStats);
          setIsRecordMatch(result.isNewRecord);
          if (result.newAchievements.length > 0) {
            setNewBadgeUnlocked(result.newAchievements[0].title);
          }

          const matchSecs = Math.max(1, Math.round((Date.now() - matchStartTimeRef.current) / 1000));
          pendingMatchRecordRef.current = {
            player_name: player.name,
            score: player.score,
            kills: player.kills,
            max_length: player.segments.length,
            skin_id: player.skinId,
            match_duration_seconds: matchSecs,
            was_top1: wasTop1,
          };
          if (matchReceiptRef.current) {
            void submitMatchToBackend({
              ...pendingMatchRecordRef.current,
              player_id: playerIdRef.current,
              match_receipt: matchReceiptRef.current,
            });
            pendingMatchRecordRef.current = null;
            matchReceiptRef.current = null;
          }

          if (killer.id === "barrier_wall") {
            triggerKillNotification(`💥 Bạn đã húc vào Rào Chắn Năng Lượng!`);
          } else {
            triggerKillNotification(`${killer.name} đã tiêu diệt bạn!`);
          }
        }
      };

      // 3.0 Check Boundary Energy Wall Collision (Insta-Death like Slither.io)
      for (const snake of allActiveSnakes) {
        if (snake.isDead) continue;
        if (snake.shieldTimer && snake.shieldTimer > 0) continue;

        if (checkWallCollision({ x: snake.x, y: snake.y }, WORLD_SIZE, 14)) {
          // Clamp inside edge so corpse pellets spawn along the wall border
          snake.x = Math.max(12, Math.min(WORLD_SIZE - 12, snake.x));
          snake.y = Math.max(12, Math.min(WORLD_SIZE - 12, snake.y));
          const wallKiller: Snake = {
            id: "barrier_wall",
            name: "Rào Chắn Năng Lượng ⚡",
            isBot: true,
            skinId: "neon_red",
            x: snake.x,
            y: snake.y,
            angle: 0,
            targetAngle: 0,
            speed: 0,
            isBoosting: false,
            segments: [],
            score: 0,
            kills: 0,
            isDead: false,
          };
          onSnakeDie(snake, wallKiller);
        }
      }

      const pendingPeerDeath = gameStateRef.current.pendingPeerDeath;
      gameStateRef.current.pendingPeerDeath = null;
      if (pendingPeerDeath && player && !player.isDead) {
        const killer =
          allActiveSnakes.find((s) => s.id === pendingPeerDeath.killerId) ||
          ({
            id: pendingPeerDeath.killerId || "peer",
            name: pendingPeerDeath.killerName || "Đối thủ",
            kills: 0,
            score: 0,
          } as Snake);
        onSnakeDie(player, killer);
      }

      for (const snake of allActiveSnakes) {
        if (snake.isDead) continue;

        for (const other of allActiveSnakes) {
          if (snake.id === other.id || other.isDead) continue;
          // The server validates player-vs-player deaths. Clients only resolve
          // local bot collisions to avoid order-dependent remote kills.
          if (snake.isRemote) continue;
          if (other.isRemote) continue;

          const prevX = snake.prevX ?? snake.x;
          const prevY = snake.prevY ?? snake.y;
          const sweep = Math.hypot(snake.x - prevX, snake.y - prevY);
          if (!isHeadNearBodyAabb(snake.x, snake.y, prevX, prevY, other.segments, sweep, bodyBoundsBySnake.get(other))) continue;

          const hit = detectSnakeHit(snake, other, bodyBoundsBySnake.get(other));
          if (!hit) continue;

          if (hit === "head-on") {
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

      // Adaptive Bot Balancing: Target 14 total snakes in default-arena
      const remoteCount = gameStateRef.current.remoteSnakes.size;
      const targetTotalSnakes = 14;
      const desiredBots = Math.max(0, Math.min(targetTotalSnakes - (1 + remoteCount), MAX_SNAKES_PER_ROOM - (1 + remoteCount)));
      const currentTimeMs = Date.now();
      if (bots.length > desiredBots) {
        bots.splice(desiredBots);
      } else {
        bots.forEach((bot, idx) => {
          if (bot.isDead && idx < desiredBots) {
            let respawnTime = gameStateRef.current.botRespawnTimers.get(idx);
            if (!respawnTime) {
              // 3.5 seconds cooldown before bot revives
              respawnTime = currentTimeMs + 3500;
              gameStateRef.current.botRespawnTimers.set(idx, respawnTime);
            } else if (currentTimeMs >= respawnTime) {
              gameStateRef.current.botRespawnTimers.delete(idx);
              bots[idx] = spawnBot(`bot_${currentTimeMs}_${idx}`, BOT_NAMES[idx % BOT_NAMES.length]);
            }
          }
        });
      }

      // 4. CAMERA SMOOTH TRACKING
      if (player && !player.isDead) {
        const cam = gameStateRef.current.camera;
        cam.x += (player.x - cam.x) * 0.1;
        cam.y += (player.y - cam.y) * 0.1;
      }

      // 5. BROADCAST SYNC TO SERVER & PEERS (high-refresh ~28 FPS tick)
      broadcastTimer += dt;
      if (broadcastTimer > 0.12 && player && !player.isDead) {
        broadcastTimer = 0;
        const eatenList = Array.from(gameStateRef.current.pendingEatenFoods);
        gameStateRef.current.pendingEatenFoods.clear();

        const syncMsg = {
          type: "SYNC_POSITION",
          data: {
            id: player.id,
            name: player.name,
            skinId: player.skinId,
            x: Math.round(player.x * 10) / 10,
            y: Math.round(player.y * 10) / 10,
            angle: Math.round(player.angle * 100) / 100,
            speed: Math.round(player.speed * 10) / 10,
            isBoosting: player.isBoosting,
            score: player.score,
            kills: player.kills,
            respawn: pendingRespawnRef.current,
            segments: player.segments.slice(0, MAX_REMOTE_SEGMENTS).map((pt) => ({
              x: Math.round(pt.x * 10) / 10,
              y: Math.round(pt.y * 10) / 10,
            })),
            eatenFoods: eatenList.length > 0 ? eatenList : undefined,
          },
        };
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          try {
            wsRef.current.send(JSON.stringify(syncMsg));
            pendingRespawnRef.current = false;
          } catch { /* ignore */ }
        }
        if (gameStateRef.current.broadcastChannel) {
          try { gameStateRef.current.broadcastChannel.postMessage(syncMsg); } catch { /* ignore */ }
        }
      }

      // 6. UPDATE LEADERBOARD (every 500ms)
      leaderboardTimer += dt;
      if (leaderboardTimer > 1.0) {
        leaderboardTimer = 0;
        const board = allActiveSnakes
          .map((s) => ({
            name: s.name,
            score: s.score,
            isMe: player ? s.id === player.id : false,
          }))
          .sort((a, b) => b.score - a.score)
          .slice(0, 10);
        gameStateRef.current.leaderboard = board;
        setLeaderboard(board);

        if (player) {
          setPlayerStats({
            length: player.segments.length,
            score: player.score,
            kills: player.kills,
          });
        }
      }

      // ==========================================
      // 7. RENDER FRAME
      // ==========================================
      const gState = gameStateRef.current;
      gState.zoom += (gState.targetZoom - gState.zoom) * 0.1;
      const zoom = gState.zoom;

      const cam = gState.camera;
      const viewW = canvas.width;
      const viewH = canvas.height;
      const halfW = (viewW / 2) / zoom;
      const halfH = (viewH / 2) / zoom;
      const clampedCamera = clampViewportToWorld(cam.x, cam.y, WORLD_SIZE, viewW, viewH, zoom);
      cam.x = clampedCamera.x;
      cam.y = clampedCamera.y;

      // Dark sci-fi arena background
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, viewW, viewH);

      const isSmooth = gState.quality === "smooth";

      // Arena camera transform: center on screen and scale smoothly
      ctx.save();
      ctx.translate(viewW / 2, viewH / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-cam.x, -cam.y);

      if (!meadowPattern && meadowFloor.complete && meadowFloor.naturalWidth > 0) {
        meadowPattern = ctx.createPattern(meadowFloor, "repeat");
      }
      ctx.fillStyle = meadowPattern || "#16301c";
      ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);
      ctx.fillStyle = "rgba(8, 18, 12, 0.38)";
      ctx.fillRect(0, 0, WORLD_SIZE, WORLD_SIZE);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
      ctx.lineWidth = 1;
      const gridSize = isSmooth ? 140 : 80;
      const startX = Math.floor(Math.max(0, cam.x - halfW) / gridSize) * gridSize;
      const endX = Math.min(WORLD_SIZE, cam.x + halfW);
      const startY = Math.floor(Math.max(0, cam.y - halfH) / gridSize) * gridSize;
      const endY = Math.min(WORLD_SIZE, cam.y + halfH);

      ctx.beginPath();
      const clipLeft = Math.max(0, startX);
      const clipRight = Math.min(WORLD_SIZE, endX);
      const clipTop = Math.max(0, startY);
      const clipBottom = Math.min(WORLD_SIZE, endY);

      for (let x = clipLeft; x <= clipRight; x += gridSize) {
        ctx.moveTo(x, clipTop);
        ctx.lineTo(x, clipBottom);
      }
      for (let y = clipTop; y <= clipBottom; y += gridSize) {
        ctx.moveTo(clipLeft, y);
        ctx.lineTo(clipRight, y);
      }
      ctx.stroke();

      // World Boundary Neon Border
      ctx.strokeStyle = "rgba(239, 68, 68, 0.7)";
      ctx.lineWidth = 8;
      ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);
      ctx.strokeStyle = "rgba(239, 68, 68, 0.2)";
      ctx.lineWidth = 24;
      ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);

      // Edge Danger Warning Pulse when player is near boundary
      if (player && !player.isDead) {
        const wallProx = getWallProximity({ x: player.x, y: player.y }, WORLD_SIZE, 180);
        if (wallProx.isNear) {
          ctx.save();
          const pulse = (Math.sin(Date.now() / 120) + 1) * 0.5;
          ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + wallProx.dangerIntensity * 0.4 * pulse})`;
          ctx.lineWidth = 14 + wallProx.dangerIntensity * 18 * pulse;
          ctx.strokeRect(0, 0, WORLD_SIZE, WORLD_SIZE);
          ctx.restore();
        }
      }

      // Draw Foods (Optimized Batched Rendering by color - Zero shadowBlur lag in smooth mode)
      const foodBuckets: Record<string, FoodPellet[]> = {};

      for (let i = 0; i < foods.length; i++) {
        const f = foods[i];
        if (
          f.x < cam.x - halfW - 25 ||
          f.x > cam.x + halfW + 25 ||
          f.y < cam.y - halfH - 25 ||
          f.y > cam.y + halfH + 25
        ) {
          continue;
        }
        (foodBuckets[f.color] ||= []).push(f);
      }

      // Single beginPath & fill per color bucket (Clean zero-shadowBlur for locked 60/120 FPS)
      for (const [color, bucket] of Object.entries(foodBuckets)) {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < bucket.length; i++) {
          const f = bucket[i];
          ctx.moveTo(f.x + f.radius, f.y);
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      // Draw Snakes (with Viewport Culling)
      const drawSnake = (s: Snake) => {
        if (s.isDead || s.segments.length === 0) return;

        // Viewport culling: skip rendering if entirely outside visible screen
        const head = s.segments[0];
        const maxSpan = s.segments.length * 11 + 60;
        if (
          head.x < cam.x - halfW - maxSpan ||
          head.x > cam.x + halfW + maxSpan ||
          head.y < cam.y - halfH - maxSpan ||
          head.y > cam.y + halfH + maxSpan
        ) {
          return;
        }

        const skin = SKINS.find((sk) => sk.id === s.skinId) || SKINS[0];

        // Draw Body Segments (from tail to head)
        const segmentStride = s.isRemote && isSmooth ? 2 : 1;
        const minX = cam.x - halfW - 24;
        const maxX = cam.x + halfW + 24;
        const minY = cam.y - halfH - 24;
        const maxY = cam.y + halfH + 24;
        for (let i = s.segments.length - 1; i >= 0; i -= segmentStride) {
          const seg = s.segments[i];
          if (seg.x < minX || seg.x > maxX || seg.y < minY || seg.y > maxY) continue;
          const radius = i === 0 ? 14 : Math.max(7, 13 - (i / s.segments.length) * 4);

          ctx.beginPath();
          ctx.arc(seg.x, seg.y, radius, 0, Math.PI * 2);

          const colorIdx = i % skin.bodyColors.length;
          ctx.fillStyle = skin.bodyColors[colorIdx];
          ctx.fill();

          // Stroke only every 3rd segment or head to eliminate 60% of stroke overhead
          if (i % 3 === 0 || i === 0) {
            ctx.strokeStyle = "rgba(0, 0, 0, 0.2)";
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }

        // Draw Snake Head
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(s.angle);

        // Head shape
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
        ctx.fillStyle = skin.headColor;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Eyes
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(5, -6, 4, 0, Math.PI * 2);
        ctx.arc(5, 6, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(6, -6, 2, 0, Math.PI * 2);
        ctx.arc(6, 6, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Nameplate over head (Safe truncation + Crisp 3D drop shadow)
        const displayName = s.name && s.name.length > 20 ? s.name.slice(0, 18) + "…" : (s.name || "Chiến Xà");
        ctx.font = "bold 11px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
        ctx.fillText(displayName, head.x + 1, head.y - 19);
        ctx.fillStyle = s === player ? "#38bdf8" : "#f1f5f9";
        ctx.fillText(displayName, head.x, head.y - 20);
      };

      // Draw all bots and remote snakes
      bots.forEach(drawSnake);
      remoteSnakes.forEach(drawSnake);
      if (player && !player.isDead) drawSnake(player);

      ctx.restore();

      // Screen-Space Directional Compass: Locates Remote Players & Teammates off-screen
      const cx = viewW / 2;
      const cy = viewH / 2;
      remoteSnakes.forEach((remote) => {
        if (remote.isDead) return;
        const screenX = cx + (remote.x - cam.x) * zoom;
        const screenY = cy + (remote.y - cam.y) * zoom;
        const margin = 48;
        const isOffScreen =
          screenX < margin ||
          screenX > viewW - margin ||
          screenY < margin ||
          screenY > viewH - margin;

        if (isOffScreen) {
          const dx = screenX - cx;
          const dy = screenY - cy;
          const angle = Math.atan2(dy, dx);
          const distWorld = Math.hypot(remote.x - cam.x, remote.y - cam.y);
          const distMeters = Math.max(1, Math.round(distWorld / 35));

          const maxX = viewW / 2 - margin;
          const maxY = viewH / 2 - margin;
          const absCos = Math.abs(Math.cos(angle));
          const absSin = Math.abs(Math.sin(angle));
          let edgeDist = 0;
          if (absCos * maxY > absSin * maxX) {
            edgeDist = maxX / Math.max(0.001, absCos);
          } else {
            edgeDist = maxY / Math.max(0.001, absSin);
          }

          const clampX = cx + Math.cos(angle) * edgeDist;
          const clampY = cy + Math.sin(angle) * edgeDist;

          ctx.save();
          ctx.translate(clampX, clampY);
          ctx.rotate(angle);
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-6, -6);
          ctx.lineTo(-3, 0);
          ctx.lineTo(-6, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          ctx.save();
          ctx.translate(clampX, clampY);
          ctx.font = "bold 10px Inter, sans-serif";
          const tag = `${remote.name.slice(0, 10)} (${distMeters}m)`;
          const textW = ctx.measureText(tag).width;
          ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
          ctx.fillRect(-textW / 2 - 4, 10, textW + 8, 16);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
          ctx.lineWidth = 1;
          ctx.strokeRect(-textW / 2 - 4, 10, textW + 8, 16);
          ctx.fillStyle = "#7dd3fc";
          ctx.textAlign = "center";
          ctx.fillText(tag, 0, 22);
          ctx.restore();
        }
      });

      // Mini-map radar on bottom left
      const mapSize = 110;
      const mapX = 20;
      const mapY = viewH - mapSize - 20;

      ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
      ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mapX + mapSize / 2, mapY + mapSize / 2, mapSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const scale = mapSize / WORLD_SIZE;
      allActiveSnakes.forEach((s) => {
        const dotX = mapX + s.x * scale;
        const dotY = mapY + s.y * scale;
        ctx.fillStyle = s === player ? "#38bdf8" : s.isBot ? "#f87171" : "#4ade80";
        ctx.beginPath();
        ctx.arc(dotX, dotY, s === player ? 3.5 : 2, 0, Math.PI * 2);
        ctx.fill();
      });

      if (isPlaying) animId = requestAnimationFrame(renderLoop);
    };

    if (isPlaying) animId = requestAnimationFrame(renderLoop);
    else {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        ctx.fillStyle = "#090d16";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [isPlaying, spawnInitialFood, spawnBot, spawnFoodFromCorpse]);

  return (
    <Box
      ref={containerRef}
      sx={{
        position: "relative",
        width: "100%",
        height: {
          xs: "calc(100vh - 180px)",
          sm: "calc(100vh - 170px)",
          md: "calc(100vh - 150px)",
        },
        minHeight: { xs: 560, sm: 640, md: 740 },
        maxHeight: 960,
        bgcolor: "#070b12",
        borderRadius: 3,
        overflow: "hidden",
        boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
        border: "1px solid rgba(255,255,255,0.1)",
        userSelect: "none",
      }}
    >
      {/* Canvas Layer */}
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          cursor: isPlaying ? "crosshair" : "default",
        }}
      />

      {/* Top Left: Sound, Fullscreen, Player Info */}
      <Box
        sx={{
          position: "absolute",
          top: 14,
          left: 16,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          zIndex: 10,
        }}
      >
        <Chip
          icon={<Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: isWsConnected ? "#22c55e" : "#38bdf8", boxShadow: `0 0 8px ${isWsConnected ? "#22c55e" : "#38bdf8"}`, ml: 0.8 }} />}
          label={isWsConnected ? `${onlineCount} người` : `Nội bộ · ${onlineCount}`}
          size="small"
          onClick={handleCopyRoomLink}
          title="Copy link"
          sx={{
            bgcolor: "rgba(34, 197, 94, 0.18)",
            color: "#4ade80",
            fontWeight: 800,
            border: "1px solid rgba(34, 197, 94, 0.45)",
            cursor: "pointer",
            "&:hover": { bgcolor: "rgba(34, 197, 94, 0.3)" },
          }}
        />
        {isPlaying && (
          <Paper
            elevation={0}
            sx={{
              px: 1.5,
              py: 0.5,
              bgcolor: "rgba(15, 23, 42, 0.75)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              gap: 2,
            }}
          >
            <Typography variant="caption" sx={{ color: "#38bdf8", fontWeight: "bold" }}>
              Điểm: <b>{playerStats.score}</b>
            </Typography>
            <Typography variant="caption" sx={{ color: "#4ade80", fontWeight: "bold" }}>
              Hạ gục: <b>{playerStats.kills}</b>
            </Typography>
            <Typography variant="caption" sx={{ color: "#facc15", fontWeight: "bold" }}>
              Độ dài: <b>{playerStats.length}</b>
            </Typography>
          </Paper>
        )}
      </Box>

      {/* Top Right: Actions & Live Leaderboard */}
      <Box
        sx={{
          position: "absolute",
          top: 14,
          right: 16,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          gap: 1,
          zIndex: 10,
        }}
      >
        <Box sx={{ display: "flex", gap: 0.8, alignItems: "center" }}>
          {/* Career & Achievements Button */}
          <Tooltip title="Hồ sơ & kỷ lục">
            <Button
              size="small"
              onClick={() => setOpenCareerModal(true)}
              startIcon={<TrophyIcon sx={{ color: "#fbbf24 !important" }} />}
              sx={{
                bgcolor: "rgba(251, 191, 36, 0.15)",
                color: "#fbbf24",
                border: "1px solid rgba(251, 191, 36, 0.4)",
                borderRadius: 2,
                py: 0.3,
                px: 1.2,
                fontSize: "0.75rem",
                fontWeight: 800,
                textTransform: "none",
                "&:hover": { bgcolor: "rgba(251, 191, 36, 0.28)" },
              }}
            >
              Hồ Sơ
            </Button>
          </Tooltip>
          {/* Graphics Quality Toggle Button */}
          <Tooltip title={qualityMode === "smooth" ? "Đang bật siêu mượt · nhấn để đổi" : "Đang bật đồ họa cao · nhấn để đổi"}>
            <Button
              size="small"
              onClick={toggleQuality}
              startIcon={<BoltIcon fontSize="small" />}
              sx={{
                bgcolor: qualityMode === "smooth" ? "rgba(52, 211, 153, 0.18)" : "rgba(56, 189, 248, 0.18)",
                color: qualityMode === "smooth" ? "#34d399" : "#38bdf8",
                border: `1px solid ${qualityMode === "smooth" ? "rgba(52, 211, 153, 0.4)" : "rgba(56, 189, 248, 0.4)"}`,
                borderRadius: 2,
                py: 0.3,
                px: 1.2,
                fontSize: "0.75rem",
                fontWeight: 800,
                textTransform: "none",
                "&:hover": {
                  bgcolor: qualityMode === "smooth" ? "rgba(52, 211, 153, 0.3)" : "rgba(56, 189, 248, 0.3)",
                },
              }}
            >
              {qualityMode === "smooth" ? "⚡ Siêu mượt" : "✨ Đồ họa cao"}
            </Button>
          </Tooltip>

          <Tooltip title={soundEnabled ? "Tắt âm thanh" : "Bật âm thanh"}>
            <IconButton
              size="small"
              onClick={toggleSound}
              sx={{
                bgcolor: "rgba(15, 23, 42, 0.7)",
                color: "#e2e8f0",
                "&:hover": { bgcolor: "rgba(30, 41, 59, 0.9)" },
              }}
            >
              {soundEnabled ? <SoundOnIcon fontSize="small" /> : <SoundOffIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Toàn màn hình">
            <IconButton
              size="small"
              onClick={toggleFullscreen}
              sx={{
                bgcolor: "rgba(15, 23, 42, 0.7)",
                color: "#e2e8f0",
                "&:hover": { bgcolor: "rgba(30, 41, 59, 0.9)" },
              }}
            >
              <FullscreenIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          {isPlaying && (
            <Tooltip title="Thoát về sảnh (Phím Esc)">
              <IconButton
                size="small"
                onClick={handleExitGame}
                sx={{
                  bgcolor: "rgba(239, 68, 68, 0.2)",
                  color: "#f87171",
                  border: "1px solid rgba(239, 68, 68, 0.4)",
                  "&:hover": { bgcolor: "rgba(239, 68, 68, 0.35)", color: "#fca5a5" },
                }}
              >
                <ExitIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {/* Live Leaderboard */}
        <Paper
          elevation={0}
          sx={{
            width: 190,
            p: 1.2,
            bgcolor: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(8px)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            borderRadius: 2,
            maxHeight: 220,
            overflow: "hidden",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.8, mb: 0.8 }}>
            <TrophyIcon sx={{ fontSize: 16, color: "#f59e0b" }} />
            <Typography variant="caption" fontWeight="bold" sx={{ color: "#f8fafc" }}>
              Bảng Xếp Hạng Top 10
            </Typography>
          </Box>
          {leaderboard.map((item, idx) => (
            <Box
              key={idx}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                py: 0.2,
                px: 0.5,
                borderRadius: 1,
                bgcolor: item.isMe ? "rgba(56, 189, 248, 0.2)" : "transparent",
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  color: item.isMe ? "#38bdf8" : idx === 0 ? "#fbbf24" : "#94a3b8",
                  fontWeight: item.isMe ? "bold" : "normal",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  maxWidth: 110,
                }}
              >
                #{idx + 1} {item.name}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: item.isMe ? "#38bdf8" : "#cbd5e1",
                  fontWeight: "bold",
                  fontSize: "0.7rem",
                }}
              >
                {item.score}
              </Typography>
            </Box>
          ))}
        </Paper>
      </Box>

      {/* Single compact kill feed; deduped messages are stacked below the HUD. */}
      {isPlaying && killFeed.length > 0 && (
        <Box
          sx={{
            position: "absolute",
            top: { xs: 76, md: 62 },
            left: 16,
            display: "flex",
            flexDirection: "column",
            gap: 0.35,
            alignItems: "flex-start",
            pointerEvents: "none",
            zIndex: 15,
            maxWidth: "min(340px, 52vw)",
          }}
        >
          {killFeed.map((item) => (
            <Chip
              key={item.id}
              label={item.text}
              size="small"
              sx={{
                maxWidth: "100%",
                height: 25,
                bgcolor: "rgba(15, 23, 42, 0.88)",
                color: item.text.startsWith("⚔️") ? "#86efac" : "#fca5a5",
                border: "1px solid rgba(148, 163, 184, 0.35)",
                fontWeight: 800,
                fontSize: "0.72rem",
                backdropFilter: "blur(8px)",
                "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
              }}
            />
          ))}
        </Box>
      )}

      {/* Control Tips during gameplay */}
      {isPlaying && (
        <Box
          sx={{
            position: "absolute",
            bottom: 16,
            right: 16,
            bgcolor: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(6px)",
            px: 2,
            py: 0.8,
            borderRadius: 2,
            border: "1px solid rgba(255, 255, 255, 0.1)",
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            pointerEvents: "none",
          }}
        >
          <Typography variant="caption" sx={{ color: "#94a3b8" }}>
            Chuột · Space tăng tốc · Esc
          </Typography>
        </Box>
      )}

      {/* START / LOBBY MODAL */}
      {!isPlaying && !isDead && (
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            bgcolor: "rgba(7, 11, 18, 0.85)",
            backdropFilter: "blur(10px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            p: 3,
            zIndex: 20,
          }}
        >
          <Paper
            elevation={8}
            sx={{
              maxWidth: { xs: "95%", sm: 680, md: 760 },
              width: "100%",
              p: { xs: 2.5, sm: 3.5 },
              bgcolor: "rgba(15, 23, 42, 0.96)",
              border: "1px solid rgba(56, 189, 248, 0.35)",
              borderRadius: 3.5,
              textAlign: "center",
              boxShadow: "0 0 50px rgba(56, 189, 248, 0.22)",
            }}
          >
            {/* High-Contrast Live Arena Status Banner */}
            <Box
              sx={{
                mb: 2.5,
                p: 1.8,
                bgcolor: "rgba(30, 41, 59, 0.75)",
                borderRadius: 2.5,
                border: "1px solid rgba(56, 189, 248, 0.35)",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.25)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1.5,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, flexWrap: "wrap" }}>
                <Box
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: "#22c55e",
                    boxShadow: "0 0 10px #22c55e",
                  }}
                />
                <Chip
                  size="small"
                  label={`${onlineCount} người`}
                  sx={{
                    bgcolor: "rgba(34, 197, 94, 0.2)",
                    color: "#4ade80",
                    fontWeight: 800,
                    border: "1px solid rgba(34, 197, 94, 0.5)",
                    fontSize: "0.8rem",
                  }}
                />
              </Box>

              <Button
                size="small"
                variant="outlined"
                startIcon={copySuccess ? <CheckIcon /> : <CopyIcon />}
                onClick={handleCopyRoomLink}
                sx={{
                  color: copySuccess ? "#4ade80" : "#38bdf8",
                  borderColor: copySuccess ? "#4ade80" : "rgba(56, 189, 248, 0.5)",
                  bgcolor: "rgba(56, 189, 248, 0.1)",
                  fontSize: "0.8rem",
                  fontWeight: 800,
                  textTransform: "none",
                  borderRadius: 2,
                  px: 1.8,
                  py: 0.5,
                  "&:hover": {
                    borderColor: "#38bdf8",
                    bgcolor: "rgba(56, 189, 248, 0.22)",
                    color: "#7dd3fc",
                  },
                }}
              >
                {copySuccess ? "Đã copy" : "Copy link"}
              </Button>
            </Box>

            {/* Career Rank Banner */}
            {(() => {
              const rank = getRankTier(careerStats.highestScore, careerStats.totalKills);
              const unlockedCount = Object.values(careerStats.achievements || {}).filter(Boolean).length;
              return (
                <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 1.2, mb: 2.5, flexWrap: "wrap" }}>
                  <Chip
                    icon={<TrophyIcon sx={{ fontSize: "1rem !important", color: `${rank.color} !important` }} />}
                    label={`${rank.tier} (Cấp ${rank.level})`}
                    onClick={() => setOpenCareerModal(true)}
                    sx={{
                      bgcolor: `${rank.color}22`,
                      color: rank.color,
                      fontWeight: 900,
                      border: `1px solid ${rank.color}55`,
                      cursor: "pointer",
                      "&:hover": { bgcolor: `${rank.color}35` },
                    }}
                  />
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<TrophyIcon sx={{ fontSize: "1rem" }} />}
                    onClick={() => setOpenCareerModal(true)}
                    sx={{
                      borderRadius: 2,
                      py: 0.4,
                      px: 1.5,
                      fontSize: "0.76rem",
                      fontWeight: 800,
                      textTransform: "none",
                      color: "#fbbf24",
                      borderColor: "rgba(251, 191, 36, 0.4)",
                      "&:hover": { borderColor: "#fbbf24", bgcolor: "rgba(251, 191, 36, 0.1)" },
                    }}
                  >
                    Kỷ lục {careerStats.highestScore} · {unlockedCount}/8
                  </Button>
                </Box>
              );
            })()}

            {/* Name Input with SINGLE Clean Dice Reroll Button */}
            <Box sx={{ display: "flex", gap: 1.2, alignItems: "center", mb: 2.2 }}>
              <TextField
                fullWidth
                size="small"
                label="Tên"
                inputProps={{ maxLength: 22 }}
                value={playerName}
                onChange={(e) => {
                  setPlayerName(e.target.value);
                  try {
                    localStorage.setItem("slither_player_name", e.target.value);
                  } catch { /* ignore */ }
                }}
                placeholder="Tên"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    color: "#ffffff",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    bgcolor: "rgba(15, 23, 42, 0.65)",
                    "& fieldset": { borderColor: "rgba(56, 189, 248, 0.3)" },
                    "&:hover fieldset": { borderColor: "#38bdf8" },
                    "&.Mui-focused fieldset": { borderColor: "#38bdf8" },
                  },
                  "& .MuiInputLabel-root": { color: "#94a3b8" },
                }}
              />
              <Tooltip title="Đổi tên ngẫu nhiên" arrow placement="top">
                <Button
                  variant="outlined"
                  size="small"
                  onClick={handleRerollNickname}
                  startIcon={
                    <DiceIcon
                      sx={{
                        fontSize: "1.25rem",
                        transition: "transform 0.4s ease",
                        transform: isRollingDice ? "rotate(360deg) scale(1.18)" : "none",
                      }}
                    />
                  }
                  sx={{
                    height: 40,
                    px: 2,
                    borderColor: "rgba(56, 189, 248, 0.5)",
                    color: "#38bdf8",
                    bgcolor: "rgba(56, 189, 248, 0.1)",
                    fontWeight: 800,
                    fontSize: "0.86rem",
                    textTransform: "none",
                    whiteSpace: "nowrap",
                    borderRadius: 2,
                    "&:hover": {
                      borderColor: "#38bdf8",
                      bgcolor: "rgba(56, 189, 248, 0.22)",
                      color: "#7dd3fc",
                    },
                  }}
                >
                  Đổi Tên
                </Button>
              </Tooltip>
            </Box>

            {/* Skin Selection with Swatches (16 Skins) */}
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.2 }}>
              <Typography variant="subtitle2" sx={{ color: "#ffffff", fontWeight: 800, fontSize: "0.9rem" }}>
                Skin
              </Typography>
              <Typography variant="caption" sx={{ color: "#38bdf8", fontWeight: 800, fontSize: "0.85rem" }}>
                {SKINS.find((s) => s.id === selectedSkin)?.name}
              </Typography>
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)", md: "repeat(4, 1fr)" },
                gap: 1.2,
                mb: 3,
                maxHeight: 240,
                overflowY: "auto",
                overflowX: "hidden",
                p: 0.5,
                "&::-webkit-scrollbar": { width: 6 },
                "&::-webkit-scrollbar-track": { bgcolor: "rgba(15, 23, 42, 0.5)" },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "rgba(56, 189, 248, 0.35)",
                  borderRadius: 3,
                  "&:hover": { bgcolor: "rgba(56, 189, 248, 0.6)" },
                },
              }}
            >
              {SKINS.map((skin) => {
                const isSelected = selectedSkin === skin.id;
                return (
                  <Tooltip key={skin.id} title={skin.name} placement="top" arrow>
                    <Box
                    onClick={() => setSelectedSkin(skin.id)}
                    sx={{
                      p: 1,
                      borderRadius: 2,
                      border: "2px solid",
                      borderColor: isSelected ? skin.headColor : "rgba(255,255,255,0.18)",
                      bgcolor: isSelected ? skin.glowColor : "rgba(30, 41, 59, 0.75)",
                      cursor: "pointer",
                      transition: "all 0.18s ease",
                      textAlign: "left",
                      boxShadow: isSelected ? `0 0 14px ${skin.headColor}55` : "none",
                      "&:hover": {
                        borderColor: skin.headColor,
                        bgcolor: "rgba(30, 41, 59, 0.7)",
                      },
                    }}
                  >
                    {/* Color Swatch Dots */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, mb: 0.5 }}>
                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          bgcolor: skin.headColor,
                          border: "1px solid #fff",
                          boxShadow: `0 0 6px ${skin.headColor}`,
                        }}
                      />
                      {skin.bodyColors.slice(0, 3).map((c, i) => (
                        <Box
                          key={i}
                          sx={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            bgcolor: c,
                          }}
                        />
                      ))}
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{
                        color: isSelected ? "#ffffff" : "#e2e8f0",
                        fontWeight: isSelected ? 800 : 600,
                        fontSize: "0.78rem",
                        display: "block",
                        lineHeight: 1.25,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {skin.name}
                    </Typography>
                  </Box>
                  </Tooltip>
                );
              })}
            </Box>

            {/* Play Button */}
            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={startGame}
              startIcon={<BoostIcon />}
              sx={{
                py: 1.2,
                bgcolor: "#0284c7",
                backgroundImage: "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)",
                fontWeight: "bold",
                fontSize: "1rem",
                textTransform: "none",
                borderRadius: 2,
                boxShadow: "0 4px 20px rgba(56, 189, 248, 0.4)",
                "&:hover": {
                  backgroundImage: "linear-gradient(135deg, #0369a1 0%, #0284c7 100%)",
                },
              }}
            >
              Vào trận
            </Button>
          </Paper>
        </Box>
      )}

      {/* GAME OVER SCREEN */}
      {isDead && (
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            bgcolor: "rgba(7, 11, 18, 0.85)",
            backdropFilter: "blur(10px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            p: 3,
            zIndex: 20,
          }}
        >
          <Paper
            elevation={8}
            sx={{
              maxWidth: { xs: "92%", sm: 480 },
              width: "100%",
              p: { xs: 2.5, sm: 3.5 },
              bgcolor: "rgba(15, 23, 42, 0.96)",
              border: "1px solid rgba(239, 68, 68, 0.45)",
              borderRadius: 3.5,
              textAlign: "center",
              boxShadow: "0 0 50px rgba(239, 68, 68, 0.28)",
            }}
          >
            <Typography variant="h5" fontWeight="bold" sx={{ color: "#f87171", mb: 0.5 }}>
              Thua
            </Typography>
            <Typography variant="body2" sx={{ color: "#94a3b8", mb: 2.5 }}>
              {deathReason}
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 1.5,
                mb: 3,
                bgcolor: "rgba(30, 41, 59, 0.5)",
                p: 2,
                borderRadius: 2,
              }}
            >
              <Box>
                <Typography variant="caption" sx={{ color: "#94a3b8" }}>
                  Điểm
                </Typography>
                <Typography variant="h6" fontWeight="bold" sx={{ color: "#fbbf24" }}>
                  {finalScore}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: "#94a3b8" }}>
                  Kill
                </Typography>
                <Typography variant="h6" fontWeight="bold" sx={{ color: "#38bdf8" }}>
                  {finalKills}
                </Typography>
              </Box>
            </Box>

            {earnedReward && (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 2,
                  mb: 2,
                  p: 1.2,
                  borderRadius: 2,
                  bgcolor: "rgba(16, 185, 129, 0.12)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                }}
              >
                <Typography variant="body2" fontWeight={800} sx={{ color: "#34d399" }}>
                  🍖 +{earnedReward.food} Thịt
                </Typography>
                <Typography variant="body2" fontWeight={800} sx={{ color: "#fde047" }}>
                  🪙 +{earnedReward.gold} Vàng
                </Typography>
              </Box>
            )}

            {isRecordMatch && (
              <Chip
                label="Kỷ lục mới"
                color="warning"
                sx={{ mb: 2, fontWeight: 900, fontSize: "0.78rem" }}
              />
            )}

            {newBadgeUnlocked && (
              <Chip
                label={`Huy hiệu: ${newBadgeUnlocked}`}
                sx={{ mb: 2, fontWeight: 900, bgcolor: "rgba(56, 189, 248, 0.2)", color: "#38bdf8", border: "1px solid #38bdf8" }}
              />
            )}

            <Box sx={{ display: "flex", gap: 1.5 }}>
              <Button
                variant="outlined"
                size="large"
                onClick={() => setOpenCareerModal(true)}
                startIcon={<TrophyIcon />}
                sx={{
                  flex: 1,
                  py: 1.2,
                  borderColor: "rgba(251, 191, 36, 0.5)",
                  color: "#fbbf24",
                  fontWeight: 800,
                  fontSize: "0.9rem",
                  textTransform: "none",
                  borderRadius: 2,
                  "&:hover": { borderColor: "#fbbf24", bgcolor: "rgba(251, 191, 36, 0.1)" },
                }}
              >
                Hồ sơ
              </Button>
              <Button
                variant="contained"
                size="large"
                onClick={startGame}
                startIcon={<RespawnIcon />}
                sx={{
                  flex: 1.3,
                  py: 1.2,
                  bgcolor: "#ef4444",
                  backgroundImage: "linear-gradient(135deg, #ef4444 0%, #f87171 100%)",
                  fontWeight: "bold",
                  fontSize: "1rem",
                  textTransform: "none",
                  borderRadius: 2,
                  boxShadow: "0 4px 20px rgba(239, 68, 68, 0.4)",
                  "&:hover": {
                    backgroundImage: "linear-gradient(135deg, #dc2626 0%, #ef4444 100%)",
                  },
                }}
              >
                Chơi lại
              </Button>
            </Box>
          </Paper>
        </Box>
      )}
      {/* Slither Career & Achievement Dialog */}
      <SlitherCareerModal
        open={openCareerModal}
        onClose={() => setOpenCareerModal(false)}
        careerStats={careerStats}
      />
    </Box>
  );
}
