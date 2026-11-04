import React from 'react';
import {
  Box,
  Typography,
  Paper,
  keyframes,
} from '@mui/material';
import {
  Favorite as HeartIcon,
  WbSunny as SunIcon,
  NightlightRound as MoonIcon,
} from '@mui/icons-material';
import { PetAvatar } from '../PetAvatar';
import { PetStats } from '@/services/petWorldApi';

const floatHeart = keyframes`
  0% { opacity: 1; transform: translateY(0) scale(0.8); }
  50% { opacity: 0.9; transform: translateY(-30px) scale(1.1); }
  100% { opacity: 0; transform: translateY(-60px) scale(1.3); }
`;

interface LivingHabitatStageProps {
  pet: PetStats;
  habitatType: 'living_room' | 'garden' | 'aquarium' | 'mystic_forest';
  onPetPet: () => void;
  showPetReaction: boolean;
}

export function LivingHabitatStage({
  pet,
  habitatType,
  onPetPet,
  showPetReaction,
}: LivingHabitatStageProps) {
  // Dynamic background themes
  const getHabitatStyle = () => {
    switch (habitatType) {
      case 'garden':
        return {
          background: pet.is_sleeping
            ? 'linear-gradient(180deg, #091e3a 0%, #1e3a5f 100%)'
            : 'linear-gradient(180deg, #bae6fd 0%, #86efac 100%)',
          floorColor: '#16a34a',
        };
      case 'aquarium':
        return {
          background: 'linear-gradient(180deg, #0284c7 0%, #0369a1 50%, #082f49 100%)',
          floorColor: '#075985',
        };
      case 'mystic_forest':
        return {
          background: 'linear-gradient(180deg, #1e1b4b 0%, #312e81 60%, #4c1d95 100%)',
          floorColor: '#3b0764',
        };
      case 'living_room':
      default:
        return {
          background: pet.is_sleeping
            ? 'linear-gradient(180deg, #0f172a 0%, #1e1b4b 100%)'
            : 'linear-gradient(180deg, #fef3c7 0%, #ffedd5 100%)',
          floorColor: 'rgba(0, 0, 0, 0.12)',
        };
    }
  };

  const style = getHabitatStyle();

  return (
    <Paper
      elevation={0}
      sx={{
        height: { xs: 340, sm: 400 },
        borderRadius: 5,
        background: style.background,
        border: '1px solid rgba(255, 255, 255, 0.15)',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background 0.8s ease',
        boxShadow: '0 20px 40px -15px rgba(0, 0, 0, 0.3)',
      }}
    >
      {/* Ambience Day/Night Badge */}
      <Box
        sx={{
          position: 'absolute',
          top: 18,
          left: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 0.8,
          bgcolor: 'rgba(0, 0, 0, 0.25)',
          backdropFilter: 'blur(8px)',
          px: 1.5,
          py: 0.6,
          borderRadius: 3,
        }}
      >
        {pet.is_sleeping ? (
          <MoonIcon sx={{ color: '#c084fc', fontSize: 18 }} />
        ) : (
          <SunIcon sx={{ color: '#facc15', fontSize: 18 }} />
        )}
        <Typography variant="caption" sx={{ fontWeight: 700, color: '#fff', textTransform: 'capitalize' }}>
          {habitatType.replace('_', ' ')} • {pet.is_sleeping ? 'Night' : 'Day'}
        </Typography>
      </Box>

      {/* Floating Love Heart Reaction when user pets the animal */}
      {showPetReaction && (
        <Box
          sx={{
            position: 'absolute',
            top: '30%',
            color: '#f43f5e',
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            animation: `${floatHeart} 1.2s ease-out forwards`,
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <HeartIcon sx={{ fontSize: 32 }} />
          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#f43f5e' }}>
            +Affection!
          </Typography>
        </Box>
      )}

      {/* Floor / Ground rug shadow */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 30,
          width: { xs: 240, sm: 300 },
          height: 38,
          borderRadius: '50%',
          bgcolor: style.floorColor,
          filter: 'blur(4px)',
          transition: 'background 0.5s ease',
        }}
      />

      {/* Main Interactive Pet Avatar */}
      <Box sx={{ zIndex: 2 }}>
        <PetAvatar
          speciesId={pet.species_id}
          mood={pet.mood}
          isSleeping={pet.is_sleeping}
          stage={pet.stage}
          size={210}
          onClick={onPetPet}
        />
      </Box>

      {/* Hint text */}
      <Typography
        variant="caption"
        sx={{
          position: 'absolute',
          bottom: 12,
          color: pet.is_sleeping ? '#c084fc' : 'text.secondary',
          fontWeight: 600,
          bgcolor: 'rgba(0,0,0,0.2)',
          px: 1.5,
          py: 0.3,
          borderRadius: 2,
        }}
      >
        {pet.is_sleeping
          ? `${pet.name} is sleeping peacefully... 🌙`
          : `Tap ${pet.name} to pet & express love! ✨`}
      </Typography>
    </Paper>
  );
}
