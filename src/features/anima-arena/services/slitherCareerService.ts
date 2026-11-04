// ==========================================
// SLITHER ARENA CAREER & ACHIEVEMENT SERVICE
// ==========================================

import { api } from "@/services/api";

export interface PlayerCareerStats {
  totalMatches: number;
  highestScore: number;
  highestKills: number;
  maxLength: number;
  totalKills: number;
  totalScore: number;
  usedSkins: string[];
  achievements: Record<string, boolean>; // id -> unlocked
  lastPlayedAt: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
  category: "combat" | "survival" | "collection";
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first_kill",
    title: "Phát Súng Đầu Tiên",
    desc: "Hạ gục thành công đối thủ đầu tiên trong đấu trường",
    icon: "🎯",
    category: "combat",
  },
  {
    id: "slayer",
    title: "Chiến Thần Đồ Tể",
    desc: "Hạ gục từ 3 đối thủ trở lên trong một trận đấu",
    icon: "⚔️",
    category: "combat",
  },
  {
    id: "giant_snake",
    title: "Người Khổng Lồ",
    desc: "Nuốt hạt năng lượng và đạt độ dài trên 35 đốt thân",
    icon: "🐍",
    category: "survival",
  },
  {
    id: "score_2000",
    title: "Cột Mốc 2,000 Điểm",
    desc: "Tích lũy từ 2,000 điểm trở lên trong một trận đấu",
    icon: "💎",
    category: "survival",
  },
  {
    id: "arena_king",
    title: "Vua Đấu Trường",
    desc: "Chạm tay vào vị trí Top #1 trên Bảng Xếp Hạng Live",
    icon: "👑",
    category: "survival",
  },
  {
    id: "speed_boost",
    title: "Bão Táp Bứt Tốc",
    desc: "Dùng Turbo Boost tăng tốc nuốt trọn năng lượng đối thủ",
    icon: "⚡",
    category: "combat",
  },
  {
    id: "veteran",
    title: "Chiến Binh Bền Bỉ",
    desc: "Tham gia thi đấu tích lũy ít nhất 5 trận đấu trường",
    icon: "🛡️",
    category: "survival",
  },
  {
    id: "fashionista",
    title: "Bộ Sưu Tập Đỉnh Cao",
    desc: "Vào trận với ít nhất 4 skin linh thú khác nhau",
    icon: "🌈",
    category: "collection",
  },
];

export interface RankTierInfo {
  title: string;
  tier: string;
  color: string;
  level: number;
  exp: number;
  nextExp: number;
  progress: number;
}

export function getRankTier(highestScore: number, totalKills: number): RankTierInfo {
  const exp = highestScore + totalKills * 80;

  if (exp >= 5000) {
    return {
      title: "Huyền Thoại Vô Địch",
      tier: "👑 Grandmaster",
      color: "#f59e0b",
      level: 5,
      exp,
      nextExp: 5000,
      progress: 100,
    };
  }
  if (exp >= 2500) {
    return {
      title: "Bá Chủ Không Gian",
      tier: "💎 Diamond",
      color: "#38bdf8",
      level: 4,
      exp,
      nextExp: 5000,
      progress: Math.min(100, Math.floor(((exp - 2500) / 2500) * 100)),
    };
  }
  if (exp >= 1200) {
    return {
      title: "Chúa Tể Đầm Lầy",
      tier: "🥇 Gold",
      color: "#eab308",
      level: 3,
      exp,
      nextExp: 2500,
      progress: Math.min(100, Math.floor(((exp - 1200) / 1300) * 100)),
    };
  }
  if (exp >= 500) {
    return {
      title: "Chiến Xà Săn Mồi",
      tier: "🥈 Silver",
      color: "#94a3b8",
      level: 2,
      exp,
      nextExp: 1200,
      progress: Math.min(100, Math.floor(((exp - 500) / 700) * 100)),
    };
  }
  return {
    title: "Tân Thủ Tập Bò",
    tier: "🥉 Bronze",
    color: "#d97706",
    level: 1,
    exp,
    nextExp: 500,
    progress: Math.min(100, Math.floor((exp / 500) * 100)),
  };
}

export function loadCareerStats(): PlayerCareerStats {
  try {
    const raw = localStorage.getItem("slither_career_stats_v1");
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore storage parse error
  }
  return {
    totalMatches: 0,
    highestScore: 0,
    highestKills: 0,
    maxLength: 16,
    totalKills: 0,
    totalScore: 0,
    usedSkins: ["gold"],
    achievements: {},
    lastPlayedAt: new Date().toISOString(),
  };
}

export function saveMatchResult(
  current: PlayerCareerStats,
  match: {
    score: number;
    kills: number;
    length: number;
    skinId: string;
    wasTop1: boolean;
  }
): {
  updatedStats: PlayerCareerStats;
  newAchievements: AchievementDef[];
  isNewRecord: boolean;
} {
  const isNewRecord = match.score > current.highestScore;
  const newAchievements: AchievementDef[] = [];

  const updated: PlayerCareerStats = {
    ...current,
    totalMatches: current.totalMatches + 1,
    highestScore: Math.max(current.highestScore, match.score),
    highestKills: Math.max(current.highestKills, match.kills),
    maxLength: Math.max(current.maxLength, match.length),
    totalKills: current.totalKills + match.kills,
    totalScore: current.totalScore + match.score,
    usedSkins: Array.from(new Set([...(current.usedSkins || []), match.skinId])),
    achievements: { ...(current.achievements || {}) },
    lastPlayedAt: new Date().toISOString(),
  };

  const unlock = (id: string) => {
    if (!updated.achievements[id]) {
      updated.achievements[id] = true;
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) newAchievements.push(def);
    }
  };

  if (match.kills >= 1) unlock("first_kill");
  if (match.kills >= 3) unlock("slayer");
  if (match.length >= 35) unlock("giant_snake");
  if (match.score >= 2000) unlock("score_2000");
  if (match.wasTop1) unlock("arena_king");
  if (match.score >= 500) unlock("speed_boost");
  if (updated.totalMatches >= 5) unlock("veteran");
  if (updated.usedSkins.length >= 4) unlock("fashionista");

  try {
    localStorage.setItem("slither_career_stats_v1", JSON.stringify(updated));
  } catch {
    // Ignore storage save error
  }

  return { updatedStats: updated, newAchievements, isNewRecord };
}

// ==========================================
// BACKEND SYNC & TEAM LEADERBOARD API
// ==========================================

export interface LeaderboardTeammate {
  rank: number;
  player_name: string;
  highest_score: number;
  highest_kills: number;
  total_matches: number;
  rank_tier: string;
  rank_color: string;
  level: number;
  achievements_count: number;
  last_played_at: string;
}

export async function fetchTeamLeaderboard(limit: number = 10): Promise<{
  period: string;
  total_players: number;
  leaderboard: LeaderboardTeammate[];
}> {
  try {
    const { data } = await api.get<{
      period: string;
      total_players: number;
      leaderboard: LeaderboardTeammate[];
    }>("/slither/leaderboard", { params: { limit } });
    return data;
  } catch {
    // Resilience fallback when backend server is sleeping or unreachable
    return {
      period: "all",
      total_players: 0,
      leaderboard: [],
    };
  }
}

export async function submitMatchToBackend(payload: {
  player_name: string;
  score: number;
  kills: number;
  max_length: number;
  skin_id: string;
  match_duration_seconds: number;
  was_top1: boolean;
}): Promise<void> {
  try {
    await api.post("/slither/record", payload);
  } catch {
    // Resilience fallback: silent failure, local storage handles user progress
  }
}
