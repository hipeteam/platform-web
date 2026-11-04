import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  Box,
  Typography,
  Button,
  Paper,
  LinearProgress,
  Chip,
  IconButton,
  CircularProgress,
} from "@mui/material";
import {
  Close as CloseIcon,
  EmojiEvents as TrophyIcon,
  MilitaryTech as MedalIcon,
  SportsEsports as GamepadIcon,
  Whatshot as StreakIcon,
  Groups as TeamIcon,
  Person as PersonIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import {
  PlayerCareerStats,
  ACHIEVEMENTS,
  getRankTier,
  fetchTeamLeaderboard,
  LeaderboardTeammate,
} from "../services/slitherCareerService";

interface SlitherCareerModalProps {
  open: boolean;
  onClose: () => void;
  careerStats: PlayerCareerStats;
}

export const SlitherCareerModal: React.FC<SlitherCareerModalProps> = ({
  open,
  onClose,
  careerStats,
}) => {
  const [tabView, setTabView] = useState<"personal" | "team">("personal");
  const [teamList, setTeamList] = useState<LeaderboardTeammate[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);

  const rank = getRankTier(careerStats.highestScore, careerStats.totalKills);
  const unlockedCount = Object.values(careerStats.achievements || {}).filter(Boolean).length;

  const loadTeamData = async () => {
    setLoadingTeam(true);
    try {
      const res = await fetchTeamLeaderboard(20);
      setTeamList(res.leaderboard);
    } finally {
      setLoadingTeam(false);
    }
  };

  useEffect(() => {
    if (open && tabView === "team") {
      loadTeamData();
    }
  }, [open, tabView]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: "rgba(15, 23, 42, 0.96)",
          backdropFilter: "blur(16px)",
          border: `1px solid ${rank.color}55`,
          borderRadius: 3.5,
          color: "#f8fafc",
          boxShadow: `0 0 50px ${rank.color}33`,
          p: { xs: 1.5, sm: 2.5 },
        },
      }}
    >
      {/* Dialog Header */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <TrophyIcon sx={{ color: "#fbbf24", fontSize: "1.8rem" }} />
          <Typography variant="h6" fontWeight={900} sx={{ color: "#f8fafc" }}>
            Hồ Sơ Danh Vọng & Kỷ Lục Đấu Trường
          </Typography>
        </Box>
        <IconButton size="small" onClick={onClose} sx={{ color: "#94a3b8", "&:hover": { color: "#fff" } }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* View Switcher: Cá nhân vs Đồng Đội Toàn Server */}
      <Box sx={{ display: "flex", gap: 1, mb: 2.5 }}>
        <Button
          size="small"
          onClick={() => setTabView("personal")}
          startIcon={<PersonIcon />}
          sx={{
            py: 0.6,
            px: 2,
            borderRadius: 2,
            fontWeight: 800,
            fontSize: "0.82rem",
            textTransform: "none",
            bgcolor: tabView === "personal" ? "rgba(56, 189, 248, 0.2)" : "rgba(255, 255, 255, 0.04)",
            color: tabView === "personal" ? "#38bdf8" : "#94a3b8",
            border: `1px solid ${tabView === "personal" ? "rgba(56, 189, 248, 0.5)" : "transparent"}`,
            "&:hover": { bgcolor: "rgba(56, 189, 248, 0.25)" },
          }}
        >
          👤 Kỷ Lục & Huy Hiệu Cá Nhân
        </Button>
        <Button
          size="small"
          onClick={() => setTabView("team")}
          startIcon={<TeamIcon />}
          sx={{
            py: 0.6,
            px: 2,
            borderRadius: 2,
            fontWeight: 800,
            fontSize: "0.82rem",
            textTransform: "none",
            bgcolor: tabView === "team" ? "rgba(251, 191, 36, 0.2)" : "rgba(255, 255, 255, 0.04)",
            color: tabView === "team" ? "#fbbf24" : "#94a3b8",
            border: `1px solid ${tabView === "team" ? "rgba(251, 191, 36, 0.5)" : "transparent"}`,
            "&:hover": { bgcolor: "rgba(251, 191, 36, 0.25)" },
          }}
        >
          👥 Bảng Xếp Hạng Đồng Đội (Toàn Server)
        </Button>
      </Box>

      <DialogContent sx={{ p: 0 }}>
        {/* ======================================================== */}
        {/* TAB 1: KỶ LỤC CÁ NHÂN & HUY HIỆU */}
        {/* ======================================================== */}
        {tabView === "personal" && (
          <>
            {/* Rank Banner */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                mb: 2.5,
                borderRadius: 3,
                bgcolor: "rgba(30, 41, 59, 0.5)",
                border: `1px solid ${rank.color}40`,
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "flex-start", sm: "center" },
                justifyContent: "space-between",
                gap: 2,
              }}
            >
              <Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                  <Chip
                    label={rank.tier}
                    size="small"
                    sx={{
                      bgcolor: `${rank.color}25`,
                      color: rank.color,
                      fontWeight: 900,
                      fontSize: "0.78rem",
                      border: `1px solid ${rank.color}60`,
                    }}
                  />
                  <Typography variant="subtitle1" fontWeight={800} sx={{ color: "#ffffff" }}>
                    {rank.title} (Cấp {rank.level})
                  </Typography>
                </Box>
                <Typography variant="caption" sx={{ color: "#94a3b8" }}>
                  Điểm kinh nghiệm: <b>{rank.exp} EXP</b> • Tiến độ lên cấp bậc kế tiếp:
                </Typography>
                <Box sx={{ mt: 1, width: { xs: "100%", sm: 280 } }}>
                  <LinearProgress
                    variant="determinate"
                    value={rank.progress}
                    sx={{
                      height: 7,
                      borderRadius: 4,
                      bgcolor: "rgba(255, 255, 255, 0.1)",
                      "& .MuiLinearProgress-bar": {
                        bgcolor: rank.color,
                      },
                    }}
                  />
                </Box>
              </Box>

              <Box sx={{ textAlign: { xs: "left", sm: "right" } }}>
                <Typography variant="caption" sx={{ color: "#94a3b8", display: "block" }}>
                  Huy Hiệu Đã Mở Khóa:
                </Typography>
                <Typography variant="h5" fontWeight={900} sx={{ color: "#38bdf8" }}>
                  {unlockedCount} / {ACHIEVEMENTS.length}
                </Typography>
              </Box>
            </Paper>

            {/* 4 Core Career High-Score Cards */}
            <Typography variant="caption" fontWeight={800} sx={{ color: "#cbd5e1", mb: 1, display: "block" }}>
              KỶ LỤC CÁ NHÂN ĐỈNH CAO:
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" },
                gap: 1.5,
                mb: 3,
              }}
            >
              <Paper
                elevation={0}
                sx={{
                  p: 1.8,
                  borderRadius: 2.5,
                  bgcolor: "rgba(30, 41, 59, 0.4)",
                  border: "1px solid rgba(251, 191, 36, 0.3)",
                  textAlign: "center",
                }}
              >
                <StreakIcon sx={{ color: "#fbbf24", fontSize: "1.4rem", mb: 0.3 }} />
                <Typography variant="caption" sx={{ color: "#94a3b8", display: "block" }}>
                  Điểm Kỷ Lục
                </Typography>
                <Typography variant="h6" fontWeight={900} sx={{ color: "#fbbf24" }}>
                  {careerStats.highestScore}
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  p: 1.8,
                  borderRadius: 2.5,
                  bgcolor: "rgba(30, 41, 59, 0.4)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  textAlign: "center",
                }}
              >
                <MedalIcon sx={{ color: "#f87171", fontSize: "1.4rem", mb: 0.3 }} />
                <Typography variant="caption" sx={{ color: "#94a3b8", display: "block" }}>
                  Hạ Gục Kỷ Lục
                </Typography>
                <Typography variant="h6" fontWeight={900} sx={{ color: "#f87171" }}>
                  {careerStats.highestKills} mạng
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  p: 1.8,
                  borderRadius: 2.5,
                  bgcolor: "rgba(30, 41, 59, 0.4)",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                  textAlign: "center",
                }}
              >
                <Typography sx={{ fontSize: "1.4rem", mb: 0.3 }}>🐍</Typography>
                <Typography variant="caption" sx={{ color: "#94a3b8", display: "block" }}>
                  Độ Dài Tối Đa
                </Typography>
                <Typography variant="h6" fontWeight={900} sx={{ color: "#38bdf8" }}>
                  {careerStats.maxLength} đốt
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  p: 1.8,
                  borderRadius: 2.5,
                  bgcolor: "rgba(30, 41, 59, 0.4)",
                  border: "1px solid rgba(74, 222, 128, 0.3)",
                  textAlign: "center",
                }}
              >
                <GamepadIcon sx={{ color: "#4ade80", fontSize: "1.4rem", mb: 0.3 }} />
                <Typography variant="caption" sx={{ color: "#94a3b8", display: "block" }}>
                  Tổng Trận Đấu
                </Typography>
                <Typography variant="h6" fontWeight={900} sx={{ color: "#4ade80" }}>
                  {careerStats.totalMatches} trận
                </Typography>
              </Paper>
            </Box>

            {/* Achievements Grid */}
            <Typography variant="caption" fontWeight={800} sx={{ color: "#cbd5e1", mb: 1.2, display: "block" }}>
              HUY HIỆU DANH DỰ ĐẤU TRƯỜNG ({unlockedCount}/{ACHIEVEMENTS.length}):
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                gap: 1.5,
                mb: 2.5,
                maxHeight: 260,
                overflowY: "auto",
                pr: 0.5,
                "&::-webkit-scrollbar": { width: 6 },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "rgba(56, 189, 248, 0.3)",
                  borderRadius: 3,
                },
              }}
            >
              {ACHIEVEMENTS.map((ach) => {
                const isUnlocked = careerStats.achievements?.[ach.id];
                return (
                  <Paper
                    key={ach.id}
                    elevation={0}
                    sx={{
                      p: 1.5,
                      borderRadius: 2.5,
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      bgcolor: isUnlocked ? "rgba(30, 41, 59, 0.7)" : "rgba(15, 23, 42, 0.4)",
                      border: `1px solid ${isUnlocked ? "rgba(251, 191, 36, 0.5)" : "rgba(255, 255, 255, 0.08)"}`,
                      boxShadow: isUnlocked ? "0 0 16px rgba(251, 191, 36, 0.15)" : "none",
                      opacity: isUnlocked ? 1 : 0.6,
                    }}
                  >
                    <Typography sx={{ fontSize: "1.8rem", filter: isUnlocked ? "none" : "grayscale(100%)" }}>
                      {ach.icon}
                    </Typography>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                        <Typography
                          variant="subtitle2"
                          fontWeight={800}
                          sx={{
                            color: isUnlocked ? "#fbbf24" : "#94a3b8",
                            fontSize: "0.84rem",
                          }}
                        >
                          {ach.title}
                        </Typography>
                        {isUnlocked ? (
                          <Chip
                            label="ĐÃ ĐẠT"
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: "0.62rem",
                              fontWeight: 900,
                              bgcolor: "rgba(251, 191, 36, 0.2)",
                              color: "#fbbf24",
                            }}
                          />
                        ) : (
                          <Chip
                            label="KHÓA"
                            size="small"
                            sx={{
                              height: 18,
                              fontSize: "0.62rem",
                              bgcolor: "rgba(255, 255, 255, 0.08)",
                              color: "#64748b",
                            }}
                          />
                        )}
                      </Box>
                      <Typography variant="caption" sx={{ color: "#94a3b8", display: "block", fontSize: "0.72rem", mt: 0.2 }}>
                        {ach.desc}
                      </Typography>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          </>
        )}

        {/* ======================================================== */}
        {/* TAB 2: BẢNG XẾP HẠNG ĐỒNG ĐỘI (TOÀN SERVER) */}
        {/* ======================================================== */}
        {tabView === "team" && (
          <Box sx={{ minHeight: 340 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
              <Typography variant="caption" fontWeight={800} sx={{ color: "#cbd5e1" }}>
                TOP CAO THỦ ĐỒNG ĐỘI (GHI NHẬN TẬP TRUNG TỪ BACKEND):
              </Typography>
              <Button
                size="small"
                onClick={loadTeamData}
                startIcon={loadingTeam ? <CircularProgress size={12} color="inherit" /> : <RefreshIcon fontSize="small" />}
                sx={{ color: "#38bdf8", textTransform: "none", fontSize: "0.75rem", fontWeight: 700 }}
              >
                Làm mới
              </Button>
            </Box>

            {loadingTeam ? (
              <Box sx={{ textAlign: "center", py: 8 }}>
                <CircularProgress size={32} />
                <Typography variant="caption" sx={{ color: "#94a3b8", display: "block", mt: 1 }}>
                  Đang tải bảng xếp hạng đồng đội từ máy chủ...
                </Typography>
              </Box>
            ) : teamList.length === 0 ? (
              <Paper
                elevation={0}
                sx={{
                  p: 4,
                  textAlign: "center",
                  borderRadius: 3,
                  bgcolor: "rgba(30, 41, 59, 0.4)",
                  border: "1px dashed rgba(255, 255, 255, 0.2)",
                }}
              >
                <Typography sx={{ fontSize: "2rem", mb: 1 }}>🏆</Typography>
                <Typography variant="subtitle1" fontWeight={800} sx={{ color: "#f8fafc" }}>
                  Chưa Có Bản Ghi Kỷ Lục Nào Trên Máy Chủ!
                </Typography>
                <Typography variant="caption" sx={{ color: "#94a3b8", display: "block", mt: 0.5 }}>
                  Hãy vào trận, ghi thật nhiều điểm và trở thành người đầu tiên bước lên ngôi đầu Bảng Vàng Đồng Đội!
                </Typography>
              </Paper>
            ) : (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 1,
                  maxHeight: 380,
                  overflowY: "auto",
                  pr: 0.5,
                  "&::-webkit-scrollbar": { width: 6 },
                  "&::-webkit-scrollbar-thumb": {
                    bgcolor: "rgba(251, 191, 36, 0.4)",
                    borderRadius: 3,
                  },
                }}
              >
                {teamList.map((entry) => (
                  <Paper
                    key={entry.rank}
                    elevation={0}
                    sx={{
                      p: 1.5,
                      borderRadius: 2.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                      bgcolor:
                        entry.rank === 1
                          ? "rgba(251, 191, 36, 0.15)"
                          : entry.rank === 2
                          ? "rgba(148, 163, 184, 0.15)"
                          : entry.rank === 3
                          ? "rgba(245, 158, 11, 0.12)"
                          : "rgba(30, 41, 59, 0.4)",
                      border: `1px solid ${
                        entry.rank === 1
                          ? "rgba(251, 191, 36, 0.5)"
                          : entry.rank === 2
                          ? "rgba(148, 163, 184, 0.4)"
                          : entry.rank === 3
                          ? "rgba(245, 158, 11, 0.35)"
                          : "rgba(255, 255, 255, 0.08)"
                      }`,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                      <Chip
                        label={`#${entry.rank}`}
                        size="small"
                        sx={{
                          fontWeight: 900,
                          fontSize: "0.8rem",
                          bgcolor:
                            entry.rank === 1
                              ? "#fbbf24"
                              : entry.rank === 2
                              ? "#cbd5e1"
                              : entry.rank === 3
                              ? "#d97706"
                              : "rgba(255, 255, 255, 0.1)",
                          color: entry.rank <= 3 ? "#0f172a" : "#94a3b8",
                        }}
                      />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={800} sx={{ color: "#f8fafc" }}>
                          {entry.player_name}
                        </Typography>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <Typography variant="caption" sx={{ color: entry.rank_color, fontWeight: 700, fontSize: "0.72rem" }}>
                            {entry.rank_tier} (Cấp {entry.level})
                          </Typography>
                          <Typography variant="caption" sx={{ color: "#64748b", fontSize: "0.7rem" }}>
                            • {entry.total_matches} trận đã đấu
                          </Typography>
                        </Box>
                      </Box>
                    </Box>

                    <Box sx={{ textAlign: "right" }}>
                      <Typography variant="h6" fontWeight={900} sx={{ color: "#fbbf24", lineHeight: 1.2 }}>
                        {entry.highest_score}
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#f87171", fontWeight: 700, fontSize: "0.72rem" }}>
                        ⚔️ {entry.highest_kills} mạng
                      </Typography>
                    </Box>
                  </Paper>
                ))}
              </Box>
            )}
          </Box>
        )}
      </DialogContent>

      <Box sx={{ display: "flex", justifyContent: "flex-end", pt: 2 }}>
        <Button
          variant="contained"
          onClick={onClose}
          sx={{
            py: 0.8,
            px: 3,
            bgcolor: "#0284c7",
            fontWeight: 800,
            textTransform: "none",
            borderRadius: 2,
            "&:hover": { bgcolor: "#0369a1" },
          }}
        >
          Tiếp Tục Chiến Đấu 🚀
        </Button>
      </Box>
    </Dialog>
  );
};
