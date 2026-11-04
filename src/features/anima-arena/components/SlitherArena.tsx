import {
  PlayerCareerStats,
  loadCareerStats,
  saveMatchResult,
  getRankTier,
  submitMatchToBackend,
} from "../services/slitherCareerService";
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
} from "@mui/icons-material";

// ==========================================
// TYPES & CONSTANTS
// ==========================================
const WORLD_SIZE = 3000;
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
  angle: number;
  targetAngle: number;
  speed: number;
  isBoosting: boolean;
  segments: Point[];
  score: number;
  kills: number;
  isDead: boolean;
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
  "Cửu Vĩ Linh Hồ",
  "Chiến Thần Slither",
  "Huyền Vũ Quy",
  "Thanh Long Quá Hải",
  "Cụ Rùa Tân Bình",
  "Gà Con Tập Bò",
  "Sát Thủ Bóng Đêm",
  "Trùm Ăn Hạt",
  "Bé Rắn Lạc Đường",
  "Ninja Phản Đòn",
];

export function SlitherArena() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // User Settings
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem("slither_player_name") || "Tân Thủ Chiến Xà";
  });
  const [selectedSkin, setSelectedSkin] = useState<string>("gold");
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [isWsConnected, setIsWsConnected] = useState<boolean>(false);
  const wsRef = useRef<WebSocket | null>(null);
  const playerIdRef = useRef<string>(
    localStorage.getItem("slither_player_id") || (() => {
      const id = "p_" + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem("slither_player_id", id); } catch { /* ignore */ }
      return id;
    })()
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDead, setIsDead] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [finalKills, setFinalKills] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [leaderboard, setLeaderboard] = useState<{ name: string; score: number; isMe: boolean }[]>([]);
  const [playerStats, setPlayerStats] = useState({ length: INITIAL_LENGTH, score: 0, kills: 0 });
  const [careerStats, setCareerStats] = useState<PlayerCareerStats>(() => loadCareerStats());
  const [openCareerModal, setOpenCareerModal] = useState(false);
  const [newBadgeUnlocked, setNewBadgeUnlocked] = useState<string | null>(null);
  const [isRecordMatch, setIsRecordMatch] = useState(false);
  const matchStartTimeRef = useRef<number>(Date.now());

  const handleExitGame = useCallback(() => {
    setOpenCareerModal(false);
    setIsPlaying(false);
    setIsDead(false);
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
    broadcastChannel: BroadcastChannel | null;
    quality: "smooth" | "high";
    careerStats: PlayerCareerStats;
    leaderboard: { name: string; score: number; isMe: boolean }[];
  }>({
    player: null,
    bots: [],
    remoteSnakes: new Map(),
    foods: [],
    nextFoodId: 1,
    mousePos: { x: 0, y: 0 },
    camera: { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 },
    broadcastChannel: null,
    quality: "smooth" as "smooth" | "high",
    careerStats: loadCareerStats(),
    leaderboard: [],
  });

  useEffect(() => {
    gameStateRef.current.careerStats = careerStats;
  }, [careerStats]);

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

  // Create initial foods
  const spawnInitialFood = useCallback((count = 260) => {
    const foods: FoodPellet[] = [];
    const colors = ["#f87171", "#fbbf24", "#34d399", "#60a5fa", "#a78bfa", "#f472b6", "#38bdf8"];
    for (let i = 0; i < count; i++) {
      foods.push({
        id: i + 1,
        x: Math.random() * (WORLD_SIZE - 200) + 100,
        y: Math.random() * (WORLD_SIZE - 200) + 100,
        radius: Math.random() * 2.5 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        value: Math.floor(Math.random() * 4) + 1,
      });
    }
    gameStateRef.current.foods = foods;
    gameStateRef.current.nextFoodId = count + 1;
  }, []);

  // Spawn food from dead snake
  const spawnFoodFromCorpse = useCallback((segments: Point[], skinId: string) => {
    const skin = SKINS.find((s) => s.id === skinId) || SKINS[0];
    const newFoods: FoodPellet[] = [];
    for (let i = 0; i < segments.length; i += 2) {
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

  // Spawn a Bot
  const spawnBot = useCallback((id: string, name: string): Snake => {
    const x = Math.random() * (WORLD_SIZE - 400) + 200;
    const y = Math.random() * (WORLD_SIZE - 400) + 200;
    const angle = Math.random() * Math.PI * 2;
    const skin = SKINS[Math.floor(Math.random() * SKINS.length)];
    const initialLen = Math.floor(Math.random() * 25) + 15;
    const segments: Point[] = [];
    for (let i = 0; i < initialLen; i++) {
      segments.push({
        x: x - Math.cos(angle) * i * SEGMENT_DISTANCE,
        y: y - Math.sin(angle) * i * SEGMENT_DISTANCE,
      });
    }
    return {
      id,
      name,
      isBot: true,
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
    };
  }, []);

  // Start / Respawn Game
  const startGame = () => {
    const trimmedName = playerName.trim() || "Tân Thủ Chiến Xà";
    matchStartTimeRef.current = Date.now();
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
    };

    gameStateRef.current.player = player;
    gameStateRef.current.camera = { x: startX, y: startY };

    // Fill bots if empty
    if (gameStateRef.current.bots.length === 0) {
      const bots: Snake[] = [];
      BOT_NAMES.slice(0, 8).forEach((botName, idx) => {
        bots.push(spawnBot(`bot_${idx}`, botName));
      });
      gameStateRef.current.bots = bots;
    }

    if (gameStateRef.current.foods.length < 180) {
      spawnInitialFood(300);
    }

    setIsPlaying(true);
    setIsDead(false);
  };

  // Unified Realtime Multiplayer: WebSocket (cross-device default-arena) + BroadcastChannel fallback
  useEffect(() => {
    let ws: WebSocket | null = null;
    let pingInterval: ReturnType<typeof setInterval> | null = null;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
    let channel: BroadcastChannel | null = null;
    let isDisposed = false;

    // Local BroadcastChannel for instant same-browser sync
    try {
      channel = new BroadcastChannel("slither_arena_channel");
      gameStateRef.current.broadcastChannel = channel;
      channel.onmessage = (event) => {
        const { type, data } = event.data || {};
        if (!data || !data.id || data.id === playerIdRef.current) return;

        if (type === "SYNC_POSITION") {
          gameStateRef.current.remoteSnakes.set(data.id, {
            ...data,
            isRemote: true,
            isBot: false,
          });
        } else if (type === "SNAKE_DIED") {
          const dead = gameStateRef.current.remoteSnakes.get(data.id);
          if (dead) {
            spawnFoodFromCorpse(data.segments || dead.segments, data.skinId || dead.skinId);
            gameStateRef.current.remoteSnakes.delete(data.id);
          }
        }
      };
    } catch { /* ignore unsupported */ }

    // Connect WebSocket to default-arena
    const connectWs = () => {
      if (isDisposed) return;
      try {
        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
        const host = window.location.host;
        const encodedName = encodeURIComponent(playerName.trim() || "Chiến Xà");
        const url = `${protocol}//${host}/api/slither/ws/default-arena?player_id=${playerIdRef.current}&player_name=${encodedName}&skin_id=${selectedSkin}`;

        ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          if (isDisposed) return;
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
            if (!data) return;

            if (type === "ROOM_WELCOME" || type === "MEMBER_JOINED" || type === "MEMBER_LEFT") {
              if (data.player_count !== undefined) {
                setOnlineCount(data.player_count);
              }
              if (type === "MEMBER_LEFT" && data.id) {
                gameStateRef.current.remoteSnakes.delete(data.id);
              }
            } else if (type === "SYNC_POSITION") {
              if (data.id && data.id !== playerIdRef.current) {
                gameStateRef.current.remoteSnakes.set(data.id, {
                  ...data,
                  isRemote: true,
                  isBot: false,
                });
              }
            } else if (type === "SNAKE_DIED") {
              if (data.id && data.id !== playerIdRef.current) {
                const dead = gameStateRef.current.remoteSnakes.get(data.id);
                spawnFoodFromCorpse(
                  data.segments || (dead ? dead.segments : []),
                  data.skinId || (dead ? dead.skinId : "gold")
                );
                gameStateRef.current.remoteSnakes.delete(data.id);
              }
            }
          } catch { /* ignore malformed */ }
        };

        ws.onclose = () => {
          if (isDisposed) return;
          setIsWsConnected(false);
          if (pingInterval) clearInterval(pingInterval);
          reconnectTimeout = setTimeout(connectWs, 3000);
        };

        ws.onerror = () => {
          if (ws) ws.close();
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
      if (ws) ws.close();
      if (channel) channel.close();
      wsRef.current = null;
    };
  }, [playerName, selectedSkin, spawnFoodFromCorpse]);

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

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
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

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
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
      }
    };
  }, []);

  // Main Game Loop (60 FPS)
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let broadcastTimer = 0;
    let leaderboardTimer = 0;

    spawnInitialFood(450);

    const renderLoop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        animId = requestAnimationFrame(renderLoop);
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        animId = requestAnimationFrame(renderLoop);
        return;
      }

      // Render dimensions from canvas buffer (Zero layout reflow)
      if (canvas.width === 0 || canvas.height === 0) {
        animId = requestAnimationFrame(renderLoop);
        return;
      }

      const { player, bots, remoteSnakes, foods } = gameStateRef.current;

      // 1. UPDATE ALL SNAKES
      const allActiveSnakes: Snake[] = [];
      if (player && !player.isDead) allActiveSnakes.push(player);
      bots.forEach((b) => {
        if (!b.isDead) allActiveSnakes.push(b);
      });
      remoteSnakes.forEach((r) => {
        if (!r.isDead) allActiveSnakes.push(r);
      });

      // Update Bot AI
      bots.forEach((bot) => {
        if (bot.isDead) return;

        // Simple Bot AI: find closest food or avoid boundary
        if (bot.x < 150) bot.targetAngle = 0;
        else if (bot.x > WORLD_SIZE - 150) bot.targetAngle = Math.PI;
        else if (bot.y < 150) bot.targetAngle = Math.PI / 2;
        else if (bot.y > WORLD_SIZE - 150) bot.targetAngle = -Math.PI / 2;
        else if (Math.random() < 0.03) {
          // Wander or steer toward nearby food
          let closestFood: FoodPellet | null = null;
          let minDistSq = 90000; // 300^2
          for (let i = 0; i < Math.min(foods.length, 40); i++) {
            const f = foods[i];
            const dx = f.x - bot.x;
            const dy = f.y - bot.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < minDistSq) {
              minDistSq = dSq;
              closestFood = f;
            }
          }
          if (closestFood) {
            bot.targetAngle = Math.atan2(closestFood.y - bot.y, closestFood.x - bot.x);
          } else {
            bot.targetAngle += (Math.random() - 0.5) * 1.2;
          }
        }
      });

      // Update each snake's motion
      allActiveSnakes.forEach((snake) => {
        // Smooth angle turn towards targetAngle
        let diff = snake.targetAngle - snake.angle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        const turnSpeed = 6.2;
        snake.angle += diff * Math.min(turnSpeed * dt, 1);

        // Boost logic
        if (snake.isBoosting && snake.segments.length > 8) {
          snake.speed = BOOST_SPEED;
          // Slowly drop food pellets when boosting
          if (Math.random() < 0.25) {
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
          snake.speed = BASE_SPEED;
        }

        // Move head
        const step = snake.speed * (dt * 60);
        snake.x += Math.cos(snake.angle) * step;
        snake.y += Math.sin(snake.angle) * step;

        // Boundary clamp
        snake.x = Math.max(20, Math.min(WORLD_SIZE - 20, snake.x));
        snake.y = Math.max(20, Math.min(WORLD_SIZE - 20, snake.y));

        // Update segments using Inverse Kinematics constraint
        if (snake.segments.length > 0) {
          snake.segments[0] = { x: snake.x, y: snake.y };
          for (let i = 1; i < snake.segments.length; i++) {
            const prev = snake.segments[i - 1];
            const curr = snake.segments[i];
            const dx = prev.x - curr.x;
            const dy = prev.y - curr.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 121) {
              const dist = Math.sqrt(distSq);
              const ratio = SEGMENT_DISTANCE / dist;
              curr.x = prev.x - dx * ratio;
              curr.y = prev.y - dy * ratio;
            }
          }
        }
      });

      // 2. CHECK FOOD EATING (Ultra-fast bounding box + squared distance)
      const headRadius = 14;
      for (let i = foods.length - 1; i >= 0; i--) {
        const food = foods[i];
        let eaten = false;

        for (let sIdx = 0; sIdx < allActiveSnakes.length; sIdx++) {
          const snake = allActiveSnakes[sIdx];
          const dx = snake.x - food.x;
          const dy = snake.y - food.y;
          const maxD = headRadius + food.radius;

          if (Math.abs(dx) <= maxD && Math.abs(dy) <= maxD && (dx * dx + dy * dy <= maxD * maxD)) {
            eaten = true;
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
        }
      }

      // Replenish food if depleted
      if (foods.length < 240) {
        const colors = ["#f87171", "#fbbf24", "#34d399", "#60a5fa", "#a78bfa", "#38bdf8"];
        for (let i = 0; i < 20; i++) {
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

      // 3. COLLISION DETECTION (Head hits other snake's body)
      for (const snake of allActiveSnakes) {
        if (snake.isDead) continue;

        // Check against every other snake's body segments
        for (const other of allActiveSnakes) {
          if (snake.id === other.id) continue;
          if (other.isDead) continue;

          // Coarse Distance Culling: Skip if other snake is nowhere near
          const maxReach = other.segments.length * 11 + 40;
          if (Math.abs(snake.x - other.x) > maxReach && Math.abs(snake.y - other.y) > maxReach) {
            continue;
          }

          for (let sIdx = 3; sIdx < other.segments.length; sIdx++) {
            const seg = other.segments[sIdx];
            const dx = snake.x - seg.x;
            const dy = snake.y - seg.y;
            if (Math.abs(dx) < 18 && Math.abs(dy) < 18 && (dx * dx + dy * dy < 324)) {
              // Snake dies!
              snake.isDead = true;
              other.kills += 1;
              other.score += 250;
              spawnFoodFromCorpse(snake.segments, snake.skinId);

              if (other === player) {
                sfx.playKill();
              }

              if (snake === player) {
                sfx.playDeath();
                setIsDead(true);
                setIsPlaying(false);
                setFinalScore(player.score);
                setFinalKills(player.kills);

                // Save Career Progression & Achievements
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

                // Backend Leaderboard & Career Sync
                const matchSecs = Math.max(1, Math.round((Date.now() - matchStartTimeRef.current) / 1000));
                submitMatchToBackend({
                  player_name: player.name,
                  score: player.score,
                  kills: player.kills,
                  max_length: player.segments.length,
                  skin_id: player.skinId,
                  match_duration_seconds: matchSecs,
                  was_top1: wasTop1,
                });

                // Notify peers across WebSocket and BroadcastChannel
                const deathMsg = {
                  type: "SNAKE_DIED",
                  data: {
                    id: player.id,
                    skinId: player.skinId,
                    segments: player.segments.slice(0, 30),
                  },
                };
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                  try { wsRef.current.send(JSON.stringify(deathMsg)); } catch { /* ignore */ }
                }
                if (gameStateRef.current.broadcastChannel) {
                  try { gameStateRef.current.broadcastChannel.postMessage(deathMsg); } catch { /* ignore */ }
                }
              }
              break;
            }
          }
          if (snake.isDead) break;
        }
      }

      // Adaptive Bot Balancing: Target 8 total snakes in default-arena
      const remoteCount = gameStateRef.current.remoteSnakes.size;
      const desiredBots = Math.max(2, 8 - (1 + remoteCount));
      if (bots.length > desiredBots) {
        bots.splice(desiredBots);
      } else {
        bots.forEach((bot, idx) => {
          if (bot.isDead && idx < desiredBots) {
            bots[idx] = spawnBot(`bot_${Date.now()}_${idx}`, BOT_NAMES[idx % BOT_NAMES.length]);
          }
        });
      }

      // 4. CAMERA SMOOTH TRACKING
      if (player && !player.isDead) {
        const cam = gameStateRef.current.camera;
        cam.x += (player.x - cam.x) * 0.1;
        cam.y += (player.y - cam.y) * 0.1;
      }

      // 5. BROADCAST SYNC TO SERVER & PEERS (every 60ms)
      broadcastTimer += dt;
      if (broadcastTimer > 0.06 && player && !player.isDead) {
        broadcastTimer = 0;
        const syncMsg = {
          type: "SYNC_POSITION",
          data: {
            id: player.id,
            name: player.name,
            skinId: player.skinId,
            x: player.x,
            y: player.y,
            angle: player.angle,
            speed: player.speed,
            isBoosting: player.isBoosting,
            score: player.score,
            kills: player.kills,
            segments: player.segments.slice(0, 40),
          },
        };
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          try { wsRef.current.send(JSON.stringify(syncMsg)); } catch { /* ignore */ }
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
      const cam = gameStateRef.current.camera;
      const viewW = canvas.width;
      const viewH = canvas.height;
      const offsetX = viewW / 2 - cam.x;
      const offsetY = viewH / 2 - cam.y;

      // Dark sci-fi arena background
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, viewW, viewH);

      const isSmooth = gameStateRef.current.quality === "smooth";

      // Arena grid pattern (larger grid in smooth mode for 50% fewer line strokes)
      ctx.save();
      ctx.translate(offsetX, offsetY);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
      ctx.lineWidth = 1;
      const gridSize = isSmooth ? 140 : 80;
      const startX = Math.floor(Math.max(0, cam.x - viewW / 2) / gridSize) * gridSize;
      const endX = Math.min(WORLD_SIZE, cam.x + viewW / 2);
      const startY = Math.floor(Math.max(0, cam.y - viewH / 2) / gridSize) * gridSize;
      const endY = Math.min(WORLD_SIZE, cam.y + viewH / 2);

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

      // Draw Foods (Optimized Batched Rendering by color - Zero shadowBlur lag in smooth mode)
      const foodBuckets: Record<string, FoodPellet[]> = {};

      for (let i = 0; i < foods.length; i++) {
        const f = foods[i];
        if (
          f.x + offsetX < -15 ||
          f.x + offsetX > viewW + 15 ||
          f.y + offsetY < -15 ||
          f.y + offsetY > viewH + 15
        ) {
          continue;
        }
        (foodBuckets[f.color] ||= []).push(f);
      }

      // Single beginPath & fill per color bucket (90% reduction in GPU draw calls)
      for (const [color, bucket] of Object.entries(foodBuckets)) {
        ctx.fillStyle = color;
        if (!isSmooth) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 6;
        }
        ctx.beginPath();
        for (let i = 0; i < bucket.length; i++) {
          const f = bucket[i];
          ctx.moveTo(f.x + f.radius, f.y);
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      if (!isSmooth) {
        ctx.shadowBlur = 0;
      }

      // Draw Snakes (with Viewport Culling)
      const drawSnake = (s: Snake) => {
        if (s.isDead || s.segments.length === 0) return;

        // Viewport culling: skip rendering if entirely outside visible screen
        const head = s.segments[0];
        const screenX = head.x + offsetX;
        const screenY = head.y + offsetY;
        const maxSpan = s.segments.length * 11 + 60;
        if (
          screenX < -maxSpan ||
          screenX > viewW + maxSpan ||
          screenY < -maxSpan ||
          screenY > viewH + maxSpan
        ) {
          return;
        }

        const skin = SKINS.find((sk) => sk.id === s.skinId) || SKINS[0];

        // Draw Body Segments (from tail to head)
        for (let i = s.segments.length - 1; i >= 0; i--) {
          const seg = s.segments[i];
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

        // Nameplate over head (Crisp 3D drop shadow without Gaussian blur overhead)
        ctx.font = "bold 11px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
        ctx.fillText(s.name, head.x + 1, head.y - 19);
        ctx.fillStyle = s === player ? "#38bdf8" : "#f1f5f9";
        ctx.fillText(s.name, head.x, head.y - 20);
      };

      // Draw all bots and remote snakes
      bots.forEach(drawSnake);
      remoteSnakes.forEach(drawSnake);
      if (player && !player.isDead) drawSnake(player);

      ctx.restore();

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

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [spawnInitialFood, spawnBot, spawnFoodFromCorpse]);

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
          label="🔴 Đấu Trường Online"
          size="small"
          sx={{
            bgcolor: "rgba(239, 68, 68, 0.2)",
            color: "#f87171",
            fontWeight: "bold",
            border: "1px solid rgba(239, 68, 68, 0.4)",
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
          <Tooltip title="Xem Hồ Sơ Danh Vọng, Cấp Bậc & Kỷ Lục Cá Nhân">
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
          <Tooltip title={qualityMode === "smooth" ? "Đang bật: Chế độ Siêu Mượt (Click để đổi sang Đồ Họa Cao)" : "Đang bật: Đồ Họa Cao (Click để chuyển sang Siêu Mượt)"}>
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
              {qualityMode === "smooth" ? "⚡ Mượt 60 FPS" : "✨ Đồ Họa Cao"}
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
            🖱️ <b>Di chuột / Chạm</b> để đổi hướng
          </Typography>
          <Typography variant="caption" sx={{ color: "#38bdf8" }}>
            ⚡ <b>Chuột Trái / Space</b> tăng tốc
          </Typography>
          <Typography variant="caption" sx={{ color: "#f87171" }}>
            ⌨️ <b>Esc</b> thoát sảnh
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
            <Typography variant="h5" fontWeight="bold" sx={{ color: "#f8fafc", mb: 0.5 }}>
              🐍 Đấu Trường Rắn Săn Mồi
            </Typography>
            <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1 }}>
              Vào cùng 1 phòng, tranh tài giật top ăn hạt năng lượng và hạ gục đối thủ theo thời gian thực!
            </Typography>

            {/* Live Shared Arena Status */}
            <Box sx={{ display: "flex", justifyContent: "center", mb: 1.5 }}>
              <Chip
                size="small"
                icon={<Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: isWsConnected ? "#22c55e" : "#eab308", ml: 0.5, boxShadow: isWsConnected ? "0 0 8px #22c55e" : "none" }} />}
                label={isWsConnected ? `Đại Sảnh Chung (default-arena): ${onlineCount} Chiến Xà Đang Chiến` : "Đại Sảnh: Đang kết nối..."}
                sx={{
                  bgcolor: isWsConnected ? "rgba(34, 197, 94, 0.15)" : "rgba(234, 179, 8, 0.15)",
                  color: isWsConnected ? "#4ade80" : "#facc15",
                  border: `1px solid ${isWsConnected ? "rgba(34, 197, 94, 0.35)" : "rgba(234, 179, 8, 0.35)"}`,
                  fontWeight: 800,
                  fontSize: "0.76rem",
                }}
              />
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
                    Kỷ Lục: {careerStats.highestScore} • Thành Tựu ({unlockedCount}/8)
                  </Button>
                </Box>
              );
            })()}

            {/* Name Input */}
            <TextField
              fullWidth
              size="small"
              label="Biệt Danh Chiến Xà"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              sx={{
                mb: 2,
                "& .MuiOutlinedInput-root": {
                  color: "#fff",
                  "& fieldset": { borderColor: "rgba(255,255,255,0.2)" },
                  "&:hover fieldset": { borderColor: "#38bdf8" },
                  "&.Mui-focused fieldset": { borderColor: "#38bdf8" },
                },
                "& .MuiInputLabel-root": { color: "#94a3b8" },
              }}
            />

            {/* Skin Selection with Swatches (16 Skins) */}
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
              <Typography variant="caption" sx={{ color: "#cbd5e1", fontWeight: "bold" }}>
                Chọn Skin Chiến Xà ({SKINS.length} Mẫu):
              </Typography>
              <Typography variant="caption" sx={{ color: "#38bdf8", fontWeight: "bold" }}>
                Đang chọn: {SKINS.find((s) => s.id === selectedSkin)?.name}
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
                      borderColor: isSelected ? skin.headColor : "rgba(255,255,255,0.08)",
                      bgcolor: isSelected ? skin.glowColor : "rgba(30, 41, 59, 0.45)",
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
              Vào Trận Chiến Ngay 🚀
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
              💥 Bạn Đã Bị Tiêu Diệt!
            </Typography>
            <Typography variant="body2" sx={{ color: "#94a3b8", mb: 2.5 }}>
              Đầu rắn đã va chạm vào thân đối thủ và hóa thành biển hạt năng lượng!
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
                  Tổng Điểm Đạt Được
                </Typography>
                <Typography variant="h6" fontWeight="bold" sx={{ color: "#fbbf24" }}>
                  {finalScore}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" sx={{ color: "#94a3b8" }}>
                  Số Lần Hạ Gục
                </Typography>
                <Typography variant="h6" fontWeight="bold" sx={{ color: "#38bdf8" }}>
                  {finalKills}
                </Typography>
              </Box>
            </Box>

            {isRecordMatch && (
              <Chip
                label="🌟 KỶ LỤC ĐIỂM SỐ MỚI ĐÃ ĐƯỢC THIẾT LẬP!"
                color="warning"
                sx={{ mb: 2, fontWeight: 900, fontSize: "0.78rem" }}
              />
            )}

            {newBadgeUnlocked && (
              <Chip
                label={`🎖️ ĐÃ MỞ KHÓA HUY HIỆU: ${newBadgeUnlocked}`}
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
                Hồ Sơ Kỷ Lục 🏆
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
                Tái Chiến Ngay 🔄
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
