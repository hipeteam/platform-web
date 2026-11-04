import {
  Card,
  CardContent,
  Typography,
  Box,
  LinearProgress,
  Chip,
  Button,
  Divider,
} from "@mui/material";
import {
  LocalFireDepartment as FireIcon,
  Grass as GrassIcon,
  WaterDrop as WaterIcon,
  Shield as ShieldIcon,
  Bolt as LightningIcon,
  AcUnit as IceIcon,
  Air as AirIcon,
  FitnessCenter as TrainIcon,
} from "@mui/icons-material";
import type { Creature, ElementType } from "../types";

interface PetCardProps {
  pet: Creature;
  onTrain?: (petId: string) => void;
  isTraining?: boolean;
}

export function PetCard({ pet, onTrain, isTraining }: PetCardProps) {
  const getElementBadge = (elem: ElementType) => {
    switch (elem.toLowerCase()) {
      case "fire":
        return <Chip icon={<FireIcon />} label="Hỏa" size="small" color="error" />;
      case "earth":
        return <Chip icon={<ShieldIcon />} label="Thổ" size="small" color="warning" />;
      case "lightning":
        return <Chip icon={<LightningIcon />} label="Lôi" size="small" color="secondary" />;
      case "ice":
        return <Chip icon={<IceIcon />} label="Băng" size="small" color="info" />;
      case "water":
        return <Chip icon={<WaterIcon />} label="Thủy" size="small" color="info" />;
      case "nature":
      case "wood":
        return <Chip icon={<GrassIcon />} label="Mộc" size="small" color="success" />;
      default:
        return <Chip icon={<AirIcon />} label="Kim" size="small" color="secondary" />;
    }
  };

  const xpRequired = pet.level * 60;

  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1 }}>
          <Box>
            <Typography variant="h6" fontWeight="bold">
              {pet.nickname || pet.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {pet.title || pet.name} • Cấp {pet.level}
            </Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 0.5 }}>
            {getElementBadge(pet.element)}
            <Chip label={pet.role.toUpperCase()} size="small" variant="outlined" />
          </Box>
        </Box>

        {/* EXP Bar */}
        <Box sx={{ mb: 2 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
            <Typography variant="caption" color="text.secondary">Kinh nghiệm (XP)</Typography>
            <Typography variant="caption" fontWeight="bold">{pet.xp} / {xpRequired}</Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={Math.min(100, (pet.xp / xpRequired) * 100)}
            sx={{ height: 6, borderRadius: 3 }}
          />
        </Box>

        <Divider sx={{ my: 1.5 }} />

        {/* Combat Stats */}
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5, mb: 2 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">Sinh lực (HP)</Typography>
            <Typography variant="body2" fontWeight="bold">{pet.current_hp} / {pet.max_hp}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">Tấn công (ATK)</Typography>
            <Typography variant="body2" fontWeight="bold" color="error.main">{pet.attack}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">Phòng thủ (DEF)</Typography>
            <Typography variant="body2" fontWeight="bold" color="primary.main">{pet.defense}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">Tốc độ (SPD)</Typography>
            <Typography variant="body2" fontWeight="bold" color="success.main">{pet.speed}</Typography>
          </Box>
        </Box>

        {/* Skills Preview */}
        <Typography variant="caption" color="text.secondary" fontWeight="bold" sx={{ display: "block", mb: 1 }}>
          KỸ NĂNG CHIẾN ĐẤU:
        </Typography>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, mb: 2 }}>
          {pet.skills.map((skill) => (
            <Box
              key={skill.id}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                bgcolor: "action.hover",
                p: 0.8,
                borderRadius: 1,
              }}
            >
              <Typography variant="caption" fontWeight="bold">
                {skill.name}
              </Typography>
              <Typography variant="caption" color="primary.main">
                {skill.power ? `${skill.power} Uy lực` : "Kỹ năng đặc biệt"}
              </Typography>
            </Box>
          ))}
        </Box>

        {onTrain && (
          <Button
            variant="outlined"
            size="small"
            fullWidth
            startIcon={<TrainIcon />}
            disabled={isTraining}
            onClick={() => onTrain(pet.id)}
            sx={{ textTransform: "none" }}
          >
            {isTraining ? "Đang luyện tập..." : "Luyện tập (+XP & Chỉ số)"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
