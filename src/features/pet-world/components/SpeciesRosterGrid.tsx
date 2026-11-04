import React, { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Tabs,
  Tab,
  Chip,
  Button,
} from '@mui/material';
import {
  Pets as MammalIcon,
  Flight as BirdIcon,
  Water as WaterIcon,
  AutoAwesome as SparkleIcon,
  CheckCircle as SelectedIcon,
} from '@mui/icons-material';
import { PetAvatar } from '../PetAvatar';
import { PetSpecies } from '@/services/petWorldApi';

interface SpeciesRosterGridProps {
  speciesList: PetSpecies[];
  selectedSpeciesId: string;
  onSelectSpecies: (speciesId: string) => void;
}

export function SpeciesRosterGrid({
  speciesList,
  selectedSpeciesId,
  onSelectSpecies,
}: SpeciesRosterGridProps) {
  const [categoryTab, setCategoryTab] = useState<'all' | 'mammal' | 'bird' | 'aquatic' | 'fantasy'>('all');

  const filteredSpecies = speciesList.filter((sp) => {
    if (categoryTab === 'all') return true;
    const cat = sp.base_stats?.category || 'mammal';
    return cat === categoryTab;
  });

  return (
    <Box>
      {/* Category Filter Tabs */}
      <Tabs
        value={categoryTab}
        onChange={(_, val) => setCategoryTab(val)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{
          mb: 3,
          '& .MuiTab-root': {
            textTransform: 'none',
            fontWeight: 600,
            fontSize: '0.85rem',
            minHeight: 40,
            py: 0.5,
          },
        }}
      >
        <Tab value="all" label={`All Pets (${speciesList.length})`} />
        <Tab icon={<MammalIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="mammal" label="Mammals" />
        <Tab icon={<BirdIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="bird" label="Birds" />
        <Tab icon={<WaterIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="aquatic" label="Aquatic & Amphibian" />
        <Tab icon={<SparkleIcon sx={{ fontSize: 16 }} />} iconPosition="start" value="fantasy" label="Mythical" />
      </Tabs>

      {/* Grid of Cards */}
      <Grid container spacing={2}>
        {filteredSpecies.map((sp) => {
          const isSelected = selectedSpeciesId === sp.id;
          return (
            <Grid item xs={12} sm={6} md={3} key={sp.id}>
              <Paper
                elevation={0}
                onClick={() => onSelectSpecies(sp.id)}
                sx={{
                  p: 2,
                  borderRadius: 4,
                  cursor: 'pointer',
                  textAlign: 'center',
                  background: isSelected
                    ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(234, 88, 12, 0.15))'
                    : 'rgba(255, 255, 255, 0.03)',
                  border: isSelected ? '2px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.08)',
                  transition: 'all 0.2s ease',
                  position: 'relative',
                  '&:hover': {
                    borderColor: '#f59e0b',
                    transform: 'translateY(-3px)',
                  },
                }}
              >
                {isSelected && (
                  <SelectedIcon
                    sx={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      color: '#f59e0b',
                      fontSize: 20,
                    }}
                  />
                )}

                <PetAvatar
                  speciesId={sp.id}
                  mood="happy"
                  isSleeping={false}
                  size={100}
                />

                <Typography variant="subtitle2" sx={{ fontWeight: 700, mt: 1 }}>
                  {sp.display_name.split(' (')[0]}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', height: 32, overflow: 'hidden' }}>
                  {sp.description}
                </Typography>

                <Box sx={{ mt: 1.5, display: 'flex', justifyContent: 'center', gap: 0.8 }}>
                  <Chip
                    size="small"
                    label={String(sp.base_stats?.category || 'MAMMAL').toUpperCase()}
                    sx={{ fontSize: '0.65rem', height: 20, bgcolor: 'rgba(255, 255, 255, 0.06)' }}
                  />
                  <Chip
                    size="small"
                    label="Adoptable"
                    color="warning"
                    sx={{ fontSize: '0.65rem', height: 20, fontWeight: 700 }}
                  />
                </Box>
              </Paper>
            </Grid>
          );
        })}
      </Grid>
    </Box>
  );
}
