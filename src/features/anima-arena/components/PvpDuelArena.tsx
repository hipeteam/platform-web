import { useEffect, useRef } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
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
  Timer as TimerIcon,
  Warning as WarningIcon,
  EmojiEvents as TrophyIcon,
  Refresh as RefreshIcon,
} from "@mui/icons-material";
import type { Creature, PvpDuelState } from "../types";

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

  // Auto-scroll combat log
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [pvpState?.combatLogs]);

  if (!myPet) {
    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        Vui lòng chọn hoặc nhận một Linh thú để tham gia đấu trường PvP 1v1!
      </Alert>
    );
  }

  // State 1: Matchmaking Lobby (Not in match)
  if (!pvpState) {
    return (
      <Card variant="outlined" sx={{ p: 4, textAlign: "center", borderRadius: 3 }}>
        <Typography variant="h5" fontWeight="bold" gutterBottom>
          ⚔️ Đấu Trường Xếp Hạng 1v1 (Realtime Elo)
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 600, mx: "auto", mb: 4 }}>
          Thách đấu với các Tamer khác trong các trận đấu theo lượt tốc độ cao.
          Mỗi lượt có <b>15 giây</b> suy nghĩ. Tính toán sát thương phần trăm chuẩn mực, hệ thống tốc độ ưu tiên và xếp hạng Elo chuẩn quốc tế!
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
              <Chip label={myPet.nickname || myPet.name} color="primary" />
              <Typography variant="caption" color="text.secondary">
                (ATK: {myPet.attack} • DEF: {myPet.defense} • SPD: {myPet.speed})
              </Typography>
            </Box>
            <Box>
              <Button
                variant="contained"
                size="large"
                startIcon={<FightIcon />}
                onClick={() => onJoinQueue(myPet)}
                sx={{ px: 5, py: 1.5, fontSize: "1.1rem", borderRadius: 2 }}
              >
                Tìm Trận Đấu 1v1
              </Button>
            </Box>
          </Box>
        )}
      </Card>
    );
  }

  // State 2: Active Duel Screen
  const opp = pvpState.opponentPet;
  const me = pvpState.myPet;
  const oppHpPct = Math.max(0, Math.min(100, (opp.currentHp / opp.maxHp) * 100));
  const myHpPct = Math.max(0, Math.min(100, (me.current_hp / me.max_hp) * 100));
  const timerPct = Math.max(0, Math.min(100, (turnSecondsLeft / 15) * 100));

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {/* Disconnect Alert Banner */}
      {pvpState.opponentDisconnected && !pvpState.isFinished && (
        <Alert severity="warning" icon={<WarningIcon />}>
          <b>Đối thủ mất kết nối!</b> Thời gian chờ kết nối lại: <b>{reconnectCountdown} giây</b>. Nếu đối thủ không quay lại, trận đấu sẽ được hủy hòa (0 Elo).
        </Alert>
      )}

      {/* Arena Stage */}
      <Card variant="outlined" sx={{ borderRadius: 3, p: 3, bgcolor: "background.paper" }}>
        {/* Opponent Row (Top) */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography variant="h6" fontWeight="bold">
                {opp.name}
              </Typography>
              <Chip label={`Đối thủ (${pvpState.opponentRating} Elo)`} size="small" variant="outlined" />
            </Box>
            <Typography variant="body2" fontWeight="bold">
              {opp.currentHp} / {opp.maxHp} HP
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={oppHpPct}
            color={oppHpPct > 50 ? "error" : oppHpPct > 20 ? "warning" : "error"}
            sx={{ height: 10, borderRadius: 5 }}
          />
        </Box>

        {/* Turn & Clock Header (Center) */}
        <Box
          sx={{
            py: 1.5,
            px: 2,
            borderRadius: 2,
            bgcolor: "action.selected",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 3,
          }}
        >
          <Typography variant="subtitle1" fontWeight="bold">
            ⚔️ LƯỢT {pvpState.currentTurn}
          </Typography>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, width: 220 }}>
            <TimerIcon fontSize="small" color={turnSecondsLeft <= 5 ? "error" : "primary"} />
            <Box sx={{ flexGrow: 1 }}>
              <LinearProgress
                variant="determinate"
                value={timerPct}
                color={turnSecondsLeft <= 5 ? "error" : "primary"}
                sx={{ height: 8, borderRadius: 4 }}
              />
            </Box>
            <Typography
              variant="body2"
              fontWeight="bold"
              color={turnSecondsLeft <= 5 ? "error.main" : "text.primary"}
              sx={{ minWidth: 30 }}
            >
              {turnSecondsLeft}s
            </Typography>
          </Box>
        </Box>

        {/* Player Row (Bottom) */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Typography variant="h6" fontWeight="bold">
                {me.nickname || me.name}
              </Typography>
              <Chip label="Linh thú của bạn" size="small" color="primary" />
            </Box>
            <Typography variant="body2" fontWeight="bold">
              {me.current_hp} / {me.max_hp} HP
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={myHpPct}
            color={myHpPct > 50 ? "success" : myHpPct > 20 ? "warning" : "error"}
            sx={{ height: 10, borderRadius: 5 }}
          />
        </Box>

        {/* Action Controls */}
        <Box sx={{ pt: 2, borderTop: "1px solid", borderColor: "divider" }}>
          <Typography variant="caption" color="text.secondary" fontWeight="bold" sx={{ display: "block", mb: 1 }}>
            {pvpState.myActionSubmitted
              ? "⏳ Đã chọn chiêu thức! Đang đợi đối thủ ra đòn..."
              : "CHỌN CHIÊU THỨC CHO LƯỢT NÀY:"}
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
            {me.skills.map((skill) => (
              <Button
                key={skill.id}
                variant="contained"
                disabled={pvpState.myActionSubmitted || pvpState.isFinished}
                onClick={() => onSubmitAction(skill.id, opp.petId)}
                sx={{ px: 3, py: 1, textTransform: "none" }}
              >
                {skill.name} {skill.power ? `(${skill.power} PWR)` : ""}
              </Button>
            ))}
          </Box>
        </Box>
      </Card>

      {/* Live Combat Log Terminal */}
      <Card variant="outlined" sx={{ borderRadius: 2 }}>
        <CardContent sx={{ p: 2 }}>
          <Typography variant="caption" fontWeight="bold" color="text.secondary" sx={{ display: "block", mb: 1 }}>
            NHẬT KÝ TRẬN ĐẤU THỜI GIAN THỰC (COMBAT LOG):
          </Typography>
          <Box
            ref={logContainerRef}
            sx={{
              maxHeight: 160,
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
