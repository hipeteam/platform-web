import { useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import {
  Box, Button, Card, CardContent, Chip, Fade, Grid, List, ListItem, ListItemButton,
  ListItemIcon, ListItemText, Paper, Stack, Typography,
} from '@mui/material';
import {
  AutoAwesome as AutoAwesomeIcon, BlurOn as AuroraIcon, Celebration as CelebrationIcon,
  Code as CodeIcon, FavoriteBorder as LoveIcon, Merge as MergeIcon, Terminal as TerminalIcon,
  Favorite as FavoriteIcon, Grain as DotFieldIcon, Launch as LaunchIcon,
  LensBlur as OrbIcon, Palette as PaletteIcon, Public as MeteorIcon, Waves as WavesIcon,
} from '@mui/icons-material';
import FireworksEffect from '../components/effects/FireworksEffect';
import { CodeConfessionEffect, GitLoveStoryEffect, LoveCompilerEffect, MatrixHeartEffect } from '../components/effects/LoveCodeEffects';
import HeartEffect from '../components/effects/HeartEffect';
import ParticlesEffect from '../components/effects/ParticlesEffect';
import { AuroraEffect, DotFieldEffect, MeteorEffect, OrbEffect } from '../components/effects/TrendingEffects';
import WaveEffect from '../components/effects/WaveEffect';

type EffectDefinition = {
  id: string;
  name: string;
  category: 'Love Code' | 'Canvas' | 'Trending';
  description: string;
  icon: ReactNode;
  component: ComponentType;
  sourceName: string;
  sourceUrl?: string;
};

const effects: EffectDefinition[] = [
  { id: 'code-confession', name: 'love.exe Terminal', category: 'Love Code', description: 'Run a terminal program that reveals a developer-style confession line by line.', icon: <TerminalIcon sx={{ color: '#f472b6' }} />, component: CodeConfessionEffect, sourceName: 'Awesome Love Code', sourceUrl: 'https://github.com/sun0225SUN/Awesome-Love-Code' },
  { id: 'matrix-heart', name: 'Matrix Heart', category: 'Love Code', description: 'Compile a neon heart inside a rain of code, booleans and forever loops.', icon: <CodeIcon sx={{ color: '#4ade80' }} />, component: MatrixHeartEffect, sourceName: 'Declaration of Love', sourceUrl: 'https://github.com/Jacqquard/DeclarationOfLove' },
  { id: 'love-compiler', name: 'Love Compiler', category: 'Love Code', description: 'Build OurFuture.ts and resolve the only dependencies that really matter.', icon: <LoveIcon sx={{ color: '#f9a8d4' }} />, component: LoveCompilerEffect, sourceName: 'GitHub Romantic Projects', sourceUrl: 'https://github.com/topics/romantic' },
  { id: 'git-love-story', name: 'Git Merge Story', category: 'Love Code', description: 'A commit history that ends with the most important merge request.', icon: <MergeIcon sx={{ color: '#fb7185' }} />, component: GitLoveStoryEffect, sourceName: 'Awesome Love Code', sourceUrl: 'https://github.com/sun0225SUN/Awesome-Love-Code' },
  { id: 'aurora', name: 'Aurora', category: 'Trending', description: 'Layered atmospheric gradients inspired by modern animated landing pages.', icon: <AuroraIcon sx={{ color: '#22d3ee' }} />, component: AuroraEffect, sourceName: 'React Bits', sourceUrl: 'https://reactbits.dev/backgrounds/aurora' },
  { id: 'meteors', name: 'Meteor Shower', category: 'Trending', description: 'A star field with lightweight, staggered meteor trails.', icon: <MeteorIcon sx={{ color: '#7dd3fc' }} />, component: MeteorEffect, sourceName: 'Aceternity UI', sourceUrl: 'https://ui.aceternity.com/components/meteors' },
  { id: 'dot-field', name: 'Interactive Dot Field', category: 'Trending', description: 'A responsive grid whose glow follows mouse, pen or touch input.', icon: <DotFieldIcon sx={{ color: '#c4b5fd' }} />, component: DotFieldEffect, sourceName: 'React Bits', sourceUrl: 'https://www.reactbits.dev/backgrounds/dot-field' },
  { id: 'orb', name: 'Gradient Orb', category: 'Trending', description: 'An iridescent, slowly rotating orb built with layered CSS gradients.', icon: <OrbIcon sx={{ color: '#f0abfc' }} />, component: OrbEffect, sourceName: 'React Bits', sourceUrl: 'https://reactbits.dev/backgrounds/orb' },
  { id: 'heart', name: 'Heart Animation', category: 'Canvas', description: 'A beating parametric heart assembled from glowing particles.', icon: <FavoriteIcon color="error" />, component: HeartEffect, sourceName: 'In-house canvas demo' },
  { id: 'fireworks', name: 'Fireworks', category: 'Canvas', description: 'Particle bursts with gravity, trails and randomized launch points.', icon: <CelebrationIcon sx={{ color: '#f59e0b' }} />, component: FireworksEffect, sourceName: 'In-house canvas demo' },
  { id: 'particles', name: 'Floating Particles', category: 'Canvas', description: 'A calm field of drifting, softly glowing particles.', icon: <AutoAwesomeIcon sx={{ color: '#6366f1' }} />, component: ParticlesEffect, sourceName: 'In-house canvas demo' },
  { id: 'wave', name: 'Wave Animation', category: 'Canvas', description: 'Three layered sine waves with distinct color and frequency.', icon: <WavesIcon sx={{ color: '#3b82f6' }} />, component: WaveEffect, sourceName: 'In-house canvas demo' },
];

export function DemoEffectsPage() {
  const [selectedEffect, setSelectedEffect] = useState('code-confession');
  const activeEffect = effects.find((effect) => effect.id === selectedEffect) ?? effects[0];
  const ActiveEffect = activeEffect.component;

  return (
    <Box sx={{ display: 'grid', gap: 3, minWidth: 0, width: '100%', maxWidth: '100%', overflow: 'hidden' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} gap={2}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.75 }}>
            <PaletteIcon fontSize="large" color="primary" />
            Demo Effects
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Interactive love-code scenes and visual effects made for developers with feelings.
          </Typography>
        </Box>
        <Chip label={`${effects.length} effects`} color="primary" variant="outlined" />
      </Stack>

      <Grid container spacing={3} sx={{ width: '100%', minWidth: 0 }}>
        <Grid item xs={12} md={4} lg={3} sx={{ minWidth: 0 }}>
          <Card sx={{ height: '100%', maxWidth: '100%', overflow: 'hidden' }}>
            <CardContent sx={{ p: 1.25 }}>
              <List
                aria-label="Available demo effects"
                sx={{
                  display: { xs: 'flex', md: 'grid' },
                  gap: 0.5,
                  overflowX: { xs: 'auto', md: 'visible' },
                  pb: { xs: 1, md: 0 },
                  width: '100%',
                  maxWidth: '100%',
                  scrollbarWidth: 'thin',
                }}
              >
                {effects.map((effect) => (
                  <ListItem key={effect.id} disablePadding sx={{ width: { xs: 'auto', md: '100%' } }}>
                    <ListItemButton
                      selected={selectedEffect === effect.id}
                      onClick={() => setSelectedEffect(effect.id)}
                      aria-current={selectedEffect === effect.id ? 'true' : undefined}
                      data-testid={`effect-option-${effect.id}`}
                      sx={{
                        minWidth: { xs: 170, md: 0 },
                        borderRadius: 1.5,
                        py: 1,
                        '&.Mui-selected': {
                          backgroundColor: 'rgba(99, 102, 241, 0.1)',
                          '&:hover': { backgroundColor: 'rgba(99, 102, 241, 0.15)' },
                        },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 38 }}>{effect.icon}</ListItemIcon>
                      <ListItemText
                        primary={effect.name}
                        secondary={effect.category}
                        primaryTypographyProps={{ fontWeight: selectedEffect === effect.id ? 700 : 500, fontSize: '0.875rem' }}
                        secondaryTypographyProps={{ fontSize: '0.7rem' }}
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8} lg={9} sx={{ minWidth: 0 }}>
          <Stack spacing={1.5}>
            <Paper variant="outlined" sx={{ p: 2, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', gap: 1.5 }} aria-live="polite">
              <Box>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5 }}>
                  <Typography variant="h6" sx={{ fontWeight: 750 }}>{activeEffect.name}</Typography>
                  <Chip label={activeEffect.category} size="small" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{activeEffect.description}</Typography>
              </Box>
              {activeEffect.sourceUrl ? (
                <Button href={activeEffect.sourceUrl} target="_blank" rel="noopener noreferrer" endIcon={<LaunchIcon />} size="small" sx={{ flexShrink: 0 }}>
                  Inspired by {activeEffect.sourceName}
                </Button>
              ) : <Chip label={activeEffect.sourceName} size="small" variant="outlined" />}
            </Paper>

            <Fade in key={selectedEffect} timeout={450}>
              <Paper
                data-testid="effect-preview"
                sx={{ height: { xs: 430, sm: 520, lg: 600 }, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative', background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', borderRadius: 1.5, boxShadow: (theme) => theme.shadows[4] }}
              >
                <ActiveEffect />
              </Paper>
            </Fade>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}