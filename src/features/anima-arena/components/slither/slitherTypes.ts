import type { PlayerCareerStats } from '../../services/slitherCareerService';

export const WORLD_SIZE = 3000;
export const MAX_FOOD_PELLETS = 1800;
export const MAX_REMOTE_SEGMENTS = 48;
export const MAX_SNAKES_PER_ROOM = 16;
export const INITIAL_LENGTH = 16;
export const BASE_SPEED = 3.6;
export const BOOST_SPEED = 7.0;
export const SEGMENT_DISTANCE = 11;

export interface SnakeSkin {
  id: string;
  name: string;
  headColor: string;
  bodyColors: string[];
  glowColor: string;
}

export interface Point {
  x: number;
  y: number;
}

export interface FoodPellet {
  id: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  value: number;
}

export interface Snake {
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
  botPersonality?: 'aggressive' | 'smart' | 'scavenger' | 'balanced';
  targetX?: number;
  targetY?: number;
  snapshotX?: number;
  snapshotY?: number;
  snapshotAt?: number;
  targetSegments?: Point[];
  serverVerified?: boolean;
}

export interface LeaderboardEntry {
  name: string;
  score: number;
  isMe: boolean;
}

export interface KillFeedEntry {
  id: number;
  text: string;
  time: number;
}

export interface EarnedReward {
  food: number;
  gold: number;
}

export type SlitherQualityMode = 'smooth' | 'high';

export interface SlitherGameState {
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
  quality: SlitherQualityMode;
  careerStats: PlayerCareerStats;
  leaderboard: LeaderboardEntry[];
  pendingEatenFoods: Set<number>;
  botRespawnTimers: Map<number, number>;
  pendingPeerDeath: { killerId?: string; killerName?: string } | null;
}

export const BOT_NAMES: readonly string[] = [
  'Rồng Lửa Vô Cực',
  'Bạch Xà Vương',
  'Tam Vĩ Hỏa Hồ',
  'Chiến Thần Slither',
  'Huyền Vũ Quy',
  'Thanh Long Quá Hải',
  'Sát Thủ Bóng Đêm',
  'Ninja Phản Đòn',
  'Trùm Bo Vòng',
  'Thần Rắn Quấn Chặt',
  'Cá Mập Cắn Đuôi',
  'Gió Lốc Bứt Tốc',
  'Thiên Binh Xà Quân',
  'Bóng Ma Không Gian',
  'Tử Thần Bọc Đầu',
  'Xà Vương Lôi Đình',
  'Đại Bàng Săn Mồi',
  'Kỳ Lân Lướt Sóng',
  'Tê Giác Húc Đổ',
  'Sư Tử Hắc Ám',
  'Báo Gấm Siêu Tốc',
  'Cuồng Long Nộ Khí',
  'Ma Thú Tinh Vân',
  'Bách Thú Tiên Phong',
  'Thần Long Hộ Mệnh',
  'Chiến Xà Thần Phong',
];
