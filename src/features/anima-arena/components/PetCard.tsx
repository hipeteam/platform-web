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
import { BEAST_CATALOG, RARITY_CONFIG, GROUP_CONFIG } from "../services/beastCatalog";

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
  const species = BEAST_CATALOG[pet.species_id];
  const rarityCfg = species ? RARITY_CONFIG[species.rarity] : RARITY_CONFIG.Common;
  const groupCfg = species ? GROUP_CONFIG[species.group] : null;

  return (
    <Card
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        border: `1.5px solid ${rarityCfg.color}`,
        boxShadow: `0 4px 16px rgba(0,0,0,0.4), 0 0 10px ${rarityCfg.glow}`,
        transition: "transform 0.2s, box-shadow 0.2s",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: `0 8px 24px rgba(0,0,0,0.5), 0 0 14px ${rarityCfg.glow}`,
        },
      }}
    >
      <CardContent>
        {/* Rarity & Group Header Tag */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
            <Box
              component="span"
              sx={{
                fontSize: "0.62rem",
                fontWeight: 900,
                px: 0.6,
                py: 0.1,
                borderRadius: 0.8,
                bgcolor: `${rarityCfg.color}22`,
                color: rarityCfg.color,
                border: `1px solid ${rarityCfg.color}66`,
                letterSpacing: "0.02em",
              }}
            >
              {rarityCfg.label}
            </Box>
            {groupCfg && (
              <Chip
                size="small"
                label={`${groupCfg.icon} ${groupCfg.label}`}
                sx={{
                  height: 20,
                  fontSize: "0.62rem",
                  fontWeight: 800,
                  bgcolor: `${groupCfg.color}22`,
                  color: "#e2e8f0",
                  border: `1px solid ${groupCfg.color}55`,
                }}
              />
            )}
          </Box>
          {pet.stars && pet.stars > 1 && (
            <Typography variant="caption" sx={{ color: "#fbbf24", fontWeight: 900, fontSize: "0.75rem" }}>
              {"★".repeat(pet.stars)}
            </Typography>
          )}
        </Box>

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
            <Typography variant="caption" color="text.secondary">XP</Typography>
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
            <Typography variant="caption" color="text.secondary">HP</Typography>
            <Typography variant="body2" fontWeight="bold">{pet.current_hp} / {pet.max_hp}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">ATK</Typography>
            <Typography variant="body2" fontWeight="bold" color="error.main">{pet.attack}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">DEF</Typography>
            <Typography variant="body2" fontWeight="bold" color="primary.main">{pet.defense}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">SPD</Typography>
            <Typography variant="body2" fontWeight="bold" color="success.main">{pet.speed}</Typography>
          </Box>
        </Box>

        {/* Skills Preview */}
        <Typography variant="caption" color="text.secondary" fontWeight="bold" sx={{ display: "block", mb: 1 }}>
          Chiêu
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
                {skill.power ? `${skill.power}` : "Buff"}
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
