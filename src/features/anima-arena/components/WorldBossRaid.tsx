import { useState } from "react";
import {
  Box,
  Card,
  Typography,
  LinearProgress,
  Button,
  Chip,
  Alert,
} from "@mui/material";
import {
  Shield as ShieldIcon,
  FlashOn as AttackIcon,
  Warning as WarningIcon,
} from "@mui/icons-material";
import type { Creature } from "../types";

interface WorldBossRaidProps {
  myPet: Creature | null;
}

export function WorldBossRaid({ myPet }: WorldBossRaidProps) {
  const [bossHp, setBossHp] = useState(425000);
  const maxBossHp = 500000;
  const [bossArmor, setBossArmor] = useState(15000);
  const maxBossArmor = 50000;
  const [phase] = useState<string>("PHASE_1_ARMOR");
  const [myDamage, setMyDamage] = useState(14850);
  const [isAttacking, setIsAttacking] = useState(false);
  const [combatNotice, setCombatNotice] = useState<string | null>(null);

  const handleAttack = () => {
    if (!myPet) return;
    setIsAttacking(true);
    const dmg = Math.floor(myPet.attack * 1.5 + Math.random() * 200);

    setTimeout(() => {
      setMyDamage((prev) => prev + dmg);
      if (bossArmor > 0) {
        setBossArmor((prev) => Math.max(0, prev - dmg));
        setCombatNotice(`⚔️ Đòn tấn công xuyên phá! Phá hủy ${dmg} giáp của Cự Thạch Hộ Vệ.`);
      } else {
        setBossHp((prev) => Math.max(0, prev - dmg));
        setCombatNotice(`🔥 Đòn tấn công trực diện! Gây ${dmg} sát thương lên Boss thế giới.`);
      }
      setIsAttacking(false);
    }, 400);
  };

  const hpPct = Math.max(0, Math.min(100, (bossHp / maxBossHp) * 100));
  const armorPct = Math.max(0, Math.min(100, (bossArmor / maxBossArmor) * 100));

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Card variant="outlined" sx={{ borderRadius: 3, p: 3 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 2 }}>
          <Box>
            <Typography variant="h5" fontWeight="bold">
              🐉 Đại Boss Thế Giới: Cự Thạch Hộ Vệ (Gargoyle Titan)
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Sự kiện Raid nhiều người chơi • Hệ: Thổ (Earth) • Tự động thức tỉnh lúc 20:00 hàng ngày
            </Typography>
          </Box>
          <Chip
            label={phase === "PHASE_1_ARMOR" ? "GIAI ĐOẠN 1: GIÁP HỘ THỂ" : phase}
            color="warning"
          />
        </Box>

        {/* Boss Armor Bar */}
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
              <ShieldIcon fontSize="small" color="primary" />
              <Typography variant="caption" fontWeight="bold">Lớp Giáp Hộ Thể (Armor)</Typography>
            </Box>
            <Typography variant="caption" fontWeight="bold">{bossArmor} / {maxBossArmor}</Typography>
          </Box>
          <LinearProgress variant="determinate" value={armorPct} color="primary" sx={{ height: 8, borderRadius: 4 }} />
        </Box>

        {/* Boss HP Bar */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
            <Typography variant="caption" fontWeight="bold">Máu Boss (HP)</Typography>
            <Typography variant="caption" fontWeight="bold">{bossHp.toLocaleString()} / {maxBossHp.toLocaleString()}</Typography>
          </Box>
          <LinearProgress variant="determinate" value={hpPct} color="error" sx={{ height: 12, borderRadius: 6 }} />
        </Box>

        {/* Telegraph Warning */}
        <Alert severity="warning" icon={<WarningIcon />} sx={{ mb: 3 }}>
          <b>Cảnh báo kỹ năng Boss:</b> Cự Thạch Hộ Vệ đang tích tụ năng lượng cho đòn quét AOE! Hãy nhanh chóng phá hủy lớp giáp!
        </Alert>

        {combatNotice && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {combatNotice}
          </Alert>
        )}

        {/* Action Controls */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pt: 2, borderTop: "1px solid", borderColor: "divider" }}>
          <Box>
            <Typography variant="caption" color="text.secondary" display="block">Điểm cống hiến của bạn:</Typography>
            <Typography variant="h6" fontWeight="bold" color="primary.main">{myDamage.toLocaleString()} PTS (Top 12%)</Typography>
          </Box>

          <Button
            variant="contained"
            color="error"
            size="large"
            startIcon={<AttackIcon />}
            disabled={!myPet || isAttacking}
            onClick={handleAttack}
            sx={{ px: 4, py: 1.2 }}
          >
            {isAttacking ? "Đang tấn công..." : "Đột Kích Sát Thương"}
          </Button>
        </Box>
      </Card>
    </Box>
  );
}
