import { useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Fade,
  Button,
} from '@mui/material';
import {
  Favorite as FavoriteIcon,
  Celebration as CelebrationIcon,
  AutoAwesome as AutoAwesomeIcon,
  Waves as WavesIcon,
  Palette as PaletteIcon,
  ContentCopy as CopyIcon,
  Check as CheckIcon,
} from '@mui/icons-material';
import HeartEffect from '../components/effects/HeartEffect';
import FireworksEffect from '../components/effects/FireworksEffect';
import ParticlesEffect from '../components/effects/ParticlesEffect';
import WaveEffect from '../components/effects/WaveEffect';

const effects = [
  { id: 'heart', name: 'Heart Animation', icon: <FavoriteIcon color="error" />, component: HeartEffect },
  { id: 'fireworks', name: 'Fireworks', icon: <CelebrationIcon sx={{ color: '#f59e0b' }} />, component: FireworksEffect },
  { id: 'particles', name: 'Floating Particles', icon: <AutoAwesomeIcon sx={{ color: '#6366f1' }} />, component: ParticlesEffect },
  { id: 'wave', name: 'Wave Animation', icon: <WavesIcon sx={{ color: '#3b82f6' }} />, component: WaveEffect },
];

export function DemoEffectsPage() {
  const [selectedEffect, setSelectedEffect] = useState<string>('heart');
  const [copied, setCopied] = useState(false);

  const ActiveEffect = effects.find((e) => e.id === selectedEffect)?.component || HeartEffect;

  const handleCopySource = async () => {
    try {
      const fileName = `${selectedEffect.charAt(0).toUpperCase() + selectedEffect.slice(1)}Effect.tsx`;
      const response = await fetch(`/src/components/effects/${fileName}`);
      const text = await response.text();
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <Box sx={{ display: 'grid', gap: 4 }}>
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <PaletteIcon fontSize="large" color="primary" />
          Demo Effects
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Collection of trending animations
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={3}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 1 }}>
              <List>
                {effects.map((effect) => (
                  <ListItem key={effect.id} disablePadding sx={{ mb: 1 }}>
                    <ListItemButton
                      selected={selectedEffect === effect.id}
                      onClick={() => setSelectedEffect(effect.id)}
                      sx={{
                        borderRadius: 2,
                        '&.Mui-selected': {
                          backgroundColor: 'rgba(99, 102, 241, 0.1)',
                          '&:hover': {
                            backgroundColor: 'rgba(99, 102, 241, 0.15)',
                          },
                        },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 40 }}>{effect.icon}</ListItemIcon>
                      <ListItemText
                        primary={effect.name}
                        primaryTypographyProps={{
                          fontWeight: selectedEffect === effect.id ? 700 : 500,
                          fontSize: '0.875rem',
                        }}
                      />
                    </ListItemButton>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={9}>
          <Fade in={true} key={selectedEffect} timeout={500}>
            <Paper
              sx={{
                height: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                position: 'relative',
                background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
                borderRadius: 1.5,
                boxShadow: (theme) => theme.shadows[4],
              }}
            >
              <ActiveEffect />
            </Paper>
          </Fade>
        </Grid>
      </Grid>
    </Box>
  );
}
