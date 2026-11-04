import { useState, useEffect, useRef } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from "@mui/material";
import {
  SportsKabaddi as FightIcon,
  Warning as WarningIcon,
  EmojiEvents as TrophyIcon,
  Refresh as RefreshIcon,
  SportsEsports as PracticeIcon,
  ArrowBack as BackIcon,
} from "@mui/icons-material";
import type { Creature, PvpDuelState, ElementType } from "../types";
import { CombatArena2D } from "./CombatArena2D";
import { combatAudio } from "../services/combatAudio";

interface PvpDuelArenaProps {
  myPet: Creature | null;
  isQueueing: boolean;
  pvpState: PvpDuelState | null;
  turnSecondsLeft: number;
  reconnectCountdown: number;
  onJoinQueue: (pet: Creature) => void;
  onLeaveQueue: () => void;
  onSubmitAction: (skillId: string, targetId: string) => void;
  onResetMatch: () => void;
}

export function PvpDuelArena({
  myPet,
  isQueueing,
  pvpState,
  turnSecondsLeft,
  reconnectCountdown,
  onJoinQueue,
  onLeaveQueue,
  onSubmitAction,
  onResetMatch,
}: PvpDuelArenaProps) {
  const logContainerRef = useRef<HTMLDivElement>(null);

  // --------------------------------------------------------------------------
  // Practice / 2D Animation Showcase Mode with Bot AI
  // --------------------------------------------------------------------------
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [practiceTurn, setPracticeTurn] = useState(1);
  const [practiceTimeLeft, setPracticeTimeLeft] = useState(15);
  const [practicePlayerHp, setPracticePlayerHp] = useState(500);
  const [practiceOppHp, setPracticeOppHp] = useState(650);
  const [practiceLogs, setPracticeLogs] = useState<string[]>([]);
  const [practiceActionLocked, setPracticeActionLocked] = useState(false);
  const [practiceFinished, setPracticeFinished] = useState<string | null>(null);

  const startPractice = () => {
    if (!myPet) return;
    setPracticeTurn(1);
    setPracticeTimeLeft(15);
    setPracticePlayerHp(myPet.max_hp || 500);
    setPracticeOppHp(650);
    setPracticeLogs([
      "🎮 Trận đấu thử nghiệm 2D Combat khởi động!",
      `⚔️ Đối thủ AI xuất trận: Khổng Lồ Đá Moss Golem (650 HP, Hệ Thổ).`,
      "👉 Chọn một chiêu thức bên dưới để quan sát hoạt ảnh lao tới, hiệu ứng phép thuật và sát thương nảy số!",
    ]);
    setPracticeActionLocked(false);
    setPracticeFinished(null);
    setIsPracticeMode(true);
  };

  // Practice timer countdown
  useEffect(() => {
    if (!isPracticeMode || practiceFinished) return;
    const timer = setInterval(() => {
      setPracticeTimeLeft((prev) => {
        if (prev <= 1) return 15;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPracticeMode, practiceFinished]);

  // Handle player casting skill in practice mode
  const handlePracticeSkill = (skillId: string) => {
    if (!myPet || practiceActionLocked || practiceFinished) return;
    const skill = myPet.skills.find((s) => s.id === skillId) || myPet.skills[0];
    const power = skill?.power || 50;

    setPracticeActionLocked(true);
    const pDmg = Math.round(power * (myPet.attack / 50) * (0.9 + Math.random() * 0.25));
    const nextOppHp = Math.max(0, practiceOppHp - pDmg);
    setPracticeOppHp(nextOppHp);

    setPracticeLogs((prev) => [
      ...prev,
      `🔥 [Lượt ${practiceTurn}] ${myPet.nickname || myPet.name} xuất chiêu [${skill.name}], gây ${pDmg} sát thương lên Moss Golem!`,
    ]);

    if (nextOppHp <= 0) {
      setTimeout(() => {
        setPracticeFinished("WIN");
        combatAudio.playVictory();
        setPracticeLogs((prev) => [...prev, "🏆 Moss Golem đã gục ngã! Bạn giành chiến thắng vang dội!"]);
      }, 700);
      return;
    }

    // Bot AI counter-attacks after 1.2s
    setTimeout(() => {
      const botDmg = Math.round(55 * (0.85 + Math.random() * 0.3));
      const nextPlayerHp = Math.max(0, practicePlayerHp - botDmg);
      setPracticePlayerHp(nextPlayerHp);

      setPracticeLogs((prev) => [
        ...prev,
        `🪨 [Lượt ${practiceTurn}] Moss Golem phản đòn [Đập Đá Nham Thạch], gây ${botDmg} sát thương!`,
      ]);

      if (nextPlayerHp <= 0) {
        setPracticeFinished("LOSE");
        setPracticeLogs((prev) => [...prev, "💀 Bạn đã cạn kiệt HP trong trận đấu tập!"]);
      } else {
        setPracticeTurn((prev) => prev + 1);
        setPracticeTimeLeft(15);
        setPracticeActionLocked(false);
      }
    }, 1200);
  };

  // Auto-scroll combat log
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [pvpState?.combatLogs, practiceLogs]);

  if (!myPet) {
    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        Vui lòng chọn hoặc nhận một Linh thú để tham gia đấu trường PvP 1v1!
      </Alert>
    );
  }

  // --------------------------------------------------------------------------
  // State A: Practice Mode (2D Combat Showcase)
  // --------------------------------------------------------------------------
  if (isPracticeMode) {
    const practiceDummy = {
      petId: "practice_dummy_golem",
      speciesId: "moss_golem",
      name: "Moss Golem (AI Bot)",
      maxHp: 650,
      currentHp: practiceOppHp,
      element: "earth" as ElementType,
    };

    const simulatedPlayerCreature: Creature = {
      ...myPet,
      current_hp: practicePlayerHp,
    };

    return (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {/* Practice Banner Header */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Chip label="Chế Độ Tập Luyện 2D Combat" color="warning" sx={{ fontWeight: 800 }} />
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              Trải nghiệm đồ họa chuyển động, hiệu ứng phép thuật & va chạm nảy số!
            </Typography>
          </Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<BackIcon />}
            onClick={() => setIsPracticeMode(false)}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            Trở Về Sảnh Chờ
          </Button>
        </Box>

        {/* 2D Combat Arena */}
        <CombatArena2D
          playerPet={simulatedPlayerCreature}
          opponentPet={practiceDummy}
          currentTurn={practiceTurn}
          turnSecondsLeft={practiceTimeLeft}
          isActionSubmitted={practiceActionLocked}
          onSelectSkill={handlePracticeSkill}
          combatLogs={practiceLogs}
        />

        {/* Combat Log Terminal */}
        <Card variant="outlined" sx={{ borderRadius: 2 }}>
          <CardContent sx={{ p: 2 }}>
            <Typography variant="caption" fontWeight="bold" color="text.secondary" sx={{ display: "block", mb: 1 }}>
              NHẬT KÝ CHIẾN ĐẤU THỜI GIAN THỰC (LIVE COMBAT LOG):
            </Typography>
            <Box
              ref={logContainerRef}
              sx={{
                maxHeight: 140,
                overflowY: "auto",
                bgcolor: "background.default",
                p: 1.5,
                borderRadius: 1,
                fontFamily: "monospace",
                fontSize: "0.85rem",
                lineHeight: 1.6,
              }}
            >
              {practiceLogs.map((log, idx) => (
                <Box
                  key={idx}
                  sx={{
                    color: log.includes("🏆")
                      ? "#4ade80"
                      : log.includes("CHÍ MẠNG") || log.includes("🔥")
                      ? "#fbbf24"
                      : log.includes("💀")
                      ? "#f87171"
                      : "text.secondary",
                  }}
                >
                  {log}
                </Box>
              ))}
            </Box>
          </CardContent>
        </Card>

        {/* Practice Result Dialog */}
        <Dialog open={Boolean(practiceFinished)} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ textAlign: "center", pb: 1 }}>
            <TrophyIcon color={practiceFinished === "WIN" ? "warning" : "error"} sx={{ fontSize: 52, mb: 1 }} />
            <Typography variant="h5" fontWeight="bold">
              {practiceFinished === "WIN" ? "🏆 CHIẾN THẮNG THUYẾT PHỤC!" : "💀 KẾT THÚC LUYỆN TẬP"}
            </Typography>
          </DialogTitle>
          <DialogContent sx={{ textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              {practiceFinished === "WIN"
                ? "Bạn đã hạ gục Moss Golem bằng chuỗi chiêu thức phối hợp hoàn hảo!"
                : "Linh thú cần rèn luyện thêm chỉ số để vượt qua các đối thủ giáp dày!"}
            </Typography>
          </DialogContent>
          <DialogActions sx={{ justifyContent: "center", pb: 3 }}>
            <Button variant="contained" onClick={startPractice} sx={{ px: 3, mr: 1 }}>
              Đấu Lại Trận Mới
            </Button>
            <Button variant="outlined" onClick={() => setIsPracticeMode(false)}>
              Về Sảnh 1v1
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    );
  }

  // --------------------------------------------------------------------------
  // State B: Matchmaking Lobby
  // --------------------------------------------------------------------------
  if (!pvpState) {
    return (
      <Card variant="outlined" sx={{ p: 4, textAlign: "center", borderRadius: 3 }}>
        <Typography variant="h5" fontWeight="bold" gutterBottom>
          ⚔️ Đấu Trường Xếp Hạng 1v1 (Realtime Elo)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 640, mx: "auto", mb: 3 }}>
          Thách đấu với các Tamer khác trong các trận đấu theo lượt tốc độ cao có hoạt ảnh 2D Combat sống động.
          Mỗi lượt có <b>15 giây</b> suy nghĩ, sát thương chuẩn xác và nảy số chân thực!
        </Typography>

        {isQueueing ? (
          <Box sx={{ py: 3 }}>
            <CircularProgress size={48} sx={{ mb: 2 }} />
            <Typography variant="h6" fontWeight="bold">
              Đang tìm đối thủ tương đương Elo...
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 3 }}>
              Cửa sổ tìm trận sẽ tự động mở rộng theo thời gian chờ.
            </Typography>
            <Button variant="outlined" color="error" onClick={onLeaveQueue}>
              Hủy tìm trận
            </Button>
          </Box>
        ) : (
          <Box>
            <Box
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1.5,
                p: 2,
                borderRadius: 2,
                bgcolor: "action.hover",
                mb: 3,
              }}
            >
              <Typography variant="body2">Linh thú xuất trận:</Typography>
              <Chip label={myPet.nickname || myPet.name} color="primary" sx={{ fontWeight: 800 }} />
              <Typography variant="caption" color="text.secondary">
                (ATK: {myPet.attack} • DEF: {myPet.defense} • SPD: {myPet.speed})
              </Typography>
            </Box>

            <Box sx={{ display: "flex", justifyContent: "center", gap: 2, flexWrap: "wrap" }}>
              <Button
                variant="contained"
                size="large"
                startIcon={<FightIcon />}
                onClick={() => onJoinQueue(myPet)}
                sx={{
                  px: 4,
                  py: 1.4,
                  fontSize: "1rem",
                  fontWeight: 800,
                  borderRadius: 2,
                  boxShadow: "0 4px 15px rgba(2, 132, 199, 0.35)",
                }}
              >
                Tìm Trận Đấu 1v1 (Xếp Hạng)
              </Button>

              <Button
                variant="outlined"
                color="warning"
                size="large"
                startIcon={<PracticeIcon />}
                onClick={startPractice}
                sx={{
                  px: 4,
                  py: 1.4,
                  fontSize: "1rem",
                  fontWeight: 800,
                  borderRadius: 2,
                  borderWidth: 2,
                  "&:hover": { borderWidth: 2 },
                }}
              >
                🎮 Thử Chiêu 2D Ngay (Đấu với AI)
              </Button>
            </Box>
          </Box>
        )}
      </Card>
    );
  }

  // --------------------------------------------------------------------------
  // State C: Active Realtime 2D Duel Match
  // --------------------------------------------------------------------------
  const opp = pvpState.opponentPet;
  const me = pvpState.myPet;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {/* Disconnect Alert Banner */}
      {pvpState.opponentDisconnected && !pvpState.isFinished && (
        <Alert severity="warning" icon={<WarningIcon />}>
          <b>Đối thủ mất kết nối!</b> Thời gian chờ kết nối lại: <b>{reconnectCountdown} giây</b>. Nếu đối thủ không quay lại, trận đấu sẽ được hủy hòa (0 Elo).
        </Alert>
      )}

      {/* 2D Combat Arena */}
      <CombatArena2D
        playerPet={me}
        opponentPet={{
          petId: opp.petId,
          name: opp.name,
          maxHp: opp.maxHp,
          currentHp: opp.currentHp,
          element: "fire",
        }}
        currentTurn={pvpState.currentTurn}
        turnSecondsLeft={turnSecondsLeft}
        isActionSubmitted={pvpState.myActionSubmitted}
        onSelectSkill={(skillId) => onSubmitAction(skillId, opp.petId)}
        combatLogs={pvpState.combatLogs}
      />

      {/* Live Combat Log Terminal */}
      <Card variant="outlined" sx={{ borderRadius: 2 }}>
        <CardContent sx={{ p: 2 }}>
          <Typography variant="caption" fontWeight="bold" color="text.secondary" sx={{ display: "block", mb: 1 }}>
            NHẬT KÝ TRẬN ĐẤU THỜI GIAN THỰC (COMBAT LOG):
          </Typography>
          <Box
            ref={logContainerRef}
            sx={{
              maxHeight: 140,
              overflowY: "auto",
              bgcolor: "background.default",
              p: 1.5,
              borderRadius: 1,
              fontFamily: "monospace",
              fontSize: "0.85rem",
              lineHeight: 1.6,
            }}
          >
            {pvpState.combatLogs.map((log, idx) => (
              <Box key={idx} sx={{ color: log.includes("CHÍ MẠNG") ? "warning.main" : "text.secondary" }}>
                {log}
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>

      {/* Match Settlement Dialog */}
      <Dialog open={pvpState.isFinished} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ textAlign: "center", pb: 1 }}>
          <TrophyIcon color="warning" sx={{ fontSize: 48, mb: 1 }} />
          <Typography variant="h5" fontWeight="bold">
            {pvpState.result?.winnerId === pvpState.myPlayerId
              ? "🏆 CHIẾN THẮNG!"
              : pvpState.result?.status === "ANNULLED"
              ? "⚠️ TRẬN ĐẤU BỊ HỦY"
              : "💀 THẤT BẠI"}
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ textAlign: "center" }}>
          {pvpState.result?.ratingChanges.map((change) => {
            if (change.playerId === pvpState.myPlayerId) {
              const deltaPrefix = change.delta > 0 ? "+" : "";
              return (
                <Box key={change.playerId} sx={{ py: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    Điểm Elo mới:
                  </Typography>
                  <Typography variant="h4" fontWeight="bold" color="primary.main">
                    {change.newRating}
                  </Typography>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    color={change.delta > 0 ? "success.main" : change.delta < 0 ? "error.main" : "text.secondary"}
                  >
                    ({deltaPrefix}{change.delta} Elo)
                  </Typography>
                </Box>
              );
            }
            return null;
          })}

          {pvpState.result?.rewards.map((r) => {
            if (r.playerId === pvpState.myPlayerId && (r.gold > 0 || r.exp > 0)) {
              return (
                <Box key={r.playerId} sx={{ display: "flex", justifyContent: "center", gap: 2, mt: 1 }}>
                  <Chip label={`+${r.gold} Vàng`} color="warning" size="small" />
                  <Chip label={`+${r.exp} XP`} color="info" size="small" />
                </Box>
              );
            }
            return null;
          })}
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", pb: 3 }}>
          <Button variant="contained" startIcon={<RefreshIcon />} onClick={onResetMatch} sx={{ px: 4 }}>
            Tiếp Tục / Trở Về Sảnh
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
