import { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
  Button,
  Grid,
} from "@mui/material";
import {
  SportsKabaddi as PvpIcon,
  Castle as BossIcon,
  Pets as PetIcon,
  AutoAwesome as SparkleIcon,
} from "@mui/icons-material";
import { getOrCreateGuestId } from "@/features/anima-arena/guest-auth";
import {
  fetchStarterCreatures,
  fetchMyCreatures,
  adoptStarterCreature,
  trainCreature,
} from "@/features/anima-arena/api";
import { useAnimaRealtime } from "@/features/anima-arena/useAnimaRealtime";
import { ConnectionStatusBar } from "@/features/anima-arena/components/ConnectionStatusBar";
import { StarterSelectionDialog } from "@/features/anima-arena/components/StarterSelectionDialog";
import { PetCard } from "@/features/anima-arena/components/PetCard";
import { PvpDuelArena } from "@/features/anima-arena/components/PvpDuelArena";
import { WorldBossRaid } from "@/features/anima-arena/components/WorldBossRaid";
import type { Creature, StarterSpecies } from "@/features/anima-arena/types";

export function AnimaArenaPage() {
  const [guestId] = useState<string>(() => getOrCreateGuestId());
  const [activeTab, setActiveTab] = useState(0);

  const [starters, setStarters] = useState<StarterSpecies[]>([]);
  const [myCreatures, setMyCreatures] = useState<Creature[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trainingId, setTrainingId] = useState<string | null>(null);
  const [openStarterModal, setOpenStarterModal] = useState(false);

  const realtime = useAnimaRealtime({ guestId });

  // Load initial data
  useEffect(() => {
    let mounted = true;

    async function initData() {
      try {
        setLoading(true);
        const [starterList, creatureList] = await Promise.all([
          fetchStarterCreatures().catch(() => []),
          fetchMyCreatures(guestId).catch(() => []),
        ]);

        if (mounted) {
          setStarters(starterList);
          setMyCreatures(creatureList);
        }
      } catch (err: unknown) {
        if (mounted) {
          const message = err instanceof Error ? err.message : "Không thể kết nối đến máy chủ Linh thú";
          setErrorMsg(message);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initData();
    return () => {
      mounted = false;
    };
  }, [guestId]);

  // Handle Starter Adoption
  const handleAdoptStarter = async (speciesId: string, nickname: string) => {
    const adopted = await adoptStarterCreature(guestId, speciesId, nickname);
    setMyCreatures([adopted]);
    setOpenStarterModal(false);
  };

  // Handle Training
  const handleTrain = async (creatureId: string) => {
    setTrainingId(creatureId);
    try {
      const updated = await trainCreature(guestId, creatureId);
      setMyCreatures((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Luyện tập thất bại";
      setErrorMsg(message);
    } finally {
      setTrainingId(null);
    }
  };

  const primaryPet = myCreatures.length > 0 ? myCreatures[0] : null;

  return (
    <Box sx={{ maxWidth: 1100, mx: "auto", py: 2 }}>
      {/* Page Title */}
      <Box sx={{ mb: 2 }}>
        <Typography variant="h4" fontWeight="bold">
          Anima Arena
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Đấu trường Linh thú trực tuyến • Đấu tay đôi 1v1 Realtime • Đại chiến Boss thế giới
        </Typography>
      </Box>

      {/* Connection & Auth Header */}
      <ConnectionStatusBar
        status={realtime.connectionStatus}
        guestId={guestId}
        onReconnect={realtime.connect}
      />

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <CircularProgress />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Đang tải dữ liệu Đấu trường Anima...
          </Typography>
        </Box>
      ) : (
        <>
          {/* Onboarding Banner for New Tamers */}
          {myCreatures.length === 0 && (
            <Alert
              severity="info"
              icon={<SparkleIcon fontSize="inherit" />}
              action={
                <Button
                  color="primary"
                  variant="contained"
                  size="small"
                  onClick={() => setOpenStarterModal(true)}
                  sx={{ textTransform: "none", fontWeight: "bold", whiteSpace: "nowrap" }}
                >
                  Chọn Linh Thú Khởi Đầu
                </Button>
              }
              sx={{ mb: 3, alignItems: "center", borderRadius: 2 }}
            >
              <b>Chào mừng Tân Thủ đến với Anima Arena!</b> Hãy nhận miễn phí 1 trong 5 Linh thú nguyên tố khởi đầu để tham gia Đấu trường 1v1 và Boss Thế Giới.
            </Alert>
          )}

          {/* Navigation Tabs */}
          <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}>
            <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)}>
              <Tab icon={<PvpIcon />} iconPosition="start" label="Đấu Trường 1v1" />
              <Tab icon={<BossIcon />} iconPosition="start" label="Boss Thế Giới" />
              <Tab icon={<PetIcon />} iconPosition="start" label={`Đội Hình (${myCreatures.length})`} />
            </Tabs>
          </Box>

          {/* Tab 0: PvP Duel Arena */}
          {activeTab === 0 && (
            <PvpDuelArena
              myPet={primaryPet}
              isQueueing={realtime.isQueueing}
              pvpState={realtime.pvpState}
              turnSecondsLeft={realtime.turnSecondsLeft}
              reconnectCountdown={realtime.reconnectCountdown}
              onJoinQueue={realtime.joinQueue}
              onLeaveQueue={realtime.leaveQueue}
              onSubmitAction={realtime.submitTurnAction}
              onResetMatch={realtime.resetMatch}
            />
          )}

          {/* Tab 1: World Boss Raid */}
          {activeTab === 1 && <WorldBossRaid myPet={primaryPet} />}

          {/* Tab 2: My Anima Team */}
          {activeTab === 2 && (
            <Grid container spacing={2}>
              {myCreatures.map((pet) => (
                <Grid item xs={12} sm={6} md={4} key={pet.id}>
                  <PetCard
                    pet={pet}
                    onTrain={handleTrain}
                    isTraining={trainingId === pet.id}
                  />
                </Grid>
              ))}
            </Grid>
          )}

          {/* Onboarding Starter Dialog */}
          <StarterSelectionDialog
            open={openStarterModal}
            starters={starters}
            onSelect={handleAdoptStarter}
            onClose={() => setOpenStarterModal(false)}
          />
        </>
      )}
    </Box>
  );
}
