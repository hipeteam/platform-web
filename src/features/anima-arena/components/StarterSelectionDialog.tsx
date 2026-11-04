import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Card,
  CardActionArea,
  Typography,
  Chip,
  Box,
  TextField,
  Button,
} from "@mui/material";
import {
  LocalFireDepartment as FireIcon,
  Grass as GrassIcon,
  WaterDrop as WaterIcon,
  Shield as ShieldIcon,
  Bolt as LightningIcon,
  AcUnit as IceIcon,
  Air as AirIcon,
} from "@mui/icons-material";
import type { StarterSpecies, ElementType } from "../types";

interface StarterSelectionDialogProps {
  open: boolean;
  starters: StarterSpecies[];
  onSelect: (speciesId: string, nickname: string) => Promise<void>;
  onClose?: () => void;
}

export function StarterSelectionDialog({ open, starters, onSelect, onClose }: StarterSelectionDialogProps) {
  const [selectedId, setSelectedId] = useState<string>("ember_wolf");
  const [nickname, setNickname] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const getElementBadge = (elem: ElementType) => {
    switch (elem.toLowerCase()) {
      case "fire":
        return <Chip icon={<FireIcon />} label="Hỏa (Fire)" size="small" color="error" />;
      case "earth":
        return <Chip icon={<ShieldIcon />} label="Thổ (Earth)" size="small" color="warning" />;
      case "lightning":
        return <Chip icon={<LightningIcon />} label="Lôi (Lightning)" size="small" color="secondary" />;
      case "ice":
        return <Chip icon={<IceIcon />} label="Băng (Ice)" size="small" color="info" />;
      case "water":
        return <Chip icon={<WaterIcon />} label="Thủy (Water)" size="small" color="info" />;
      case "nature":
      case "wood":
        return <Chip icon={<GrassIcon />} label="Mộc (Nature)" size="small" color="success" />;
      default:
        return <Chip icon={<AirIcon />} label="Kim (Metal)" size="small" color="secondary" />;
    }
  };

  const handleConfirm = async () => {
    if (!selectedId) return;
    const finalNickname = nickname.trim() || starters.find((s) => s.id === selectedId)?.name || "Linh thú";
    setLoading(true);
    try {
      await onSelect(selectedId, finalNickname);
      if (onClose) onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ textAlign: "center", pb: 1 }}>
        🌟 Chọn Linh Thú Khởi Đầu Của Bạn
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center", mb: 3 }}>
          Chào mừng tân thủ đến với <b>Anima Arena</b>! Hãy chọn người bạn đồng hành đầu tiên để bước vào đấu trường 1v1.
        </Typography>

        <Grid container spacing={2}>
          {starters.map((s) => {
            const isSelected = selectedId === s.id;
            return (
              <Grid item xs={12} sm={6} md={2.4} key={s.id}>
                <Card
                  variant="outlined"
                  sx={{
                    height: "100%",
                    borderColor: isSelected ? "primary.main" : "divider",
                    borderWidth: isSelected ? 2 : 1,
                    bgcolor: isSelected ? "action.selected" : "background.paper",
                    transition: "all 0.2s",
                  }}
                >
                  <CardActionArea
                    onClick={() => {
                      setSelectedId(s.id);
                      if (!nickname) setNickname(s.name);
                    }}
                    sx={{ p: 1.5, height: "100%", display: "flex", flexDirection: "column", alignItems: "flex-start" }}
                  >
                    <Box sx={{ mb: 1 }}>{getElementBadge(s.element)}</Box>
                    <Typography variant="subtitle1" fontWeight="bold">
                      {s.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: "block" }}>
                      {s.title}
                    </Typography>
                    <Box sx={{ mt: "auto", width: "100%", pt: 1, borderTop: "1px dashed", borderColor: "divider" }}>
                      <Typography variant="caption" display="block">HP: {s.base_hp}</Typography>
                      <Typography variant="caption" display="block">ATK: {s.base_atk}</Typography>
                      <Typography variant="caption" display="block">DEF: {s.base_def}</Typography>
                      <Typography variant="caption" display="block">SPD: {s.base_spd}</Typography>
                    </Box>
                  </CardActionArea>
                </Card>
              </Grid>
            );
          })}
        </Grid>

        <Box sx={{ mt: 3, maxWidth: 400, mx: "auto" }}>
          <TextField
            label="Đặt tên cho Linh thú của bạn"
            placeholder="Ví dụ: Hỏa Thần, Sói Lửa..."
            fullWidth
            size="small"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
          />
        </Box>
      </DialogContent>
      <DialogActions sx={{ justifyContent: "center", gap: 1.5, pb: 3 }}>
        {onClose && (
          <Button variant="outlined" onClick={onClose} disabled={loading}>
            Để sau
          </Button>
        )}
        <Button
          variant="contained"
          size="large"
          onClick={handleConfirm}
          disabled={!selectedId || loading}
          sx={{ minWidth: 220 }}
        >
          {loading ? "Đang đồng bộ..." : "Nhận Linh Thú & Vào Đấu Trường"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
