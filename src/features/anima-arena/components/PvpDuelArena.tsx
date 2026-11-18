import { useState, useEffect, useRef, type ReactNode } from "react";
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
} from "@mui/material";
import {
  Radar as RadarIcon,
  Close as CloseIcon,
  Warning as WarningIcon,
  EmojiEvents as TrophyIcon,
  Refresh as RefreshIcon,
  SportsEsports as PracticeIcon,
  ArrowBack as BackIcon,
} from "@mui/icons-material";
import type { Creature, PvpDuelState, ElementType } from "../types";
import type { PlayerBeast } from "../types/beast.types";
import { CombatArena2D } from "./CombatArena2D";
import { combatAudio } from "../services/combatAudio";
import {
  DEFAULT_PVP_STAGE_ID,
  MAX_PVP_SQUAD_SIZE,
  PVP_ARENA_STAGES,
  getPvpStageLabel,
} from "../services/pvpProtocol";

interface PvpDuelArenaProps {
  myPet: Creature | null;
  myTeam?: Creature[];
  formation?: (PlayerBeast | null)[];
  guestId?: string;
  stageId?: string;
  onChangeStageId?: (stageId: string) => void;
  isQueueing: boolean;
  pvpState: PvpDuelState | null;
  turnSecondsLeft: number;
  reconnectCountdown: number;
  onJoinQueue: (pet: Creature, stageId?: string) => void;
  onLeaveQueue: () => void;
  onSubmitAction: (skillId: string, targetId: string) => void;
  onResetMatch: () => void;
  onOpenAiChallenges?: () => void;
  inviteSlot?: ReactNode;
}

export function PvpDuelArena({
  myPet,
  myTeam,
  guestId,
  stageId: stageIdProp,
  onChangeStageId,
  isQueueing,
  pvpState,
  turnSecondsLeft,
  reconnectCountdown,
  onJoinQueue,
  onLeaveQueue,
  onSubmitAction,
  onResetMatch,
  onOpenAiChallenges,
  inviteSlot,
}: PvpDuelArenaProps) {
  const logContainerRef = useRef<HTMLDivElement>(null);
  const [localStageId, setLocalStageId] = useState(DEFAULT_PVP_STAGE_ID);
  const activeStageId = stageIdProp || localStageId;
  const setStage = (next: string) => {
    setLocalStageId(next);
    onChangeStageId?.(next);
  };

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
      "Bắt đầu trận tập.",
      `⚔️ Đối thủ AI xuất trận: Khổng Lồ Đá Moss Golem (650 HP, Hệ Thổ).`,
      "Chọn kỹ năng để thử.",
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
        setPracticeLogs((prev) => [...prev, "Thắng."]);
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
        setPracticeLogs((prev) => [...prev, "Thua."]);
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
        Chọn thú trước.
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
            <Chip label="Tập" color="warning" sx={{ fontWeight: 800 }} />
          </Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<BackIcon />}
            onClick={() => setIsPracticeMode(false)}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            Sảnh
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
              {practiceFinished === "WIN" ? "Thắng" : "Thua"}
            </Typography>
          </DialogTitle>
          <DialogActions sx={{ justifyContent: "center", pb: 3 }}>
            <Button variant="contained" onClick={startPractice} sx={{ px: 3, mr: 1 }}>
              Đấu lại
            </Button>
            <Button variant="outlined" onClick={() => setIsPracticeMode(false)}>
              Sảnh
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
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: inviteSlot ? "minmax(260px, 340px) 1fr" : "1fr" },
          gap: 1.5,
          alignItems: "start",
          flex: inviteSlot ? "0 0 auto" : 1,
          minHeight: 0,
          width: "100%",
        }}
      >
        <Card
          variant="outlined"
          sx={{
            p: 2,
            borderRadius: 2.5,
            textAlign: "left",
            background: "linear-gradient(180deg, rgba(15,23,42,0.92) 0%, rgba(8,12,24,0.96) 100%)",
            borderColor: "rgba(56,189,248,0.28)",
          }}
        >
          <Typography variant="subtitle1" fontWeight={900} sx={{ mb: 1.2 }}>
            Ghép trận
          </Typography>

          {isQueueing ? (
            <Box sx={{ py: 3, textAlign: "center", position: "relative", overflow: "hidden" }}>
              <Box
                sx={{
                  position: "relative",
                  width: 76,
                  height: 76,
                  mx: "auto",
                  mb: 1.5,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {/* Radar outer wave pulse */}
                <Box
                  sx={{
                    position: "absolute",
                    inset: -10,
                    borderRadius: "50%",
                    border: "2px solid rgba(56,189,248,0.45)",
                    animation: "radarWave 2.2s cubic-bezier(0, 0.2, 0.8, 1) infinite",
                    pointerEvents: "none",
                    "@keyframes radarWave": {
                      "0%": { transform: "scale(0.8)", opacity: 0.9 },
                      "100%": { transform: "scale(1.45)", opacity: 0 },
                    },
                  }}
                />
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "50%",
                    bgcolor: "rgba(56,189,248,0.09)",
                    border: "1.5px dashed rgba(56,189,248,0.65)",
                    animation: "radarSpin 6s linear infinite",
                    "@keyframes radarSpin": {
                      "0%": { transform: "rotate(0deg)" },
                      "100%": { transform: "rotate(360deg)" },
                    },
                  }}
                />
                <RadarIcon sx={{ fontSize: 38, color: "#38bdf8", zIndex: 1 }} />
              </Box>
              <Typography variant="body2" fontWeight={900} sx={{ color: "#38bdf8", letterSpacing: "0.02em" }}>
                Đang quét tìm đối thủ…
              </Typography>
              <Typography variant="caption" sx={{ color: "#94a3b8", display: "block", mt: 0.5 }}>
                Đang dò sóng tìm đối thủ cùng bậc Elo
              </Typography>
              <Button
                variant="outlined"
                color="error"
                size="small"
                startIcon={<CloseIcon sx={{ fontSize: 16 }} />}
                onClick={onLeaveQueue}
                sx={{ mt: 2, px: 2.5, textTransform: "none", fontWeight: 800, borderRadius: 2 }}
              >
                Hủy tìm trận
              </Button>
            </Box>
          ) : (
            <Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.2, flexWrap: "wrap" }}>
                <Typography variant="caption" color="text.secondary">
                  Linh thú đại diện:
                </Typography>
                <Chip size="small" label={myPet.nickname || myPet.name} color="primary" sx={{ fontWeight: 800 }} />
                <Chip
                  size="small"
                  variant="outlined"
                  label={`Đội hình ${Math.min(MAX_PVP_SQUAD_SIZE, Math.max(1, myTeam?.length || 1))}/4`}
                  sx={{ fontWeight: 800 }}
                />
              </Box>
              <Box sx={{ mb: 1.5 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.6, fontWeight: 700 }}>
                  Sân đấu PvP:
                </Typography>
                <Box sx={{ display: "flex", gap: 0.6, flexWrap: "wrap" }}>
                  {PVP_ARENA_STAGES.map((stage) => {
                    const selected = activeStageId === stage.id;
                    return (
                      <Chip
                        key={stage.id}
                        size="small"
                        clickable
                        data-testid={`pvp-stage-${stage.id}`}
                        label={stage.label}
                        title={stage.desc}
                        color={selected ? "info" : "default"}
                        variant={selected ? "filled" : "outlined"}
                        onClick={() => setStage(stage.id)}
                        sx={{ fontWeight: selected ? 800 : 600 }}
                      />
                    );
                  })}
                </Box>
              </Box>
              <Button
                fullWidth
                variant="contained"
                startIcon={<PracticeIcon />}
                onClick={onOpenAiChallenges || startPractice}
                sx={{
                  fontWeight: 900,
                  textTransform: "none",
                  py: 1.2,
                  mb: 1.2,
                  fontSize: "0.95rem",
                }}
              >
                Đấu theo đội
              </Button>
              <Button
                fullWidth
                variant="contained"
                data-testid="pvp-join-queue-btn"
                startIcon={<RadarIcon sx={{ fontSize: 20 }} />}
                onClick={() => onJoinQueue(myPet, activeStageId)}
                sx={{
                  fontWeight: 900,
                  textTransform: "none",
                  py: 1.2,
                  mb: 1.2,
                  fontSize: "0.95rem",
                  letterSpacing: "0.02em",
                  background: "linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #4f46e5 100%)",
                  boxShadow: "0 4px 14px rgba(37,99,235,0.35)",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    background: "linear-gradient(135deg, #0369a1 0%, #1d4ed8 50%, #4338ca 100%)",
                    transform: "translateY(-1px)",
                    boxShadow: "0 6px 18px rgba(37,99,235,0.45)",
                  },
                }}
              >
                Xếp hạng · Đội hình {Math.min(MAX_PVP_SQUAD_SIZE, Math.max(1, myTeam?.length || 1))}v{Math.min(MAX_PVP_SQUAD_SIZE, Math.max(1, myTeam?.length || 1))}
              </Button>
            </Box>
          )}
        </Card>
        {inviteSlot}
      </Box>
    );
  }

  // --------------------------------------------------------------------------
  // State C: Active Realtime 2D Duel Match
  // --------------------------------------------------------------------------
  const opp = pvpState.opponentPet;
  const me = pvpState.myPet;
  const duelPrompt = pvpState.opponentDisconnected && !pvpState.isFinished
    ? 'Đối thủ mất kết nối — chờ kết nối lại hoặc kết quả hòa/hủy.'
    : pvpState.myActionSubmitted
    ? 'Đã gửi hành động · đang chờ đối thủ/giải quyết.'
    : 'Lượt của bạn — chọn kỹ năng và mục tiêu (nếu có).';

  const squadFormatLabel = `${pvpState.myTeam?.length || 1}v${pvpState.opponentTeam?.length || 1}`;
  const isMeMatchWinner =
    pvpState.result?.winnerId === pvpState.myPlayerId ||
    (Boolean(guestId) && pvpState.result?.winnerId === guestId);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, width: "100%", minWidth: 0 }}>
      {/* Disconnect Alert Banner */}
      {pvpState.opponentDisconnected && !pvpState.isFinished && (
        <Alert severity="warning" icon={<WarningIcon />}>
          Mất kết nối · {reconnectCountdown}s · hòa nếu không về.
        </Alert>
      )}

      <Box
        data-testid="pvp-duel-prompt"
        sx={{
          px: 1.2,
          py: 0.8,
          borderRadius: 2,
          bgcolor: "rgba(8,12,22,0.72)",
          border: "1px solid rgba(56,189,248,0.28)",
        }}
      >
        <Typography variant="caption" sx={{ fontWeight: 900, color: "#e2e8f0", display: "block" }}>
          Hiệp {pvpState.currentTurn} · {turnSecondsLeft}s · {squadFormatLabel} · {getPvpStageLabel(pvpState.stageId)} {pvpState.myActionSubmitted ? '· Đã khóa' : '· Chờ hành động'}
        </Typography>
        <Typography variant="caption" sx={{ color: "#cbd5e1", display: "block" }}>
          {duelPrompt}
        </Typography>
      </Box>

      {/* 2D Combat Arena */}
      <CombatArena2D
        playerPet={me}
        opponentPet={{
          petId: opp.petId,
          speciesId: opp.speciesId,
          name: opp.name,
          maxHp: opp.maxHp,
          currentHp: opp.currentHp,
          element: (opp.element as ElementType) || "fire",
        }}
        playerTeam={pvpState.myTeam || myTeam}
        opponentTeam={pvpState.opponentTeam}
        currentTurn={pvpState.currentTurn}
        turnSecondsLeft={turnSecondsLeft}
        isActionSubmitted={pvpState.myActionSubmitted}
        onSelectSkill={(skillId, targetId) => onSubmitAction(skillId, targetId || opp.petId)}
        combatLogs={pvpState.combatLogs}
        recentEvents={pvpState.recentEvents}
        isAuthoritativePvp
      />

      {/* Live Combat Log Terminal */}
      <Card variant="outlined" sx={{ borderRadius: 2 }}>
        <CardContent sx={{ p: 2 }}>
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
      <Dialog
        open={pvpState.isFinished}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { maxHeight: '90vh' } }}
      >
        <DialogTitle sx={{ textAlign: "center", pb: 1 }}>
          <TrophyIcon color="warning" sx={{ fontSize: 48, mb: 1 }} />
          <Typography variant="h5" fontWeight="bold">
            {isMeMatchWinner
              ? "Thắng"
              : pvpState.result?.status === "ANNULLED"
              ? "Hủy"
              : "Thua"}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {pvpState.result?.status === "ANNULLED"
              ? "Trận đấu bị hủy/không tính kết quả theo máy chủ."
              : isMeMatchWinner
              ? "Bạn đã giành chiến thắng."
              : "Bạn đã thua trận đấu."}
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ textAlign: "center", overflowY: "auto" }}>
          {pvpState.result?.ratingChanges.map((change) => {
            if (
              change.playerId === pvpState.myPlayerId ||
              (guestId && (change.guestId === guestId || change.playerId === guestId))
            ) {
              const deltaPrefix = change.delta > 0 ? "+" : "";
              return (
                <Box key={change.playerId} sx={{ py: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    Elo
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
                <Box key={r.playerId} sx={{ display: "flex", justifyContent: "center", gap: 2, mt: 1, flexWrap: 'wrap' }}>
                  <Chip label={`+${r.gold} Vàng`} color="warning" size="small" />
                  <Chip label={`+${r.exp} XP`} color="info" size="small" />
                </Box>
              );
            }
            return null;
          })}
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", pb: 3, px: 2 }}>
          <Button variant="contained" startIcon={<RefreshIcon />} onClick={onResetMatch} sx={{ px: 4, fontWeight: 800 }}>
            Về sảnh
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
